import { MAX_SPEED_WORLD } from './Constants';

export class TrafficCar {
    public x: number;
    public z: number;
    public speed: number;
    public oncoming: boolean;
    public variant: number;
    public normalizedWidth: number = 0.34;

    constructor(x: number, z: number, oncoming: boolean, variant: number) {
        this.x = x;
        this.z = z;
        this.oncoming = oncoming;
        this.variant = variant;
        // Oncoming cars travel toward the player; same-lane cars cruise slower than race pace
        this.speed = oncoming ? -(3600 + Math.random() * 1400) : 3400 + Math.random() * 1800;
    }

    public update(dt: number, trackLength: number) {
        this.z += this.speed * dt;
        if (this.z >= trackLength - 1500) {
            this.z = 2200;
        } else if (this.z < 1200) {
            this.z = trackLength - 2200;
        }
    }
}

export enum PoliceState {
    Patrolling = 'Patrolling',
    Chasing = 'Chasing',
    Attacking = 'Attacking',
    WipeOut = 'WipeOut'
}

export class PoliceBike {
    public name: string;
    public x: number;
    public z: number;
    public speed: number = 4200;
    public maxSpeed: number = MAX_SPEED_WORLD * 1.04;
    public state: PoliceState = PoliceState.Patrolling;
    public lean: number = 0;
    public normalizedWidth: number = 0.17;

    public stamina: number = 115;
    public maxStamina: number = 115;
    public attackSide: -1 | 1 = 1;
    public attackHitRegistered: boolean = false;
    public hitFlashTimer: number = 0;
    public sirenActive: boolean = false;

    private stateTimer: number = 0;
    private attackCooldown: number = 0;

    constructor(name: string, x: number, z: number) {
        this.name = name;
        this.x = x;
        this.z = z;
    }

    public update(
        dt: number,
        playerZ: number,
        playerX: number,
        playerSpeed: number,
        playerCrashed: boolean,
        allowRacing: boolean
    ) {
        if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
        if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
        if (!allowRacing) return;

        if (this.state === PoliceState.WipeOut) {
            this.speed = Math.max(0, this.speed - dt * 5500);
            this.z += this.speed * dt;
            this.stateTimer -= dt;
            if (this.stateTimer <= 0 && this.speed < 200) {
                this.state = PoliceState.Patrolling;
                this.sirenActive = false;
                this.stamina = this.maxStamina;
                this.speed = 4200;
            }
            return;
        }

        if (this.state === PoliceState.Attacking) {
            this.stateTimer -= dt;
            if (this.stateTimer <= 0) {
                this.state = PoliceState.Chasing;
                this.attackCooldown = 1.1;
            }
        }

        const dist = this.z - playerZ;

        // Trigger pursuit when player blasts past or gets near patrol officer
        if (this.state === PoliceState.Patrolling) {
            if (Math.abs(dist) < 2600 && playerSpeed > MAX_SPEED_WORLD * 0.45) {
                this.state = PoliceState.Chasing;
                this.sirenActive = true;
            } else {
                this.speed = 4200;
                this.z += this.speed * dt;
                this.lean = 0;
                return;
            }
        }

        // Disengage if player manages to outrun officer cleanly
        if (Math.abs(dist) > 7000) {
            this.state = PoliceState.Patrolling;
            this.sirenActive = false;
            return;
        }

        // Pursuit speed logic
        let targetSpeed = playerSpeed;
        if (playerCrashed) {
            // Slow down toward the downed player to make the arrest!
            targetSpeed = dist < -180 ? 5500 : dist > 180 ? 0 : 1200;
        } else if (dist < -200) {
            targetSpeed = Math.min(this.maxSpeed, playerSpeed + 2200);
        } else if (dist > 260) {
            targetSpeed = Math.max(2500, playerSpeed - 1500);
        }

        const accel = dt * 4400;
        if (this.speed < targetSpeed) this.speed = Math.min(targetSpeed, this.speed + accel);
        else this.speed = Math.max(targetSpeed, this.speed - accel);

        this.z += this.speed * dt;

        // Steer alongside player with baton ready
        const desiredX = playerCrashed
            ? playerX
            : Math.max(-0.88, Math.min(0.88, playerX + (this.x < playerX ? -0.23 : 0.23)));
        const dx = desiredX - this.x;
        if (Math.abs(dx) > 0.04) {
            const dir = dx > 0 ? 1 : -1;
            this.x += dir * Math.min(Math.abs(dx), dt * 1.45);
            this.lean = dir * 0.8;
        } else {
            this.lean *= 0.85;
        }

        // Baton swing when riding beside player
        if (
            !playerCrashed &&
            Math.abs(dist) < 220 &&
            Math.abs(playerX - this.x) < 0.36 &&
            this.state === PoliceState.Chasing &&
            this.attackCooldown <= 0
        ) {
            if (Math.random() < dt * 1.85) {
                this.state = PoliceState.Attacking;
                this.attackSide = playerX >= this.x ? 1 : -1;
                this.stateTimer = 0.34;
                this.attackHitRegistered = false;
            }
        }
    }

    public takeDamage(amount: number, pushX: number): boolean {
        if (this.state === PoliceState.WipeOut) return false;
        this.stamina = Math.max(0, this.stamina - amount);
        this.x = Math.max(-1.25, Math.min(1.25, this.x + pushX));
        this.hitFlashTimer = 0.22;
        if (this.stamina <= 0) {
            this.state = PoliceState.WipeOut;
            this.stateTimer = 4.0;
            this.sirenActive = false;
            return true;
        }
        return false;
    }
}
