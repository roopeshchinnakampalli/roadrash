import { Road } from './Road';
import { Input } from './Input';
import { Renderer, RenderState, FloatingCallout, MirrorContact, ActiveCombatTarget } from './Renderer';
import { Player, PlayerState } from './Player';
import { Opponent, OpponentState, RIVAL_ROSTER } from './Opponent';
import { TrafficCar, PoliceBike, PoliceState } from './Traffic';
import { Assets, RIVAL_PALETTES } from './Assets';
import { AudioEngine } from './Audio';
import { TRACKS, TrackConfig } from './Tracks';
import { BIKE_CATALOG, CareerManager, RacePayout } from './Career';
import {
    SCREEN_WIDTH,
    SCREEN_HEIGHT,
    STEP,
    CAMERA_HEIGHT,
    PLAYER_Z,
    SEGMENT_LENGTH,
    DRAW_DISTANCE
} from './Constants';

type GameMode = RenderState['mode'];

export class Game {
    private canvas: HTMLCanvasElement;
    private road: Road;
    private input: Input;
    private renderer: Renderer;
    private player: Player;
    private audio: AudioEngine;
    private career: CareerManager;

    private opponents: Opponent[] = [];
    private traffic: TrafficCar[] = [];
    private police: PoliceBike[] = [];

    private mode: GameMode = 'TITLE';
    private selectedTrackIndex: number = 0;
    private currentTrack: TrackConfig = TRACKS[0];

    private shopSelectedIndex: number = 0;
    private shopMessage: string | null = null;
    private shopMessageTimer: number = 0;
    private resetConfirmArmed: boolean = false;
    private lastPayout: RacePayout | null = null;

    private lastTime: number = 0;
    private gdt: number = 0;
    private animTime: number = 0;

    private position: number = 0;
    private raceTime: number = 0;
    private countdownTimer: number = 0;
    private lastCountdownInt: number = 4;

    private skyOffset: number = 0;
    private hillOffset: number = 0;
    private treeOffset: number = 0;
    private cameraShake: number = 0;

    private callouts: FloatingCallout[] = [];
    private lastCombatTarget: ActiveCombatTarget | null = null;
    private targetDisplayTimer: number = 0;

    constructor() {
        this.canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
        this.canvas.width = SCREEN_WIDTH;
        this.canvas.height = SCREEN_HEIGHT;

        this.career = new CareerManager();
        this.audio = new AudioEngine();
        this.input = new Input();
        this.input.onFirstInput(() => this.audio.unlock());

        Assets.init(this.currentTrack);
        const equipped = this.career.getEquippedBike();
        Assets.setPlayerBikePalette(equipped.paletteIndex);

        this.road = new Road(this.currentTrack);
        this.renderer = new Renderer(this.canvas);
        this.player = new Player(equipped);

        this.bindCanvasClicks();
        this.setupTitleDemo();

        this.loop = this.loop.bind(this);
        requestAnimationFrame(this.loop);
    }

    private bindCanvasClicks() {
        this.canvas.addEventListener('click', (e) => {
            this.audio.unlock();
            const rect = this.canvas.getBoundingClientRect();
            const mx = ((e.clientX - rect.left) / rect.width) * SCREEN_WIDTH;
            const my = ((e.clientY - rect.top) / rect.height) * SCREEN_HEIGHT;

            if (this.mode === 'TITLE') {
                // [B] BIKE SHOP button (x=610..762, y=19..47)
                if (mx >= 610 && mx <= 762 && my >= 18 && my <= 48) {
                    this.openShop();
                    return;
                }
                // 5-Stage horizontal selector cards (y=150..234)
                if (my >= 150 && my <= 234) {
                    for (let idx = 0; idx < TRACKS.length; idx++) {
                        const cardX = 28 + idx * 150;
                        if (mx >= cardX && mx <= cardX + 142) {
                            this.selectTrack(idx);
                            return;
                        }
                    }
                }
                // Start Race button (y=496..542)
                if (mx >= 204 && mx <= 596 && my >= 494 && my <= 544) {
                    this.startRace();
                    return;
                }
            } else if (this.mode === 'SHOP') {
                // [ESC] BACK button (x=634..760, y=22..52)
                if (mx >= 634 && mx <= 760 && my >= 20 && my <= 54) {
                    this.closeShop();
                    return;
                }
                // 5 Bike catalog tabs (y=72..144)
                if (my >= 72 && my <= 144) {
                    for (let idx = 0; idx < BIKE_CATALOG.length; idx++) {
                        const cardX = 28 + idx * 150;
                        if (mx >= cardX && mx <= cardX + 142) {
                            this.shopSelectedIndex = idx;
                            this.resetConfirmArmed = false;
                            this.audio.playMenuTick();
                            return;
                        }
                    }
                }
                // Buy / Equip button (x=338..742, y=412..454)
                if (mx >= 338 && mx <= 742 && my >= 410 && my <= 456) {
                    this.handleShopAction();
                    return;
                }
            } else if (this.mode === 'FINISHED' || this.mode === 'BUSTED' || this.mode === 'WRECKED') {
                this.startRace();
            }
        });
    }

