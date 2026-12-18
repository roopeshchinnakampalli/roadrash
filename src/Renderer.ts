import { Road, Point } from './Road';
import { Player, PlayerState } from './Player';
import { Opponent, OpponentState } from './Opponent';
import { TrafficCar, PoliceBike, PoliceState } from './Traffic';
import {
    CAMERA_DEPTH,
    DASHBOARD_HEIGHT,
    HORIZON_Y,
    ROAD_WIDTH,
    SEGMENT_LENGTH,
    VIEWPORT_HEIGHT,
    Y_SCALE,
    SegmentColor
} from './Constants';
import { Sprite, SpriteType } from './Sprite';
import { Assets, RiderSpriteSet } from './Assets';
import { TrackConfig, TRACKS } from './Tracks';
import { BIKE_CATALOG, BikeSpec, CareerSave, RacePayout } from './Career';

export interface FloatingCallout {
    text: string;
    color: string;
    x: number;
    y: number;
    timer: number;
    maxTimer: number;
}

export interface MirrorContact {
    x: number; // relative to player (-1..1)
    dist: number; // positive distance behind player (0..2600)
    color: string;
    isPolice?: boolean;
    isCar?: boolean;
}

export interface ActiveCombatTarget {
    name: string;
    stamina: number;
    maxStamina: number;
    isPolice: boolean;
}

export interface RenderState {
    mode: 'TITLE' | 'SHOP' | 'COUNTDOWN' | 'RACING' | 'PAUSED' | 'FINISHED' | 'BUSTED' | 'WRECKED';
    selectedTrackIndex: number;
    track: TrackConfig;
    career: CareerSave;
    equippedBike: BikeSpec;
    shopSelectedIndex: number;
    shopMessage: string | null;
    payout: RacePayout | null;
    countdownValue: number; // 3, 2, 1, 0 (GO)
    raceRank: number;
    totalRacers: number;
    raceTime: number;
    distanceProgress: number; // 0..1
    distanceRemainingMiles: number;
    skyOffset: number;
    hillOffset: number;
    treeOffset: number;
    cameraShakeX: number;
    cameraShakeY: number;
    animTime: number;
    muted: boolean;
    policeChasing: boolean;
    activeTarget: ActiveCombatTarget | null;
    mirrorContacts: MirrorContact[];
    callouts: FloatingCallout[];
}

export class Renderer {
    private ctx: CanvasRenderingContext2D;
    private width: number;
    private height: number;
    private roadPatternLight: CanvasPattern | null = null;
    private roadPatternDark: CanvasPattern | null = null;
    private patternTrackId: string = '';

    constructor(canvas: HTMLCanvasElement) {
        this.ctx = canvas.getContext('2d')!;
        this.ctx.imageSmoothingEnabled = false;
        this.width = canvas.width;
        this.height = canvas.height;
    }

    private ensurePatterns(trackId: string) {
        if (this.patternTrackId !== trackId) {
            this.roadPatternLight = Assets.roadPatternLight
                ? this.ctx.createPattern(Assets.roadPatternLight, 'repeat')
                : null;
            this.roadPatternDark = Assets.roadPatternDark
                ? this.ctx.createPattern(Assets.roadPatternDark, 'repeat')
                : null;
            this.patternTrackId = trackId;
        }
    }

    public project(
        p: Point,
        cameraX: number,
        cameraY: number,
        cameraZ: number,
        horizonY: number
    ) {
        p.camera.x = p.world.x - cameraX;
        p.camera.y = p.world.y - cameraY;
        p.camera.z = p.world.z - cameraZ;

        if (p.camera.z <= 1) {
            p.screen.scale = 0;
        } else {
            p.screen.scale = CAMERA_DEPTH / p.camera.z;
        }

        p.screen.x = Math.round(this.width / 2 + p.screen.scale * p.camera.x * (this.width / 2));
        p.screen.y = Math.round(horizonY - p.screen.scale * p.camera.y * Y_SCALE);
        p.screen.w = Math.round(p.screen.scale * ROAD_WIDTH * (this.width / 2));
    }

    public render(
        road: Road,
        player: Player,
        cameraY: number,
        cameraZ: number,
        drawDistance: number,
        state: RenderState
    ) {
        this.ensurePatterns(state.track.id);

        const ctx = this.ctx;
        ctx.save();
        ctx.imageSmoothingEnabled = false;

        // Clip road world cleanly above the classic bottom dashboard
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, this.width, VIEWPORT_HEIGHT);
        ctx.clip();

        // Slight horizon shift with hill slope & camera shake
        const slope = road.getSlopeAt(cameraZ);
        const dynamicHorizonY = Math.round(
            HORIZON_Y + Math.max(-42, Math.min(42, slope * 58)) + state.cameraShakeY * 0.45
        );

        // 1. Parallax Sky, Distant Mountains/Ocean, and Midground Hills
        this.drawParallax(state, dynamicHorizonY);

        // 2. Pseudo-3D Road Segments (Front to Back)
        const baseSegment = road.getSegment(cameraZ);
        const baseIndex = baseSegment.index;
        const basePercent = ((cameraZ % SEGMENT_LENGTH) + SEGMENT_LENGTH) % SEGMENT_LENGTH / SEGMENT_LENGTH;
        const trackLength = road.totalLength;
        const cameraX = player.x * ROAD_WIDTH + state.cameraShakeX * 22;

        let clipBottom = VIEWPORT_HEIGHT;
        let dx = -(baseSegment.curve * basePercent);
        let x = 0;

        for (let n = 0; n < drawDistance; n++) {
            const segIdx = (baseIndex + n) % road.segments.length;
            const segment = road.segments[segIdx];
            const looped = segment.index < baseIndex;
            const loopOffset = looped ? trackLength : 0;

            const p1x = x;
            dx += segment.curve;
            x += dx;
            const p2x = x;

            const tempP1: Point = {
                world: { x: p1x, y: segment.p1.world.y, z: segment.p1.world.z + loopOffset },
                camera: { x: 0, y: 0, z: 0 },
                screen: { x: 0, y: 0, w: 0, scale: 0 }
            };
            const tempP2: Point = {
                world: { x: p2x, y: segment.p2.world.y, z: segment.p2.world.z + loopOffset },
                camera: { x: 0, y: 0, z: 0 },
                screen: { x: 0, y: 0, w: 0, scale: 0 }
            };

            this.project(tempP1, cameraX, cameraY, cameraZ, dynamicHorizonY);
            this.project(tempP2, cameraX, cameraY, cameraZ, dynamicHorizonY);

            segment.p1.screen = { ...tempP1.screen };
            segment.p2.screen = { ...tempP2.screen };
            segment.clip = clipBottom;

            if (
                tempP1.camera.z <= CAMERA_DEPTH ||
                tempP2.screen.y >= clipBottom ||
                tempP2.screen.y >= tempP1.screen.y
            ) {
                continue;
            }

            const fogRatio = Math.max(0, Math.min(1, (n - drawDistance * 0.55) / (drawDistance * 0.45)));
            this.drawRoadSegment(
                road.lanes,
                tempP1.screen.x,
                tempP1.screen.y,
                tempP1.screen.w,
                tempP2.screen.x,
                tempP2.screen.y,
                tempP2.screen.w,
                segment.color,
                fogRatio,
                state.track.palette.fogColor
            );

            clipBottom = tempP2.screen.y;
        }

        // 3. Sprites, Traffic Cars, Rivals, and Police Back-to-Front (including n = 0!)
        for (let n = drawDistance - 1; n >= 0; n--) {
            const segment = road.segments[(baseIndex + n) % road.segments.length];
            const roadHalfW = segment.p1.screen.w;
            if (roadHalfW <= 0) continue;

            const baseY = segment.p1.screen.y;
            const clipY = segment.clip;

            // Roadside props & banners
            for (const sprite of segment.sprites) {
                if (sprite.type === SpriteType.START_BANNER || sprite.type === SpriteType.FINISH_BANNER) {
                    this.drawGantry(sprite, segment.p1.screen.x, baseY, roadHalfW, clipY);
                } else {
                    const spriteX = segment.p1.screen.x + sprite.offset * roadHalfW;
                    this.drawRoadsideSprite(sprite, roadHalfW, spriteX, baseY, clipY);
                }
            }

            // Traffic cars
            for (const car of segment.cars) {
                const carX = segment.p1.screen.x + car.x * roadHalfW;
                this.drawTrafficCar(car, roadHalfW, carX, baseY, clipY);
            }

            // Rival riders
            for (const rider of segment.riders) {
                const riderX = segment.p1.screen.x + rider.x * roadHalfW;
                this.drawOpponent(rider, roadHalfW, riderX, baseY, clipY, state.animTime);
            }

            // Police bikes
            for (const cop of segment.police) {
                const copX = segment.p1.screen.x + cop.x * roadHalfW;
                this.drawPolice(cop, roadHalfW, copX, baseY, clipY, state.animTime);
            }
        }

