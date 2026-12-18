import { Input } from './Input';
import { MAX_SPEED_WORLD, WORLD_TO_MPH, WeaponType } from './Constants';
import { BikeSpec, BIKE_CATALOG } from './Career';

export enum PlayerState {
    Cruising = 'Cruising',
    Punching = 'Punching',
    Kicking = 'Kicking',
    WipeOut = 'WipeOut',
    RunningBack = 'RunningBack',
    Busted = 'Busted'
}

export class Player {
    public x: number = 0; // Normalized road x (-1..1 is asphalt)
    public z: number = 0; // Absolute race distance
    public y: number = 0; // Vertical height above road (airborne jumps!)
    public vy: number = 0;
    public speed: number = 0;
    public maxSpeed: number = MAX_SPEED_WORLD;
    public accelMult: number = 1.0;
    public handlingMult: number = 1.0;
    public state: PlayerState = PlayerState.Cruising;
    public lean: number = 0; // -1..1
    public normalizedWidth: number = 0.16;

    // Rider stamina & bike integrity
    public stamina: number = 100;
    public maxStamina: number = 100;
    public bikeHealth: number = 100;
    public maxBikeHealth: number = 100;

    // Nitro Boost
    public nitroCharges: number = 0;
    public maxNitroCharges: number = 0;
    public nitroTimer: number = 0;

    // Combat state
    public weapon: WeaponType = 'none';
    public attackSide: -1 | 1 = 1;
    public attackHitRegistered: boolean = false;
    public hitFlashTimer: number = 0;
    public invulnerableTimer: number = 0;

    // Wipeout & run-back state
    public stateTimer: number = 0;
    public wipeoutSlideDir: number = 1;
    public bikeDownX: number = 0;
    public runnerX: number = 0;
    public runBackDuration: number = 1.35;

    // Telemetry
    public gear: number = 1;
    public rpm: number = 0.15;
    public offRoad: boolean = false;
    public isAirborne: boolean = false;
    public topSpeedMph: number = 0;
    public knockdowns: number = 0;

    private prevSlope: number = 0;
    private attackCooldown: number = 0;

    constructor(bike: BikeSpec = BIKE_CATALOG[0]) {
        this.reset(bike);
    }

    public reset(bike: BikeSpec = BIKE_CATALOG[0]) {
        this.x = 0.25;
        this.z = 0;
        this.y = 0;
        this.vy = 0;
        this.speed = 0;
        this.maxSpeed = bike.maxSpeedWorld;
        this.accelMult = bike.accelMult;
        this.handlingMult = bike.handlingMult;
        this.state = PlayerState.Cruising;
        this.lean = 0;
        this.stamina = this.maxStamina;
        this.maxBikeHealth = bike.maxArmor;
        this.bikeHealth = bike.maxArmor;
        this.maxNitroCharges = bike.nitroCharges;
        this.nitroCharges = bike.nitroCharges;
        this.nitroTimer = 0;
        this.weapon = 'none';
        this.attackSide = 1;
        this.attackHitRegistered = false;
        this.hitFlashTimer = 0;
        this.invulnerableTimer = 0;
        this.stateTimer = 0;
        this.gear = 1;
        this.rpm = 0.15;
        this.offRoad = false;
        this.isAirborne = false;
        this.topSpeedMph = 0;
        this.knockdowns = 0;
        this.prevSlope = 0;
        this.attackCooldown = 0;
    }

    public get speedMph(): number {
        return Math.round(this.speed * WORLD_TO_MPH);
    }

    public isAttacking(): boolean {
        return this.state === PlayerState.Punching || this.state === PlayerState.Kicking;
    }

    public isCrashed(): boolean {
        return this.state === PlayerState.WipeOut || this.state === PlayerState.RunningBack || this.state === PlayerState.Busted;
    }