    private setShopToast(msg: string) {
        this.shopMessage = msg;
        this.shopMessageTimer = 2.6;
    }

    private openShop() {
        const equipped = this.career.getEquippedBike();
        this.shopSelectedIndex = Math.max(0, BIKE_CATALOG.findIndex((b) => b.id === equipped.id));
        this.shopMessage = null;
        this.resetConfirmArmed = false;
        this.mode = 'SHOP';
        this.audio.playMenuTick();
    }

    private closeShop() {
        this.resetConfirmArmed = false;
        this.setupTitleDemo();
        this.audio.playMenuTick();
    }

    private handleShopAction() {
        const spec = BIKE_CATALOG[this.shopSelectedIndex];
        if (!spec) return;
        const result = this.career.buyOrEquip(spec.id);
        this.setShopToast(result.message);
        if (result.ok) {
            Assets.setPlayerBikePalette(spec.paletteIndex);
            if (result.action === 'bought') this.audio.playPurchase();
            else this.audio.playMenuTick();
        } else {
            this.audio.playBusted();
        }
    }

    private selectTrack(index: number) {
        const clamped = ((index % TRACKS.length) + TRACKS.length) % TRACKS.length;
        if (clamped !== this.selectedTrackIndex) {
            this.selectedTrackIndex = clamped;
            this.currentTrack = TRACKS[clamped];
            Assets.buildTrackBackgrounds(this.currentTrack);
            this.road.loadTrack(this.currentTrack);
            this.position = 0;
            this.spawnTraffic();
            this.audio.playMenuTick();
        }
    }

    private setupTitleDemo() {
        this.mode = 'TITLE';
        this.currentTrack = TRACKS[this.selectedTrackIndex];
        Assets.buildTrackBackgrounds(this.currentTrack);
        Assets.setPlayerBikePalette(this.career.getEquippedBike().paletteIndex);
        this.road.loadTrack(this.currentTrack);
        this.position = 0;
        this.opponents = [];
        this.police = [];
        this.lastPayout = null;
        this.spawnTraffic();
    }

    private startRace() {
        this.currentTrack = TRACKS[this.selectedTrackIndex];
        const equipped = this.career.getEquippedBike();
        Assets.buildTrackBackgrounds(this.currentTrack);
        Assets.setPlayerBikePalette(equipped.paletteIndex);
        this.road.loadTrack(this.currentTrack);

        this.player.reset(equipped);
        this.position = 0;
        this.player.z = PLAYER_Z;
        this.raceTime = 0;
        this.cameraShake = 0;
        this.skyOffset = 0;
        this.hillOffset = 0;
        this.treeOffset = 0;
        this.callouts = [];
        this.lastCombatTarget = null;
        this.targetDisplayTimer = 0;
        this.lastPayout = null;

        this.spawnRivals();
        this.spawnTraffic();
        this.spawnPolice();

        this.mode = 'COUNTDOWN';
        this.countdownTimer = 3.2;
        this.lastCountdownInt = 4;
    }

    private finishRaceWithOutcome(outcome: 'FINISHED' | 'BUSTED' | 'WRECKED') {
        this.mode = outcome;
        const rank = this.computeRaceRank();
        this.lastPayout = this.career.applyRaceOutcome(
            outcome,
            this.currentTrack.id,
            this.currentTrack.firstPlacePrize,
            rank,
            this.raceTime,
            this.player.knockdowns
        );
    }

    private spawnRivals() {
        this.opponents = [];
        const count = Math.min(this.currentTrack.rivalCount, RIVAL_ROSTER.length);
        for (let i = 0; i < count; i++) {
            const profile = RIVAL_ROSTER[i];
            const row = Math.floor(i / 2);
            const laneX = i % 2 === 0 ? -0.45 : 0.45;
            const startZ = PLAYER_Z + 450 + row * 480;
            this.opponents.push(new Opponent(profile, laneX, startZ, this.currentTrack.rivalSpeedMult));
        }
    }

    private spawnTraffic() {
        this.traffic = [];
        const count = this.currentTrack.trafficCount;
        const usableLen = Math.max(8000, this.road.finishZ - 3000);
        for (let i = 0; i < count; i++) {
            const z = 3200 + (i / count) * usableLen;
            const oncoming = i % 2 === 0;
            // Oncoming cars stick to left lane (-0.64); same-way traffic uses middle/right (+0.06 or +0.64)
            const x = oncoming ? -0.64 : i % 4 === 1 ? 0.06 : 0.64;
            this.traffic.push(new TrafficCar(x, z, oncoming, i % 4));
        }
    }

