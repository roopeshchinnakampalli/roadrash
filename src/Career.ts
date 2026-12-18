import { MAX_SPEED_WORLD } from './Constants';

export interface BikeSpec {
    id: string;
    name: string;
    tagline: string;
    price: number;
    topSpeedMph: number;
    maxSpeedWorld: number;
    accelMult: number;
    handlingMult: number;
    maxArmor: number;
    nitroCharges: number;
    repairCost: number;
    bailCost: number;
    paletteIndex: number;
}

export const BIKE_CATALOG: BikeSpec[] = [
    {
        id: 'shuriken-400',
        name: 'SHURIKEN 400',
        tagline: 'Balanced starter sportbike — nimble in corners, dependable on any road.',
        price: 0,
        topSpeedMph: 138,
        maxSpeedWorld: Math.round(MAX_SPEED_WORLD * 0.95),
        accelMult: 0.95,
        handlingMult: 1.0,
        maxArmor: 100,
        nitroCharges: 0,
        repairCost: 350,
        bailCost: 400,
        paletteIndex: 0
    },
    {
        id: 'panda-600',
        name: 'PANDA 600',
        tagline: 'Tuned inline-four street racer with stronger brakes and sharper turn-in.',
        price: 1500,
        topSpeedMph: 148,
        maxSpeedWorld: Math.round(MAX_SPEED_WORLD * 1.02),
        accelMult: 1.05,
        handlingMult: 1.08,
        maxArmor: 115,
        nitroCharges: 1,
        repairCost: 500,
        bailCost: 550,
        paletteIndex: 1
    },
    {
        id: 'banzai-750',
        name: 'BANZAI 750',
        tagline: 'High-revving outlaw superbike equipped with twin Nitro bottles.',
        price: 3500,
        topSpeedMph: 158,
        maxSpeedWorld: Math.round(MAX_SPEED_WORLD * 1.09),
        accelMult: 1.15,
        handlingMult: 1.12,
        maxArmor: 130,
        nitroCharges: 2,
        repairCost: 650,
        bailCost: 700,
        paletteIndex: 2
    },
    {
        id: 'diablo-1000',
        name: 'DIABLO 1000',
        tagline: 'Heavy-framed liter-class monster built to smash rivals and outrun cops.',
        price: 7000,
        topSpeedMph: 169,
        maxSpeedWorld: Math.round(MAX_SPEED_WORLD * 1.16),
        accelMult: 1.25,
        handlingMult: 1.16,
        maxArmor: 150,
        nitroCharges: 3,
        repairCost: 850,
        bailCost: 850,
        paletteIndex: 3
    },
    {
        id: 'wild-thing-2000',
        name: 'WILD THING 2000',
        tagline: 'Legendary Road Rash prototype — blistering top speed, armor, and 4x Nitro.',
        price: 13000,
        topSpeedMph: 184,
        maxSpeedWorld: Math.round(MAX_SPEED_WORLD * 1.27),
        accelMult: 1.38,
        handlingMult: 1.22,
        maxArmor: 170,
        nitroCharges: 4,
        repairCost: 1100,
        bailCost: 1000,
        paletteIndex: 4
    }
];

export interface TrackRecord {
    bestRank: number;
    bestTime: number;
    qualified: boolean;
}

export interface CareerSave {
    cash: number;
    ownedBikeIds: string[];
    equippedBikeId: string;
    records: Record<string, TrackRecord>;
    totalWins: number;
    totalKnockdowns: number;
}

export interface RacePayout {
    racePrize: number;
    knockdownBonus: number;
    fineAmount: number;
    fineLabel: string | null;
    netChange: number;
    newCash: number;
    newBest: boolean;
    qualifiedNow: boolean;
}

const STORAGE_KEY = 'roadrash_classic_career_v1';

export class CareerManager {
    public data: CareerSave;

    constructor() {
        this.data = this.load();
    }

    private createDefault(): CareerSave {
        return {
            cash: 500,
            ownedBikeIds: ['shuriken-400'],
            equippedBikeId: 'shuriken-400',
            records: {},
            totalWins: 0,
            totalKnockdowns: 0
        };
    }

    private load(): CareerSave {
        try {
            const raw = window.localStorage.getItem(STORAGE_KEY);
            if (!raw) return this.createDefault();
            const parsed = JSON.parse(raw) as Partial<CareerSave>;
            const def = this.createDefault();
            const owned = Array.isArray(parsed.ownedBikeIds) && parsed.ownedBikeIds.length > 0
                ? parsed.ownedBikeIds
                : def.ownedBikeIds;
            const equipped =
                typeof parsed.equippedBikeId === 'string' && owned.includes(parsed.equippedBikeId)
                    ? parsed.equippedBikeId
                    : owned[0];
            return {
                cash: typeof parsed.cash === 'number' && Number.isFinite(parsed.cash) ? Math.max(0, Math.round(parsed.cash)) : def.cash,
                ownedBikeIds: owned,
                equippedBikeId: equipped,
                records: parsed.records && typeof parsed.records === 'object' ? parsed.records : {},
                totalWins: typeof parsed.totalWins === 'number' ? parsed.totalWins : 0,
                totalKnockdowns: typeof parsed.totalKnockdowns === 'number' ? parsed.totalKnockdowns : 0
            };
        } catch {
            return this.createDefault();
        }
    }