        const isMenuMode = state.mode === 'TITLE' || state.mode === 'SHOP';

        // 4. Player Superbike (or Wipeout / Run-Back Recovery!)
        if (!isMenuMode) {
            this.drawPlayer(player, state);
            if (player.nitroTimer > 0) {
                this.drawNitroSpeedLines(state.animTime);
            }
        }

        // 5. Floating combat callouts (POW!, STOLE CHAIN!, AIRTIME!)
        this.drawCallouts(state.callouts);

        // 6. Top Race Strip (Rank, Distance, Weapon, Nitro, Time, Police Alert)
        if (!isMenuMode) {
            this.drawTopHUD(player, state);
        }

        ctx.restore(); // End viewport clip

        // 7. Classic Road Rash Bottom Dashboard (Speedo, Tach, Mirrors, Condition)
        if (!isMenuMode) {
            this.drawDashboard(player, state);
        }

        // 8. State Overlays (Title, Shop, Countdown, Pause, Results/Busted/Wrecked)
        if (state.mode === 'TITLE') {
            this.drawTitleScreen(state);
        } else if (state.mode === 'SHOP') {
            this.drawShopScreen(state);
        } else if (state.mode === 'COUNTDOWN') {
            this.drawCountdown(state.countdownValue);
        } else if (state.mode === 'PAUSED') {
            this.drawPauseOverlay();
        } else if (state.mode === 'FINISHED' || state.mode === 'BUSTED' || state.mode === 'WRECKED') {
            this.drawEndOverlay(player, state);
        }