    private spawnPolice() {
        this.police = [];
        const names = ["O'LEARY", 'MACK', 'HIGGINS', 'BURKE'];
        const count = this.currentTrack.policeCount;
        for (let i = 0; i < count; i++) {
            const fraction = (i + 1) / (count + 1);
            const z = this.road.finishZ * fraction;
            this.police.push(new PoliceBike(names[i % names.length], 0.72, z));
        }
    }

    private addCallout(text: string, color: string, x = SCREEN_WIDTH / 2, y = 210) {
        this.callouts.push({ text, color, x, y, timer: 1.15, maxTimer: 1.15 });
    }

    private tickAttractBackdrop(dt: number) {
        const demoSpeed = 6200;
        this.position = (this.position + demoSpeed * dt) % (this.road.finishZ - 4000);
        const seg = this.road.getSegment(this.position);
        this.skyOffset += seg.curve * dt * 14;
        this.hillOffset += seg.curve * dt * 36;
        this.treeOffset += seg.curve * dt * 76;
        this.player.x = Math.sin(this.animTime * 0.6) * 0.25;

        for (const car of this.traffic) car.update(dt, this.road.totalLength);
        this.assignEntitiesToSegments();
        this.audio.updateContinuous(dt, false, 0, 1, 0, false, 0);
    }

