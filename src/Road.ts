import { SEGMENT_LENGTH, ROAD_WIDTH, RUMBLE_LENGTH, SegmentColor } from './Constants';
import { Sprite, SpriteType } from './Sprite';
import { Opponent } from './Opponent';
import { TrafficCar, PoliceBike } from './Traffic';
import { TrackConfig } from './Tracks';

export interface Point {
    world: { x: number; y: number; z: number };
    screen: { x: number; y: number; w: number; scale: number };
    camera: { x: number; y: number; z: number };
}

export interface Segment {
    index: number;
    p1: Point;
    p2: Point;
    color: SegmentColor;
    curve: number;
    clip: number;
    sprites: Sprite[];
    riders: Opponent[];
    cars: TrafficCar[];
    police: PoliceBike[];
}

export class Road {
    public segments: Segment[] = [];
    public segmentLength: number = SEGMENT_LENGTH;
    public rumbleLength: number = RUMBLE_LENGTH;
    public roadWidth: number = ROAD_WIDTH;
    public lanes: number = 3;
    public finishSegmentIndex: number = 0;
    public finishZ: number = 0;
    public totalLength: number = 0;
    public track: TrackConfig;

    constructor(track: TrackConfig) {
        this.track = track;
        this.loadTrack(track);
    }

    public loadTrack(track: TrackConfig) {
        this.track = track;
        this.lanes = track.lanes;
        this.segments = [];

        // Opening start grid straightaway
        this.addRoad(10, 14, 10, 0, 0);

        for (const sec of track.sections) {
            switch (sec.type) {
                case 'straight':
                    this.addRoad(sec.length * 0.25, sec.length * 0.5, sec.length * 0.25, 0, sec.height || 0);
                    break;
                case 'curve':
                    this.addRoad(
                        Math.round(sec.length * 0.3),
                        Math.round(sec.length * 0.4),
                        Math.round(sec.length * 0.3),
                        sec.curve || 2,
                        sec.height || 0
                    );
                    break;
                case 'hill':
                    this.addRoad(
                        Math.round(sec.length * 0.35),
                        Math.round(sec.length * 0.3),
                        Math.round(sec.length * 0.35),
                        sec.curve || 0,
                        sec.height || 40
                    );
                    this.addRoad(
                        Math.round(sec.length * 0.35),
                        Math.round(sec.length * 0.3),
                        Math.round(sec.length * 0.35),
                        0,
                        -(sec.height || 40) * 0.7
                    );
                    break;
                case 'crestJump': {
                    // Sharp climb followed by sudden drop creates authentic Road Rash airtime!
                    const h = sec.height || 55;
                    this.addRoad(Math.round(sec.length * 0.5), 6, 8, 0, h);
                    this.addRoad(6, 10, Math.round(sec.length * 0.55), 0, -h * 1.05);
                    break;
                }
                case 'scurve':
                    this.addRoad(sec.length, sec.length, sec.length, -2.5, 18);
                    this.addRoad(sec.length, sec.length, sec.length, 2.8, -18);
                    this.addRoad(sec.length, sec.length, sec.length, -2.2, 12);
                    break;
                case 'rolling': {
                    const h = sec.height || 30;
                    this.addRoad(sec.length, sec.length, sec.length, 0, h * 0.6);
                    this.addRoad(sec.length, sec.length, sec.length, 1.2, -h);
                    this.addRoad(sec.length, sec.length, sec.length, -1.2, h * 0.8);
                    this.addRoad(sec.length, sec.length, sec.length, 0, -h * 0.4);
                    break;
                }
                case 'bumps':
                    this.addRoad(10, 8, 10, 0, 12);
                    this.addRoad(10, 8, 10, 0, -14);
                    this.addRoad(10, 8, 10, 0, 16);
                    this.addRoad(10, 8, 10, 0, -14);
                    break;
            }
        }

        // Smooth descent back to elevation 0 before finish line
        const returnY = -this.getLastY() / this.segmentLength;
        this.addRoad(25, 25, 25, 0, returnY);

        this.finishSegmentIndex = this.segments.length - 1;
        this.finishZ = this.finishSegmentIndex * this.segmentLength;

        // Post-finish run-off straight so horizon stays crisp after crossing the line
        this.addRoad(30, 80, 30, 0, 0);

        // Paint checkered Start & Finish lines
        for (let i = 6; i < 10 && i < this.segments.length; i++) {
            this.segments[i].color = { ...this.segments[i].color, checkered: true };
        }
        for (let i = this.finishSegmentIndex - 2; i <= this.finishSegmentIndex + 2 && i < this.segments.length; i++) {
            if (i >= 0) {
                this.segments[i].color = { ...this.segments[i].color, checkered: true };
            }
        }

        this.totalLength = this.segments.length * this.segmentLength;
        this.populateSprites();
    }

    public clearDynamicEntities() {
        for (const segment of this.segments) {
            segment.riders.length = 0;
            segment.cars.length = 0;
            segment.police.length = 0;
        }
    }

    private addSegment(curve: number, y: number) {
        const n = this.segments.length;
        const pal = this.track.palette;
        const isDark = Math.floor(n / this.rumbleLength) % 2 === 1;
        this.segments.push({
            index: n,
            p1: {
                world: { x: 0, y: this.getLastY(), z: n * this.segmentLength },
                camera: { x: 0, y: 0, z: 0 },
                screen: { x: 0, y: 0, w: 0, scale: 0 }
            },
            p2: {
                world: { x: 0, y, z: (n + 1) * this.segmentLength },
                camera: { x: 0, y: 0, z: 0 },
                screen: { x: 0, y: 0, w: 0, scale: 0 }
            },
            color: isDark ? pal.dark : pal.light,
            curve,
            clip: 0,
            sprites: [],
            riders: [],
            cars: [],
            police: []
        });
    }