    public save() {
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
        } catch {
            // Ignore quota / privacy mode failures
        }
    }

    public resetCareer() {
        this.data = this.createDefault();
        this.save();
    }

    public getEquippedBike(): BikeSpec {
        return BIKE_CATALOG.find((b) => b.id === this.data.equippedBikeId) || BIKE_CATALOG[0];
    }

    public isOwned(bikeId: string): boolean {
        return this.data.ownedBikeIds.includes(bikeId);
    }

    public buyOrEquip(bikeId: string): { ok: boolean; action: 'equipped' | 'bought' | 'insufficient'; message: string } {
        const spec = BIKE_CATALOG.find((b) => b.id === bikeId);
        if (!spec) return { ok: false, action: 'insufficient', message: 'UNKNOWN BIKE' };

        if (this.isOwned(bikeId)) {
            this.data.equippedBikeId = bikeId;
            this.save();
            return { ok: true, action: 'equipped', message: `EQUIPPED ${spec.name}` };
        }

        if (this.data.cash < spec.price) {
            return {
                ok: false,
                action: 'insufficient',
                message: `NEED $${(spec.price - this.data.cash).toLocaleString()} MORE`
            };
        }

        this.data.cash -= spec.price;
        this.data.ownedBikeIds.push(bikeId);
        this.data.equippedBikeId = bikeId;
        this.save();
        return { ok: true, action: 'bought', message: `PURCHASED ${spec.name}!` };
    }

    public getTrackRecord(trackId: string): TrackRecord | null {
        return this.data.records[trackId] || null;
    }

    public getQualifiedCount(trackIds: string[]): number {
        return trackIds.filter((id) => this.data.records[id]?.qualified).length;
    }

    public applyRaceOutcome(
        outcome: 'FINISHED' | 'BUSTED' | 'WRECKED',
        trackId: string,
        firstPlacePrize: number,
        rank: number,
        raceTime: number,
        knockdowns: number
    ): RacePayout {
        const bike = this.getEquippedBike();
        let racePrize = 0;
        let knockdownBonus = knockdowns * 100;
        let fineAmount = 0;
        let fineLabel: string | null = null;
        let newBest = false;
        let qualifiedNow = false;

        if (outcome === 'FINISHED') {
            if (rank === 1) racePrize = firstPlacePrize;
            else if (rank === 2) racePrize = Math.round(firstPlacePrize * 0.6);
            else if (rank === 3) racePrize = Math.round(firstPlacePrize * 0.35);
            else if (rank <= 6) racePrize = Math.round(firstPlacePrize * 0.15);
            else racePrize = Math.round(firstPlacePrize * 0.05);

            const prev = this.data.records[trackId];
            const isQualified = rank <= 3;
            if (isQualified && (!prev || !prev.qualified)) {
                qualifiedNow = true;
            }
            if (!prev || rank < prev.bestRank || (rank === prev.bestRank && raceTime < prev.bestTime)) {
                newBest = true;
                this.data.records[trackId] = {
                    bestRank: prev ? Math.min(prev.bestRank, rank) : rank,
                    bestTime: prev ? Math.min(prev.bestTime, raceTime) : raceTime,
                    qualified: Boolean(prev?.qualified || isQualified)
                };
            } else if (isQualified && !prev.qualified) {
                this.data.records[trackId].qualified = true;
            }

            if (rank === 1) this.data.totalWins++;
        } else if (outcome === 'BUSTED') {
            knockdownBonus = 0;
            fineAmount = Math.min(this.data.cash, bike.bailCost);
            fineLabel = fineAmount > 0 ? `POLICE BAIL FINE` : `NIGHT IN JAIL (NO CASH)`;
        } else if (outcome === 'WRECKED') {
            knockdownBonus = Math.round(knockdownBonus * 0.5);
            fineAmount = Math.min(this.data.cash + knockdownBonus, bike.repairCost);
            fineLabel = fineAmount > 0 ? `BIKE REPAIR BILL` : `SCRAP TOW (NO CASH)`;
        }

        this.data.totalKnockdowns += knockdowns;
        const netChange = racePrize + knockdownBonus - fineAmount;
        this.data.cash = Math.max(0, this.data.cash + netChange);
        this.save();

        return {
            racePrize,
            knockdownBonus,
            fineAmount,
            fineLabel,
            netChange,
            newCash: this.data.cash,
            newBest,
            qualifiedNow
        };
    }
}