    private update(dt: number) {
        this.animTime += dt;

        // Global audio mute toggle
        if (this.input.wasJustPressed('m')) {
            this.audio.toggleMute();
        }

        // Handle Title Screen attract cruise
        if (this.mode === 'TITLE') {
            if (this.input.wasJustPressed('ArrowLeft') || this.input.wasJustPressed('a')) {
                this.selectTrack(this.selectedTrackIndex - 1);
            } else if (this.input.wasJustPressed('ArrowRight') || this.input.wasJustPressed('d')) {
                this.selectTrack(this.selectedTrackIndex + 1);
            } else if (this.input.wasJustPressed('b')) {
                this.openShop();
            } else if (this.input.wasJustPressed('Enter') || this.input.wasJustPressed('Space')) {
                this.startRace();
            }

            this.tickAttractBackdrop(dt);
            this.input.clearJustPressed();
            return;
        }

        // Handle Bike Shop showroom
        if (this.mode === 'SHOP') {
            if (this.shopMessageTimer > 0) {
                this.shopMessageTimer = Math.max(0, this.shopMessageTimer - dt);
                if (this.shopMessageTimer === 0) this.shopMessage = null;
            }

            if (this.input.wasJustPressed('ArrowLeft') || this.input.wasJustPressed('a')) {
                this.shopSelectedIndex = (this.shopSelectedIndex - 1 + BIKE_CATALOG.length) % BIKE_CATALOG.length;
                this.resetConfirmArmed = false;
                this.audio.playMenuTick();
            } else if (this.input.wasJustPressed('ArrowRight') || this.input.wasJustPressed('d')) {
                this.shopSelectedIndex = (this.shopSelectedIndex + 1) % BIKE_CATALOG.length;
                this.resetConfirmArmed = false;
                this.audio.playMenuTick();
            } else if (this.input.wasJustPressed('Enter') || this.input.wasJustPressed('Space')) {
                this.handleShopAction();
            } else if (this.input.wasJustPressed('Escape') || this.input.wasJustPressed('b')) {
                this.closeShop();
            } else if (this.input.wasJustPressed('0')) {
                if (!this.resetConfirmArmed) {
                    this.resetConfirmArmed = true;
                    this.setShopToast('PRESS 0 AGAIN TO RESET CAREER SAVE');
                    this.audio.playMenuTick();
                } else {
                    this.career.resetCareer();
                    Assets.setPlayerBikePalette(this.career.getEquippedBike().paletteIndex);
                    this.shopSelectedIndex = 0;
                    this.resetConfirmArmed = false;
                    this.setShopToast('CAREER RESET TO $500');
                    this.audio.playMenuTick();
                }
            }

            this.tickAttractBackdrop(dt);
            this.input.clearJustPressed();
            return;
        }

        // Pause toggle
        if (this.mode === 'RACING' && (this.input.wasJustPressed('p') || this.input.wasJustPressed('Escape'))) {
            this.mode = 'PAUSED';
            this.audio.updateContinuous(dt, false, 0, 1, 0, false, 0);
            this.input.clearJustPressed();
            return;
        }

        if (this.mode === 'PAUSED') {
            if (this.input.wasJustPressed('p') || this.input.wasJustPressed('Escape')) {
                this.mode = 'RACING';
            } else if (this.input.wasJustPressed('r')) {
                this.startRace();
            } else if (this.input.wasJustPressed('t')) {
                this.setupTitleDemo();
            }
            this.audio.updateContinuous(dt, false, 0, 1, 0, false, 0);
            this.input.clearJustPressed();
            return;
        }

        // Quick restart / shop / stage select from End screens
        if (this.mode === 'FINISHED' || this.mode === 'BUSTED' || this.mode === 'WRECKED') {
            if (this.input.wasJustPressed('Enter') || this.input.wasJustPressed('r')) {
                this.startRace();
            } else if (this.input.wasJustPressed('b')) {
                this.openShop();
            } else if (this.input.wasJustPressed('t') || this.input.wasJustPressed('Escape')) {
                this.setupTitleDemo();
            }
            // Gently coast after crossing the finish line
            if (this.mode === 'FINISHED') {
                this.player.update(dt, this.input, 0, 0, 0, false);
                this.position = Math.min(this.road.totalLength - 2200, this.position + this.player.speed * dt);
                this.player.z = this.position + PLAYER_Z;
            }
            this.updateCallouts(dt);
            this.audio.updateContinuous(dt, false, 0, 1, 0, true, 0);
            this.input.clearJustPressed();
            return;
        }

        // Quick restart during active race
        if (this.input.wasJustPressed('r')) {
            this.startRace();
            this.input.clearJustPressed();
            return;
        }

        // Countdown phase
        if (this.mode === 'COUNTDOWN') {
            this.countdownTimer -= dt;
            const currentInt = Math.ceil(this.countdownTimer);
            if (currentInt < this.lastCountdownInt && currentInt >= 1 && currentInt <= 3) {
                this.lastCountdownInt = currentInt;
                this.audio.playCountdown(false);
            }
            if (this.countdownTimer <= 0) {
                this.mode = 'RACING';
                this.audio.playCountdown(true);
                this.addCallout('GO!!', '#69F0AE', SCREEN_WIDTH / 2, 118);
            }
            this.assignEntitiesToSegments();
            this.audio.updateContinuous(dt, true, 0.32, 1, 0.1, false, 0);
            this.input.clearJustPressed();
            return;
        }

        // --- ACTIVE RACING STEP ---
        this.raceTime += dt;
        const prevPlayerZ = this.position + PLAYER_Z;
        const playerSegment = this.road.getSegment(prevPlayerZ);
        const slope = this.road.getSlopeAt(prevPlayerZ);

        // Determine nearest rival/cop side so Punch/Kick smartly targets them
        const nearestSide = this.findNearestCombatSide();

        const playerEvents = this.player.update(
            dt,
            this.input,
            playerSegment.curve,
            slope,
            nearestSide,
            true
        );

        if (playerEvents.startedAttack) {
            this.audio.playSwing();
        }
        if (playerEvents.triggeredNitro) {
            this.audio.playNitro();
            this.cameraShake = Math.max(this.cameraShake, 6);
            this.addCallout('NITRO BOOST!!', '#40C4FF', SCREEN_WIDTH / 2, 185);
        }
        if (playerEvents.jumped) {
            this.addCallout('BIG AIR!', '#80DEEA', SCREEN_WIDTH / 2, 195);
        }
        if (playerEvents.landed) {
            this.cameraShake = Math.max(this.cameraShake, 9);
            this.audio.playJumpLand();
        }

        this.position += this.player.speed * dt;
        const curPlayerZ = this.position + PLAYER_Z;
        this.player.z = curPlayerZ;

        // Smooth accumulated parallax scroll (no curve snapping!)
        const speedRatio = this.player.speed / this.player.maxSpeed;
        const parallaxDelta = playerSegment.curve * speedRatio * dt;
        this.skyOffset += parallaxDelta * 22;
        this.hillOffset += parallaxDelta * 62;
        this.treeOffset += parallaxDelta * 128;

        // Camera shake decay + off-road rumble
        this.cameraShake = Math.max(0, this.cameraShake - dt * 36);
        if (this.player.offRoad && !this.player.isAirborne && speedRatio > 0.2) {
            this.cameraShake = Math.max(this.cameraShake, 3.2 * speedRatio);
        }

        // Update Traffic
        for (const car of this.traffic) {
            car.update(dt, this.road.totalLength);
        }

        // Update Rivals
        for (const opp of this.opponents) {
            const avoidX = this.findTrafficAhead(opp.z, opp.x);
            opp.update(dt, curPlayerZ, this.player.x, this.player.speed, true, avoidX);
        }

        // Update Police
        let closestCopDist = Infinity;
        for (const cop of this.police) {
            cop.update(dt, curPlayerZ, this.player.x, this.player.speed, this.player.isCrashed(), true);
            if (cop.sirenActive) {
                closestCopDist = Math.min(closestCopDist, Math.abs(cop.z - curPlayerZ));
            }
        }

        // Assign all dynamic actors to road segments for painter's rendering
        this.assignEntitiesToSegments();

        // Combat & Collisions
        this.resolveRivalInteractions(dt);
        this.resolvePoliceInteractions(dt);
        this.resolveTrafficCollisions();
        this.resolveRoadsideCollisions(prevPlayerZ, curPlayerZ);

        // Check Bike Wrecked
        if (this.player.bikeHealth <= 0 && this.mode === 'RACING') {
            this.finishRaceWithOutcome('WRECKED');
            this.audio.playCrash();
            this.addCallout('BIKE WRECKED!', '#FF7043', SCREEN_WIDTH / 2, 190);
        }

        // Check Finish Line!
        if (curPlayerZ >= this.road.finishZ && this.mode === 'RACING') {
            this.finishRaceWithOutcome('FINISHED');
            this.audio.playFinish();
            this.addCallout('FINISH!', '#FFD54F', SCREEN_WIDTH / 2, 180);
        }

        // Decay target HUD timer
        if (this.targetDisplayTimer > 0) {
            this.targetDisplayTimer = Math.max(0, this.targetDisplayTimer - dt);
            if (this.targetDisplayTimer === 0) {
                this.lastCombatTarget = null;
            }
        }

        this.updateCallouts(dt);

        // Continuous audio (engine + siren + music)
        const sirenProximity =
            closestCopDist < 2600 ? Math.max(0, 1 - closestCopDist / 2600) : 0;
        this.audio.updateContinuous(
            dt,
            this.mode === 'RACING',
            this.player.rpm,
            this.player.gear,
            speedRatio,
            this.player.isCrashed(),
            sirenProximity
        );

        this.input.clearJustPressed();
    }

