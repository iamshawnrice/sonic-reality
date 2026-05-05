export class AudioEngine {
    constructor() { this.ctx = null; this.muted = false; }
    ensure() {
        if (this.ctx) return;
        try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); }
        catch (e) { this.ctx = null; }
    }
    blip(freq, dur, type = 'square', startGain = 0.12) {
        if (this.muted) return;
        this.ensure(); if (!this.ctx) return;
        const t0 = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        g.gain.setValueAtTime(startGain, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
        osc.connect(g).connect(this.ctx.destination);
        osc.start(t0); osc.stop(t0 + dur);
    }
    sweep(f1, f2, dur, type = 'square', startGain = 0.12) {
        if (this.muted) return;
        this.ensure(); if (!this.ctx) return;
        const t0 = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f1, t0);
        osc.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
        g.gain.setValueAtTime(startGain, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
        osc.connect(g).connect(this.ctx.destination);
        osc.start(t0); osc.stop(t0 + dur);
    }
    chord(freqs, dur, type = 'square', startGain = 0.06) {
        if (this.muted) return;
        this.ensure(); if (!this.ctx) return;
        freqs.forEach((f) => {
            const t0 = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = type;
            osc.frequency.value = f;
            g.gain.setValueAtTime(startGain, t0);
            g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
            osc.connect(g).connect(this.ctx.destination);
            osc.start(t0); osc.stop(t0 + dur);
        });
    }
    jump()    { this.sweep(220, 880, 0.13, 'square', 0.1); }
    ring()    { this.blip(987.77, 0.06, 'sine', 0.15); setTimeout(() => this.blip(1318.51, 0.1, 'sine', 0.15), 50); }
    stomp()   { this.sweep(180, 60, 0.18, 'sawtooth', 0.18); }
    powerUp() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.blip(f, 0.1, 'square', 0.14), i * 55)); }
    hit()     { this.sweep(440, 110, 0.25, 'sawtooth', 0.18); }
    finish()  { this.chord([523.25, 659.25, 783.99, 1046.5], 1.2, 'square', 0.07); }
    countdown(){ this.blip(660, 0.12, 'square', 0.18); }
    go()      { this.blip(880, 0.3, 'square', 0.22); }
    boom()    { this.sweep(120, 30, 0.35, 'sawtooth', 0.25); }
    select()  { this.blip(880, 0.06, 'square', 0.12); }
    deny()    { this.sweep(220, 110, 0.2, 'sawtooth', 0.15); }
    rocket()  { this.sweep(400, 1200, 0.08, 'square', 0.1); }
}
