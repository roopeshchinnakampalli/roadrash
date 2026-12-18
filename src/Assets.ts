import { TrackConfig } from './Tracks';

export interface RiderPalette {
    jacket: string;
    jacketDark: string;
    jacketHighlight: string;
    bike: string;
    bikeAccent: string;
    helmet: string;
    helmetStripe: string;
    pants: string;
    isPolice?: boolean;
}

export interface RiderSpriteSet {
    idle: [HTMLCanvasElement, HTMLCanvasElement];
    left: HTMLCanvasElement;
    right: HTMLCanvasElement;
    punchLeft: HTMLCanvasElement;
    punchRight: HTMLCanvasElement;
    kickLeft: HTMLCanvasElement;
    kickRight: HTMLCanvasElement;
    clubLeft: HTMLCanvasElement;
    clubRight: HTMLCanvasElement;
    chainLeft: HTMLCanvasElement;
    chainRight: HTMLCanvasElement;
    airborne: HTMLCanvasElement;
    wipeout: [HTMLCanvasElement, HTMLCanvasElement];
    bikeDown: HTMLCanvasElement;
    runner: [HTMLCanvasElement, HTMLCanvasElement];
}

export const PLAYER_PALETTE: RiderPalette = {
    jacket: '#D92626',
    jacketDark: '#8F1515',
    jacketHighlight: '#FF5C5C',
    bike: '#B81C1C',
    bikeAccent: '#F2F2F2',
    helmet: '#F2F2F2',
    helmetStripe: '#D92626',
    pants: '#23305E'
};

export const PLAYER_BIKE_PALETTES: RiderPalette[] = [
    // 0: Shuriken 400 (Classic Red)
    PLAYER_PALETTE,
    // 1: Panda 600 (Cobalt Blue & White)
    {
        jacket: '#D92626',
        jacketDark: '#8F1515',
        jacketHighlight: '#FF5C5C',
        bike: '#1976D2',
        bikeAccent: '#FFFFFF',
        helmet: '#FFFFFF',
        helmetStripe: '#1976D2',
        pants: '#1C2847'
    },
    // 2: Banzai 750 (Racing Emerald & Gold)
    {
        jacket: '#1F9D45',
        jacketDark: '#105A26',
        jacketHighlight: '#52D479',
        bike: '#00894B',
        bikeAccent: '#FFD54F',
        helmet: '#F5F5F5',
        helmetStripe: '#00894B',
        pants: '#1C2230'
    },
    // 3: Diablo 1000 (Sunset Yellow & Carbon)
    {
        jacket: '#212121',
        jacketDark: '#0D0D0D',
        jacketHighlight: '#545454',
        bike: '#F9A825',
        bikeAccent: '#111111',
        helmet: '#FDD835',
        helmetStripe: '#111111',
        pants: '#1A237E'
    },
    // 4: Wild Thing 2000 (Midnight Purple & Gold Prototype)
    {
        jacket: '#4A148C',
        jacketDark: '#26084D',
        jacketHighlight: '#9C4DCC',
        bike: '#311B92',
        bikeAccent: '#FFD740',
        helmet: '#14141A',
        helmetStripe: '#FFD740',
        pants: '#14141A'
    }
];

export const RIVAL_PALETTES: RiderPalette[] = [
    {
        jacket: '#2160D0',
        jacketDark: '#123A82',
        jacketHighlight: '#5B92F5',
        bike: '#1B49A8',
        bikeAccent: '#FFD740',
        helmet: '#1D2330',
        helmetStripe: '#5B92F5',
        pants: '#1D2647'
    },
    {
        jacket: '#1F9D45',
        jacketDark: '#115E28',
        jacketHighlight: '#52D479',
        bike: '#177A34',
        bikeAccent: '#E8F5E9',
        helmet: '#E8F5E9',
        helmetStripe: '#1F9D45',
        pants: '#263238'
    },
    {
        jacket: '#D9A716',
        jacketDark: '#8F6A08',
        jacketHighlight: '#FFE066',
        bike: '#C28A10',
        bikeAccent: '#222222',
        helmet: '#222222',
        helmetStripe: '#FFE066',
        pants: '#283558'
    },
    {
        jacket: '#8E24AA',
        jacketDark: '#56106B',
        jacketHighlight: '#CE69EB',
        bike: '#6A1B9A',
        bikeAccent: '#FFAB40',
        helmet: '#F5F5F5',
        helmetStripe: '#8E24AA',
        pants: '#212121'
    },
    {
        jacket: '#E65100',
        jacketDark: '#993300',
        jacketHighlight: '#FF8A3D',
        bike: '#BF360C',
        bikeAccent: '#FFF176',
        helmet: '#263238',
        helmetStripe: '#FF8A3D',
        pants: '#1A237E'
    },
    {
        jacket: '#00838F',
        jacketDark: '#004D54',
        jacketHighlight: '#4DD0E1',
        bike: '#006064',
        bikeAccent: '#FFFFFF',
        helmet: '#ECEFF1',
        helmetStripe: '#00ACC1',
        pants: '#1E2A4A'
    }
];

export const POLICE_PALETTE: RiderPalette = {
    jacket: '#1A2642',
    jacketDark: '#0E1526',
    jacketHighlight: '#364E80',
    bike: '#F4F4F4',
    bikeAccent: '#111622',
    helmet: '#FFFFFF',
    helmetStripe: '#1A2642',
    pants: '#141D33',
    isPolice: true
};

export class Assets {
    public static backgroundSky: HTMLCanvasElement;
    public static backgroundHills: HTMLCanvasElement;
    public static backgroundTrees: HTMLCanvasElement;

    public static roadPatternLight: HTMLCanvasElement;
    public static roadPatternDark: HTMLCanvasElement;

    public static tree: HTMLCanvasElement;
    public static palm: HTMLCanvasElement;
    public static redwood: HTMLCanvasElement;
    public static cypress: HTMLCanvasElement;
    public static cactus: HTMLCanvasElement;
    public static sign: HTMLCanvasElement;
    public static signLeft: HTMLCanvasElement;
    public static signRight: HTMLCanvasElement;
    public static pole: HTMLCanvasElement;
    public static bush: HTMLCanvasElement;
    public static rock: HTMLCanvasElement;
    public static billboards: HTMLCanvasElement[] = [];
    public static startBanner: HTMLCanvasElement;
    public static finishBanner: HTMLCanvasElement;

    public static player: RiderSpriteSet;
    public static playerBikes: RiderSpriteSet[] = [];
    public static rivals: RiderSpriteSet[] = [];
    public static police: [RiderSpriteSet, RiderSpriteSet]; // Red flash, Blue flash

    public static carsRear: HTMLCanvasElement[] = [];
    public static carsFront: HTMLCanvasElement[] = [];

    private static initialized = false;