    private findNearestCombatSide(): -1 | 1 | 0 {
        let bestDist = 420;
        let side: -1 | 1 | 0 = 0;

        for (const opp of this.opponents) {
            if (opp.state === OpponentState.WipeOut) continue;
            const dz = Math.abs(opp.z - this.player.z);
            const dx = opp.x - this.player.x;
            if (dz < bestDist && Math.abs(dx) < 0.65) {
                bestDist = dz;
                side = dx >= 0 ? 1 : -1;
            }
        }
        for (const cop of this.police) {
            if (cop.state === PoliceState.WipeOut) continue;
            const dz = Math.abs(cop.z - this.player.z);
            const dx = cop.x - this.player.x;
            if (dz < bestDist && Math.abs(dx) < 0.65) {
                bestDist = dz;
                side = dx >= 0 ? 1 : -1;
            }
        }
        return side;
    }

    private findTrafficAhead(z: number, x: number): number | null {
        for (const car of this.traffic) {
            const dz = car.z - z;
            if (dz > 0 && dz < 1600 && Math.abs(car.x - x) < 0.48) {
                return car.x;
            }
        }
        return null;
    }

    private assignEntitiesToSegments() {
        this.road.clearDynamicEntities();
        const segCount = this.road.segments.length;

        for (const opp of this.opponents) {
            const idx = Math.floor(opp.z / SEGMENT_LENGTH);
            if (idx >= 0 && idx < segCount) {
                this.road.segments[idx].riders.push(opp);
            }
        }
        for (const car of this.traffic) {
            const idx = Math.floor(car.z / SEGMENT_LENGTH);
            if (idx >= 0 && idx < segCount) {
                this.road.segments[idx].cars.push(car);
            }
        }
        for (const cop of this.police) {
            const idx = Math.floor(cop.z / SEGMENT_LENGTH);
            if (idx >= 0 && idx < segCount) {
                this.road.segments[idx].police.push(cop);
            }
        }
    }

