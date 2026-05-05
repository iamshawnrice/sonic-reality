import { rand, clamp } from './util.js';

export class ComboPopup {
    constructor(text, x, y, opts = {}) {
        this.text = text; this.x = x; this.y = y;
        this.life = opts.life || 1.2; this.maxLife = this.life;
        this.color = opts.color || '#ffd700';
        this.size = opts.size || 28;
        this.tilt = opts.tilt ?? rand(-0.2, 0.2);
        this.vy = opts.vy ?? -50;
        this.alive = true;
    }
    update(dt) {
        this.life -= dt;
        this.y += this.vy * dt;
        this.vy += 30 * dt;
        if (this.life <= 0) this.alive = false;
    }
    draw(ctx, cameraX) {
        const t = this.life / this.maxLife;
        const a = clamp(t * 1.3, 0, 1);
        const scale = 1 + (1 - t) * 0.3;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(this.x - cameraX, this.y);
        ctx.rotate(this.tilt);
        ctx.scale(scale, scale);
        ctx.font = `900 ${this.size}px "Arial Black", Arial, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#000';
        ctx.strokeText(this.text, 0, 0);
        ctx.fillStyle = this.color;
        ctx.fillText(this.text, 0, 0);
        ctx.restore();
    }
}
