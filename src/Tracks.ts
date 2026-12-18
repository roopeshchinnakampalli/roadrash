import { SegmentColor } from './Constants';
import { SpriteType } from './Sprite';

export interface TrackPalette {
    skyTop: string;
    skyMid: string;
    skyBottom: string;
    sunColor: string;
    sunGlow: string;
    cloudColor: string;
    farHillColor: string;
    farHillHighlight: string;
    nearHillColor: string;
    nearHillHighlight: string;
    horizonStyle: 'ocean' | 'snow' | 'forest' | 'vineyard' | 'mesa';
    waterColor?: string;
    fogColor: string;
    light: SegmentColor;
    dark: SegmentColor;
}

export interface TrackSection {
    type: 'straight' | 'curve' | 'hill' | 'scurve' | 'bumps' | 'rolling' | 'crestJump';
    length: number;
    curve?: number;
    height?: number;
}

export interface TrackConfig {
    id: string;
    name: string;
    location: string;
    difficulty: string;
    level: number;
    firstPlacePrize: number;
    rivalSpeedMult: number;
    description: string;
    distanceMiles: number;
    lanes: number;
    trafficCount: number;
    policeCount: number;
    rivalCount: number;
    primaryTree: SpriteType;
    secondaryProp: SpriteType;
    palette: TrackPalette;
    sections: TrackSection[];
}