    public update(
        dt: number,
        input: Input,
        currentCurve: number,
        currentSlope: number,
        nearestRivalSide: -1 | 1 | 0,
        allowControl: boolean
    ): { landed: boolean; jumped: boolean; startedAttack: 'punch' | 'kick' | null; triggeredNitro: boolean } {
        let landed = false;
        let jumped = false;
        let startedAttack: 'punch' | 'kick' | null = null;
        let triggeredNitro = false;

        if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
        if (this.invulnerableTimer > 0) this.invulnerableTimer = Math.max(0, this.invulnerableTimer - dt);
        if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
        if (this.nitroTimer > 0) this.nitroTimer = Math.max(0, this.nitroTimer - dt);

        if (this.state === PlayerState.Busted) {
            this.speed = Math.max(0, this.speed - dt * 6000);
            this.updateEngineTelemetry();
            return { landed, jumped, startedAttack, triggeredNitro };
        }

        if (this.state === PlayerState.WipeOut) {
            this.speed = Math.max(0, this.speed - dt * 5200);
            this.x += this.wipeoutSlideDir * dt * 0.45 * (this.speed / this.maxSpeed);
            this.x = Math.max(-1.65, Math.min(1.65, this.x));
            this.stateTimer -= dt;
            if (this.stateTimer <= 0 && this.speed < 400) {
                this.speed = 0;
                this.state = PlayerState.RunningBack;
                this.stateTimer = this.runBackDuration;
                this.bikeDownX = Math.max(-0.85, Math.min(0.85, this.x));
                this.runnerX = this.bikeDownX + (this.bikeDownX >= 0 ? 0.55 : -0.55);
            }
            this.updateEngineTelemetry();
            return { landed, jumped, startedAttack, triggeredNitro };
        }

        if (this.state === PlayerState.RunningBack) {
            this.speed = 0;
            this.stateTimer -= dt;
            const t = 1 - Math.max(0, this.stateTimer / this.runBackDuration);
            this.x = this.runnerX + (this.bikeDownX - this.runnerX) * t;
            if (this.stateTimer <= 0) {
                this.state = PlayerState.Cruising;
                this.x = this.bikeDownX;
                this.stamina = Math.max(45, Math.min(this.maxStamina, this.stamina + 35));
                this.lean = 0;
                this.invulnerableTimer = 1.6;
            }
            this.updateEngineTelemetry();
            return { landed, jumped, startedAttack, triggeredNitro };
        }

        // Combat timer update
        if (this.isAttacking()) {
            this.stateTimer -= dt;
            if (this.stateTimer <= 0) {
                this.state = PlayerState.Cruising;
                this.attackCooldown = 0.14;
            }
        }

        const speedRatio = this.speed / this.maxSpeed;

        if (allowControl) {
            // Nitro Boost ignition!
            if (input.isNitroPressed() && this.nitroCharges > 0 && this.nitroTimer <= 0 && !this.isAirborne) {
                this.nitroCharges--;
                this.nitroTimer = 2.2;
                triggeredNitro = true;
            }

            // Steering (scales smoothly with speed & bike handling)
            const airControl = this.isAirborne ? 0.25 : 1.0;
            const steerBase =
                1.65 * this.handlingMult * (0.35 + 0.65 * Math.min(1, speedRatio * 1.4)) * airControl;

            if (input.isSteeringLeft()) {
                this.x -= dt * steerBase;
                this.lean = Math.max(-1, this.lean - dt * 6.5);
            } else if (input.isSteeringRight()) {
                this.x += dt * steerBase;
                this.lean = Math.min(1, this.lean + dt * 6.5);
            } else {
                if (this.lean > 0.05) this.lean = Math.max(0, this.lean - dt * 6.0);
                else if (this.lean < -0.05) this.lean = Math.min(0, this.lean + dt * 6.0);
                else this.lean = 0;
            }

            // Combat triggers (auto-aim toward nearest adjacent rival, or lean/last side)
            if (this.state === PlayerState.Cruising && this.attackCooldown <= 0 && !this.isAirborne) {
                const chooseSide = (): -1 | 1 => {
                    if (nearestRivalSide !== 0) return nearestRivalSide;
                    if (input.isSteeringLeft()) return -1;
                    if (input.isSteeringRight()) return 1;
                    return this.attackSide;
                };

                if (input.isPunchPressed()) {
                    this.state = PlayerState.Punching;
                    this.stateTimer = 0.28;
                    this.attackSide = chooseSide();
                    this.attackHitRegistered = false;
                    startedAttack = 'punch';
                } else if (input.isKickPressed()) {
                    this.state = PlayerState.Kicking;
                    this.stateTimer = 0.32;
                    this.attackSide = chooseSide();
                    this.attackHitRegistered = false;
                    startedAttack = 'kick';
                }
            }

            // Acceleration / Braking with bike torque + Nitro thrust
            if (this.nitroTimer > 0) {
                this.speed += dt * 7600 * this.accelMult;
            } else if (input.isAccelerating()) {
                const torqueFactor = 1.25 - speedRatio * 0.58;
                this.speed += dt * 4300 * this.accelMult * torqueFactor;
            } else if (input.isBraking()) {
                this.speed -= dt * 7800 * this.handlingMult;
            } else {
                this.speed -= dt * 1550; // Engine braking & drag
            }
        } else {
            // Post-finish or countdown coast
            this.speed = Math.max(0, this.speed - dt * 2400);
            this.lean *= 0.9;
        }

        // Centrifugal pull on curves (mitigated slightly by better bike handling)
        if (!this.isAirborne && speedRatio > 0.12) {
            this.x -= dt * speedRatio * speedRatio * currentCurve * (0.64 / this.handlingMult);
        }

        // Off-road drag
        this.offRoad = Math.abs(this.x) > 1.05;
        if (this.offRoad && !this.isAirborne) {
            if (this.speed > this.maxSpeed * 0.36) {
                this.speed -= dt * 5200;
            }
        }

        // Gentle slope acceleration/drag
        if (!this.isAirborne) {
            this.speed -= currentSlope * dt * 220;
        }

        const effectiveCap = this.nitroTimer > 0 ? this.maxSpeed * 1.18 : this.maxSpeed;
        if (this.speed > effectiveCap) {
            // Gentle overspeed bleed-off after Nitro ends
            this.speed = Math.max(effectiveCap, this.speed - dt * 2800);
        }
        this.speed = Math.max(0, this.speed);
        this.x = Math.max(-1.85, Math.min(1.85, this.x));

        // Crest Jump / Airborne physics!
        const slopeDelta = this.prevSlope - currentSlope;
        if (!this.isAirborne && slopeDelta > 0.085 && speedRatio > 0.6) {
            this.isAirborne = true;
            this.vy = Math.min(880, slopeDelta * speedRatio * 2400);
            jumped = true;
        }
        this.prevSlope = currentSlope;

        if (this.isAirborne) {
            this.y += this.vy * dt;
            this.vy -= 2100 * dt;
            if (this.y <= 0) {
                this.y = 0;
                this.vy = 0;
                this.isAirborne = false;
                landed = true;
            }
        }

        // Slow stamina regen while cruising cleanly
        if (this.state === PlayerState.Cruising && this.stamina < this.maxStamina) {
            this.stamina = Math.min(this.maxStamina, this.stamina + dt * 1.6);
        }

        if (this.speedMph > this.topSpeedMph) {
            this.topSpeedMph = this.speedMph;
        }

        this.updateEngineTelemetry();
        return { landed, jumped, startedAttack, triggeredNitro };
    }

