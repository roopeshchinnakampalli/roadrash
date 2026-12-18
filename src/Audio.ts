/**
 * Zero-dependency Web Audio API retro sound engine:
 * - Continuous RPM-modulated superbike engine synth
 * - Combat impacts (punch, kick, club, chain, steal), wipeout crash, jump land
 * - Distance-modulated police siren
 * - Countdown tones, finish fanfare, and optional 90s Genesis/DOS synth-rock loop
 */
export class AudioEngine {
    private ctx: AudioContext | null = null;
    private masterGain: GainNode | null = null;
    private engineOsc1: OscillatorNode | null = null;
    private engineOsc2: OscillatorNode | null = null;
    private engineGain: GainNode | null = null;
    private engineFilter: BiquadFilterNode | null = null;
    private sirenOsc: OscillatorNode | null = null;
    private sirenGain: GainNode | null = null;

    public muted: boolean = false;
    public musicEnabled: boolean = true;
    private unlocked: boolean = false;
    private musicTimer: number = 0;
    private musicStep: number = 0;
    private sirenPhase: number = 0;

    public unlock() {
        if (this.unlocked) {
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
            return;
        }
        try {
            const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            if (!AudioCtx) return;
            this.ctx = new AudioCtx();
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = this.muted ? 0 : 0.42;
            this.masterGain.connect(this.ctx.destination);

            // Continuous motorcycle engine
            this.engineFilter = this.ctx.createBiquadFilter();
            this.engineFilter.type = 'lowpass';
            this.engineFilter.frequency.value = 340;
            this.engineGain = this.ctx.createGain();
            this.engineGain.gain.value = 0;

            this.engineOsc1 = this.ctx.createOscillator();
            this.engineOsc1.type = 'sawtooth';
            this.engineOsc1.frequency.value = 55;

            this.engineOsc2 = this.ctx.createOscillator();
            this.engineOsc2.type = 'square';
            this.engineOsc2.frequency.value = 110;

            const subGain = this.ctx.createGain();
            subGain.gain.value = 0.28;
            this.engineOsc1.connect(this.engineFilter);
            this.engineOsc2.connect(subGain);
            subGain.connect(this.engineFilter);
            this.engineFilter.connect(this.engineGain);
            this.engineGain.connect(this.masterGain);

            this.engineOsc1.start();
            this.engineOsc2.start();

            // Continuous police siren oscillator (gain 0 unless cop nearby)
            this.sirenOsc = this.ctx.createOscillator();
            this.sirenOsc.type = 'triangle';
            this.sirenOsc.frequency.value = 660;
            this.sirenGain = this.ctx.createGain();
            this.sirenGain.gain.value = 0;
            this.sirenOsc.connect(this.sirenGain);
            this.sirenGain.connect(this.masterGain);
            this.sirenOsc.start();

            this.unlocked = true;
        } catch {
            // AudioContext unavailable in restricted environments
        }
    }