    private resolveRivalInteractions(dt: number) {
        const playerReach = this.player.weapon === 'chain' ? 0.44 : this.player.weapon === 'club' ? 0.4 : 0.34;
        const playerDmg =
            this.player.state === PlayerState.Kicking
                ? 16
                : this.player.weapon === 'chain'
                  ? 40
                  : this.player.weapon === 'club'
                    ? 32
                    : 20;

        for (const opp of this.opponents) {
            if (opp.state === OpponentState.WipeOut) continue;

            // Check if rival slams into traffic (especially after being kicked!)
            let hitTraffic = false;
            for (const car of this.traffic) {
                if (Math.abs(opp.z - car.z) < 220 && this.overlap(opp.x, opp.normalizedWidth, car.x, car.normalizedWidth)) {
                    opp.triggerWipeOut();
                    hitTraffic = true;
                    if (Math.abs(opp.z - this.player.z) < 1200) {
                        this.addCallout(`${opp.name} CRASHED!`, '#FFAB40', SCREEN_WIDTH / 2, 185);
                    }
                    break;
                }
            }
            if (hitTraffic) continue;

            const dz = Math.abs(opp.z - this.player.z);
            const dx = opp.x - this.player.x;
            const absDx = Math.abs(dx);

            // Show nearby rival in dashboard HUD
            if (dz < 520 && absDx < 0.75) {
                this.lastCombatTarget = {
                    name: opp.name,
                    stamina: opp.stamina,
                    maxStamina: opp.maxStamina,
                    isPolice: false
                };
                this.targetDisplayTimer = 2.5;
            }

            if (dz > 230 || this.player.isCrashed() || this.player.isAirborne) continue;

            // 1. Player Attack Hit Check (single registration per swing!)
            if (this.player.isAttacking() && !this.player.attackHitRegistered) {
                const onAttackSide = dx * this.player.attackSide >= -0.06;
                if (onAttackSide && absDx < playerReach) {
                    this.player.attackHitRegistered = true;
                    const pushDir = dx >= 0 ? 1 : -1;
                    const pushForce = this.player.state === PlayerState.Kicking ? 0.48 : 0.24;

                    // Classic Road Rash Weapon Steal!
                    const stoleWeapon =
                        opp.weapon !== 'none' &&
                        (opp.isAttacking() || opp.stamina - playerDmg <= 0);
                    const downed = opp.takeDamage(playerDmg, pushDir * pushForce);

                    if (stoleWeapon && opp.weapon !== 'none') {
                        const stolen = opp.weapon;
                        this.player.weapon = stolen;
                        opp.weapon = 'none';
                        this.audio.playWeaponSteal();
                        this.addCallout(`STOLE ${stolen.toUpperCase()}!`, '#FFD54F', SCREEN_WIDTH / 2, 180);
                    } else {
                        this.audio.playHit(this.player.weapon !== 'none' || this.player.state === PlayerState.Kicking);
                    }

                    this.cameraShake = Math.max(this.cameraShake, 8);
                    this.lastCombatTarget = {
                        name: opp.name,
                        stamina: opp.stamina,
                        maxStamina: opp.maxStamina,
                        isPolice: false
                    };
                    this.targetDisplayTimer = 3.0;

                    if (downed) {
                        this.player.knockdowns++;
                        this.addCallout(`${opp.name} WIPED OUT!`, '#69F0AE', SCREEN_WIDTH / 2, 210);
                    } else {
                        const verb =
                            this.player.state === PlayerState.Kicking
                                ? 'KICK!'
                                : this.player.weapon === 'chain'
                                  ? 'WHACK!'
                                  : this.player.weapon === 'club'
                                    ? 'SMACK!'
                                    : 'POW!';
                        this.addCallout(verb, '#FFF176', SCREEN_WIDTH / 2 + pushDir * 70, 235);
                    }
                    continue;
                }
            }

            // 2. Opponent Attack Hit Check (single registration per swing!)
            if (opp.isAttacking() && !opp.attackHitRegistered) {
                const oppReach = opp.weapon !== 'none' ? 0.36 : 0.3;
                if (absDx < oppReach) {
                    opp.attackHitRegistered = true;
                    const pushDir = this.player.x >= opp.x ? 1 : -1;
                    const dmg = opp.weapon === 'chain' ? 22 : opp.weapon === 'club' ? 18 : 13;
                    const wiped = this.player.takeCombatDamage(dmg, pushDir * 0.24);
                    this.audio.playHit(opp.weapon !== 'none');
                    this.cameraShake = Math.max(this.cameraShake, 12);
                    if (wiped) {
                        this.audio.playCrash();
                        this.addCallout(`KNOCKED OUT BY ${opp.name}!`, '#FF5252', SCREEN_WIDTH / 2, 195);
                    } else {
                        this.addCallout('OUCH!', '#FF7043', SCREEN_WIDTH / 2 - pushDir * 60, 235);
                    }
                    continue;
                }
            }

            // 3. Bike-to-bike rubbing / bump
            if (this.overlap(this.player.x, this.player.normalizedWidth, opp.x, opp.normalizedWidth)) {
                const dir = this.player.x >= opp.x ? 1 : -1;
                const push = dt * 1.4;
                this.player.x += dir * push;
                opp.x -= dir * push;
                this.player.speed *= 0.992;
                opp.speed *= 0.992;
                this.cameraShake = Math.max(this.cameraShake, 3);
            }
        }
    }