    private updateEngineTelemetry() {
        const ratio = this.speed / this.maxSpeed;
        const thresholds = [0, 0.2, 0.4, 0.6, 0.8, 1.01];
        let g = 1;
        for (let i = 1; i <= 5; i++) {
            if (ratio >= thresholds[i - 1]) g = i;
        }
        this.gear = g;
        const low = thresholds[g - 1];
        const high = thresholds[g];
        const gearProgress = Math.max(0, Math.min(1, (ratio - low) / (high - low)));
        this.rpm = ratio < 0.01 ? 0.14 : 0.28 + gearProgress * 0.72;
    }

    public triggerWipeOut(bikeDamage: number, staminaDamage: number, slideDir?: number) {
        if (this.isCrashed()) return;
        this.state = PlayerState.WipeOut;
        this.stateTimer = 1.15;
        this.y = 0;
        this.vy = 0;
        this.isAirborne = false;
        this.wipeoutSlideDir = slideDir ?? (this.x >= 0 ? 1 : -1);
        this.stamina = Math.max(0, this.stamina - staminaDamage);
        this.bikeHealth = Math.max(0, this.bikeHealth - bikeDamage);
        this.hitFlashTimer = 0.35;
    }

    public takeCombatDamage(amount: number, pushX: number): boolean {
        if (this.isCrashed() || this.invulnerableTimer > 0) return false;
        this.stamina = Math.max(0, this.stamina - amount);
        this.x = Math.max(-1.6, Math.min(1.6, this.x + pushX));
        this.hitFlashTimer = 0.25;
        if (this.stamina <= 0) {
            this.triggerWipeOut(16, 0, pushX >= 0 ? 1 : -1);
            return true;
        }
        return false;
    }
}
