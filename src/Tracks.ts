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
        difficulty: 'LEVEL 2 • INTENSE',
        description: 'Steep mountain crests, blind hairpin curves, dense pine canyons, heavy traffic, and aggressive cops.',
        distanceMiles: 4.1,
        lanes: 3,
        trafficCount: 22,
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
            farHillHighlight: '#DCE4F2', // Snow caps!
            nearHillColor: '#2A5934',
            nearHillHighlight: '#3E7847',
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
    }
];
