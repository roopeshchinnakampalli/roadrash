export enum SpriteType {
    TREE = 'TREE',
    PALM = 'PALM',
    REDWOOD = 'REDWOOD',
    CYPRESS = 'CYPRESS',
    CACTUS = 'CACTUS',
    SIGN = 'SIGN',
    SIGN_LEFT = 'SIGN_LEFT',
    SIGN_RIGHT = 'SIGN_RIGHT',
    POLE = 'POLE',
    BUSH = 'BUSH',
    ROCK = 'ROCK',
    BILLBOARD = 'BILLBOARD',
    START_BANNER = 'START_BANNER',
    FINISH_BANNER = 'FINISH_BANNER'
}

export interface Sprite {
    type: SpriteType;
    offset: number; // Normalized road-width offset from center (|offset| > 1 is off-road)
    variant?: number;
    collidable?: boolean;
}