    private getLastY(): number {
        return this.segments.length === 0 ? 0 : this.segments[this.segments.length - 1].p2.world.y;
    }

    private addRoad(enter: number, hold: number, leave: number, curve: number, y: number) {
        const startY = this.getLastY();
        const endY = startY + y * this.segmentLength;
        const enterI = Math.max(1, Math.round(enter));
        const holdI = Math.max(0, Math.round(hold));
        const leaveI = Math.max(1, Math.round(leave));
        const total = enterI + holdI + leaveI;

        for (let n = 0; n < enterI; n++) {
            this.addSegment(this.easeIn(0, curve, n / enterI), this.easeInOut(startY, endY, n / total));
        }
        for (let n = 0; n < holdI; n++) {
            this.addSegment(curve, this.easeInOut(startY, endY, (enterI + n) / total));
        }
        for (let n = 0; n < leaveI; n++) {
            this.addSegment(this.easeInOut(curve, 0, n / leaveI), this.easeInOut(startY, endY, (enterI + holdI + n) / total));
        }
    }

    public getSegment(z: number): Segment {
        const len = this.segments.length;
        if (len === 0) throw new Error('Road has no segments');
        const idx = ((Math.floor(z / this.segmentLength) % len) + len) % len;
        return this.segments[idx];
    }

    public getElevationAt(z: number): number {
        const seg = this.getSegment(z);
        const pct = ((z % this.segmentLength) + this.segmentLength) % this.segmentLength / this.segmentLength;
        return seg.p1.world.y + (seg.p2.world.y - seg.p1.world.y) * pct;
    }

    public getSlopeAt(z: number): number {
        const seg = this.getSegment(z);
        return (seg.p2.world.y - seg.p1.world.y) / this.segmentLength;
    }

    private populateSprites() {
        // Start & Finish overhead banners
        if (this.segments.length > 14) {
            this.segments[14].sprites.push({ type: SpriteType.START_BANNER, offset: 0, collidable: false });
        }
        if (this.finishSegmentIndex > 0 && this.finishSegmentIndex < this.segments.length) {
            this.segments[this.finishSegmentIndex].sprites.push({
                type: SpriteType.FINISH_BANNER,
                offset: 0,
                collidable: false
            });
        }

        // Deterministic PRNG per track so layout is reproducible and fair
        let seed = 1000;
        for (let i = 0; i < this.track.id.length; i++) {
            seed = (seed * 31 + this.track.id.charCodeAt(i)) % 2147483647;
        }
        const rand = () => {
            seed = (seed * 16807) % 2147483647;
            return (seed - 1) / 2147483646;
        };

        const primaryTree = this.track.primaryTree;
        const secondaryProp = this.track.secondaryProp;
        const farBgProp =
            primaryTree === SpriteType.CACTUS
                ? SpriteType.CACTUS
                : primaryTree === SpriteType.REDWOOD
                  ? SpriteType.REDWOOD
                  : primaryTree === SpriteType.CYPRESS
                    ? SpriteType.CYPRESS
                    : SpriteType.TREE;

        for (let n = 8; n < this.segments.length - 10; n++) {
            const seg = this.segments[n];
            const curve = seg.curve;

            // Dense roadside trees/cacti for classic speed sensation
            if (n % 3 === 0) {
                const side = n % 6 === 0 ? 1 : -1;
                seg.sprites.push({
                    type: primaryTree,
                    offset: side * (1.55 + rand() * 2.1),
                    collidable: true
                });
                // Far background vegetation for extra depth
                if (rand() > 0.35) {
                    seg.sprites.push({
                        type: farBgProp,
                        offset: -side * (2.6 + rand() * 2.8),
                        collidable: false
                    });
                }
            }

            // Utility poles on left shoulder
            if (n % 12 === 0) {
                seg.sprites.push({
                    type: SpriteType.POLE,
                    offset: -1.32,
                    collidable: true
                });
            }

            // High-visibility chevron arrows on outside of sharp curves!
            if (Math.abs(curve) >= 1.8 && n % 8 === 0) {
                const outside = curve > 0 ? -1.28 : 1.28;
                seg.sprites.push({
                    type: curve > 0 ? SpriteType.SIGN_RIGHT : SpriteType.SIGN_LEFT,
                    offset: outside,
                    collidable: true
                });
            }

            // Classic highway billboards every ~95 segments
            if (n % 95 === 30) {
                const side = (Math.floor(n / 95) % 2 === 0) ? 1 : -1;
                seg.sprites.push({
                    type: SpriteType.BILLBOARD,
                    offset: side * 1.95,
                    variant: Math.floor(n / 95) % 3,
                    collidable: true
                });
            }

            // Secondary ground props (bushes or granite boulders)
            if (rand() > 0.72) {
                const side = rand() > 0.5 ? 1 : -1;
                seg.sprites.push({
                    type: secondaryProp,
                    offset: side * (1.42 + rand() * 1.2),
                    collidable: true
                });
            }

            // Occasional caution sign before steep hill crests
            const slope = seg.p2.world.y - seg.p1.world.y;
            if (slope > 220 && n % 18 === 0) {
                seg.sprites.push({
                    type: SpriteType.SIGN,
                    offset: 1.32,
                    collidable: true
                });
            }
        }
    }

    private easeIn(a: number, b: number, percent: number) {
        return a + (b - a) * Math.pow(percent, 2);
    }

    private easeInOut(a: number, b: number, percent: number) {
        return a + (b - a) * (-Math.cos(percent * Math.PI) / 2 + 0.5);
    }
}