    private resolvePoliceInteractions(dt: number) {
        const playerReach = this.player.weapon === 'chain' ? 0.44 : this.player.weapon === 'club' ? 0.4 : 0.34;
        const playerDmg =
            this.player.state === PlayerState.Kicking
                ? 16
                : this.player.weapon === 'chain'
                  ? 38
                  : this.player.weapon === 'club'
                    ? 30
                    : 18;

        for (const cop of this.police) {
            if (cop.state === PoliceState.WipeOut) continue;

            const dz = Math.abs(cop.z - this.player.z);
            const dx = cop.x - this.player.x;
            const absDx = Math.abs(dx);

            if (cop.sirenActive && dz < 700) {
                this.lastCombatTarget = {
                    name: cop.name,
                    stamina: cop.stamina,
                    maxStamina: cop.maxStamina,
                    isPolice: true
                };
                this.targetDisplayTimer = 2.5;
            }

            // BUSTED check if player crashed with officer right on top of them!
            if (this.player.isCrashed() && cop.sirenActive && dz < 360 && this.mode === 'RACING') {
                this.player.state = PlayerState.Busted;
                this.finishRaceWithOutcome('BUSTED');
                this.audio.playBusted();
                this.addCallout('BUSTED!!', '#FF1744', SCREEN_WIDTH / 2, 185);
                return;
            }

            if (dz > 240 || this.player.isCrashed() || this.player.isAirborne) continue;

            // Player swings at cop
            if (this.player.isAttacking() && !this.player.attackHitRegistered) {
                if (dx * this.player.attackSide >= -0.06 && absDx < playerReach) {
                    this.player.attackHitRegistered = true;
                    const pushDir = dx >= 0 ? 1 : -1;
                    const downed = cop.takeDamage(playerDmg, pushDir * 0.35);
                    this.audio.playHit(true);
                    this.cameraShake = Math.max(this.cameraShake, 9);
                    if (downed) {
                        this.player.knockdowns++;
                        this.addCallout(`OFFICER ${cop.name} DOWN!`, '#69F0AE', SCREEN_WIDTH / 2, 195);
                    } else {
                        this.addCallout('SMACK!', '#FFD54F', SCREEN_WIDTH / 2 + pushDir * 70, 230);
                    }
                    continue;
                }
            }

            // Cop swings baton at player
            if (cop.state === PoliceState.Attacking && !cop.attackHitRegistered && absDx < 0.38) {
                cop.attackHitRegistered = true;
                const pushDir = this.player.x >= cop.x ? 1 : -1;
                const wiped = this.player.takeCombatDamage(20, pushDir * 0.28);
                this.audio.playHit(true);
                this.cameraShake = Math.max(this.cameraShake, 14);
                if (wiped) {
                    this.audio.playCrash();
                    this.addCallout('CLUBBED BY COP!', '#FF5252', SCREEN_WIDTH / 2, 195);
                } else {
                    this.addCallout('BATON HIT!', '#FF5252', SCREEN_WIDTH / 2, 230);
                }
                continue;
            }

            if (this.overlap(this.player.x, this.player.normalizedWidth, cop.x, cop.normalizedWidth)) {
                const dir = this.player.x >= cop.x ? 1 : -1;
                this.player.x += dir * dt * 1.4;
                cop.x -= dir * dt * 1.4;
                this.cameraShake = Math.max(this.cameraShake, 3);
            }
        }
    }

    private resolveTrafficCollisions() {
        if (this.player.isCrashed() || this.player.invulnerableTimer > 0) return;

        for (const car of this.traffic) {
            const dz = Math.abs(car.z - this.player.z);
            if (dz < 190 && this.player.y < 75) {
                if (this.overlap(this.player.x, this.player.normalizedWidth * 0.9, car.x, car.normalizedWidth * 0.85)) {
                    const bikeDmg = car.oncoming ? 28 : 18;
                    const stamDmg = car.oncoming ? 26 : 16;
                    this.player.triggerWipeOut(bikeDmg, stamDmg, this.player.x >= car.x ? 1 : -1);
                    this.cameraShake = 26;
                    this.audio.playCrash();
                    this.addCallout(
                        car.oncoming ? 'HEAD-ON CRASH!' : 'SMASHED TRAFFIC!',
                        '#FF5252',
                        SCREEN_WIDTH / 2,
                        190
                    );
                    return;
                }
            }
        }
    }

