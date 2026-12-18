export const SCREEN_WIDTH = 800;
export const SCREEN_HEIGHT = 600;
export const DASHBOARD_HEIGHT = 104;
export const VIEWPORT_HEIGHT = SCREEN_HEIGHT - DASHBOARD_HEIGHT; // 496
export const HORIZON_Y = 248;
export const Y_SCALE = 252;

export const FPS = 60;
export const STEP = 1 / FPS;

export const ROAD_WIDTH = 1700;
export const SEGMENT_LENGTH = 200;
export const RUMBLE_LENGTH = 3;
export const DRAW_DISTANCE = 220;
export const FIELD_OF_VIEW = 100;
export const CAMERA_HEIGHT = 1000;
export const CAMERA_DEPTH = 1 / Math.tan(((FIELD_OF_VIEW / 2) * Math.PI) / 180);
export const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;

export const MAX_SPEED_WORLD = 13500; // world units/sec (~145 MPH top speed)
export const WORLD_TO_MPH = 145 / MAX_SPEED_WORLD;

export type WeaponType = 'none' | 'club' | 'chain';

export interface SegmentColor {
    road: string;
    grass: string;
    rumble: string;
    shoulder: string;
    lane?: string;
    centerLine?: string;
    checkered?: boolean;
}

export const COLORS = {
    SKY: '#58A8E8',
    FOG: '#88C8F0',
    LIGHT: {
        road: '#646870',
        grass: '#4A8F3A',
        rumble: '#C9302C',
        shoulder: '#B59E7A',
        lane: '#ECECEC',
        centerLine: '#F5C542'
    } as SegmentColor,
    DARK: {
        road: '#585C64',
        grass: '#3E7B30',
        rumble: '#EFEFEF',
        shoulder: '#A38C68',
        centerLine: '#E6B635'
    } as SegmentColor,
    START: {
        road: '#FFFFFF',
        grass: '#4A8F3A',
        rumble: '#C9302C',
        shoulder: '#B59E7A',
        checkered: true
    } as SegmentColor,
    FINISH: {
        road: '#FFFFFF',
        grass: '#4A8F3A',
        rumble: '#111111',
        shoulder: '#B59E7A',
        checkered: true
    } as SegmentColor
};
