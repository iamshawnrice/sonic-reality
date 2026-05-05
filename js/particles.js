import { rand, choose, clamp } from './util.js';

export class Particle {
    constructor(opts) { Object.assign(this, opts); this.alive = true; this.maxLife = this.life; }
    update(dt) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.vy += (this.gravity || 0) * dt;
        if (this.drag) { this.vx *= Math.pow(this.drag, dt * 60); this.vy *= Math.pow(this.drag, dt * 60); }
        if (this.rotSpeed) this.rot = (this.rot || 0) + this.rotSpeed * dt;
        this.life -= dt;
        if (this.life <= 0) this.alive = false;
    }
    draw(ctx, cameraX) {
        const x = this.x - cameraX;
        const a = clamp(this.life / this.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = this.color;
        if (this.shape === 'square') {
            ctx.translate(x, this.y);
            if (this.rot) ctx.rotate(this.rot);
            ctx.fillRect(-this.size / 2, -this.size / 2 * (this.aspect || 1), this.size, this.size * (this.aspect || 1));
        } else {
            ctx.beginPath();
            ctx.arc(x, this.y, this.size * a, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
}

export class ParticleSystem {
    constructor() { this.particles = []; }
    spawn(opts) { this.particles.push(new Particle(opts)); }
    update(dt) {
        for (const p of this.particles) p.update(dt);
        this.particles = this.particles.filter(p => p.alive);
    }
    draw(ctx, cameraX) { for (const p of this.particles) p.draw(ctx, cameraX); }
    emitDust(x, y) {
        for (let i = 0; i < 3; i++) this.spawn({
            x: x + rand(-5, 5), y, vx: rand(-100, -30), vy: rand(-50, -10),
            gravity: 200, life: rand(0.3, 0.6), size: rand(3, 6), color: '#cdb38b'
        });
    }
    emitSparkle(x, y) {
        for (let i = 0; i < 14; i++) {
            const ang = rand(0, Math.PI * 2);
            const sp = rand(60, 200);
            this.spawn({
                x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
                gravity: 0, drag: 0.92, life: rand(0.4, 0.8), size: rand(3, 6),
                color: choose(['#fff84a', '#ffd700', '#ffffff', '#ffaa00']),
            });
        }
    }
    emitExplosion(x, y, color = '#ff8c00') {
        for (let i = 0; i < 36; i++) {
            const ang = rand(0, Math.PI * 2);
            const sp = rand(80, 320);
            this.spawn({
                x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 80,
                gravity: 280, life: rand(0.4, 1.0), size: rand(4, 11),
                color: choose([color, '#ff4500', '#ffd700', '#ffffff', '#222', '#ff7700']),
            });
        }
    }
    emitRingScatter(x, y) {
        for (let i = 0; i < 10; i++) {
            const ang = rand(-Math.PI, 0);
            const sp = rand(150, 280);
            this.spawn({
                x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
                gravity: 400, life: rand(0.6, 1.0), size: 6,
                color: '#ffd700', shape: 'square', rot: rand(0, Math.PI*2), rotSpeed: rand(-8, 8),
            });
        }
    }
    emitFlame(x, y) {
        for (let i = 0; i < 2; i++) this.spawn({
            x: x + rand(-6, 6), y: y + rand(-3, 3),
            vx: rand(-160, -60), vy: rand(-40, 10),
            gravity: -80, life: rand(0.18, 0.4), size: rand(5, 10),
            color: choose(['#ff4500', '#ffa500', '#ffff00', '#ffffff']),
        });
    }
    emitConfetti(width, height) {
        for (let i = 0; i < 260; i++) {
            this.spawn({
                x: rand(0, width), y: rand(-200, -10),
                vx: rand(-60, 60), vy: rand(50, 220),
                gravity: 80, life: rand(2, 4.5), size: rand(4, 8),
                color: choose(['#ff5252','#ff9800','#ffeb3b','#4caf50','#03a9f4','#9c27b0','#ffffff','#ff3df0']),
                shape: 'square', rot: rand(0, Math.PI*2), rotSpeed: rand(-6, 6), aspect: rand(0.4, 1.4),
            });
        }
    }
    emitTrail(x, y, color = 'rgba(0,191,255,0.85)') {
        this.spawn({ x, y, vx: rand(-40, -100), vy: rand(-15, 15), life: 0.3, size: rand(8, 14), color });
    }
    emitGold(x, y) {
        for (let i = 0; i < 6; i++) this.spawn({
            x, y, vx: rand(-80, 80), vy: rand(-150, -40),
            gravity: 280, life: rand(0.4, 0.8), size: rand(3, 6), color: choose(['#ffd700','#ffeb3b','#ffffff']),
        });
    }
}