    public static init(track?: TrackConfig) {
        if (!this.initialized) {
            this.roadPatternLight = this.generateRoadPattern('#626770', '#6E737D', '#575C65');
            this.roadPatternDark = this.generateRoadPattern('#555A62', '#60656E', '#4A4E56');

            this.tree = this.generatePineTree();
            this.palm = this.generatePalmTree();
            this.redwood = this.generateRedwoodTree();
            this.cypress = this.generateCypressTree();
            this.cactus = this.generateCactus();
            this.pole = this.generatePole();
            this.bush = this.generateBush();
            this.rock = this.generateRock();
            this.sign = this.generateWarnSign();
            this.signLeft = this.generateChevronSign(-1);
            this.signRight = this.generateChevronSign(1);
            this.billboards = [
                this.generateBillboard('NITRO OIL', '100% SYNTH', '#C62828', '#FFD54F'),
                this.generateBillboard("RASH '95", 'FULL THROTTLE', '#1565C0', '#FFFFFF'),
                this.generateBillboard('TURBO GP', 'RIDE HARD', '#2E7D32', '#FFEE58')
            ];
            this.startBanner = this.generateGantryBanner('START', '#D32F2F');
            this.finishBanner = this.generateGantryBanner('FINISH', '#111111');

            this.playerBikes = PLAYER_BIKE_PALETTES.map((p) => this.generateRiderSet(p, 0));
            this.player = this.playerBikes[0];
            this.rivals = RIVAL_PALETTES.map((p) => this.generateRiderSet(p, 0));
            this.police = [
                this.generateRiderSet(POLICE_PALETTE, 1),
                this.generateRiderSet(POLICE_PALETTE, 2)
            ];

            const carColors = [
                { body: '#C62828', dark: '#7F1515', accent: '#EF5350', type: 'coupe' as const },
                { body: '#1E5AB8', dark: '#113673', accent: '#4C89E8', type: 'sedan' as const },
                { body: '#D9A31E', dark: '#8C650B', accent: '#FFD54F', type: 'coupe' as const },
                { body: '#D8DEE6', dark: '#8E99A8', accent: '#3B6E8C', type: 'van' as const }
            ];
            this.carsRear = carColors.map((c) => this.generateCarRear(c.body, c.dark, c.accent, c.type));
            this.carsFront = carColors.map((c) => this.generateCarFront(c.body, c.dark, c.accent, c.type));

            this.initialized = true;
        }

        if (track) {
            this.buildTrackBackgrounds(track);
        }
    }

    public static setPlayerBikePalette(index: number) {
        if (this.playerBikes.length > 0) {
            this.player = this.playerBikes[Math.max(0, Math.min(this.playerBikes.length - 1, index))];
        }
    }

    public static buildTrackBackgrounds(track: TrackConfig) {
        this.backgroundSky = this.generateSky(track);
        this.backgroundHills = this.generateHills(track);
        this.backgroundTrees = this.generateDistantTrees(track);
        this.roadPatternLight = this.generateRoadPattern(
            track.palette.light.road,
            this.shadeColor(track.palette.light.road, 12),
            this.shadeColor(track.palette.light.road, -12)
        );
        this.roadPatternDark = this.generateRoadPattern(
            track.palette.dark.road,
            this.shadeColor(track.palette.dark.road, 12),
            this.shadeColor(track.palette.dark.road, -12)
        );
    }

    private static createContext(width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d')!;
        ctx.imageSmoothingEnabled = false;
        return { canvas, ctx };
    }

