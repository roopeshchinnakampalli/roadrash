const PREVENT_DEFAULT_KEYS = new Set([
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    ' ',
    'Spacebar'
]);

export class Input {
    private keys: Record<string, boolean> = {};
    private justPressed: Record<string, boolean> = {};
    private onAnyInputCallbacks: Array<() => void> = [];

    constructor() {
        window.addEventListener('keydown', (e) => {
            if (PREVENT_DEFAULT_KEYS.has(e.key)) {
                e.preventDefault();
            }
            const k = this.normalize(e.key);
            if (!this.keys[k]) {
                this.justPressed[k] = true;
            }
            this.keys[k] = true;
            this.notifyAnyInput();
        });

        window.addEventListener('keyup', (e) => {
            const k = this.normalize(e.key);
            this.keys[k] = false;
        });

        window.addEventListener('blur', () => {
            this.keys = {};
            this.justPressed = {};
        });

        window.addEventListener('pointerdown', () => {
            this.notifyAnyInput();
        });
    }

    private normalize(key: string): string {
        if (key === ' ') return 'Space';
        return key.length === 1 ? key.toLowerCase() : key;
    }

    public onFirstInput(cb: () => void) {
        this.onAnyInputCallbacks.push(cb);
    }

    private notifyAnyInput() {
        if (this.onAnyInputCallbacks.length > 0) {
            const cbs = this.onAnyInputCallbacks.splice(0);
            for (const cb of cbs) cb();
        }
    }

    public isKeyDown(key: string): boolean {
        return !!this.keys[this.normalize(key)];
    }

    public wasJustPressed(key: string): boolean {
        return !!this.justPressed[this.normalize(key)];
    }

    public clearJustPressed() {
        this.justPressed = {};
    }

    // Semantic driving & combat helpers
    public isAccelerating(): boolean {
        return this.isKeyDown('ArrowUp') || this.isKeyDown('w');
    }

    public isBraking(): boolean {
        return this.isKeyDown('ArrowDown');
    }

    public isSteeringLeft(): boolean {
        return this.isKeyDown('ArrowLeft');
    }

    public isSteeringRight(): boolean {
        return this.isKeyDown('ArrowRight');
    }

    public isPunchPressed(): boolean {
        return this.wasJustPressed('a') || this.wasJustPressed('z') || this.wasJustPressed('Space');
    }

    public isKickPressed(): boolean {
        return this.wasJustPressed('s') || this.wasJustPressed('x');
    }

    public isNitroPressed(): boolean {
        return this.wasJustPressed('Shift') || this.wasJustPressed('n');
    }
}