    public toggleMute(): boolean {
        this.muted = !this.muted;
        if (this.masterGain && this.ctx) {
            this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.03);
        }
        return this.muted;
    }

    public updateContinuous(
        dt: number,
        activeRacing: boolean,
        rpm: number,
        gear: number,
        speedRatio: number,
        crashed: boolean,
        policeProximity: number // 0..1
    ) {
        if (!this.ctx || !this.engineOsc1 || !this.engineOsc2 || !this.engineGain || !this.engineFilter) return;

        const now = this.ctx.currentTime;
        if (!activeRacing || crashed) {
            this.engineGain.gain.setTargetAtTime(0, now, 0.08);
        } else {
            const baseFreq = 46 + gear * 12 + rpm * 128;
            this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.04);
            this.engineOsc2.frequency.setTargetAtTime(baseFreq * 1.5, now, 0.04);
            this.engineFilter.frequency.setTargetAtTime(240 + rpm * 750 + speedRatio * 300, now, 0.05);
            this.engineGain.gain.setTargetAtTime(0.08 + speedRatio * 0.11, now, 0.05);
        }

        // Police siren wail
        if (this.sirenOsc && this.sirenGain) {
            if (activeRacing && policeProximity > 0.05) {
                this.sirenPhase += dt * 4.5;
                const sirenFreq = 640 + Math.sin(this.sirenPhase) * 230;
                this.sirenOsc.frequency.setTargetAtTime(sirenFreq, now, 0.02);
                this.sirenGain.gain.setTargetAtTime(policeProximity * 0.14, now, 0.06);
            } else {
                this.sirenGain.gain.setTargetAtTime(0, now, 0.08);
            }
        }

        // Retro 90s Genesis/DOS driving bassline during race
        if (activeRacing && this.musicEnabled && !this.muted) {
            this.musicTimer -= dt;
            if (this.musicTimer <= 0) {
                this.musicTimer = 0.145; // ~103 BPM 16th-note pulse
                this.playMusicStep(this.musicStep);
                this.musicStep = (this.musicStep + 1) % 32;
            }
        }
    }

    private playMusicStep(step: number) {
        if (!this.ctx || !this.masterGain) return;
        // Classic 90s E-minor / G / A / B driving rock riff
        const bassNotes = [
            82.41, 82.41, 0, 82.41, 98.0, 0, 110.0, 82.41,
            82.41, 82.41, 0, 123.47, 110.0, 0, 98.0, 73.42,
            82.41, 82.41, 0, 82.41, 98.0, 0, 110.0, 123.47,
            130.81, 0, 123.47, 110.0, 98.0, 0, 110.0, 73.42
        ];
        const freq = bassNotes[step];
        const now = this.ctx.currentTime;

        if (freq > 0) {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, now);
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.value = 620;
            g.gain.setValueAtTime(0.09, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
            osc.connect(filter);
            filter.connect(g);
            g.connect(this.masterGain);
            osc.start(now);
            osc.stop(now + 0.135);
        }

        // Punchy synth kick on beats 0, 4, 8, 12... and snare hi-hat pulse
        if (step % 4 === 0) {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(125, now);
            osc.frequency.exponentialRampToValueAtTime(38, now + 0.09);
            g.gain.setValueAtTime(0.14, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
            osc.connect(g);
            g.connect(this.masterGain);
            osc.start(now);
            osc.stop(now + 0.11);
        } else if (step % 4 === 2) {
            this.playNoiseBurst(0.045, 0.045, 2400);
        }
    }

    public playSwing() {
        this.playNoiseBurst(0.08, 0.12, 950);
    }

    public playHit(heavy: boolean) {
        if (!this.ctx || !this.masterGain) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = heavy ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(heavy ? 220 : 170, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + (heavy ? 0.18 : 0.12));
        g.gain.setValueAtTime(heavy ? 0.34 : 0.26, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.2 : 0.13));
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.21);
        this.playNoiseBurst(0.09, heavy ? 0.24 : 0.15, heavy ? 1400 : 800);
    }

    public playWeaponSteal() {
        this.playTone(523.25, 0.08, 'square', 0.18, 0);
        this.playTone(783.99, 0.14, 'square', 0.2, 0.07);
    }

    public playCrash() {
        this.playNoiseBurst(0.45, 0.34, 650);
        this.playTone(110, 0.35, 'sawtooth', 0.24, 0, 32);
    }

    public playJumpLand() {
        this.playTone(115, 0.12, 'triangle', 0.22, 0, 48);
    }

    public playCountdown(go: boolean) {
        this.playTone(go ? 880 : 440, go ? 0.32 : 0.14, 'square', 0.22, 0);
    }

    public playFinish() {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((n, idx) => this.playTone(n, 0.16, 'square', 0.2, idx * 0.11));
    }

    public playBusted() {
        this.playTone(720, 0.2, 'sawtooth', 0.24, 0, 460);
        this.playTone(720, 0.25, 'sawtooth', 0.24, 0.22, 340);
    }

    public playMenuTick() {
        this.playTone(620, 0.05, 'square', 0.12, 0);
    }

    public playNitro() {
        this.playNoiseBurst(0.35, 0.25, 1600);
        this.playTone(180, 0.3, 'sawtooth', 0.2, 0, 520);
    }

    public playPurchase() {
        this.playTone(587.33, 0.09, 'square', 0.18, 0);
        this.playTone(880, 0.16, 'square', 0.22, 0.08);
    }

    private playTone(
        freq: number,
        duration: number,
        type: OscillatorType,
        volume: number,
        delay: number,
        endFreq?: number
    ) {
        if (!this.ctx || !this.masterGain) return;
        const start = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, start);
        if (endFreq) {
            osc.frequency.exponentialRampToValueAtTime(endFreq, start + duration);
        }
        g.gain.setValueAtTime(volume, start);
        g.gain.exponentialRampToValueAtTime(0.001, start + duration);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(start);
        osc.stop(start + duration + 0.02);
    }

    private playNoiseBurst(duration: number, volume: number, filterFreq: number) {
        if (!this.ctx || !this.masterGain) return;
        const bufferSize = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = filterFreq;

        const g = this.ctx.createGain();
        const now = this.ctx.currentTime;
        g.gain.setValueAtTime(volume, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + duration);

        src.connect(filter);
        filter.connect(g);
        g.connect(this.masterGain);
        src.start(now);
        src.stop(now + duration + 0.01);
    }
}