    private static shadeColor(hex: string, delta: number): string {
        const num = parseInt(hex.replace('#', ''), 16);
        const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + delta));
        const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + delta));
        const b = Math.max(0, Math.min(255, (num & 255) + delta));
        return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    }

    private static generateRoadPattern(baseColor: string, lightSpeck: string, darkSpeck: string): HTMLCanvasElement {
        const { canvas, ctx } = this.createContext(64, 64);
        ctx.fillStyle = baseColor;
        ctx.fillRect(0, 0, 64, 64);

        // Deterministic PRNG for clean asphalt grain
        let seed = 1337;
        const rand = () => {
            seed = (seed * 16807) % 2147483647;
            return (seed - 1) / 2147483646;
        };

        for (let i = 0; i < 240; i++) {
            const x = Math.floor(rand() * 64);
            const y = Math.floor(rand() * 64);
            ctx.fillStyle = i % 2 === 0 ? lightSpeck : darkSpeck;
            ctx.globalAlpha = 0.35;
            ctx.fillRect(x, y, 2, 1);
        }
        ctx.globalAlpha = 1;
        return canvas;
    }

    private static generateSky(track: TrackConfig): HTMLCanvasElement {
        const { canvas, ctx } = this.createContext(1024, 280);
        const { width, height } = canvas;
        const p = track.palette;

        const grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, p.skyTop);
        grad.addColorStop(0.55, p.skyMid);
        grad.addColorStop(1, p.skyBottom);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        // Retro sun with soft halo
        const sunX = 760;
        const sunY = 78;
        ctx.fillStyle = p.sunGlow;
        ctx.beginPath();
        ctx.arc(sunX, sunY, 54, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = p.sunColor;
        ctx.beginPath();
        ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
        ctx.fill();

        // Seamless wrapping pixel-style clouds
        const clouds = [
            { x: 90, y: 60, w: 120, h: 24 },
            { x: 310, y: 42, w: 150, h: 28 },
            { x: 540, y: 82, w: 110, h: 20 },
            { x: 880, y: 55, w: 140, h: 26 },
            { x: 1000, y: 92, w: 96, h: 18 }
        ];
        ctx.fillStyle = p.cloudColor;
        for (const c of clouds) {
            for (const wrapOffset of [0, -width, width]) {
                const cx = c.x + wrapOffset;
                ctx.globalAlpha = 0.88;
                ctx.fillRect(cx, c.y, c.w, c.h * 0.55);
                ctx.fillRect(cx + 16, c.y - c.h * 0.45, c.w * 0.55, c.h * 0.55);
                ctx.fillRect(cx + c.w * 0.35, c.y - c.h * 0.65, c.w * 0.38, c.h * 0.7);
            }
        }
        ctx.globalAlpha = 1;
        return canvas;
    }

    private static generateHills(track: TrackConfig): HTMLCanvasElement {
        const { canvas, ctx } = this.createContext(1024, 280);
        const { width, height } = canvas;
        const p = track.palette;
        const horizonY = 260;

        if (p.horizonStyle === 'mesa') {
            // Iconic Mojave flat-top red-rock mesas wrapping seamlessly across 1024px
            const mesas = [
                { x: 40, w: 190, h: 78 },
                { x: 290, w: 120, h: 52 },
                { x: 470, w: 230, h: 92 },
                { x: 770, w: 160, h: 66 },
                { x: 960, w: 110, h: 56 }
            ];
            for (const m of mesas) {
                for (const wrap of [0, -width, width]) {
                    const mx = m.x + wrap;
                    const topY = horizonY - m.h;
                    ctx.fillStyle = p.farHillColor;
                    ctx.beginPath();
                    ctx.moveTo(mx - 28, height);
                    ctx.lineTo(mx, topY);
                    ctx.lineTo(mx + m.w, topY);
                    ctx.lineTo(mx + m.w + 28, height);
                    ctx.closePath();
                    ctx.fill();

                    // Sunlit sandstone top rim + horizontal canyon strata
                    ctx.fillStyle = p.farHillHighlight;
                    ctx.fillRect(mx, topY, m.w, 8);
                    ctx.fillStyle = 'rgba(255, 195, 130, 0.25)';
                    ctx.fillRect(mx - 6, topY + 22, m.w + 12, 4);
                    ctx.fillRect(mx - 12, topY + 40, m.w + 24, 5);
                }
            }
            return canvas;
        }

        // Seamless periodic mountain/ridge silhouette (exact 2*PI multiple across 1024px)
        const ridgeY = (x: number) => {
            const t = (x / width) * Math.PI * 2;
            if (p.horizonStyle === 'vineyard') {
                // Smooth rolling Napa hills
                const wave = Math.sin(t * 2) * 26 + Math.sin(t * 4 + 1.2) * 14 + Math.cos(t * 7) * 5;
                return Math.round(horizonY - 52 - wave);
            }
            if (p.horizonStyle === 'forest') {
                // Tall jagged redwood ridge
                const wave =
                    Math.sin(t * 3) * 32 +
                    Math.sin(t * 7 + 0.8) * 18 +
                    Math.abs(Math.sin(t * 26)) * 12;
                return Math.round(horizonY - 64 - wave);
            }
            const wave =
                Math.sin(t * 2) * 38 +
                Math.sin(t * 5 + 1.1) * 22 +
                Math.cos(t * 9 - 0.5) * 10 +
                Math.sin(t * 14) * 4;
            return Math.round(horizonY - 68 - wave);
        };

        ctx.fillStyle = p.farHillColor;
        ctx.beginPath();
        ctx.moveTo(0, height);
        for (let x = 0; x <= width; x += 4) {
            ctx.lineTo(x, ridgeY(x));
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();

        // Highlight / snowcaps along high peaks
        ctx.fillStyle = p.farHillHighlight;
        for (let x = 0; x <= width; x += 4) {
            const y = ridgeY(x);
            const capThreshold =
                p.horizonStyle === 'snow'
                    ? horizonY - 72
                    : p.horizonStyle === 'vineyard'
                      ? horizonY - 58
                      : horizonY - 82;
            if (y < capThreshold) {
                ctx.fillRect(x, y, 4, Math.min(20, capThreshold - y + 5));
            }
        }

        // Optional coastal ocean band for Pacific Coast
        if (p.waterColor) {
            ctx.fillStyle = p.waterColor;
            ctx.fillRect(0, horizonY - 24, width, 44);
            ctx.fillStyle = 'rgba(255,255,255,0.28)';
            for (let x = 0; x < width; x += 28) {
                ctx.fillRect(x, horizonY - 16 + ((x * 7) % 10), 14, 2);
            }
        }

        return canvas;
    }

    private static generateDistantTrees(track: TrackConfig): HTMLCanvasElement {
        const { canvas, ctx } = this.createContext(1024, 280);
        const { width, height } = canvas;
        const p = track.palette;
        const horizonY = 266;

        const hillY = (x: number) => {
            const t = (x / width) * Math.PI * 2;
            const wave =
                Math.sin(t * 3 + 0.7) * 18 +
                Math.cos(t * 7 + 2.2) * 9 +
                Math.sin(t * 13) * 4;
            return Math.round(horizonY - 26 - wave);
        };

        ctx.fillStyle = p.nearHillColor;
        ctx.beginPath();
        ctx.moveTo(0, height);
        for (let x = 0; x <= width; x += 4) {
            ctx.lineTo(x, hillY(x));
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();

        // Sunlit top rim
        ctx.fillStyle = p.nearHillHighlight;
        for (let x = 0; x < width; x += 4) {
            ctx.fillRect(x, hillY(x), 4, 4);
        }

        return canvas;
    }

    private static generatePineTree(): HTMLCanvasElement {
        const { canvas, ctx } = this.createContext(128, 160);

        // Ground shadow
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.ellipse(64, 154, 34, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Trunk
        ctx.fillStyle = '#4E342E';
        ctx.fillRect(56, 114, 16, 40);
        ctx.fillStyle = '#6D4C41';
        ctx.fillRect(58, 114, 6, 40);

        // Multi-tiered pine foliage with sunlit left + shaded right
        const tiers = [
            { topY: 10, baseY: 62, halfW: 32 },
            { topY: 36, baseY: 94, halfW: 44 },
            { topY: 66, baseY: 126, halfW: 54 }
        ];

        for (const t of tiers) {
            // Shaded right half
            ctx.fillStyle = '#154A1C';
            ctx.beginPath();
            ctx.moveTo(64, t.topY);
            ctx.lineTo(64 + t.halfW, t.baseY);
            ctx.lineTo(64 - t.halfW, t.baseY);
            ctx.closePath();
            ctx.fill();

            // Sunlit left half
            ctx.fillStyle = '#256D2B';
            ctx.beginPath();
            ctx.moveTo(64, t.topY);
            ctx.lineTo(64 + t.halfW * 0.15, t.baseY);
            ctx.lineTo(64 - t.halfW, t.baseY);
            ctx.closePath();
            ctx.fill();

            // Bright edge highlights
            ctx.fillStyle = '#388E3C';
            ctx.beginPath();
            ctx.moveTo(64, t.topY);
            ctx.lineTo(64 - t.halfW * 0.2, t.baseY - 6);
            ctx.lineTo(64 - t.halfW * 0.72, t.baseY - 2);
            ctx.closePath();
            ctx.fill();
        }

        return canvas;
    }

    private static generatePalmTree(): HTMLCanvasElement {
        const { canvas, ctx } = this.createContext(144, 180);

        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.ellipse(72, 174, 30, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Segmented curved trunk
        for (let i = 0; i < 16; i++) {
            const t = i / 15;
            const y = 172 - i * 8;
            const x = 72 + Math.sin(t * 2.1) * 10 - t * 6;
            const w = 14 - t * 5;
            ctx.fillStyle = i % 2 === 0 ? '#795548' : '#5D4037';
            ctx.fillRect(x - w / 2, y - 8, w, 9);
            ctx.fillStyle = '#A1887F';
            ctx.fillRect(x - w / 2, y - 8, 3, 9);
        }

        const crownX = 72 + Math.sin(2.1) * 10 - 6;
        const crownY = 48;

        // Coconuts
        ctx.fillStyle = '#4E342E';
        ctx.beginPath();
        ctx.arc(crownX - 4, crownY + 5, 5, 0, Math.PI * 2);
        ctx.arc(crownX + 5, crownY + 6, 5, 0, Math.PI * 2);
        ctx.fill();

        // Lush arching fronds
        const fronds = [
            { dx: -52, dy: 12, cy: -22 },
            { dx: -44, dy: -16, cy: -34 },
            { dx: -22, dy: -32, cy: -42 },
            { dx: 18, dy: -32, cy: -42 },
            { dx: 46, dy: -14, cy: -32 },
            { dx: 54, dy: 14, cy: -18 },
            { dx: -36, dy: 30, cy: -2 },
            { dx: 36, dy: 30, cy: -2 }
        ];
        for (const f of fronds) {
            ctx.strokeStyle = '#1B5E20';
            ctx.lineWidth = 9;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(crownX, crownY);
            ctx.quadraticCurveTo(crownX + f.dx * 0.55, crownY + f.cy, crownX + f.dx, crownY + f.dy);
            ctx.stroke();

            ctx.strokeStyle = '#43A047';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(crownX, crownY);
            ctx.quadraticCurveTo(crownX + f.dx * 0.55, crownY + f.cy - 2, crownX + f.dx * 0.92, crownY + f.dy - 2);
            ctx.stroke();
        }

        return canvas;
    }

    private static generateRedwoodTree(): HTMLCanvasElement {
        const { canvas, ctx } = this.createContext(144, 210);

        // Ground shadow
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.beginPath();
        ctx.ellipse(72, 202, 38, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        // Massive reddish-brown fluted sequoia trunk
        ctx.fillStyle = '#5D291C';
        ctx.fillRect(54, 72, 36, 130);
        ctx.fillStyle = '#7E3926';
        ctx.fillRect(58, 72, 12, 130);
        ctx.fillStyle = '#3E1A11';
        ctx.fillRect(78, 72, 10, 130);
        // Vertical bark ridges
        ctx.fillStyle = '#4A2015';
        for (let bx = 62; bx <= 84; bx += 7) {
            ctx.fillRect(bx, 76, 2, 124);
        }

        // High dense deep-emerald redwood canopy tiers
        const tiers = [
            { topY: 6, baseY: 56, halfW: 38 },
            { topY: 32, baseY: 84, halfW: 52 },
            { topY: 60, baseY: 112, halfW: 62 }
        ];
        for (const t of tiers) {
            ctx.fillStyle = '#0E3A20';
            ctx.beginPath();
            ctx.moveTo(72, t.topY);
            ctx.lineTo(72 + t.halfW, t.baseY);
            ctx.lineTo(72 - t.halfW, t.baseY);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#1C5B33';
            ctx.beginPath();
            ctx.moveTo(72, t.topY);
            ctx.lineTo(72 + t.halfW * 0.12, t.baseY);
            ctx.lineTo(72 - t.halfW, t.baseY);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#2E7D46';
            ctx.beginPath();
            ctx.moveTo(72, t.topY);
            ctx.lineTo(72 - t.halfW * 0.2, t.baseY - 4);
            ctx.lineTo(72 - t.halfW * 0.72, t.baseY - 2);
            ctx.closePath();
            ctx.fill();
        }
        return canvas;
    }

    private static generateCypressTree(): HTMLCanvasElement {
        const { canvas, ctx } = this.createContext(96, 180);

        // Ground shadow
        ctx.fillStyle = 'rgba(0,0,0,0.26)';
        ctx.beginPath();
        ctx.ellipse(48, 174, 22, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Trunk
        ctx.fillStyle = '#5D4037';
        ctx.fillRect(43, 146, 10, 28);

        // Tall slender Italian/Napa cypress flame silhouette
        ctx.fillStyle = '#1E4A24';
        ctx.beginPath();
        ctx.moveTo(48, 10);
        ctx.quadraticCurveTo(72, 68, 66, 150);
        ctx.lineTo(30, 150);
        ctx.quadraticCurveTo(24, 68, 48, 10);
        ctx.closePath();
        ctx.fill();

        // Warm sunset-lit left side
        ctx.fillStyle = '#3B7532';
        ctx.beginPath();
        ctx.moveTo(48, 10);
        ctx.quadraticCurveTo(50, 72, 48, 150);
        ctx.lineTo(30, 150);
        ctx.quadraticCurveTo(24, 68, 48, 10);
        ctx.closePath();
        ctx.fill();

        // Golden rim highlight
        ctx.fillStyle = '#6C9E42';
        ctx.fillRect(36, 48, 5, 86);
        return canvas;
    }

    private static generateCactus(): HTMLCanvasElement {
        const { canvas, ctx } = this.createContext(112, 160);

        // Ground shadow
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.ellipse(56, 154, 28, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Main saguaro column
        ctx.fillStyle = '#2E6B30';
        ctx.fillRect(45, 24, 22, 130);
        ctx.beginPath();
        ctx.arc(56, 24, 11, Math.PI, 0);
        ctx.fill();

        // Left arm
        ctx.fillRect(20, 62, 26, 15);
        ctx.fillRect(20, 38, 15, 36);
        ctx.beginPath();
        ctx.arc(27.5, 38, 7.5, Math.PI, 0);
        ctx.fill();

        // Right arm (slightly lower)
        ctx.fillRect(66, 78, 26, 15);
        ctx.fillRect(77, 50, 15, 40);
        ctx.beginPath();
        ctx.arc(84.5, 50, 7.5, Math.PI, 0);
        ctx.fill();

        // Sunlit left highlights & vertical ribs
        ctx.fillStyle = '#4C9A46';
        ctx.fillRect(47, 24, 6, 128);
        ctx.fillRect(22, 38, 5, 34);
        ctx.fillRect(79, 50, 5, 38);

        ctx.fillStyle = '#1E4A20';
        ctx.fillRect(60, 26, 3, 126);
        ctx.fillRect(30, 42, 2, 28);
        ctx.fillRect(88, 54, 2, 32);

        return canvas;
    }

    private static generatePole(): HTMLCanvasElement {
        const { canvas, ctx } = this.createContext(48, 256);
        ctx.fillStyle = '#6D4C41';
        ctx.fillRect(20, 10, 8, 246);
        ctx.fillStyle = '#8D6E63';
        ctx.fillRect(20, 10, 3, 246);

        // Crossbars
        ctx.fillStyle = '#5D4037';
        ctx.fillRect(4, 24, 40, 7);
        ctx.fillRect(8, 44, 32, 6);

        // Ceramic insulators
        ctx.fillStyle = '#E0F7FA';
        for (const ix of [8, 40]) {
            ctx.fillRect(ix - 2, 19, 4, 6);
        }
        for (const ix of [12, 36]) {
            ctx.fillRect(ix - 2, 39, 4, 6);
        }
        return canvas;
    }

    private static generateBush(): HTMLCanvasElement {
        const { canvas, ctx } = this.createContext(80, 64);
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.beginPath();
        ctx.ellipse(40, 58, 30, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1E5221';
        ctx.beginPath();
        ctx.arc(24, 42, 16, 0, Math.PI * 2);
        ctx.arc(54, 44, 15, 0, Math.PI * 2);
        ctx.arc(40, 32, 20, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#388E3C';
        ctx.beginPath();
        ctx.arc(36, 28, 14, 0, Math.PI * 2);
        ctx.arc(22, 38, 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#66BB6A';
        ctx.fillRect(28, 22, 8, 6);
        ctx.fillRect(18, 34, 6, 5);
        return canvas;
    }

    private static generateRock(): HTMLCanvasElement {
        const { canvas, ctx } = this.createContext(88, 64);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.ellipse(44, 58, 34, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Main granite polygon
        ctx.fillStyle = '#5D646E';
        ctx.beginPath();
        ctx.moveTo(10, 56);
        ctx.lineTo(18, 28);
        ctx.lineTo(42, 14);
        ctx.lineTo(68, 24);
        ctx.lineTo(78, 56);
        ctx.closePath();
        ctx.fill();

        // Sunlit face
        ctx.fillStyle = '#87919E';
        ctx.beginPath();
        ctx.moveTo(10, 56);
        ctx.lineTo(18, 28);
        ctx.lineTo(42, 14);
        ctx.lineTo(48, 38);
        ctx.lineTo(36, 56);
        ctx.closePath();
        ctx.fill();

        // Dark crevice
        ctx.fillStyle = '#3D434A';
        ctx.beginPath();
        ctx.moveTo(48, 38);
        ctx.lineTo(68, 24);
        ctx.lineTo(78, 56);
        ctx.lineTo(36, 56);
        ctx.closePath();
        ctx.fill();

        return canvas;
    }

    private static generateWarnSign(): HTMLCanvasElement {
        const { canvas, ctx } = this.createContext(64, 96);
        ctx.fillStyle = '#757575';
        ctx.fillRect(29, 44, 6, 52);

        ctx.save();
        ctx.translate(32, 30);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#FDD835';
        ctx.fillRect(-18, -18, 36, 36);
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 3;
        ctx.strokeRect(-16, -16, 32, 32);
        ctx.restore();

        ctx.fillStyle = '#111';
        ctx.fillRect(30, 18, 4, 15);
        ctx.fillRect(30, 36, 4, 4);
        return canvas;
    }

    private static generateChevronSign(dir: -1 | 1): HTMLCanvasElement {
        const { canvas, ctx } = this.createContext(64, 96);
        ctx.fillStyle = '#757575';
        ctx.fillRect(29, 48, 6, 48);

        ctx.fillStyle = '#FDD835';
        ctx.fillRect(10, 10, 44, 42);
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 3;
        ctx.strokeRect(10, 10, 44, 42);

        // Bold arrow chevron pointing into curve
        ctx.fillStyle = '#111';
        ctx.beginPath();
        if (dir > 0) {
            ctx.moveTo(22, 16);
            ctx.lineTo(34, 16);
            ctx.lineTo(46, 31);
            ctx.lineTo(34, 46);
            ctx.lineTo(22, 46);
            ctx.lineTo(34, 31);
        } else {
            ctx.moveTo(42, 16);
            ctx.lineTo(30, 16);
            ctx.lineTo(18, 31);
            ctx.lineTo(30, 46);
            ctx.lineTo(42, 46);
            ctx.lineTo(30, 31);
        }
        ctx.closePath();
        ctx.fill();
        return canvas;
    }

    private static generateBillboard(title: string, sub: string, bg: string, fg: string): HTMLCanvasElement {
        const { canvas, ctx } = this.createContext(160, 128);
        // Legs
        ctx.fillStyle = '#616161';
        ctx.fillRect(28, 72, 10, 56);
        ctx.fillRect(122, 72, 10, 56);

        // Frame
        ctx.fillStyle = '#212121';
        ctx.fillRect(6, 8, 148, 70);
        ctx.fillStyle = bg;
        ctx.fillRect(12, 14, 136, 58);

        // Accent stripe
        ctx.fillStyle = fg;
        ctx.fillRect(12, 54, 136, 4);

        ctx.fillStyle = fg;
        ctx.font = 'bold 22px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(title, 80, 34);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(sub, 80, 64);

        return canvas;
    }

    private static generateGantryBanner(label: string, accent: string): HTMLCanvasElement {
        const { canvas, ctx } = this.createContext(320, 140);
        // Support truss pillars
        ctx.fillStyle = '#CFD8DC';
        ctx.fillRect(8, 22, 14, 118);
        ctx.fillRect(298, 22, 14, 118);
        ctx.fillStyle = '#B71C1C';
        for (let y = 30; y < 135; y += 16) {
            ctx.fillRect(8, y, 14, 7);
            ctx.fillRect(298, y, 14, 7);
        }

        // Main overhead banner
        ctx.fillStyle = '#111111';
        ctx.fillRect(6, 10, 308, 44);

        // Checkered top/bottom trim
        for (let x = 10; x < 310; x += 10) {
            ctx.fillStyle = (x / 10) % 2 === 0 ? '#FFFFFF' : '#111111';
            ctx.fillRect(x, 12, 10, 6);
            ctx.fillStyle = (x / 10) % 2 === 0 ? '#111111' : '#FFFFFF';
            ctx.fillRect(x, 46, 10, 6);
        }

        ctx.fillStyle = accent;
        ctx.fillRect(10, 18, 300, 28);

        ctx.fillStyle = '#FFD54F';
        ctx.font = 'bold 22px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`★ ${label} ★`, 160, 33);
        return canvas;
    }

    private static generateCarRear(
        bodyColor: string,
        darkColor: string,
        accentColor: string,
        type: 'coupe' | 'sedan' | 'van'
    ): HTMLCanvasElement {
        const { canvas, ctx } = this.createContext(160, 112);

        // Ground shadow
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(14, 100, 132, 10);

        // Tires
        ctx.fillStyle = '#111';
        ctx.fillRect(20, 80, 24, 24);
        ctx.fillRect(116, 80, 24, 24);
        ctx.fillStyle = '#2B2B2B';
        ctx.fillRect(24, 84, 6, 16);
        ctx.fillRect(120, 84, 6, 16);

        const roofTop = type === 'van' ? 14 : type === 'sedan' ? 24 : 30;
        const cabinInset = type === 'van' ? 22 : 30;

        // Lower body
        ctx.fillStyle = bodyColor;
        ctx.fillRect(16, 52, 128, 38);
        ctx.fillStyle = darkColor;
        ctx.fillRect(16, 76, 128, 14);

        // Upper cabin
        ctx.fillStyle = bodyColor;
        ctx.beginPath();
        ctx.moveTo(16 + cabinInset, roofTop);
        ctx.lineTo(144 - cabinInset, roofTop);
        ctx.lineTo(142, 54);
        ctx.lineTo(18, 54);
        ctx.closePath();
        ctx.fill();

        // Rear windshield
        ctx.fillStyle = '#1E3448';
        ctx.beginPath();
        ctx.moveTo(16 + cabinInset + 6, roofTop + 6);
        ctx.lineTo(144 - cabinInset - 6, roofTop + 6);
        ctx.lineTo(132, 50);
        ctx.lineTo(28, 50);
        ctx.closePath();
        ctx.fill();

        // Windshield glare
        ctx.fillStyle = 'rgba(180,225,255,0.35)';
        ctx.fillRect(48, roofTop + 10, 22, 16);

        // Racing accent / trunk seam
        ctx.fillStyle = accentColor;
        ctx.fillRect(20, 54, 120, 4);

        // Taillights
        ctx.fillStyle = '#FF1744';
        ctx.fillRect(22, 62, 26, 10);
        ctx.fillRect(112, 62, 26, 10);
        ctx.fillStyle = '#FF9100';
        ctx.fillRect(22, 62, 7, 10);
        ctx.fillRect(131, 62, 7, 10);

        // License plate
        ctx.fillStyle = '#ECEFF1';
        ctx.fillRect(64, 64, 32, 14);
        ctx.fillStyle = '#1A237E';
        ctx.fillRect(68, 69, 24, 5);

        // Chrome bumper + exhaust
        ctx.fillStyle = '#B0BEC5';
        ctx.fillRect(16, 84, 128, 7);
        ctx.fillStyle = '#37474F';
        ctx.fillRect(36, 91, 10, 5);

        return canvas;
    }

    private static generateCarFront(
        bodyColor: string,
        darkColor: string,
        accentColor: string,
        type: 'coupe' | 'sedan' | 'van'
    ): HTMLCanvasElement {
        const { canvas, ctx } = this.createContext(160, 112);

        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(14, 100, 132, 10);

        // Tires
        ctx.fillStyle = '#111';
        ctx.fillRect(20, 80, 24, 24);
        ctx.fillRect(116, 80, 24, 24);

        const roofTop = type === 'van' ? 14 : type === 'sedan' ? 24 : 30;
        const cabinInset = type === 'van' ? 22 : 30;

        // Cabin
        ctx.fillStyle = bodyColor;
        ctx.beginPath();
        ctx.moveTo(16 + cabinInset, roofTop);
        ctx.lineTo(144 - cabinInset, roofTop);
        ctx.lineTo(142, 54);
        ctx.lineTo(18, 54);
        ctx.closePath();
        ctx.fill();

        // Front windshield
        ctx.fillStyle = '#203B54';
        ctx.beginPath();
        ctx.moveTo(16 + cabinInset + 6, roofTop + 6);
        ctx.lineTo(144 - cabinInset - 6, roofTop + 6);
        ctx.lineTo(132, 50);
        ctx.lineTo(28, 50);
        ctx.closePath();
        ctx.fill();

        // Silhouette of driver inside
        ctx.fillStyle = '#111822';
        ctx.beginPath();
        ctx.arc(58, roofTop + 22, 8, 0, Math.PI * 2);
        ctx.fill();

        // Hood & front fascia
        ctx.fillStyle = bodyColor;
        ctx.fillRect(16, 52, 128, 38);
        ctx.fillStyle = accentColor;
        ctx.fillRect(24, 53, 112, 6);
        ctx.fillStyle = darkColor;
        ctx.fillRect(16, 76, 128, 14);

        // Radiator grill
        ctx.fillStyle = '#1C1C1C';
        ctx.fillRect(54, 62, 52, 16);
        ctx.fillStyle = '#616161';
        for (let gx = 58; gx < 104; gx += 6) {
            ctx.fillRect(gx, 64, 2, 12);
        }

        // Bright oncoming headlights!
        ctx.fillStyle = '#FFFDE7';
        ctx.fillRect(22, 62, 24, 12);
        ctx.fillRect(114, 62, 24, 12);
        ctx.fillStyle = 'rgba(255, 245, 157, 0.55)';
        ctx.beginPath();
        ctx.arc(34, 68, 16, 0, Math.PI * 2);
        ctx.arc(126, 68, 16, 0, Math.PI * 2);
        ctx.fill();

        // Bumper
        ctx.fillStyle = '#CFD8DC';
        ctx.fillRect(16, 84, 128, 7);

        return canvas;
    }

    private static generateRiderSet(palette: RiderPalette, sirenPhase: 0 | 1 | 2): RiderSpriteSet {
        return {
            idle: [
                this.drawSuperbikeAndRider(palette, { lean: 0, treadPhase: 0, sirenPhase }),
                this.drawSuperbikeAndRider(palette, { lean: 0, treadPhase: 1, sirenPhase })
            ],
            left: this.drawSuperbikeAndRider(palette, { lean: -1, treadPhase: 0, sirenPhase }),
            right: this.drawSuperbikeAndRider(palette, { lean: 1, treadPhase: 0, sirenPhase }),
            punchLeft: this.drawSuperbikeAndRider(palette, { lean: -0.25, action: 'punch', side: -1, treadPhase: 0, sirenPhase }),
            punchRight: this.drawSuperbikeAndRider(palette, { lean: 0.25, action: 'punch', side: 1, treadPhase: 0, sirenPhase }),
            kickLeft: this.drawSuperbikeAndRider(palette, { lean: 0.2, action: 'kick', side: -1, treadPhase: 0, sirenPhase }),
            kickRight: this.drawSuperbikeAndRider(palette, { lean: -0.2, action: 'kick', side: 1, treadPhase: 0, sirenPhase }),
            clubLeft: this.drawSuperbikeAndRider(palette, { lean: -0.25, action: 'club', side: -1, treadPhase: 0, sirenPhase }),
            clubRight: this.drawSuperbikeAndRider(palette, { lean: 0.25, action: 'club', side: 1, treadPhase: 0, sirenPhase }),
            chainLeft: this.drawSuperbikeAndRider(palette, { lean: -0.25, action: 'chain', side: -1, treadPhase: 0, sirenPhase }),
            chainRight: this.drawSuperbikeAndRider(palette, { lean: 0.25, action: 'chain', side: 1, treadPhase: 0, sirenPhase }),
            airborne: this.drawSuperbikeAndRider(palette, { lean: 0, airborne: true, treadPhase: 1, sirenPhase }),
            wipeout: [
                this.drawTumblingRider(palette, 0),
                this.drawTumblingRider(palette, 1)
            ],
            bikeDown: this.drawDownedBike(palette),
            runner: [
                this.drawRunningRider(palette, 0),
                this.drawRunningRider(palette, 1)
            ]
        };
    }

    /**
     * Unified classic DOS Road Rash back-view superbike + rider generator.
     * Every action (idle, lean, punch, kick, club, chain, wheelie/jump) uses the EXACT same
     * chassis & rider proportions so animations stay rock-solid with zero morphing.
     */
    private static drawSuperbikeAndRider(
        p: RiderPalette,
        opts: {
            lean: number;
            treadPhase: number;
            sirenPhase: 0 | 1 | 2;
            action?: 'punch' | 'kick' | 'club' | 'chain';
            side?: -1 | 1;
            airborne?: boolean;
        }
    ): HTMLCanvasElement {
        const { canvas, ctx } = this.createContext(160, 144);
        const cx = 80;
        const cy = opts.airborne ? 116 : 132;
        const lean = opts.lean;
        const tilt = lean * 0.26;
        const shiftX = lean * 12;

        // Ground shadow (only when grounded; airborne shadow is rendered separately on road)
        if (!opts.airborne) {
            ctx.fillStyle = 'rgba(0,0,0,0.38)';
            ctx.beginPath();
            ctx.ellipse(cx + shiftX * 0.5, 136, 28, 7, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(tilt);

        // --- REAR TIRE ---
        ctx.fillStyle = '#121214';
        ctx.fillRect(-13, -24, 26, 26);
        // Tire shoulder highlights
        ctx.fillStyle = '#2A2A2E';
        ctx.fillRect(-11, -22, 4, 22);
        ctx.fillRect(7, -22, 4, 22);
        // Animated spinning tread marks
        ctx.fillStyle = '#3A3A40';
        const treadY = opts.treadPhase === 0 ? -18 : -12;
        ctx.fillRect(-7, treadY, 14, 3);
        ctx.fillRect(-7, treadY + 9, 14, 3);

        // --- DUAL CHROME EXHAUSTS ---
        ctx.fillStyle = '#90A4AE';
        ctx.fillRect(-24, -36, 7, 22);
        ctx.fillRect(17, -36, 7, 22);
        ctx.fillStyle = '#ECEFF1';
        ctx.fillRect(-23, -34, 2, 18);
        ctx.fillRect(18, -34, 2, 18);
        ctx.fillStyle = '#263238';
        ctx.fillRect(-23, -17, 5, 4);
        ctx.fillRect(18, -17, 5, 4);

        // --- POLICE SADDLEBAGS & FLASHING LIGHTBAR ---
        if (p.isPolice) {
            ctx.fillStyle = '#F5F5F5';
            ctx.fillRect(-28, -50, 12, 22);
            ctx.fillRect(16, -50, 12, 22);
            ctx.fillStyle = '#1A237E';
            ctx.fillRect(-28, -42, 12, 5);
            ctx.fillRect(16, -42, 12, 5);
        }

        // --- SUPERBIKE FAIRING / TAIL COWL ---
        ctx.fillStyle = p.bike;
        ctx.beginPath();
        ctx.moveTo(-20, -56);
        ctx.lineTo(20, -56);
        ctx.lineTo(15, -24);
        ctx.lineTo(-15, -24);
        ctx.closePath();
        ctx.fill();

        // Fairing racing stripe & side accents
        ctx.fillStyle = p.bikeAccent;
        ctx.fillRect(-17, -50, 34, 5);

        // Glowing red taillight + rear plate
        ctx.fillStyle = '#FF1744';
        ctx.fillRect(-9, -42, 18, 7);
        ctx.fillStyle = '#FF8A80';
        ctx.fillRect(-5, -40, 10, 3);
        ctx.fillStyle = '#CFD8DC';
        ctx.fillRect(-6, -32, 12, 7);

        // Handlebars peeking out
        ctx.fillStyle = '#212121';
        ctx.fillRect(-30, -68, 60, 5);
        ctx.fillStyle = '#616161';
        ctx.fillRect(-32, -69, 8, 7);
        ctx.fillRect(24, -69, 8, 7);

        // Police flashing red/blue beacon on rear pole
        if (p.isPolice) {
            ctx.fillStyle = '#B0BEC5';
            ctx.fillRect(18, -82, 3, 32);
            const isRed = opts.sirenPhase !== 2;
            ctx.fillStyle = isRed ? '#FF1744' : '#2979FF';
            ctx.beginPath();
            ctx.arc(19.5, -84, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = isRed ? 'rgba(255,23,68,0.45)' : 'rgba(41,121,255,0.45)';
            ctx.beginPath();
            ctx.arc(19.5, -84, 14, 0, Math.PI * 2);
            ctx.fill();
        }

        // --- RIDER LEGS & BOOTS ---
        const isKickLeft = opts.action === 'kick' && opts.side === -1;
        const isKickRight = opts.action === 'kick' && opts.side === 1;

        // Left leg
        ctx.strokeStyle = p.pants;
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (isKickLeft) {
            ctx.moveTo(-12, -56);
            ctx.lineTo(-34, -44);
            ctx.lineTo(-56, -48);
            ctx.stroke();
            // Boot
            ctx.fillStyle = '#1A1A1A';
            ctx.fillRect(-65, -55, 13, 12);
        } else {
            ctx.moveTo(-12, -56);
            ctx.lineTo(-22, -40);
            ctx.lineTo(-18, -26);
            ctx.stroke();
            ctx.fillStyle = '#1A1A1A';
            ctx.fillRect(-23, -29, 10, 8);
        }

        // Right leg
        ctx.strokeStyle = p.pants;
        ctx.lineWidth = 10;
        ctx.beginPath();
        if (isKickRight) {
            ctx.moveTo(12, -56);
            ctx.lineTo(34, -44);
            ctx.lineTo(56, -48);
            ctx.stroke();
            // Boot
            ctx.fillStyle = '#1A1A1A';
            ctx.fillRect(52, -55, 13, 12);
        } else {
            ctx.moveTo(12, -56);
            ctx.lineTo(22, -40);
            ctx.lineTo(18, -26);
            ctx.stroke();
            ctx.fillStyle = '#1A1A1A';
            ctx.fillRect(13, -29, 10, 8);
        }

        // --- RIDER TORSO (Hunched Aggressive Leather Jacket) ---
        ctx.fillStyle = p.jacket;
        ctx.beginPath();
        ctx.moveTo(-21, -86);
        ctx.lineTo(21, -86);
        ctx.lineTo(15, -52);
        ctx.lineTo(-15, -52);
        ctx.closePath();
        ctx.fill();

        // Jacket shading + back stripe
        ctx.fillStyle = p.jacketDark;
        ctx.fillRect(-15, -58, 30, 6);
        ctx.fillRect(4, -84, 14, 28);
        ctx.fillStyle = p.jacketHighlight;
        ctx.fillRect(-17, -84, 8, 22);
        // Racing V-stripe on back
        ctx.fillStyle = p.bikeAccent;
        ctx.fillRect(-4, -84, 8, 26);

        // --- RIDER ARMS + WEAPONS ---
        const drawArm = (armSide: -1 | 1, extended: boolean) => {
            ctx.strokeStyle = p.jacket;
            ctx.lineWidth = 9;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(armSide * 19, -82);
            if (extended) {
                ctx.lineTo(armSide * 38, -80);
                ctx.lineTo(armSide * 54, -76);
                ctx.stroke();
                // Gloved fist
                ctx.fillStyle = '#1C1C1C';
                ctx.beginPath();
                ctx.arc(armSide * 56, -76, 6, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.lineTo(armSide * 29, -70);
                ctx.lineTo(armSide * 24, -64);
                ctx.stroke();
                ctx.fillStyle = '#1C1C1C';
                ctx.beginPath();
                ctx.arc(armSide * 24, -64, 5, 0, Math.PI * 2);
                ctx.fill();
            }
        };

        const isLeftArmAttack =
            (opts.action === 'punch' || opts.action === 'club' || opts.action === 'chain') && opts.side === -1;
        const isRightArmAttack =
            (opts.action === 'punch' || opts.action === 'club' || opts.action === 'chain') && opts.side === 1;

        drawArm(-1, isLeftArmAttack);
        drawArm(1, isRightArmAttack);

        // Weapon rendering on active arm
        if (opts.action === 'club' && opts.side) {
            const s = opts.side;
            ctx.strokeStyle = '#6D4C41';
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.moveTo(s * 54, -76);
            ctx.lineTo(s * 74, -92);
            ctx.stroke();
            ctx.strokeStyle = '#A1887F';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(s * 56, -78);
            ctx.lineTo(s * 72, -91);
            ctx.stroke();
        } else if (opts.action === 'chain' && opts.side) {
            const s = opts.side;
            ctx.strokeStyle = '#CFD8DC';
            ctx.lineWidth = 4;
            ctx.setLineDash([5, 3]);
            ctx.beginPath();
            ctx.moveTo(s * 54, -76);
            ctx.quadraticCurveTo(s * 68, -96, s * 77, -70);
            ctx.stroke();
            ctx.setLineDash([]);
            // Weighted chain end
            ctx.fillStyle = '#90A4AE';
            ctx.beginPath();
            ctx.arc(s * 77, -70, 5, 0, Math.PI * 2);
            ctx.fill();
        }

        // --- FULL-FACE HELMET ---
        ctx.fillStyle = p.helmet;
        ctx.beginPath();
        ctx.arc(0, -96, 13, 0, Math.PI * 2);
        ctx.fill();

        // Helmet racing stripe
        ctx.fillStyle = p.helmetStripe;
        ctx.fillRect(-3, -109, 6, 24);

        // Rear neck/visor rim & shine
        ctx.fillStyle = '#1E1E24';
        ctx.fillRect(-10, -93, 20, 5);
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(-8, -104, 5, 4);

        ctx.restore();
        return canvas;
    }

    private static drawTumblingRider(p: RiderPalette, frame: 0 | 1): HTMLCanvasElement {
        const { canvas, ctx } = this.createContext(160, 144);
        const cx = 80;
        const cy = 104;

        // Dust cloud puff
        ctx.fillStyle = 'rgba(210, 195, 170, 0.55)';
        ctx.beginPath();
        ctx.arc(cx - 18, cy + 16, 20, 0, Math.PI * 2);
        ctx.arc(cx + 16, cy + 18, 16, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(frame === 0 ? -0.9 : 1.1);

        // Limbs splayed mid-tumble
        ctx.strokeStyle = p.pants;
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-6, 10);
        ctx.lineTo(-28, 28);
        ctx.moveTo(6, 10);
        ctx.lineTo(26, 24);
        ctx.stroke();

        ctx.fillStyle = p.jacket;
        ctx.fillRect(-14, -14, 28, 28);
        ctx.strokeStyle = p.jacket;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(-14, -8);
        ctx.lineTo(-34, -22);
        ctx.moveTo(14, -8);
        ctx.lineTo(34, -18);
        ctx.stroke();

        ctx.fillStyle = p.helmet;
        ctx.beginPath();
        ctx.arc(0, -24, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = p.helmetStripe;
        ctx.fillRect(-3, -36, 6, 22);

        ctx.restore();
        return canvas;
    }

    private static drawDownedBike(p: RiderPalette): HTMLCanvasElement {
        const { canvas, ctx } = this.createContext(160, 144);
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(80, 128, 44, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(80, 114);
        ctx.rotate(0.42);
        ctx.fillStyle = '#111';
        ctx.fillRect(-44, -6, 22, 18);
        ctx.fillRect(22, -6, 22, 18);
        ctx.fillStyle = p.bike;
        ctx.fillRect(-26, -16, 52, 24);
        ctx.fillStyle = p.bikeAccent;
        ctx.fillRect(-20, -10, 40, 6);
        ctx.fillStyle = '#B0BEC5';
        ctx.fillRect(-16, 6, 36, 6);
        ctx.restore();

        // Sparks / smoke wisp
        ctx.fillStyle = 'rgba(220,220,220,0.5)';
        ctx.beginPath();
        ctx.arc(98, 96, 10, 0, Math.PI * 2);
        ctx.arc(106, 84, 7, 0, Math.PI * 2);
        ctx.fill();
        return canvas;
    }

    private static drawRunningRider(p: RiderPalette, frame: 0 | 1): HTMLCanvasElement {
        const { canvas, ctx } = this.createContext(128, 128);
        const cx = 64;
        const cy = 118;

        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 2, 14, 4, 0, 0, Math.PI * 2);
        ctx.fill();

        // Striding legs
        ctx.strokeStyle = p.pants;
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (frame === 0) {
            ctx.moveTo(cx - 5, cy - 30);
            ctx.lineTo(cx - 14, cy - 6);
            ctx.moveTo(cx + 5, cy - 30);
            ctx.lineTo(cx + 12, cy - 14);
        } else {
            ctx.moveTo(cx - 5, cy - 30);
            ctx.lineTo(cx - 12, cy - 14);
            ctx.moveTo(cx + 5, cy - 30);
            ctx.lineTo(cx + 14, cy - 6);
        }
        ctx.stroke();

        // Torso
        ctx.fillStyle = p.jacket;
        ctx.fillRect(cx - 12, cy - 58, 24, 30);
        ctx.fillStyle = p.bikeAccent;
        ctx.fillRect(cx - 3, cy - 56, 6, 26);

        // Pumping arms
        ctx.strokeStyle = p.jacket;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(cx - 12, cy - 52);
        ctx.lineTo(cx - 22, frame === 0 ? cy - 38 : cy - 46);
        ctx.moveTo(cx + 12, cy - 52);
        ctx.lineTo(cx + 22, frame === 0 ? cy - 46 : cy - 38);
        ctx.stroke();

        // Helmet
        ctx.fillStyle = p.helmet;
        ctx.beginPath();
        ctx.arc(cx, cy - 68, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = p.helmetStripe;
        ctx.fillRect(cx - 2, cy - 78, 4, 18);

        return canvas;
    }
}