        ctx.restore();
    }

    private drawParallax(state: RenderState, horizonY: number) {
        const ctx = this.ctx;

        // Fill ground base below horizon in case of extreme crest
        ctx.fillStyle = state.track.palette.light.grass;
        ctx.fillRect(0, horizonY - 4, this.width, VIEWPORT_HEIGHT - horizonY + 8);

        const drawSeamless = (img: HTMLCanvasElement, scrollX: number, destY: number) => {
            if (!img) return;
            const w = img.width;
            let ox = scrollX % w;
            if (ox < 0) ox += w;
            ctx.drawImage(img, -ox, destY);
            ctx.drawImage(img, w - ox, destY);
            if (w - ox < this.width) {
                ctx.drawImage(img, w * 2 - ox, destY);
            }
        };

        // Anchor sky/mountains cleanly to horizonY
        const skyTopY = Math.min(0, horizonY - 260);
        drawSeamless(Assets.backgroundSky, state.skyOffset, skyTopY);
        drawSeamless(Assets.backgroundHills, state.hillOffset, horizonY - 258);
        drawSeamless(Assets.backgroundTrees, state.treeOffset, horizonY - 262);
    }

    private drawRoadSegment(
        lanes: number,
        x1: number,
        y1: number,
        w1: number,
        x2: number,
        y2: number,
        w2: number,
        color: SegmentColor,
        fogRatio: number,
        fogColor: string
    ) {
        const ctx = this.ctx;
        const yb = y1 + 1; // +1px overlap eliminates subpixel grass seams between road slices
        const sh1 = w1 * 0.26;
        const sh2 = w2 * 0.26;
        const r1 = w1 * 0.1;
        const r2 = w2 * 0.1;
        const l1 = Math.max(1, w1 / 38);
        const l2 = Math.max(1, w2 / 38);

        // Terrain strip across viewport
        ctx.fillStyle = color.grass;
        ctx.fillRect(0, y2, this.width, Math.ceil(yb - y2));

        // Dirt/gravel outer shoulders
        this.drawPolygon(x1 - w1 - sh1, yb, x1 - w1, yb, x2 - w2, y2, x2 - w2 - sh2, y2, color.shoulder);
        this.drawPolygon(x1 + w1, yb, x1 + w1 + sh1, yb, x2 + w2 + sh2, y2, x2 + w2, y2, color.shoulder);

        // Rumble / curbing strips
        this.drawPolygon(x1 - w1 - r1, yb, x1 - w1, yb, x2 - w2, y2, x2 - w2 - r2, y2, color.rumble);
        this.drawPolygon(x1 + w1, yb, x1 + w1 + r1, yb, x2 + w2 + r2, y2, x2 + w2, y2, color.rumble);

        // Asphalt surface
        if (color.checkered) {
            const cols = 10;
            for (let c = 0; c < cols; c++) {
                const tA = -1 + (c / cols) * 2;
                const tB = -1 + ((c + 1) / cols) * 2;
                const sqColor = c % 2 === 0 ? '#FFFFFF' : '#151515';
                this.drawPolygon(
                    x1 + w1 * tA, yb,
                    x1 + w1 * tB, yb,
                    x2 + w2 * tB, y2,
                    x2 + w2 * tA, y2,
                    sqColor
                );
            }
        } else {
            ctx.fillStyle =
                color.lane && this.roadPatternLight
                    ? this.roadPatternLight
                    : !color.lane && this.roadPatternDark
                      ? this.roadPatternDark
                      : color.road;
            ctx.beginPath();
            ctx.moveTo(x1 - w1, yb);
            ctx.lineTo(x1 + w1, yb);
            ctx.lineTo(x2 + w2, y2);
            ctx.lineTo(x2 - w2, y2);
            ctx.closePath();
            ctx.fill();

            // Crisp white road edge lines
            this.drawPolygon(x1 - w1, yb, x1 - w1 + l1 * 1.1, yb, x2 - w2 + l2 * 1.1, y2, x2 - w2, y2, '#DCDCDC');
            this.drawPolygon(x1 + w1 - l1 * 1.1, yb, x1 + w1, yb, x2 + w2, y2, x2 + w2 - l2 * 1.1, y2, '#DCDCDC');

            // Double yellow divider between oncoming left lane and same-direction lanes
            if (color.centerLine) {
                const divX1 = x1 - w1 / 3;
                const divX2 = x2 - w2 / 3;
                this.drawPolygon(
                    divX1 - l1 * 1.2, yb, divX1 - l1 * 0.2, yb,
                    divX2 - l2 * 0.2, y2, divX2 - l2 * 1.2, y2,
                    color.centerLine
                );
                this.drawPolygon(
                    divX1 + l1 * 0.2, yb, divX1 + l1 * 1.2, yb,
                    divX2 + l2 * 1.2, y2, divX2 + l2 * 0.2, y2,
                    color.centerLine
                );
            }

            // Dashed white lane divider between middle & right lane
            if (color.lane && lanes >= 3) {
                const laneX1 = x1 + w1 / 3;
                const laneX2 = x2 + w2 / 3;
                this.drawPolygon(
                    laneX1 - l1 * 0.5, yb, laneX1 + l1 * 0.5, yb,
                    laneX2 + l2 * 0.5, y2, laneX2 - l2 * 0.5, y2,
                    color.lane
                );
            }
        }

        // Subtle atmospheric horizon fog on very distant segments
        if (fogRatio > 0.08) {
            ctx.save();
            ctx.globalAlpha = fogRatio * 0.52;
            ctx.fillStyle = fogColor;
            ctx.fillRect(0, y2, this.width, Math.ceil(yb - y2));
            ctx.restore();
        }
    }

    private drawGantry(sprite: Sprite, centerX: number, baseY: number, roadHalfW: number, clipY: number) {
        const asset = sprite.type === SpriteType.START_BANNER ? Assets.startBanner : Assets.finishBanner;
        const w = roadHalfW * 2.35;
        const h = w * (asset.height / asset.width);
        if (w < 12 || baseY < 0 || baseY - h > VIEWPORT_HEIGHT) return;

        this.ctx.save();
        this.ctx.beginPath();
        this.ctx.rect(0, 0, this.width, clipY);
        this.ctx.clip();
        this.ctx.drawImage(asset, centerX - w / 2, baseY - h, w, h);
        this.ctx.restore();
    }

    private drawRoadsideSprite(sprite: Sprite, roadHalfW: number, destX: number, destY: number, clipY: number) {
        let asset: HTMLCanvasElement;
        let widthRatio = 0.8;

        switch (sprite.type) {
            case SpriteType.TREE:
                asset = Assets.tree;
                widthRatio = 0.88;
                break;
            case SpriteType.PALM:
                asset = Assets.palm;
                widthRatio = 1.02;
                break;
            case SpriteType.REDWOOD:
                asset = Assets.redwood;
                widthRatio = 1.15;
                break;
            case SpriteType.CYPRESS:
                asset = Assets.cypress;
                widthRatio = 0.68;
                break;
            case SpriteType.CACTUS:
                asset = Assets.cactus;
                widthRatio = 0.72;
                break;
            case SpriteType.POLE:
                asset = Assets.pole;
                widthRatio = 0.34;
                break;
            case SpriteType.SIGN:
                asset = Assets.sign;
                widthRatio = 0.34;
                break;
            case SpriteType.SIGN_LEFT:
                asset = Assets.signLeft;
                widthRatio = 0.36;
                break;
            case SpriteType.SIGN_RIGHT:
                asset = Assets.signRight;
                widthRatio = 0.36;
                break;
            case SpriteType.BUSH:
                asset = Assets.bush;
                widthRatio = 0.42;
                break;
            case SpriteType.ROCK:
                asset = Assets.rock;
                widthRatio = 0.44;
                break;
            case SpriteType.BILLBOARD:
                asset = Assets.billboards[(sprite.variant || 0) % Assets.billboards.length];
                widthRatio = 1.05;
                break;
            default:
                return;
        }

        const w = roadHalfW * widthRatio;
        const h = w * (asset.height / asset.width);
        if (w < 3 || destY < 0 || destY - h > VIEWPORT_HEIGHT || destX + w < 0 || destX - w > this.width) return;

        this.ctx.save();
        this.ctx.beginPath();
        this.ctx.rect(0, 0, this.width, clipY);
        this.ctx.clip();
        this.ctx.drawImage(asset, destX - w / 2, destY - h, w, h);
        this.ctx.restore();
    }

    private drawTrafficCar(car: TrafficCar, roadHalfW: number, destX: number, destY: number, clipY: number) {
        const list = car.oncoming ? Assets.carsFront : Assets.carsRear;
        const asset = list[car.variant % list.length];
        const w = roadHalfW * 0.62;
        const h = w * (asset.height / asset.width);
        if (w < 4 || destY < 0 || destY - h > VIEWPORT_HEIGHT) return;

        this.ctx.save();
        this.ctx.beginPath();
        this.ctx.rect(0, 0, this.width, clipY);
        this.ctx.clip();
        this.ctx.drawImage(asset, destX - w / 2, destY - h, w, h);
        this.ctx.restore();
    }

    private selectRiderSprite(
        set: RiderSpriteSet,
        state: 'idle' | 'punch' | 'kick' | 'wipeout',
        lean: number,
        attackSide: -1 | 1,
        weapon: 'none' | 'club' | 'chain',
        animTime: number
    ): HTMLCanvasElement {
        if (state === 'wipeout') {
            return set.wipeout[Math.floor(animTime * 8) % 2];
        }
        if (state === 'punch') {
            if (weapon === 'club') return attackSide < 0 ? set.clubLeft : set.clubRight;
            if (weapon === 'chain') return attackSide < 0 ? set.chainLeft : set.chainRight;
            return attackSide < 0 ? set.punchLeft : set.punchRight;
        }
        if (state === 'kick') {
            return attackSide < 0 ? set.kickLeft : set.kickRight;
        }
        if (lean < -0.25) return set.left;
        if (lean > 0.25) return set.right;
        return set.idle[Math.floor(animTime * 14) % 2];
    }

    private drawOpponent(
        rider: Opponent,
        roadHalfW: number,
        destX: number,
        destY: number,
        clipY: number,
        animTime: number
    ) {
        const set = Assets.rivals[rider.colorIndex % Assets.rivals.length];
        const st =
            rider.state === OpponentState.WipeOut
                ? 'wipeout'
                : rider.state === OpponentState.Punching
                  ? 'punch'
                  : rider.state === OpponentState.Kicking
                    ? 'kick'
                    : 'idle';
        const asset = this.selectRiderSprite(set, st, rider.lean, rider.attackSide, rider.weapon, animTime);
        const w = roadHalfW * 0.36;
        const h = w * (asset.height / asset.width);
        if (w < 4 || destY < 0 || destY - h > VIEWPORT_HEIGHT) return;

        this.ctx.save();
        this.ctx.beginPath();
        this.ctx.rect(0, 0, this.width, clipY);
        this.ctx.clip();
        if (rider.hitFlashTimer > 0 && Math.floor(animTime * 30) % 2 === 0) {
            this.ctx.filter = 'brightness(2.2)';
        }
        this.ctx.drawImage(asset, destX - w / 2, destY - h, w, h);
        this.ctx.filter = 'none';

        // Crisp floating rival nameplate + mini stamina bar snugly above helmet
        if (w > 46 && rider.state !== OpponentState.WipeOut) {
            const barW = Math.min(72, Math.max(42, w * 0.52));
            const barX = destX - barW / 2;
            const barY = destY - h * 0.84 - 6;
            this.ctx.fillStyle = 'rgba(0,0,0,0.74)';
            this.ctx.fillRect(barX - 2, barY - 12, barW + 4, 18);
            this.ctx.fillStyle = '#FFFFFF';
            this.ctx.font = 'bold 9px monospace';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(rider.name, destX, barY - 4);
            this.ctx.fillStyle = '#333';
            this.ctx.fillRect(barX, barY, barW, 4);
            const pct = Math.max(0, rider.stamina / rider.maxStamina);
            this.ctx.fillStyle = pct > 0.5 ? '#4CAF50' : pct > 0.25 ? '#FFC107' : '#F44336';
            this.ctx.fillRect(barX, barY, barW * pct, 4);
        }

        this.ctx.restore();
    }

    private drawPolice(
        cop: PoliceBike,
        roadHalfW: number,
        destX: number,
        destY: number,
        clipY: number,
        animTime: number
    ) {
        const sirenFrame = cop.sirenActive ? Math.floor(animTime * 10) % 2 : 0;
        const set = Assets.police[sirenFrame];
        const st =
            cop.state === PoliceState.WipeOut
                ? 'wipeout'
                : cop.state === PoliceState.Attacking
                  ? 'punch'
                  : 'idle';
        const asset = this.selectRiderSprite(set, st, cop.lean, cop.attackSide, 'club', animTime);
        const w = roadHalfW * 0.38;
        const h = w * (asset.height / asset.width);
        if (w < 4 || destY < 0 || destY - h > VIEWPORT_HEIGHT) return;

        this.ctx.save();
        this.ctx.beginPath();
        this.ctx.rect(0, 0, this.width, clipY);
        this.ctx.clip();
        if (cop.hitFlashTimer > 0 && Math.floor(animTime * 30) % 2 === 0) {
            this.ctx.filter = 'brightness(2.2)';
        }
        this.ctx.drawImage(asset, destX - w / 2, destY - h, w, h);
        this.ctx.filter = 'none';

        if (w > 44 && cop.state !== PoliceState.WipeOut) {
            this.ctx.fillStyle = sirenFrame === 0 ? '#FF1744' : '#2979FF';
            this.ctx.font = 'bold 10px monospace';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('★ COP ★', destX, destY - h * 0.86 - 4);
        }
        this.ctx.restore();
    }

    private drawPlayer(player: Player, state: RenderState) {
        const ctx = this.ctx;
        const centerX = this.width / 2 + state.cameraShakeX * 0.4;
        const baseY = VIEWPORT_HEIGHT - 2;
        const spriteScale = 1.48;

        // Running back to bike animation!
        if (player.state === PlayerState.RunningBack) {
            const bikeAsset = Assets.player.bikeDown;
            const bw = bikeAsset.width * spriteScale;
            const bh = bikeAsset.height * spriteScale;
            const bikeOffsetPx = (player.bikeDownX - player.x) * 260;
            ctx.drawImage(bikeAsset, centerX + bikeOffsetPx - bw / 2, baseY - bh + 6, bw, bh);

            const runAsset = Assets.player.runner[Math.floor(state.animTime * 11) % 2];
            const rw = runAsset.width * 1.25;
            const rh = runAsset.height * 1.25;
            ctx.drawImage(runAsset, centerX - rw / 2, baseY - rh + 4, rw, rh);
            return;
        }

        // Wipeout tumbling animation
        if (player.state === PlayerState.WipeOut || player.state === PlayerState.Busted) {
            const bikeAsset = Assets.player.bikeDown;
            const bw = bikeAsset.width * spriteScale;
            const bh = bikeAsset.height * spriteScale;
            ctx.drawImage(bikeAsset, centerX - bw / 2 - 42 * player.wipeoutSlideDir, baseY - bh + 8, bw, bh);

            const tumbleAsset = Assets.player.wipeout[Math.floor(state.animTime * 10) % 2];
            const tw = tumbleAsset.width * spriteScale;
            const th = tumbleAsset.height * spriteScale;
            ctx.drawImage(tumbleAsset, centerX - tw / 2 + 24 * player.wipeoutSlideDir, baseY - th + 6, tw, th);
            return;
        }

        const st =
            player.state === PlayerState.Punching
                ? 'punch'
                : player.state === PlayerState.Kicking
                  ? 'kick'
                  : 'idle';

        const asset = player.isAirborne
            ? Assets.player.airborne
            : this.selectRiderSprite(Assets.player, st, player.lean, player.attackSide, player.weapon, state.animTime);

        const speedRatio = player.speed / player.maxSpeed;
        const vibration = player.isAirborne
            ? 0
            : Math.sin(state.animTime * 38) * (player.offRoad ? 4.5 : 1.6 * speedRatio);
        const jumpLiftPx = Math.min(130, player.y * 0.28);

        const w = asset.width * spriteScale;
        const h = asset.height * spriteScale;

        // Ground shadow stays on asphalt when jumping hills!
        if (player.isAirborne) {
            const shadowScale = Math.max(0.45, 1 - jumpLiftPx / 180);
            ctx.fillStyle = 'rgba(0,0,0,0.42)';
            ctx.beginPath();
            ctx.ellipse(centerX, baseY - 12, 42 * shadowScale, 10 * shadowScale, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.save();
        if (player.invulnerableTimer > 0 && Math.floor(state.animTime * 16) % 2 === 0) {
            ctx.globalAlpha = 0.6;
        }
        if (player.hitFlashTimer > 0 && Math.floor(state.animTime * 28) % 2 === 0) {
            ctx.filter = 'brightness(2.3)';
        }
        ctx.drawImage(asset, centerX - w / 2, baseY - h + 10 + vibration - jumpLiftPx, w, h);

        // Twin Nitro exhaust flames!
        if (player.nitroTimer > 0 && !player.isCrashed()) {
            const flicker = 0.75 + Math.sin(state.animTime * 60) * 0.25;
            const flameY = baseY - 22 + vibration - jumpLiftPx;
            for (const pipeOffset of [-28, 28]) {
                ctx.fillStyle = 'rgba(41, 182, 246, 0.85)';
                ctx.beginPath();
                ctx.ellipse(centerX + pipeOffset, flameY + 8, 8 * flicker, 18 * flicker, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#FFF59D';
                ctx.beginPath();
                ctx.ellipse(centerX + pipeOffset, flameY + 4, 4 * flicker, 10 * flicker, 0, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        ctx.restore();
    }

    private drawNitroSpeedLines(animTime: number) {
        const ctx = this.ctx;
        ctx.save();
        ctx.strokeStyle = 'rgba(128, 222, 234, 0.5)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 14; i++) {
            const side = i % 2 === 0 ? -1 : 1;
            const phase = ((animTime * 4 + i * 0.37) % 1);
            const y = 70 + ((i * 33) % (VIEWPORT_HEIGHT - 120));
            const xOuter = side < 0 ? 0 : this.width;
            const len = 36 + phase * 65;
            ctx.beginPath();
            ctx.moveTo(xOuter, y);
            ctx.lineTo(xOuter - side * len, y + (y - HORIZON_Y) * 0.08);
            ctx.stroke();
        }
        ctx.restore();
    }

    private drawCallouts(callouts: FloatingCallout[]) {
        const ctx = this.ctx;
        for (const c of callouts) {
            const alpha = Math.min(1, c.timer / Math.max(0.1, c.maxTimer * 0.45));
            const rise = (1 - c.timer / c.maxTimer) * 34;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.font = 'bold 20px monospace';
            ctx.textAlign = 'center';
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 4;
            ctx.strokeText(c.text, c.x, c.y - rise);
            ctx.fillStyle = c.color;
            ctx.fillText(c.text, c.x, c.y - rise);
            ctx.restore();
        }
    }

    private drawTopHUD(player: Player, state: RenderState) {
        const ctx = this.ctx;

        // Top translucent arcade status strip
        ctx.fillStyle = 'rgba(10, 14, 22, 0.72)';
        ctx.fillRect(0, 0, this.width, 38);
        ctx.fillStyle = '#E53935';
        ctx.fillRect(0, 38, this.width, 2);

        // Rank badge (e.g. 1st / 12)
        const suffix =
            state.raceRank === 1 ? 'ST' : state.raceRank === 2 ? 'ND' : state.raceRank === 3 ? 'RD' : 'TH';
        ctx.fillStyle = state.raceRank <= 3 ? '#FFD54F' : '#FFFFFF';
        ctx.font = 'bold 20px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`${state.raceRank}${suffix}`, 14, 25);
        ctx.fillStyle = '#90A4AE';
        ctx.font = 'bold 13px monospace';
        ctx.fillText(`/${state.totalRacers}`, 64, 25);

        // Nitro Charges (for upgraded bikes)
        if (player.maxNitroCharges > 0) {
            ctx.fillStyle = player.nitroTimer > 0 ? '#40C4FF' : '#80DEEA';
            ctx.font = 'bold 11px monospace';
            const dots = '●'.repeat(player.nitroCharges) + '○'.repeat(player.maxNitroCharges - player.nitroCharges);
            ctx.fillText(`NOS ${dots}`, 108, 24);
        }

        // Track name & distance remaining bar
        ctx.fillStyle = '#CFD8DC';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
            `${state.track.name}  •  ${state.distanceRemainingMiles.toFixed(2)} MI TO GO`,
            this.width / 2,
            15
        );

        const barW = 240;
        const barX = this.width / 2 - barW / 2;
        ctx.fillStyle = '#263238';
        ctx.fillRect(barX, 22, barW, 8);
        ctx.fillStyle = '#FFD54F';
        ctx.fillRect(barX, 22, barW * Math.max(0, Math.min(1, state.distanceProgress)), 8);
        ctx.strokeStyle = '#90A4AE';
        ctx.lineWidth = 1;
        ctx.strokeRect(barX, 22, barW, 8);

        // Equipped Weapon & Race Timer & Mute indicator
        const weaponLabel = player.weapon === 'none' ? 'FIST' : player.weapon.toUpperCase();
        const weaponColor = player.weapon === 'none' ? '#B0BEC5' : '#FFCA28';
        ctx.textAlign = 'right';
        ctx.fillStyle = weaponColor;
        ctx.font = 'bold 13px monospace';
        ctx.fillText(`WPN:${weaponLabel}`, this.width - 122, 24);

        const mins = Math.floor(state.raceTime / 60);
        const secs = Math.floor(state.raceTime % 60);
        const tenths = Math.floor((state.raceTime * 10) % 10);
        const timeStr = `${mins}:${secs < 10 ? '0' : ''}${secs}.${tenths}`;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(timeStr, this.width - 42, 24);

        ctx.fillStyle = state.muted ? '#EF5350' : '#66BB6A';
        ctx.fillText(state.muted ? 'MUTE' : 'SFX', this.width - 10, 24);

        // Flashing Police Chase banner
        if (state.policeChasing) {
            const flash = Math.floor(state.animTime * 8) % 2 === 0;
            ctx.fillStyle = flash ? 'rgba(229,57,53,0.88)' : 'rgba(30,136,229,0.88)';
            ctx.fillRect(this.width / 2 - 118, 46, 236, 22);
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(this.width / 2 - 118, 46, 236, 22);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 13px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('★ POLICE PURSUIT! DON\'T CRASH! ★', this.width / 2, 61);
        }
    }

    /**
     * Classic DOS/Genesis Road Rash bottom cockpit dashboard:
     * - Left & Right live rearview mirrors
     * - Analog Speedometer & RPM Tachometer with Gear readout
     * - Player Stamina, Bike Health, and Active Rival Condition bars
     */
    private drawDashboard(player: Player, state: RenderState) {
        const ctx = this.ctx;
        const y0 = VIEWPORT_HEIGHT;

        // Metallic dark console panel
        const panelGrad = ctx.createLinearGradient(0, y0, 0, this.height);
        panelGrad.addColorStop(0, '#2B303A');
        panelGrad.addColorStop(0.15, '#1A1E26');
        panelGrad.addColorStop(1, '#0E1117');
        ctx.fillStyle = panelGrad;
        ctx.fillRect(0, y0, this.width, DASHBOARD_HEIGHT);

        // Top chrome trim bar
        ctx.fillStyle = '#78909C';
        ctx.fillRect(0, y0, this.width, 3);
        ctx.fillStyle = '#37474F';
        ctx.fillRect(0, y0 + 3, this.width, 2);

        // Left & Right Working Rearview Mirrors!
        this.drawRearviewMirror(14, y0 + 12, 134, 78, -1, state);
        this.drawRearviewMirror(this.width - 148, y0 + 12, 134, 78, 1, state);

        // Analog Speedometer (left-center)
        this.drawDial(
            218,
            y0 + 54,
            40,
            player.speed / player.maxSpeed,
            `${player.speedMph}`,
            'MPH',
            '#FFCA28',
            false
        );

        // Analog RPM Tachometer (right-center)
        this.drawDial(
            this.width - 218,
            y0 + 54,
            40,
            player.rpm,
            `G${player.gear}`,
            'RPM',
            '#FF5252',
            true
        );

        // Center Condition & Active Rival Panel
        const cx = 278;
        const cw = this.width - 556; // 244px wide
        ctx.fillStyle = '#10141B';
        ctx.fillRect(cx, y0 + 10, cw, 84);
        ctx.strokeStyle = '#455A64';
        ctx.lineWidth = 2;
        ctx.strokeRect(cx, y0 + 10, cw, 84);

        // Player Stamina
        this.drawMeter(cx + 10, y0 + 22, cw - 20, 12, player.stamina / player.maxStamina, 'RIDER', '#43A047', '#FFB300', '#E53935');
        // Bike Integrity
        this.drawMeter(cx + 10, y0 + 48, cw - 20, 12, player.bikeHealth / player.maxBikeHealth, 'BIKE', '#29B6F6', '#FFA726', '#E53935');

        // Active Rival / Police Stamina Bar
        if (state.activeTarget) {
            const t = state.activeTarget;
            this.drawMeter(
                cx + 10,
                y0 + 74,
                cw - 20,
                12,
                t.stamina / t.maxStamina,
                t.isPolice ? `COP: ${t.name}` : `RIVAL: ${t.name}`,
                t.isPolice ? '#42A5F5' : '#AB47BC',
                '#FF7043',
                '#E53935'
            );
        } else {
            ctx.fillStyle = '#607D8B';
            ctx.font = 'bold 10px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('A/Z: PUNCH  •  S/X: KICK  •  P: PAUSE', cx + cw / 2, y0 + 84);
        }
    }

    private drawRearviewMirror(
        x: number,
        y: number,
        w: number,
        h: number,
        side: -1 | 1,
        state: RenderState
    ) {
        const ctx = this.ctx;
        ctx.save();

        // Chrome bezel
        ctx.fillStyle = '#607D8B';
        ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        ctx.clip();

        // Sky & receding road inside mirror
        ctx.fillStyle = state.track.palette.skyMid;
        ctx.fillRect(x, y, w, h * 0.44);
        ctx.fillStyle = state.track.palette.dark.grass;
        ctx.fillRect(x, y + h * 0.44, w, h * 0.56);

        // Mini road trapezoid
        ctx.fillStyle = '#555A62';
        ctx.beginPath();
        ctx.moveTo(x + w * 0.44, y + h * 0.44);
        ctx.lineTo(x + w * 0.56, y + h * 0.44);
        ctx.lineTo(x + w * 0.92, y + h);
        ctx.lineTo(x + w * 0.08, y + h);
        ctx.closePath();
        ctx.fill();

        // Approaching riders, cars, and police reflected in the appropriate side mirror
        for (const contact of state.mirrorContacts) {
            if (side < 0 && contact.x > 0.35) continue;
            if (side > 0 && contact.x < -0.35) continue;

            const closeness = 1 - Math.min(1, contact.dist / 2600);
            const cy = y + h * 0.46 + closeness * (h * 0.46);
            const cx = x + w * 0.5 + contact.x * (w * 0.36) * (0.35 + closeness * 0.65);
            const sz = 4 + closeness * 11;

            ctx.fillStyle = contact.isPolice
                ? Math.floor(state.animTime * 12) % 2 === 0
                    ? '#FF1744'
                    : '#2979FF'
                : contact.color;
            if (contact.isCar) {
                ctx.fillRect(cx - sz * 0.85, cy - sz * 0.65, sz * 1.7, sz * 0.95);
            } else {
                ctx.fillRect(cx - sz * 0.45, cy - sz, sz * 0.9, sz * 1.15);
            }
        }

        // Subtle glass sheen & label
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + w * 0.42, y);
        ctx.lineTo(x + w * 0.16, y + h);
        ctx.lineTo(x, y + h);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(x + 2, y + 2, 44, 12);
        ctx.fillStyle = '#CFD8DC';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(side < 0 ? 'MIRROR L' : 'MIRROR R', x + 4, y + 11);

        ctx.restore();
    }

    private drawDial(
        cx: number,
        cy: number,
        radius: number,
        ratio: number,
        valueText: string,
        unitText: string,
        accent: string,
        hasRedline: boolean
    ) {
        const ctx = this.ctx;
        const startAng = Math.PI * 0.78;
        const sweep = Math.PI * 1.44;

        // Outer chrome ring + dark face
        ctx.fillStyle = '#546E7A';
        ctx.beginPath();
        ctx.arc(cx, cy, radius + 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0D1117';
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();

        // Scale ticks
        for (let i = 0; i <= 10; i++) {
            const ang = startAng + (i / 10) * sweep;
            const isRed = hasRedline && i >= 8;
            ctx.strokeStyle = isRed ? '#FF1744' : '#B0BEC5';
            ctx.lineWidth = i % 2 === 0 ? 2 : 1;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(ang) * (radius - 9), cy + Math.sin(ang) * (radius - 9));
            ctx.lineTo(cx + Math.cos(ang) * (radius - 3), cy + Math.sin(ang) * (radius - 3));
            ctx.stroke();
        }

        // Needle
        const clamped = Math.max(0, Math.min(1, ratio));
        const needleAng = startAng + clamped * sweep;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(needleAng) * (radius - 9), cy + Math.sin(needleAng) * (radius - 9));
        ctx.stroke();

        // Hub cap
        ctx.fillStyle = '#ECEFF1';
        ctx.beginPath();
        ctx.arc(cx, cy, 4, 0, Math.PI * 2);
        ctx.fill();

        // Digital readout
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(valueText, cx, cy + 20);
        ctx.fillStyle = '#90A4AE';
        ctx.font = 'bold 9px monospace';
        ctx.fillText(unitText, cx, cy + 31);
    }

    private drawMeter(
        x: number,
        y: number,
        w: number,
        h: number,
        pct: number,
        label: string,
        highColor: string,
        midColor: string,
        lowColor: string
    ) {
        const ctx = this.ctx;
        const clamped = Math.max(0, Math.min(1, pct));
        ctx.fillStyle = '#B0BEC5';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(label, x, y - 2);

        ctx.fillStyle = '#263238';
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = clamped > 0.5 ? highColor : clamped > 0.25 ? midColor : lowColor;
        ctx.fillRect(x, y, w * clamped, h);
        ctx.strokeStyle = '#546E7A';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, w, h);
    }

    private drawTitleScreen(state: RenderState) {
        const ctx = this.ctx;
        ctx.fillStyle = 'rgba(8, 12, 20, 0.72)';
        ctx.fillRect(0, 0, this.width, this.height);
        ctx.save();

        // Top Career Status Header Bar
        ctx.fillStyle = 'rgba(12, 17, 26, 0.94)';
        ctx.fillRect(28, 14, this.width - 56, 38);
        ctx.strokeStyle = '#455A64';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(28, 14, this.width - 56, 38);

        const qualifiedCount = TRACKS.filter((t) => state.career.records[t.id]?.qualified).length;
        ctx.textAlign = 'left';
        ctx.font = 'bold 13px monospace';
        ctx.fillStyle = '#69F0AE';
        ctx.fillText(`CASH: $${state.career.cash.toLocaleString()}`, 42, 37);

        ctx.fillStyle = '#80DEEA';
        ctx.fillText(`BIKE: ${state.equippedBike.name}`, 185, 37);

        ctx.fillStyle = qualifiedCount === TRACKS.length ? '#FFD54F' : '#CFD8DC';
        ctx.fillText(
            qualifiedCount === TRACKS.length
                ? `★ CHAMPION (${qualifiedCount}/${TRACKS.length}) ★`
                : `QUALIFIED: ${qualifiedCount}/${TRACKS.length}`,
            416,
            37
        );

        // Clickable [B] BIKE SHOP button
        ctx.fillStyle = '#D84315';
        ctx.fillRect(610, 19, 152, 28);
        ctx.strokeStyle = '#FFD54F';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(610, 19, 152, 28);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('[B] BIKE SHOP', 686, 37);

        // Classic flaming retro logo banner
        ctx.textAlign = 'center';
        ctx.font = 'italic bold 60px monospace';
        ctx.fillStyle = '#000000';
        ctx.fillText('ROAD RASH', this.width / 2 + 4, 114);

        const titleGrad = ctx.createLinearGradient(0, 62, 0, 114);
        titleGrad.addColorStop(0, '#FFF176');
        titleGrad.addColorStop(0.5, '#FF9800');
        titleGrad.addColorStop(1, '#D32F2F');
        ctx.fillStyle = titleGrad;
        ctx.fillText('ROAD RASH', this.width / 2, 110);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.8;
        ctx.strokeText('ROAD RASH', this.width / 2, 110);

        ctx.fillStyle = '#FFD54F';
        ctx.font = 'bold 12px monospace';
        ctx.fillText('SELECT STAGE  ( ← / →  OR CLICK )', this.width / 2, 138);

        // 5-Stage Horizontal Selector Strip
        TRACKS.forEach((track, idx) => {
            const cardW = 142;
            const cardH = 84;
            const cardX = 28 + idx * 150;
            const cardY = 150;
            const selected = idx === state.selectedTrackIndex;
            const rec = state.career.records[track.id];

            ctx.fillStyle = selected ? 'rgba(34, 46, 66, 0.96)' : 'rgba(14, 18, 26, 0.88)';
            ctx.fillRect(cardX, cardY, cardW, cardH);

            // Mini biome sky + grass preview bar
            ctx.fillStyle = track.palette.skyTop;
            ctx.fillRect(cardX + 3, cardY + 3, cardW - 6, 9);
            ctx.fillStyle = track.palette.light.grass;
            ctx.fillRect(cardX + 3, cardY + 12, cardW - 6, 6);

            ctx.strokeStyle = selected ? '#FFD54F' : '#455A64';
            ctx.lineWidth = selected ? 2.5 : 1.2;
            ctx.strokeRect(cardX, cardY, cardW, cardH);

            ctx.textAlign = 'center';
            ctx.fillStyle = '#90A4AE';
            ctx.font = 'bold 10px monospace';
            ctx.fillText(`LVL ${track.level} • $${track.firstPlacePrize}`, cardX + cardW / 2, cardY + 33);

            ctx.fillStyle = selected ? '#FFD54F' : '#FFFFFF';
            ctx.font = 'bold 12px monospace';
            ctx.fillText(track.name, cardX + cardW / 2, cardY + 52);

            if (rec?.qualified) {
                ctx.fillStyle = '#69F0AE';
                ctx.font = 'bold 10px monospace';
                ctx.fillText(`★ BEST: #${rec.bestRank}`, cardX + cardW / 2, cardY + 72);
            } else {
                ctx.fillStyle = '#78909C';
                ctx.font = '10px monospace';
                ctx.fillText(`${track.distanceMiles} MI`, cardX + cardW / 2, cardY + 72);
            }
        });

        // Selected Stage Detail Card
        const selTrack = TRACKS[state.selectedTrackIndex];
        const selRec = state.career.records[selTrack.id];
        const detY = 248;
        ctx.fillStyle = 'rgba(14, 19, 29, 0.93)';
        ctx.fillRect(28, detY, this.width - 56, 108);
        ctx.strokeStyle = '#FFD54F';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(28, detY, this.width - 56, 108);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#FFD54F';
        ctx.font = 'bold 20px monospace';
        ctx.fillText(`▶ ${selTrack.name}`, 44, detY + 30);

        ctx.fillStyle = '#80CBC4';
        ctx.font = 'bold 12px monospace';
        ctx.fillText(`${selTrack.location}   •   ${selTrack.difficulty}   •   ${selTrack.distanceMiles} MI`, 44, detY + 50);

        ctx.fillStyle = '#CFD8DC';
        ctx.font = '12px monospace';
        this.wrapText(selTrack.description, 44, detY + 72, 470, 16);

        // Right-side stage stats box
        ctx.textAlign = 'right';
        ctx.fillStyle = '#69F0AE';
        ctx.font = 'bold 15px monospace';
        ctx.fillText(`1ST PRIZE: $${selTrack.firstPlacePrize.toLocaleString()}`, this.width - 44, detY + 30);
        ctx.fillStyle = '#FFAB40';
        ctx.font = 'bold 12px monospace';
        ctx.fillText(`TRAFFIC: ${selTrack.trafficCount}  •  COPS: ${selTrack.policeCount}`, this.width - 44, detY + 52);

        if (selRec) {
            const bm = Math.floor(selRec.bestTime / 60);
            const bs = Math.floor(selRec.bestTime % 60);
            const bt = Math.floor((selRec.bestTime * 10) % 10);
            ctx.fillStyle = selRec.qualified ? '#69F0AE' : '#B0BEC5';
            ctx.fillText(
                `BEST: #${selRec.bestRank}  (${bm}:${bs < 10 ? '0' : ''}${bs}.${bt})`,
                this.width - 44,
                detY + 76
            );
        } else {
            ctx.fillStyle = '#78909C';
            ctx.fillText('FINISH TOP 3 TO QUALIFY', this.width - 44, detY + 76);
        }

        // Controls & Tips Card
        const ctrlY = 368;
        ctx.fillStyle = 'rgba(12, 16, 24, 0.9)';
        ctx.fillRect(28, ctrlY, this.width - 56, 110);
        ctx.strokeStyle = '#546E7A';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(28, ctrlY, this.width - 56, 110);

        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFD54F';
        ctx.font = 'bold 12px monospace';
        ctx.fillText('CONTROLS & CAREER TIPS', this.width / 2, ctrlY + 20);

        ctx.fillStyle = '#ECEFF1';
        ctx.font = '12px monospace';
        ctx.fillText('↑ / W : Throttle    ↓ : Brake    ← / → : Steer    SHIFT / N : Nitro Boost', this.width / 2, ctrlY + 44);
        ctx.fillText('A / Z / SPACE : Punch or Weapon    S / X : Heavy Kick    B : Bike Shop', this.width / 2, ctrlY + 64);

        ctx.fillStyle = '#80DEEA';
        ctx.font = '11px monospace';
        ctx.fillText(
            'Win prize money & knockdown bonuses to buy faster superbikes — avoid getting BUSTED or WRECKED!',
            this.width / 2,
            ctrlY + 90
        );

        // Prominent Start Race Button
        const blink = Math.floor(state.animTime * 2.5) % 2 === 0;
        ctx.fillStyle = blink ? '#C62828' : '#E65100';
        ctx.fillRect(204, 496, 392, 46);
        ctx.strokeStyle = '#FFD54F';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(204, 496, 392, 46);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 22px monospace';
        ctx.fillText('PRESS ENTER TO RACE!', this.width / 2, 526);

        ctx.fillStyle = '#90A4AE';
        ctx.font = '11px monospace';
        ctx.fillText('P / ESC: Pause  •  R: Restart  •  M: Mute Audio  •  Progress Auto-Saved', this.width / 2, 574);
        ctx.restore();
    }

    private drawShopScreen(state: RenderState) {
        const ctx = this.ctx;
        ctx.fillStyle = 'rgba(8, 11, 18, 0.88)';
        ctx.fillRect(0, 0, this.width, this.height);
        ctx.save();

        // Top Shop Header Bar
        ctx.fillStyle = '#141B26';
        ctx.fillRect(28, 16, this.width - 56, 42);
        ctx.strokeStyle = '#FFD54F';
        ctx.lineWidth = 2;
        ctx.strokeRect(28, 16, this.width - 56, 42);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#FFD54F';
        ctx.font = 'bold 20px monospace';
        ctx.fillText('★ ROAD RASH BIKE SHOP ★', 44, 43);

        ctx.fillStyle = '#69F0AE';
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`CASH: $${state.career.cash.toLocaleString()}`, 480, 43);

        // Back Button
        ctx.fillStyle = '#37474F';
        ctx.fillRect(634, 22, 126, 30);
        ctx.strokeStyle = '#B0BEC5';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(634, 22, 126, 30);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 12px monospace';
        ctx.fillText('[ESC] BACK', 697, 41);

        // 5 Bike Catalog Selector Tabs
        BIKE_CATALOG.forEach((bike, idx) => {
            const cardW = 142;
            const cardH = 72;
            const cardX = 28 + idx * 150;
            const cardY = 72;
            const selected = idx === state.shopSelectedIndex;
            const owned = state.career.ownedBikeIds.includes(bike.id);
            const equipped = state.career.equippedBikeId === bike.id;

            ctx.fillStyle = selected ? '#233046' : '#121822';
            ctx.fillRect(cardX, cardY, cardW, cardH);
            ctx.strokeStyle = selected ? '#FFD54F' : equipped ? '#69F0AE' : '#455A64';
            ctx.lineWidth = selected ? 2.5 : 1.5;
            ctx.strokeRect(cardX, cardY, cardW, cardH);

            ctx.textAlign = 'center';
            ctx.fillStyle = selected ? '#FFD54F' : '#FFFFFF';
            ctx.font = 'bold 12px monospace';
            ctx.fillText(bike.name, cardX + cardW / 2, cardY + 26);

            ctx.fillStyle = '#90A4AE';
            ctx.font = '10px monospace';
            ctx.fillText(`${bike.topSpeedMph} MPH`, cardX + cardW / 2, cardY + 44);

            ctx.font = 'bold 11px monospace';
            if (equipped) {
                ctx.fillStyle = '#69F0AE';
                ctx.fillText('★ EQUIPPED', cardX + cardW / 2, cardY + 62);
            } else if (owned) {
                ctx.fillStyle = '#4FC3F7';
                ctx.fillText('OWNED', cardX + cardW / 2, cardY + 62);
            } else {
                ctx.fillStyle = state.career.cash >= bike.price ? '#FFD54F' : '#EF5350';
                ctx.fillText(`$${bike.price.toLocaleString()}`, cardX + cardW / 2, cardY + 62);
            }
        });

        // Main Showroom Panel
        const spec = BIKE_CATALOG[state.shopSelectedIndex] || BIKE_CATALOG[0];
        const owned = state.career.ownedBikeIds.includes(spec.id);
        const equipped = state.career.equippedBikeId === spec.id;
        const canAfford = state.career.cash >= spec.price;

        ctx.fillStyle = '#111722';
        ctx.fillRect(28, 158, this.width - 56, 314);
        ctx.strokeStyle = '#546E7A';
        ctx.lineWidth = 2;
        ctx.strokeRect(28, 158, this.width - 56, 314);

        // Left Showroom Spotlight Pedestal
        ctx.fillStyle = '#0B1018';
        ctx.fillRect(46, 176, 268, 276);
        ctx.strokeStyle = '#37474F';
        ctx.strokeRect(46, 176, 268, 276);

        // Glowing floor ellipse
        ctx.fillStyle = 'rgba(255, 213, 79, 0.14)';
        ctx.beginPath();
        ctx.ellipse(180, 380, 96, 24, 0, 0, Math.PI * 2);
        ctx.fill();

        const bikeSet = Assets.playerBikes[spec.paletteIndex] || Assets.player;
        const frame = bikeSet.idle[Math.floor(state.animTime * 8) % 2];
        const previewScale = 1.48;
        const pw = frame.width * previewScale;
        const ph = frame.height * previewScale;
        ctx.drawImage(frame, 180 - pw / 2, 386 - ph, pw, ph);

        ctx.textAlign = 'center';
        ctx.fillStyle = '#B0BEC5';
        ctx.font = '11px monospace';
        this.wrapText(spec.tagline, 180, 410, 236, 14);

        // Right Specs & Stat Bars
        const sx = 338;
        const sw = 404;
        ctx.textAlign = 'left';
        ctx.fillStyle = '#FFD54F';
        ctx.font = 'bold 26px monospace';
        ctx.fillText(spec.name, sx, 206);

        ctx.fillStyle = owned ? '#69F0AE' : canAfford ? '#FFD54F' : '#EF5350';
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(
            equipped ? 'EQUIPPED' : owned ? 'IN GARAGE' : `$${spec.price.toLocaleString()}`,
            sx + sw,
            204
        );

        const drawStatBar = (label: string, valueText: string, ratio: number, y: number, color: string) => {
            ctx.textAlign = 'left';
            ctx.fillStyle = '#CFD8DC';
            ctx.font = 'bold 12px monospace';
            ctx.fillText(label, sx, y);
            ctx.textAlign = 'right';
            ctx.fillStyle = '#FFFFFF';
            ctx.fillText(valueText, sx + sw, y);

            ctx.fillStyle = '#263238';
            ctx.fillRect(sx, y + 6, sw, 11);
            ctx.fillStyle = color;
            ctx.fillRect(sx, y + 6, sw * Math.max(0.05, Math.min(1, ratio)), 11);
            ctx.strokeStyle = '#546E7A';
            ctx.lineWidth = 1;
            ctx.strokeRect(sx, y + 6, sw, 11);
        };

        drawStatBar('TOP SPEED', `${spec.topSpeedMph} MPH`, (spec.topSpeedMph - 110) / 80, 238, '#FFCA28');
        drawStatBar('ACCELERATION', `${Math.round(spec.accelMult * 100)}%`, (spec.accelMult - 0.7) / 0.75, 272, '#FF7043');
        drawStatBar('HANDLING', `${Math.round(spec.handlingMult * 100)}%`, (spec.handlingMult - 0.8) / 0.48, 306, '#29B6F6');
        drawStatBar('BIKE ARMOR', `${spec.maxArmor} HP`, spec.maxArmor / 175, 340, '#66BB6A');

        ctx.textAlign = 'left';
        ctx.fillStyle = '#80DEEA';
        ctx.font = 'bold 12px monospace';
        const nosStr = spec.nitroCharges > 0 ? `${'●'.repeat(spec.nitroCharges)} (${spec.nitroCharges}x SHIFT)` : 'NONE';
        ctx.fillText(`NITRO BOOST: ${nosStr}`, sx, 378);

        ctx.fillStyle = '#90A4AE';
        ctx.font = '11px monospace';
        ctx.fillText(`REPAIR BILL: $${spec.repairCost}   •   BAIL FINE: $${spec.bailCost}`, sx, 398);

        // Action Button (BUY / EQUIP / EQUIPPED)
        const btnX = sx;
        const btnY = 412;
        const btnW = sw;
        const btnH = 42;
        let btnBg = '#37474F';
        let btnText = 'CURRENTLY EQUIPPED';
        if (equipped) {
            btnBg = '#1B5E20';
            btnText = '★ CURRENTLY EQUIPPED ★';
        } else if (owned) {
            btnBg = '#1565C0';
            btnText = 'PRESS ENTER / CLICK TO EQUIP';
        } else if (canAfford) {
            btnBg = '#E65100';
            btnText = `BUY & EQUIP FOR $${spec.price.toLocaleString()}`;
        } else {
            btnBg = '#4E1D1D';
            btnText = `NEED $${(spec.price - state.career.cash).toLocaleString()} MORE CASH`;
        }

        ctx.fillStyle = btnBg;
        ctx.fillRect(btnX, btnY, btnW, btnH);
        ctx.strokeStyle = '#FFD54F';
        ctx.lineWidth = 2;
        ctx.strokeRect(btnX, btnY, btnW, btnH);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 15px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(btnText, btnX + btnW / 2, btnY + 26);

        // Feedback Toast & Career Stats Footer
        if (state.shopMessage) {
            ctx.fillStyle = '#FFD54F';
            ctx.font = 'bold 15px monospace';
            ctx.fillText(state.shopMessage, this.width / 2, 504);
        }

        ctx.fillStyle = '#B0BEC5';
        ctx.font = '12px monospace';
        ctx.fillText(
            `CAREER STATS — WINS: ${state.career.totalWins}   •   KNOCKDOWNS: ${state.career.totalKnockdowns}   •   BIKES: ${state.career.ownedBikeIds.length}/${BIKE_CATALOG.length}`,
            this.width / 2,
            536
        );
        ctx.fillStyle = '#78909C';
        ctx.font = '11px monospace';
        ctx.fillText('← / → : Browse Bikes   •   ENTER : Buy / Equip   •   B / ESC : Stage Select   •   0 : Reset Career Save', this.width / 2, 566);

        ctx.restore();
    }

    private drawCountdown(value: number) {
        const ctx = this.ctx;
        const label = value > 0 ? `${value}` : 'GO!';
        const color = value > 0 ? '#FFD54F' : '#69F0AE';

        ctx.save();
        // Classic traffic light box positioned cleanly above the start gantry
        ctx.fillStyle = 'rgba(15, 18, 25, 0.9)';
        ctx.fillRect(this.width / 2 - 72, 56, 144, 102);
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.strokeRect(this.width / 2 - 72, 56, 144, 102);

        // 3 race lights
        for (let i = 0; i < 3; i++) {
            const lx = this.width / 2 - 40 + i * 40;
            const ly = 80;
            const lit = value === 0 || i < 4 - value;
            ctx.fillStyle = value === 0 ? '#00E676' : lit ? '#FF1744' : '#333333';
            ctx.beginPath();
            ctx.arc(lx, ly, 11, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.fillStyle = color;
        ctx.font = 'bold 46px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(label, this.width / 2, 144);
        ctx.restore();
    }

    private drawPauseOverlay() {
        const ctx = this.ctx;
        ctx.save();
        ctx.fillStyle = 'rgba(8, 12, 18, 0.72)';
        ctx.fillRect(0, 0, this.width, VIEWPORT_HEIGHT);

        ctx.fillStyle = '#FFD54F';
        ctx.font = 'bold 48px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED', this.width / 2, 200);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 16px monospace';
        ctx.fillText('P / ESC : Resume   •   R : Restart   •   T : Stage Select', this.width / 2, 255);
        ctx.restore();
    }

    private drawEndOverlay(player: Player, state: RenderState) {
        const ctx = this.ctx;
        ctx.save();
        ctx.fillStyle = 'rgba(8, 10, 16, 0.84)';
        ctx.fillRect(0, 0, this.width, VIEWPORT_HEIGHT);

        const boxX = 112;
        const boxY = 34;
        const boxW = this.width - 224;
        const boxH = 428;
        ctx.fillStyle = '#141923';
        ctx.fillRect(boxX, boxY, boxW, boxH);

        let heading = 'RACE FINISHED!';
        let sub = state.raceRank <= 3 ? '★ QUALIFIED! PODIUM FINISH! ★' : 'FINISH TOP 3 TO QUALIFY ON THIS STAGE';
        let accent = state.raceRank <= 3 ? '#FFD54F' : '#4FC3F7';

        if (state.mode === 'BUSTED') {
            heading = 'BUSTED!';
            sub = "OFFICER O'LEARY ARRESTED YOU AFTER A WIPEOUT!";
            accent = '#FF5252';
        } else if (state.mode === 'WRECKED') {
            heading = 'BIKE WRECKED!';
            sub = 'YOUR SUPERBIKE TOOK TOO MUCH DAMAGE!';
            accent = '#FF7043';
        }

        ctx.strokeStyle = accent;
        ctx.lineWidth = 3;
        ctx.strokeRect(boxX, boxY, boxW, boxH);

        ctx.textAlign = 'center';
        ctx.fillStyle = accent;
        ctx.font = 'bold 42px monospace';
        ctx.fillText(heading, this.width / 2, boxY + 52);

        ctx.fillStyle = '#ECEFF1';
        ctx.font = 'bold 13px monospace';
        ctx.fillText(sub, this.width / 2, boxY + 78);

        const mins = Math.floor(state.raceTime / 60);
        const secs = Math.floor(state.raceTime % 60);
        const tenths = Math.floor((state.raceTime * 10) % 10);
        const timeStr = `${mins}:${secs < 10 ? '0' : ''}${secs}.${tenths}`;

        const rows: Array<[string, string, string]> = [
            ['STAGE', state.track.name, '#FFFFFF'],
            ['POSITION', `${state.raceRank} / ${state.totalRacers}`, state.raceRank <= 3 ? '#FFD54F' : '#FFFFFF'],
            ['RACE TIME', timeStr, '#FFFFFF'],
            ['TOP SPEED', `${player.topSpeedMph} MPH`, '#80DEEA'],
            ['RIVAL KNOCKDOWNS', `${player.knockdowns}`, '#FFAB40']
        ];

        ctx.font = 'bold 14px monospace';
        rows.forEach(([k, v, col], i) => {
            const ry = boxY + 114 + i * 24;
            ctx.textAlign = 'left';
            ctx.fillStyle = '#90A4AE';
            ctx.fillText(k, boxX + 44, ry);
            ctx.textAlign = 'right';
            ctx.fillStyle = col;
            ctx.fillText(v, boxX + boxW - 44, ry);
        });

        // Financial Career Payout Ledger
        if (state.payout) {
            const p = state.payout;
            const ly = boxY + 244;
            ctx.fillStyle = '#0D121A';
            ctx.fillRect(boxX + 34, ly, boxW - 68, 118);
            ctx.strokeStyle = '#37474F';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(boxX + 34, ly, boxW - 68, 118);

            const ledger: Array<[string, string, string]> = [];
            if (p.racePrize > 0) ledger.push(['RACE PRIZE PURSE', `+$${p.racePrize.toLocaleString()}`, '#69F0AE']);
            if (p.knockdownBonus > 0) ledger.push(['KNOCKDOWN BONUS', `+$${p.knockdownBonus.toLocaleString()}`, '#69F0AE']);
            if (p.fineLabel) {
                ledger.push([
                    p.fineLabel,
                    p.fineAmount > 0 ? `-$${p.fineAmount.toLocaleString()}` : '$0',
                    '#FF5252'
                ]);
            }
            if (ledger.length === 0) {
                ledger.push(['RACE EARNINGS', '$0', '#B0BEC5']);
            }

            ctx.font = 'bold 13px monospace';
            ledger.forEach(([k, v, col], idx) => {
                const ry = ly + 24 + idx * 22;
                ctx.textAlign = 'left';
                ctx.fillStyle = '#CFD8DC';
                ctx.fillText(k, boxX + 50, ry);
                ctx.textAlign = 'right';
                ctx.fillStyle = col;
                ctx.fillText(v, boxX + boxW - 50, ry);
            });

            ctx.fillStyle = '#37474F';
            ctx.fillRect(boxX + 48, ly + 82, boxW - 96, 1);

            ctx.font = 'bold 15px monospace';
            ctx.textAlign = 'left';
            ctx.fillStyle = '#FFD54F';
            ctx.fillText('TOTAL CAREER CASH', boxX + 50, ly + 105);
            ctx.textAlign = 'right';
            ctx.fillStyle = '#69F0AE';
            ctx.fillText(`$${p.newCash.toLocaleString()}`, boxX + boxW - 50, ly + 105);
        }

        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFD54F';
        ctx.font = 'bold 14px monospace';
        ctx.fillText('ENTER / R : RACE AGAIN   •   B : BIKE SHOP   •   T : STAGES', this.width / 2, boxY + 402);

        ctx.restore();
    }

    private wrapText(text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
        const words = text.split(' ');
        let line = '';
        let curY = y;
        for (const word of words) {
            const test = line ? `${line} ${word}` : word;
            if (this.ctx.measureText(test).width > maxWidth && line) {
                this.ctx.fillText(line, x, curY);
                line = word;
                curY += lineHeight;
            } else {
                line = test;
            }
        }
        if (line) this.ctx.fillText(line, x, curY);
    }

    private drawPolygon(
        x1: number,
        y1: number,
        x2: number,
        y2: number,
        x3: number,
        y3: number,
        x4: number,
        y4: number,
        color: string
    ) {
        const ctx = this.ctx;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x3, y3);
        ctx.lineTo(x4, y4);
        ctx.closePath();
        ctx.fill();
    }
}
