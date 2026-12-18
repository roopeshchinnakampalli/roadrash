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
    mode: 'TITLE' | 'COUNTDOWN' | 'RACING' | 'PAUSED' | 'FINISHED' | 'BUSTED' | 'WRECKED';
    selectedTrackIndex: number;
    track: TrackConfig;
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

        // 4. Player Superbike (or Wipeout / Run-Back Recovery!)
        if (state.mode !== 'TITLE') {
            this.drawPlayer(player, state);
        }

        // 5. Floating combat callouts (POW!, STOLE CHAIN!, AIRTIME!)
        this.drawCallouts(state.callouts);

        // 6. Top Race Strip (Rank, Distance, Weapon, Time, Police Alert)
        if (state.mode !== 'TITLE') {
            this.drawTopHUD(player, state);
        }

        ctx.restore(); // End viewport clip

        // 7. Classic Road Rash Bottom Dashboard (Speedo, Tach, Mirrors, Condition)
        if (state.mode !== 'TITLE') {
            this.drawDashboard(player, state);
        }

        // 8. State Overlays (Title, Countdown, Pause, Results/Busted/Wrecked)
        if (state.mode === 'TITLE') {
            this.drawTitleScreen(state);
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

        // Classic flaming retro logo banner
        ctx.save();
        ctx.textAlign = 'center';
        ctx.font = 'italic bold 74px monospace';
        ctx.fillStyle = '#000000';
        ctx.fillText('ROAD RASH', this.width / 2 + 5, 112);

        const titleGrad = ctx.createLinearGradient(0, 48, 0, 112);
        titleGrad.addColorStop(0, '#FFF176');
        titleGrad.addColorStop(0.5, '#FF9800');
        titleGrad.addColorStop(1, '#D32F2F');
        ctx.fillStyle = titleGrad;
        ctx.fillText('ROAD RASH', this.width / 2, 108);

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.strokeText('ROAD RASH', this.width / 2, 108);

        ctx.fillStyle = '#90CAF9';
        ctx.font = 'bold 14px monospace';
        ctx.fillText('CLASSIC 2.5D BROWSER EDITION  •  MILESTONE 1', this.width / 2, 136);

        // Track selector cards
        ctx.fillStyle = '#FFD54F';
        ctx.font = 'bold 14px monospace';
        ctx.fillText('SELECT STAGE  ( ← / → )', this.width / 2, 178);

        TRACKS.forEach((track, idx) => {
            const cardW = 328;
            const cardH = 144;
            const cardX = idx === 0 ? 54 : this.width - 54 - cardW;
            const cardY = 194;
            const selected = idx === state.selectedTrackIndex;

            ctx.fillStyle = selected ? 'rgba(30, 40, 56, 0.96)' : 'rgba(16, 20, 28, 0.85)';
            ctx.fillRect(cardX, cardY, cardW, cardH);

            // Color biome preview stripe
            ctx.fillStyle = track.palette.skyTop;
            ctx.fillRect(cardX + 4, cardY + 4, cardW - 8, 10);
            ctx.fillStyle = track.palette.light.grass;
            ctx.fillRect(cardX + 4, cardY + 14, cardW - 8, 6);

            ctx.strokeStyle = selected ? '#FFD54F' : '#455A64';
            ctx.lineWidth = selected ? 3 : 1.5;
            ctx.strokeRect(cardX, cardY, cardW, cardH);

            ctx.textAlign = 'left';
            ctx.fillStyle = selected ? '#FFD54F' : '#ECEFF1';
            ctx.font = 'bold 20px monospace';
            ctx.fillText(`${selected ? '▶ ' : ''}${track.name}`, cardX + 14, cardY + 46);

            ctx.fillStyle = '#80CBC4';
            ctx.font = 'bold 11px monospace';
            ctx.fillText(`${track.location}  •  ${track.distanceMiles} MI`, cardX + 14, cardY + 66);

            ctx.fillStyle = '#FFAB40';
            ctx.fillText(track.difficulty, cardX + 14, cardY + 84);

            ctx.fillStyle = '#CFD8DC';
            ctx.font = '11px monospace';
            this.wrapText(track.description, cardX + 14, cardY + 104, cardW - 28, 15);
        });

        // Controls card
        const ctrlY = 360;
        ctx.fillStyle = 'rgba(12, 16, 24, 0.9)';
        ctx.fillRect(54, ctrlY, this.width - 108, 128);
        ctx.strokeStyle = '#546E7A';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(54, ctrlY, this.width - 108, 128);

        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFD54F';
        ctx.font = 'bold 13px monospace';
        ctx.fillText('CONTROLS & COMBAT TIPS', this.width / 2, ctrlY + 22);

        ctx.fillStyle = '#ECEFF1';
        ctx.font = '13px monospace';
        ctx.fillText('↑ / W : Throttle      ↓ : Brake      ← / → : Steer & Lean', this.width / 2, ctrlY + 46);
        ctx.fillText('A / Z / SPACE : Punch or Swing Weapon      S / X : Heavy Kick', this.width / 2, ctrlY + 68);
        ctx.fillStyle = '#80DEEA';
        ctx.font = '11px monospace';
        ctx.fillText(
            'Knock down armed rivals to STEAL their Club or Chain!',
            this.width / 2,
            ctrlY + 94
        );
        ctx.fillText(
            'Watch your mirrors for Cops — crashing near an officer gets you BUSTED.',
            this.width / 2,
            ctrlY + 112
        );

        // Flashing Start prompt
        const blink = Math.floor(state.animTime * 2.5) % 2 === 0;
        ctx.fillStyle = blink ? '#FFD54F' : '#FF7043';
        ctx.font = 'bold 24px monospace';
        ctx.fillText('PRESS ENTER OR SPACE TO RACE!', this.width / 2, 536);

        ctx.fillStyle = '#90A4AE';
        ctx.font = '12px monospace';
        ctx.fillText('P / ESC: Pause  •  R: Restart  •  M: Mute Audio', this.width / 2, 568);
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
        ctx.fillText('P / ESC : Resume   •   R : Restart   •   T : Title Screen', this.width / 2, 255);
        ctx.restore();
    }

    private drawEndOverlay(player: Player, state: RenderState) {
        const ctx = this.ctx;
        ctx.save();
        ctx.fillStyle = 'rgba(8, 10, 16, 0.82)';
        ctx.fillRect(0, 0, this.width, VIEWPORT_HEIGHT);

        const boxX = 140;
        const boxY = 74;
        const boxW = this.width - 280;
        const boxH = 342;
        ctx.fillStyle = '#141923';
        ctx.fillRect(boxX, boxY, boxW, boxH);

        let heading = 'RACE FINISHED!';
        let sub = state.raceRank <= 3 ? 'QUALIFIED! PODIUM FINISH!' : 'KEEP RIDING TO REACH TOP 3!';
        let accent = state.raceRank <= 3 ? '#FFD54F' : '#4FC3F7';

        if (state.mode === 'BUSTED') {
            heading = 'BUSTED!';
            sub = 'OFFICER O\'LEARY ARRESTED YOU AFTER A WIPEOUT!';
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
        ctx.font = 'bold 46px monospace';
        ctx.fillText(heading, this.width / 2, boxY + 62);

        ctx.fillStyle = '#ECEFF1';
        ctx.font = 'bold 14px monospace';
        ctx.fillText(sub, this.width / 2, boxY + 94);

        const mins = Math.floor(state.raceTime / 60);
        const secs = Math.floor(state.raceTime % 60);
        const tenths = Math.floor((state.raceTime * 10) % 10);
        const timeStr = `${mins}:${secs < 10 ? '0' : ''}${secs}.${tenths}`;

        const rows = [
            ['TRACK', state.track.name],
            ['POSITION', `${state.raceRank} / ${state.totalRacers}`],
            ['RACE TIME', timeStr],
            ['TOP SPEED', `${player.topSpeedMph} MPH`],
            ['RIVAL KNOCKDOWNS', `${player.knockdowns}`]
        ];

        ctx.font = 'bold 16px monospace';
        rows.forEach(([k, v], i) => {
            const ry = boxY + 142 + i * 28;
            ctx.textAlign = 'left';
            ctx.fillStyle = '#90A4AE';
            ctx.fillText(k, boxX + 54, ry);
            ctx.textAlign = 'right';
            ctx.fillStyle = '#FFFFFF';
            ctx.fillText(v, boxX + boxW - 54, ry);
        });

        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFD54F';
        ctx.font = 'bold 16px monospace';
        ctx.fillText('ENTER / R : RACE AGAIN     •     T : CHANGE TRACK', this.width / 2, boxY + 312);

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