export const TRACKS: TrackConfig[] = [
    {
        id: 'pacific-coast',
        name: 'PACIFIC COAST',
        location: 'Highway 1, California',
        difficulty: 'LEVEL 1 • CLASSIC',
        level: 1,
        firstPlacePrize: 1000,
        rivalSpeedMult: 0.94,
        description: 'Sunlit ocean cliffs, sweeping coastal bends, palm-lined straights, and brisk highway traffic.',
        distanceMiles: 3.4,
        lanes: 3,
        trafficCount: 16,
        policeCount: 2,
        rivalCount: 11,
        primaryTree: SpriteType.PALM,
        secondaryProp: SpriteType.BUSH,
        palette: {
            skyTop: '#1E6FD9',
            skyMid: '#4DA6F5',
            skyBottom: '#BCE6FF',
            sunColor: '#FFF5B8',
            sunGlow: 'rgba(255, 240, 160, 0.35)',
            cloudColor: '#F6FAFF',
            farHillColor: '#3C6EA5',
            farHillHighlight: '#5A8CC2',
            nearHillColor: '#488A44',
            nearHillHighlight: '#67AD5A',
            horizonStyle: 'ocean',
            waterColor: '#1E78B8',
            fogColor: '#9ED6F8',
            light: {
                road: '#626770',
                grass: '#5DA045',
                rumble: '#D13B32',
                shoulder: '#C9B182',
                lane: '#EDEDED',
                centerLine: '#F5C438'
            },
            dark: {
                road: '#555A62',
                grass: '#4D8A38',
                rumble: '#F0F0F0',
                shoulder: '#B59D70',
                centerLine: '#E2B32E'
            }
        },
        sections: [
            { type: 'straight', length: 32 },
            { type: 'curve', length: 65, curve: 2.2 },
            { type: 'hill', length: 55, height: 14 },
            { type: 'curve', length: 75, curve: -2.6, height: -8 },
            { type: 'crestJump', length: 42, height: 22 },
            { type: 'scurve', length: 40 },
            { type: 'straight', length: 35 },
            { type: 'curve', length: 80, curve: 3.2, height: 12 },
            { type: 'rolling', length: 28, height: 14 },
            { type: 'curve', length: 75, curve: -3.0, height: -12 },
            { type: 'bumps', length: 22 },
            { type: 'crestJump', length: 42, height: 26 },
            { type: 'scurve', length: 42 },
            { type: 'curve', length: 70, curve: 2.4, height: -10 },
            { type: 'straight', length: 45 }
        ]
    },
    {
        id: 'sierra-nevada',
        name: 'SIERRA NEVADA',
        location: 'Alpine Pass, Sierra Range',
        difficulty: 'LEVEL 2 • ALPINE',
        level: 2,
        firstPlacePrize: 1800,
        rivalSpeedMult: 1.0,
        description: 'Steep mountain crests, blind hairpin curves, dense pine canyons, heavy traffic, and aggressive cops.',
        distanceMiles: 4.1,
        lanes: 3,
        trafficCount: 20,
        policeCount: 3,
        rivalCount: 11,
        primaryTree: SpriteType.TREE,
        secondaryProp: SpriteType.ROCK,
        palette: {
            skyTop: '#244A8F',
            skyMid: '#5882BE',
            skyBottom: '#D6B89E',
            sunColor: '#FFE099',
            sunGlow: 'rgba(255, 198, 120, 0.35)',
            cloudColor: '#F3ECE4',
            farHillColor: '#4A5578',
            farHillHighlight: '#DCE4F2',
            nearHillColor: '#2A5934',
            nearHillHighlight: '#3E7847',
            horizonStyle: 'snow',
            fogColor: '#BFA995',
            light: {
                road: '#5A5E66',
                grass: '#3E6E36',
                rumble: '#D88224',
                shoulder: '#8B7968',
                lane: '#E8E8E8',
                centerLine: '#F5C438'
            },
            dark: {
                road: '#4E525A',
                grass: '#325C2B',
                rumble: '#EAEAEA',
                shoulder: '#7A6958',
                centerLine: '#E2B32E'
            }
        },
        sections: [
            { type: 'straight', length: 30 },
            { type: 'hill', length: 58, height: 22 },
            { type: 'curve', length: 70, curve: -3.4, height: 12 },
            { type: 'crestJump', length: 38, height: 28 },
            { type: 'curve', length: 75, curve: 3.8, height: -16 },
            { type: 'bumps', length: 24 },
            { type: 'scurve', length: 44 },
            { type: 'hill', length: 62, height: 26 },
            { type: 'curve', length: 80, curve: -4.0, height: -20 },
            { type: 'rolling', length: 30, height: 18 },
            { type: 'crestJump', length: 40, height: 30 },
            { type: 'curve', length: 75, curve: 3.5, height: 12 },
            { type: 'scurve', length: 45 },
            { type: 'curve', length: 70, curve: -3.2, height: -14 },
            { type: 'straight', length: 50 }
        ]
    },
    {
        id: 'redwood-forest',
        name: 'REDWOOD FOREST',
        location: 'Humboldt Canyon, N. California',
        difficulty: 'LEVEL 3 • TECHNICAL',
        level: 3,
        firstPlacePrize: 2800,
        rivalSpeedMult: 1.07,
        description: 'Misty emerald canopy, towering giant redwoods, relentless technical S-curves, and tight shoulders.',
        distanceMiles: 4.6,
        lanes: 3,
        trafficCount: 22,
        policeCount: 3,
        rivalCount: 11,
        primaryTree: SpriteType.REDWOOD,
        secondaryProp: SpriteType.BUSH,
        palette: {
            skyTop: '#1A4B4E',
            skyMid: '#3C7A72',
            skyBottom: '#A6D1BC',
            sunColor: '#E8F7C8',
            sunGlow: 'rgba(200, 240, 195, 0.32)',
            cloudColor: '#DCECE4',
            farHillColor: '#1F4938',
            farHillHighlight: '#356E55',
            nearHillColor: '#163A26',
            nearHillHighlight: '#27593C',
            horizonStyle: 'forest',
            fogColor: '#8FBAA5',
            light: {
                road: '#52575E',
                grass: '#2D5E32',
                rumble: '#C84B28',
                shoulder: '#6E5540',
                lane: '#E2E6E2',
                centerLine: '#F5C438'
            },
            dark: {
                road: '#464B52',
                grass: '#224A27',
                rumble: '#E4E4DC',
                shoulder: '#5C4533',
                centerLine: '#E0B22B'
            }
        },
        sections: [
            { type: 'straight', length: 26 },
            { type: 'scurve', length: 46 },
            { type: 'curve', length: 72, curve: 3.6, height: 14 },
            { type: 'bumps', length: 24 },
            { type: 'curve', length: 82, curve: -4.1, height: -14 },
            { type: 'crestJump', length: 40, height: 24 },
            { type: 'scurve', length: 50 },
            { type: 'rolling', length: 34, height: 18 },
            { type: 'curve', length: 84, curve: 4.2, height: 16 },
            { type: 'hill', length: 56, height: 20 },
            { type: 'curve', length: 80, curve: -3.8, height: -16 },
            { type: 'scurve', length: 46 },
            { type: 'crestJump', length: 38, height: 26 },
            { type: 'curve', length: 72, curve: 3.4, height: -10 },
            { type: 'straight', length: 46 }
        ]
    },
    {
        id: 'napa-valley',
        name: 'NAPA VALLEY',
        location: 'Wine Country, Sunset Route',
        difficulty: 'LEVEL 4 • HIGH SPEED',
        level: 4,
        firstPlacePrize: 4200,
        rivalSpeedMult: 1.14,
        description: 'Golden-hour vineyard hills, cypress avenues, high-speed blind crests, and dense commuter traffic.',
        distanceMiles: 5.1,
        lanes: 3,
        trafficCount: 28,
        policeCount: 3,
        rivalCount: 11,
        primaryTree: SpriteType.CYPRESS,
        secondaryProp: SpriteType.BUSH,
        palette: {
            skyTop: '#4A2C6B',
            skyMid: '#C85A4B',
            skyBottom: '#FFD27D',
            sunColor: '#FFF0A0',
            sunGlow: 'rgba(255, 200, 100, 0.45)',
            cloudColor: '#FFE4C2',
            farHillColor: '#6E4157',
            farHillHighlight: '#9E5E66',
            nearHillColor: '#5B6B2E',
            nearHillHighlight: '#859640',
            horizonStyle: 'vineyard',
            fogColor: '#E8AC78',
            light: {
                road: '#5D5862',
                grass: '#6F8234',
                rumble: '#C93838',
                shoulder: '#BA9B6E',
                lane: '#F4ECE0',
                centerLine: '#FFCA3A'
            },
            dark: {
                road: '#504C55',
                grass: '#5E702A',
                rumble: '#F5ECD8',
                shoulder: '#A6885E',
                centerLine: '#E8B52E'
            }
        },
        sections: [
            { type: 'straight', length: 34 },
            { type: 'crestJump', length: 40, height: 28 },
            { type: 'curve', length: 78, curve: 3.5, height: 10 },
            { type: 'rolling', length: 36, height: 22 },
            { type: 'curve', length: 84, curve: -3.9, height: -14 },
            { type: 'straight', length: 44 },
            { type: 'scurve', length: 48 },
            { type: 'crestJump', length: 42, height: 30 },
            { type: 'curve', length: 86, curve: 4.0, height: 16 },
            { type: 'bumps', length: 26 },
            { type: 'curve', length: 84, curve: -4.2, height: -18 },
            { type: 'rolling', length: 34, height: 20 },
            { type: 'crestJump', length: 40, height: 28 },
            { type: 'scurve', length: 48 },
            { type: 'curve', length: 76, curve: 3.4, height: -10 },
            { type: 'straight', length: 50 }
        ]
    },
    {
        id: 'desert-highway',
        name: 'DESERT HIGHWAY',
        location: 'Mojave Badlands, Route 66',
        difficulty: 'LEVEL 5 • EXTREME',
        level: 5,
        firstPlacePrize: 6500,
        rivalSpeedMult: 1.22,
        description: 'Scorching red-rock mesas, saguaro badlands, 180 MPH straights, brutal hairpins, and 4 cop patrols.',
        distanceMiles: 5.8,
        lanes: 3,
        trafficCount: 30,
        policeCount: 4,
        rivalCount: 11,
        primaryTree: SpriteType.CACTUS,
        secondaryProp: SpriteType.ROCK,
        palette: {
            skyTop: '#291B4D',
            skyMid: '#B8422C',
            skyBottom: '#FFB966',
            sunColor: '#FFF3B0',
            sunGlow: 'rgba(255, 165, 80, 0.45)',
            cloudColor: '#FFD6A5',
            farHillColor: '#8F3E2A',
            farHillHighlight: '#C9633B',
            nearHillColor: '#A85A32',
            nearHillHighlight: '#D4804A',
            horizonStyle: 'mesa',
            fogColor: '#E89B62',
            light: {
                road: '#4F4C54',
                grass: '#C98A4B',
                rumble: '#D84315',
                shoulder: '#A66B38',
                lane: '#F5E9D6',
                centerLine: '#FFD54F'
            },
            dark: {
                road: '#444149',
                grass: '#B87B3E',
                rumble: '#F5E6D3',
                shoulder: '#915C2E',
                centerLine: '#E6BD3E'
            }
        },
        sections: [
            { type: 'straight', length: 38 },
            { type: 'curve', length: 82, curve: -4.2, height: 14 },
            { type: 'crestJump', length: 42, height: 32 },
            { type: 'scurve', length: 52 },
            { type: 'straight', length: 48 },
            { type: 'curve', length: 88, curve: 4.5, height: -16 },
            { type: 'bumps', length: 28 },
            { type: 'hill', length: 64, height: 26 },
            { type: 'curve', length: 90, curve: -4.6, height: -20 },
            { type: 'crestJump', length: 42, height: 34 },
            { type: 'rolling', length: 36, height: 22 },
            { type: 'scurve', length: 54 },
            { type: 'curve', length: 86, curve: 4.4, height: 18 },
            { type: 'crestJump', length: 40, height: 30 },
            { type: 'curve', length: 82, curve: -4.0, height: -18 },
            { type: 'straight', length: 56 }
        ]
    }
];
