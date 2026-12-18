import { MAX_SPEED_WORLD, WeaponType } from './Constants';

export enum OpponentState {
    Cruising = 'Cruising',
    Punching = 'Punching',
    Kicking = 'Kicking',
    WipeOut = 'WipeOut'
}

export interface RivalProfile {
    name: string;
    colorIndex: number;
    skill: number; // 0.78..1.02 of player max speed
    aggression: number; // 0.2..0.9
    weapon: WeaponType;
}

export const RIVAL_ROSTER: RivalProfile[] = [
    { name: 'NATASHA', colorIndex: 0, skill: 0.99, aggression: 0.75, weapon: 'chain' },
    { name: 'BIFF', colorIndex: 1, skill: 0.96, aggression: 0.85, weapon: 'club' },
    { name: 'SLATER', colorIndex: 2, skill: 0.94, aggression: 0.65, weapon: 'none' },
    { name: 'VIPER', colorIndex: 3, skill: 0.92, aggression: 0.8, weapon: 'chain' },
    { name: 'ROXY', colorIndex: 4, skill: 0.9, aggression: 0.6, weapon: 'none' },
    { name: 'AXLE', colorIndex: 5, skill: 0.88, aggression: 0.7, weapon: 'club' },
    { name: 'COBRA', colorIndex: 0, skill: 0.87, aggression: 0.55, weapon: 'none' },
    { name: 'SLEDGE', colorIndex: 1, skill: 0.85, aggression: 0.75, weapon: 'club' },
    { name: 'TRIXIE', colorIndex: 3, skill: 0.84, aggression: 0.5, weapon: 'none' },
    { name: 'TORQUE', colorIndex: 4, skill: 0.82, aggression: 0.65, weapon: 'none' },
    { name: 'VANDAL', colorIndex: 2, skill: 0.8, aggression: 0.7, weapon: 'none' }
];

export class Opponent {
    public name: string;
    public x: number;
    public z: number;
    public speed: number;
    public maxSpeed: number;
    public baseSkill: number;
    public aggression: number;
    public colorIndex: number;
    public weapon: WeaponType;

    public state: OpponentState = OpponentState.Cruising;
    public lean: number = 0;
    public normalizedWidth: number = 0.16;

    public stamina: number = 100;
    public maxStamina: number = 100;
    public attackSide: -1 | 1 = 1;
    public attackHitRegistered: boolean = false;
    public hitFlashTimer: number = 0;

    private stateTimer: number = 0;
    private attackCooldown: number = 0;
    private preferredLane: number;
    private laneShiftTimer: number = 2;

    constructor(profile: RivalProfile, x: number, z: number, speedMult: number = 1.0) {
        this.name = profile.name;
        this.colorIndex = profile.colorIndex;
        this.baseSkill = profile.skill;
        this.aggression = profile.aggression;
        this.weapon = profile.weapon;
        this.x = x;
        this.z = z;
        this.maxSpeed = MAX_SPEED_WORLD * profile.skill * speedMult;
        this.speed = 0;
        this.preferredLane = x;
    }

    public isAttacking(): boolean {
        return this.state === OpponentState.Punching || this.state === OpponentState.Kicking;
    }

    public update(
        dt: number,
        playerZ: number,
        playerX: number,
        playerSpeed: number,
        allowRacing: boolean,
        avoidX: number | null
    ) {
        if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
        if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);

        if (!allowRacing) return;

        if (this.state === OpponentState.WipeOut) {
            this.speed = Math.max(0, this.speed - dt * 5500);
            this.z += this.speed * dt;
            this.stateTimer -= dt;
            if (this.stateTimer <= 0 && this.speed < 200) {
                this.state = OpponentState.Cruising;
                this.stamina = 70;
                this.speed = this.maxSpeed * 0.45;
                this.lean = 0;
            }
            return;
        }

        // Attack timer
        if (this.isAttacking()) {
            this.stateTimer -= dt;
            if (this.stateTimer <= 0) {
                this.state = OpponentState.Cruising;
                this.attackCooldown = 1.2 + Math.random() * 0.8;
            }
        }

        // Rubber-banding keeps pack competitive without feeling scripted
        const distToPlayer = this.z - playerZ;
        let targetSpeed = this.maxSpeed;
        if (distToPlayer < -3200) {
            targetSpeed = Math.min(MAX_SPEED_WORLD * 1.03, Math.max(this.maxSpeed, playerSpeed * 1.08));
        } else if (distToPlayer > 5500) {
            targetSpeed = this.maxSpeed * 0.84;
        }

        const accel = dt * 3600;
        if (this.speed < targetSpeed) this.speed = Math.min(targetSpeed, this.speed + accel);
        else this.speed = Math.max(targetSpeed, this.speed - accel * 0.8);

        this.z += this.speed * dt;

        // Steering: avoid traffic first, else duel player if close, else hold lane
        let desiredX = this.preferredLane;
        const closeToPlayer = Math.abs(distToPlayer) < 420;

        if (avoidX !== null) {
            desiredX = avoidX >= 0 ? -0.68 : 0.68;
        } else if (closeToPlayer && this.aggression > 0.45) {
            // Pull alongside player for a brawl
            const offset = this.x < playerX ? -0.22 : 0.22;
            desiredX = Math.max(-0.85, Math.min(0.85, playerX + offset));
        } else {
            this.laneShiftTimer -= dt;
            if (this.laneShiftTimer <= 0) {
                this.laneShiftTimer = 2.5 + Math.random() * 3.5;
                this.preferredLane = (Math.random() * 1.4) - 0.7;
            }
        }

        const dx = desiredX - this.x;
        const steerSpeed = dt * 1.15;
        if (Math.abs(dx) > 0.04) {
            const dir = dx > 0 ? 1 : -1;
            this.x += dir * Math.min(Math.abs(dx), steerSpeed);
            this.lean = dir * 0.75;
        } else {
            this.lean *= 0.85;
        }
        this.x = Math.max(-0.92, Math.min(0.92, this.x));

        // Melee attack check when riding shoulder-to-shoulder with player
        if (
            Math.abs(distToPlayer) < 220 &&
            Math.abs(playerX - this.x) < 0.34 &&
            this.state === OpponentState.Cruising &&
            this.attackCooldown <= 0
        ) {
            if (Math.random() < this.aggression * dt * 2.1) {
                this.attackSide = playerX >= this.x ? 1 : -1;
                this.state = Math.random() > 0.35 ? OpponentState.Punching : OpponentState.Kicking;
                this.stateTimer = 0.34;
                this.attackHitRegistered = false;
            }
        }
    }

    public takeDamage(amount: number, pushX: number): boolean {
        if (this.state === OpponentState.WipeOut) return false;
        this.stamina = Math.max(0, this.stamina - amount);
        this.x = Math.max(-1.25, Math.min(1.25, this.x + pushX));
        this.hitFlashTimer = 0.22;
        if (this.stamina <= 0) {
            this.triggerWipeOut();
            return true;
        }
        return false;
    }

    public triggerWipeOut() {
        if (this.state !== OpponentState.WipeOut) {
            this.state = OpponentState.WipeOut;
            this.stateTimer = 2.6;
            this.hitFlashTimer = 0.3;
        }
    }
}
