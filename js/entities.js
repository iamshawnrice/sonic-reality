import { rand, choose } from './util.js';

export class Ring {
    constructor(x, y) {
        this.x = x; this.y = y;
        this.width = 18; this.height = 18;
        this.collected = false;
        this.spinPhase = rand(0, Math.PI * 2);
        this.bobPhase = rand(0, Math.PI * 2);
    }
    update(dt, t, magnetTarget) {
        if (this.collected) return;
        this.spinPhase += dt * 6;
        this.bobPhase += dt * 3;
        if (magnetTarget) {
            const dx = magnetTarget.cx - (this.x + this.width / 2);
            const dy = magnetTarget.cy - (this.y + this.height / 2);
            const dist = Math.hypot(dx, dy);
            if (dist < 220) {
                const pull = 600 * (1 - dist / 220);
                this.x += (dx / dist) * pull * dt;
                this.y += (dy / dist) * pull * dt;
            }
        }
    }
    draw(ctx, cameraX) {
        if (this.collected) return;
        const sx = this.x - cameraX;
        const bob = Math.sin(this.bobPhase) * 3;
        const cy = this.y + this.height / 2 + bob;
        const cx = sx + this.width / 2;
        // Spin: width modulates with cos(phase)
        const w = Math.abs(Math.cos(this.spinPhase)) * (this.width / 2) + 2;
        ctx.save();
        // glow
        ctx.shadowColor = '#fff84a';
        ctx.shadowBlur = 8;
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
        ctx.ellipse(cx, cy, w, this.height / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        // inner hole (back)
        ctx.fillStyle = '#b8860b';
        ctx.beginPath();
        ctx.ellipse(cx, cy, w * 0.55, this.height * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();
        // highlight
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath();
        ctx.ellipse(cx - w * 0.3, cy - this.height * 0.2, w * 0.2, this.height * 0.15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}


// ----------------------------------------------------------------------------
// PowerUp box and active effects
// ----------------------------------------------------------------------------
export const POWERUP_TYPES = ['speed', 'shield', 'magnet', 'star'];
export const POWERUP_COLORS = {
    speed:  '#ff4500',
    shield: '#00bfff',
    magnet: '#ff3b30',
    star:   '#ffd700',
};
export const POWERUP_DURATION = {
    speed:  5,
    magnet: 8,
    star:   5,
    shield: Infinity, // until consumed
};
export const POWERUP_LABEL = {
    speed: 'SPEED!', shield: 'SHIELD!', magnet: 'MAGNET!', star: 'INVINCIBLE!',
};

export class PowerUpBox {
    constructor(x, y, type = null) {
        this.x = x; this.y = y;
        this.width = 32; this.height = 32;
        this.type = type || choose(POWERUP_TYPES);
        this.alive = true;
        this.bobPhase = rand(0, Math.PI * 2);
        this.spinPhase = rand(0, Math.PI * 2);
    }
    update(dt) {
        this.bobPhase += dt * 2.5;
        this.spinPhase += dt * 3;
    }
    draw(ctx, cameraX, assets) {
        if (!this.alive) return;
        const sx = this.x - cameraX;
        const bob = Math.sin(this.bobPhase) * 4;
        const sy = this.y + bob;
        ctx.save();
        // glow halo
        const grad = ctx.createRadialGradient(sx + 16, sy + 16, 4, sx + 16, sy + 16, 30);
        grad.addColorStop(0, POWERUP_COLORS[this.type] + 'aa');
        grad.addColorStop(1, POWERUP_COLORS[this.type] + '00');
        ctx.fillStyle = grad;
        ctx.fillRect(sx - 8, sy - 8, 48, 48);
        // body
        ctx.fillStyle = '#3a3a3a';
        ctx.fillRect(sx, sy, 32, 32);
        // border
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx + 1, sy + 1, 30, 30);
        // type icon: try to crop power-up sprite sheet, else fallback
        const sheet = assets.get('powerups');
        const idx = POWERUP_TYPES.indexOf(this.type);
        if (sheet && sheet.complete && sheet.naturalWidth > 0) {
            const sw = sheet.naturalWidth / 4;
            const sh = sheet.naturalHeight;
            ctx.drawImage(sheet, idx * sw, 0, sw, sh, sx + 4, sy + 4, 24, 24);
        } else {
            ctx.fillStyle = POWERUP_COLORS[this.type];
            ctx.font = 'bold 22px Arial';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('?', sx + 16, sy + 17);
        }
        ctx.restore();
    }
}


// ----------------------------------------------------------------------------
// Badnik enemy
// ----------------------------------------------------------------------------
export class Badnik {
    constructor(x, y, range = 80) {
        this.startX = x;
        this.x = x; this.y = y;
        this.width = 34; this.height = 28;
        this.vx = -50;
        this.range = range;
        this.alive = true;
        this.walkPhase = rand(0, Math.PI * 2);
    }
    update(dt, getGroundY) {
        if (!this.alive) return;
        this.x += this.vx * dt;
        this.walkPhase += dt * 6;
        if (this.x < this.startX - this.range) { this.x = this.startX - this.range; this.vx = -this.vx; }
        if (this.x > this.startX + this.range) { this.x = this.startX + this.range; this.vx = -this.vx; }
        if (getGroundY) this.y = getGroundY(this.x + this.width / 2) - this.height;
    }
    draw(ctx, cameraX) {
        if (!this.alive) return;
        const sx = this.x - cameraX;
        const sy = this.y;
        const bob = Math.sin(this.walkPhase) * 2;
        ctx.save();
        // shadow
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(sx + 17, sy + 32, 14, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        // body (egg-shaped robot)
        ctx.fillStyle = '#7d3c98';
        ctx.beginPath();
        ctx.ellipse(sx + 17, sy + 16 + bob, 16, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        // metallic highlight
        ctx.fillStyle = '#9b59b6';
        ctx.beginPath();
        ctx.ellipse(sx + 13, sy + 12 + bob, 6, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        // eye
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sx + 22, sy + 14 + bob, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff0000';
        ctx.beginPath();
        ctx.arc(sx + 23, sy + 14 + bob, 2.5, 0, Math.PI * 2);
        ctx.fill();
        // antenna
        ctx.strokeStyle = '#444';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(sx + 17, sy + 4 + bob); ctx.lineTo(sx + 17, sy - 2 + bob); ctx.stroke();
        ctx.fillStyle = '#ff0';
        ctx.beginPath(); ctx.arc(sx + 17, sy - 4 + bob, 2, 0, Math.PI * 2); ctx.fill();
        // feet (animated)
        ctx.fillStyle = '#444';
        const f1 = Math.sin(this.walkPhase) * 2;
        const f2 = Math.sin(this.walkPhase + Math.PI) * 2;
        ctx.fillRect(sx + 6, sy + 26 + f1, 8, 4);
        ctx.fillRect(sx + 20, sy + 26 + f2, 8, 4);
        ctx.restore();
    }
}


// ----------------------------------------------------------------------------
// Fireball (dragon attack)
// ----------------------------------------------------------------------------
export class Fireball {
    constructor(x, y, vx, vy) {
        this.x = x; this.y = y;
        this.vx = vx; this.vy = vy;
        this.width = 24; this.height = 24;
        this.alive = true;
        this.exploded = false;
        this.phase = 0;
    }
    update(dt) {
        if (!this.alive) return;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.vy += 320 * dt;
        this.phase += dt * 12;
    }
    draw(ctx, cameraX) {
        if (!this.alive) return;
        const sx = this.x - cameraX + this.width / 2;
        const sy = this.y + this.height / 2;
        const r = this.width / 2 + Math.sin(this.phase) * 1.5;
        ctx.save();
        ctx.shadowColor = '#ff7700';
        ctx.shadowBlur = 20;
        ctx.fillStyle = '#ff4500';
        ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd700';
        ctx.beginPath(); ctx.arc(sx, sy, r * 0.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(sx, sy, r * 0.25, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }
}


// ----------------------------------------------------------------------------
// Dragon boss flyby
// ----------------------------------------------------------------------------
export class Dragon {
    constructor(worldWidth, canvasHeight, assets) {
        this.assets = assets;
        this.width = 200; this.height = 130;
        this.y = 50;
        this.x = worldWidth + 100; // off-screen right
        this.vx = -120;
        this.fireballs = [];
        this.dropTimes = [1.2, 2.6, 4.2]; // seconds after entering
        this.elapsed = 0;
        this.active = false;
        this.exited = false;
        this.flapPhase = 0;
        this.targetWorldX = null;
    }
    trigger(targetWorldX) {
        if (this.active || this.exited) return;
        this.active = true;
        this.targetWorldX = targetWorldX;
        this.x = targetWorldX + 720;
    }
    update(dt) {
        if (!this.active || this.exited) return;
        this.x += this.vx * dt;
        this.flapPhase += dt * 5;
        this.elapsed += dt;
        // bobbing flight
        this.y = 50 + Math.sin(this.flapPhase) * 12;
        // drop fireballs at the queued times
        while (this.dropTimes.length && this.elapsed >= this.dropTimes[0]) {
            this.dropTimes.shift();
            const fbx = this.x + 20;
            const fby = this.y + this.height - 30;
            this.fireballs.push(new Fireball(fbx, fby, -40, 60));
        }
        for (const fb of this.fireballs) fb.update(dt);
        if (this.x < (this.targetWorldX || 0) - 800) {
            this.exited = true;
        }
    }
    draw(ctx, cameraX) {
        if (!this.active || this.exited) return;
        const img = this.assets.get('dragon');
        const sx = this.x - cameraX;
        ctx.save();
        if (img && img.complete && img.naturalWidth > 0) {
            ctx.drawImage(img, sx, this.y, this.width, this.height);
        } else {
            // fallback dragon silhouette
            ctx.fillStyle = '#2e7d32';
            ctx.beginPath();
            ctx.ellipse(sx + this.width / 2, this.y + this.height / 2, this.width / 2, this.height / 3, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#1b5e20';
            ctx.beginPath();
            ctx.ellipse(sx + 40, this.y + 30, 30, 15, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        for (const fb of this.fireballs) fb.draw(ctx, cameraX);
        ctx.restore();
    }
}


// ----------------------------------------------------------------------------
// Golf Kart pickup (mountable vehicle)
// ----------------------------------------------------------------------------
export class GolfKart {
    constructor(x, y) {
        this.x = x; this.y = y;
        this.width = 64; this.height = 40;
        this.alive = true;
        this.bobPhase = rand(0, Math.PI * 2);
    }
    update(dt, getGroundY) {
        this.bobPhase += dt * 2.2;
        if (getGroundY) this.y = getGroundY(this.x + this.width / 2) - this.height;
    }
    draw(ctx, cameraX, assets) {
        if (!this.alive) return;
        const sx = this.x - cameraX;
        const bob = Math.sin(this.bobPhase) * 2;
        const sy = this.y + bob;
        // Halo glow so it reads as a pickup
        ctx.save();
        ctx.globalAlpha = 0.45;
        const grad = ctx.createRadialGradient(sx + 32, sy + 20, 6, sx + 32, sy + 20, 50);
        grad.addColorStop(0, '#fff84a99');
        grad.addColorStop(1, '#fff84a00');
        ctx.fillStyle = grad;
        ctx.fillRect(sx - 18, sy - 18, 100, 76);
        ctx.restore();
        const img = assets.get('golfkart');
        if (img && img.complete && img.naturalWidth > 0) {
            ctx.drawImage(img, sx, sy, this.width, this.height);
        } else {
            // programmatic fallback
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(sx + 4, sy, 56, 5);
            ctx.fillStyle = '#444';
            ctx.fillRect(sx + 8, sy + 5, 2, 14);
            ctx.fillRect(sx + 54, sy + 5, 2, 14);
            ctx.fillStyle = '#f8f0d6';
            ctx.fillRect(sx + 4, sy + 18, 56, 14);
            ctx.fillStyle = '#1d8c8c';
            ctx.fillRect(sx + 4, sy + 30, 56, 4);
            ctx.fillStyle = '#8a4a1f';
            ctx.fillRect(sx + 14, sy + 12, 18, 12);
            ctx.fillStyle = '#222';
            ctx.beginPath(); ctx.arc(sx + 16, sy + 36, 6, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(sx + 48, sy + 36, 6, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#aaa';
            ctx.beginPath(); ctx.arc(sx + 16, sy + 36, 2.5, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(sx + 48, sy + 36, 2.5, 0, Math.PI * 2); ctx.fill();
        }
    }
    // Draws the cart underneath a mounted character. Sprite is centered around
    // the character's hitbox center.
    static drawMounted(ctx, charBoxX, charBoxY, charWidth, charHeight, assets) {
        const w = 64, h = 40;
        const sx = charBoxX + charWidth / 2 - w / 2;
        const sy = charBoxY + charHeight - h + 8;
        const img = assets.get('golfkart');
        if (img && img.complete && img.naturalWidth > 0) {
            ctx.drawImage(img, sx, sy, w, h);
        } else {
            ctx.fillStyle = '#f8f0d6';
            ctx.fillRect(sx + 4, sy + 18, 56, 14);
            ctx.fillStyle = '#1d8c8c';
            ctx.fillRect(sx + 4, sy + 30, 56, 4);
            ctx.fillStyle = '#222';
            ctx.beginPath(); ctx.arc(sx + 16, sy + 36, 6, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(sx + 48, sy + 36, 6, 0, Math.PI * 2); ctx.fill();
        }
    }
}

export class KartRocket {
    constructor(x, y, facingRight) {
        this.x = x;
        this.y = y;
        this.width = 14;
        this.height = 6;
        this.vx = (facingRight ? 1 : -1) * 520;
        this.vy = 0;
        this.alive = true;
        this.life = 1.4;
    }
    update(dt) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.life -= dt;
        if (this.life <= 0) this.alive = false;
    }
    draw(ctx, cameraX) {
        if (!this.alive) return;
        const sx = this.x - cameraX;
        ctx.save();
        ctx.fillStyle = '#ffaa00';
        ctx.fillRect(sx, this.y, this.width, this.height);
        ctx.fillStyle = '#ffff88';
        ctx.fillRect(sx + this.width - 4, this.y + 1, 4, 4);
        ctx.restore();
    }
}