    private resolveRoadsideCollisions(prevZ: number, curZ: number) {
        if (this.player.isCrashed() || this.player.invulnerableTimer > 0) return;
        if (Math.abs(this.player.x) < 1.05) return; // Fast-path: on asphalt

        const startSeg = Math.floor(prevZ / SEGMENT_LENGTH);
        const endSeg = Math.floor(curZ / SEGMENT_LENGTH);
        const len = this.road.segments.length;

        for (let i = startSeg; i <= endSeg; i++) {
            const seg = this.road.segments[((i % len) + len) % len];
            for (const sprite of seg.sprites) {
                if (sprite.collidable === false) continue;
                // Jump cleanly over low bushes & rocks
                if (this.player.y > 42 && (sprite.type === 'BUSH' || sprite.type === 'ROCK')) continue;

                if (this.overlap(this.player.x, this.player.normalizedWidth * 0.85, sprite.offset, 0.22)) {
                    if (this.player.speed > 2600) {
                        this.player.triggerWipeOut(20, 18, this.player.x > 0 ? -1 : 1);
                        this.cameraShake = 24;
                        this.audio.playCrash();
                        this.addCallout('WIPEOUT!', '#FF7043', SCREEN_WIDTH / 2, 195);
                    } else {
                        this.player.speed = 0;
                        this.player.x += this.player.x > 0 ? -0.15 : 0.15;
                        this.cameraShake = 6;
                    }
                    return;
                }
            }
        }
    }

    private updateCallouts(dt: number) {
        for (let i = this.callouts.length - 1; i >= 0; i--) {
            this.callouts[i].timer -= dt;
            if (this.callouts[i].timer <= 0) {
                this.callouts.splice(i, 1);
            }
        }
    }

    private computeRaceRank(): number {
        let rank = 1;
        for (const opp of this.opponents) {
            if (opp.z > this.player.z) rank++;
        }
        return rank;
    }

    private gatherMirrorContacts(): MirrorContact[] {
        const contacts: MirrorContact[] = [];
        const pZ = this.player.z;

        for (const opp of this.opponents) {
            const behind = pZ - opp.z;
            if (behind > 80 && behind < 2600) {
                contacts.push({
                    x: opp.x - this.player.x,
                    dist: behind,
                    color: RIVAL_PALETTES[opp.colorIndex % RIVAL_PALETTES.length].jacket
                });
            }
        }
        for (const cop of this.police) {
            const behind = pZ - cop.z;
            if (behind > 80 && behind < 2600) {
                contacts.push({
                    x: cop.x - this.player.x,
                    dist: behind,
                    color: '#2979FF',
                    isPolice: true
                });
            }
        }
        for (const car of this.traffic) {
            const behind = pZ - car.z;
            if (behind > 120 && behind < 2400) {
                contacts.push({
                    x: car.x - this.player.x,
                    dist: behind,
                    color: '#CFD8DC',
                    isCar: true
                });
            }
        }
        contacts.sort((a, b) => b.dist - a.dist);
        return contacts;
    }

    private overlap(x1: number, w1: number, x2: number, w2: number): boolean {
        return x1 + w1 / 2 >= x2 - w2 / 2 && x1 - w1 / 2 <= x2 + w2 / 2;
    }

    private loop(time: number) {
        if (!this.lastTime) this.lastTime = time;
        const dt = Math.min(0.1, (time - this.lastTime) / 1000);
        this.lastTime = time;
        this.gdt += dt;

        while (this.gdt >= STEP) {
            this.gdt -= STEP;
            this.update(STEP);
        }

        const shakeX = this.cameraShake * (Math.random() * 2 - 1);
        const shakeY = this.cameraShake * (Math.random() * 2 - 1);
        const camGroundY = this.road.getElevationAt(this.position);
        const camY = CAMERA_HEIGHT + camGroundY + this.player.y * 0.45 + shakeY * 8;

        const progress = Math.max(0, Math.min(1, this.player.z / Math.max(1, this.road.finishZ)));
        const remainingMiles = Math.max(0, this.currentTrack.distanceMiles * (1 - progress));
        const policeChasing = this.police.some((c) => c.sirenActive && c.state !== PoliceState.WipeOut);

        const renderState: RenderState = {
            mode: this.mode,
            selectedTrackIndex: this.selectedTrackIndex,
            track: this.currentTrack,
            career: this.career.data,
            equippedBike: this.career.getEquippedBike(),
            shopSelectedIndex: this.shopSelectedIndex,
            shopMessage: this.shopMessage,
            payout: this.lastPayout,
            countdownValue: Math.max(0, Math.ceil(this.countdownTimer)),
            raceRank: this.computeRaceRank(),
            totalRacers: this.opponents.length + 1,
            raceTime: this.raceTime,
            distanceProgress: progress,
            distanceRemainingMiles: remainingMiles,
            skyOffset: this.skyOffset,
            hillOffset: this.hillOffset,
            treeOffset: this.treeOffset,
            cameraShakeX: shakeX,
            cameraShakeY: shakeY,
            animTime: this.animTime,
            muted: this.audio.muted,
            policeChasing,
            activeTarget: this.lastCombatTarget,
            mirrorContacts: this.gatherMirrorContacts(),
            callouts: this.callouts
        };

        this.renderer.render(this.road, this.player, camY, this.position, DRAW_DISTANCE, renderState);
        requestAnimationFrame(this.loop);
    }
}
