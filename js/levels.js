/**
 * Five-level campaign: Green Hill, Lava Marble, Aquatic Ruin, Downhill Slalom,
 * Space Rainbow finale (Egg boss + Death Star core).
 */
import { Ring, Badnik, PowerUpBox, Dragon, GolfKart } from './entities.js';
import { ComboPopup } from './popup.js';
import { rand } from './util.js';

export const LEVEL_COUNT = 5;

export const LEVEL_NAMES = [
    'Green Hill Dash',
    'Marble Meltdown',
    'Aquatic Ruin Run',
    'Slalom Downhill',
    'Galaxy Gambit',
];

/** @param {object} g game instance */
function clearWorld(g) {
    g.hills = [];
    g.obstacles = [];
    g.rings = [];
    g.badniks = [];
    g.powerUps = [];
    g.dragon = null;
    g.golfKart = null;
    g.lavaRects = [];
    g.megaBoss = null;
    g.finishLineLocked = false;
    g.l5Phase = 'race';
    g.eggBoss = null;
    g.deathStarCore = null;
    g.gravityScale = 1;
    g.waterDrag = 1;
    g.downhillBoost = 0;
}

function pushRingsFromPlacements(g, placements) {
    for (const p of placements) {
        for (let i = 0; i < p.count; i++) {
            const t = (i - (p.count - 1) / 2) / Math.max(1, (p.count - 1) / 2);
            const x = p.cx + t * (p.spacing * (p.count - 1) / 2);
            let y;
            if (p.type === 'arc') {
                y = (g.groundY - 90) + Math.abs(t) * Math.abs(t) * 25;
            } else if (p.type === 'hilltop') {
                y = g.getGroundY(x) - p.lift;
            } else {
                y = p.y;
            }
            g.rings.push(new Ring(x - 9, y - 9));
        }
    }
}

/** @param {import('./sonic-game.js').default} g */
export function buildLevelForGame(g) {
    clearWorld(g);
    const L = Math.max(0, Math.min(LEVEL_COUNT - 1, g.campaignLevel | 0));
    g.levelIndex = L;

    if (L === 0) buildGreenHill(g);
    else if (L === 1) buildLavaMarble(g);
    else if (L === 2) buildAquaticRuin(g);
    else if (L === 3) buildDownhillSlalom(g);
    else buildSpaceFinale(g);

    g.startLine = { x: 0, y: g.groundY - 60, width: 10, height: 60 };
    if (!g.finishLine) g.finishLine = { x: 0, y: g.groundY - 60, width: 10, height: 60 };
    g.finishLine.y = g.groundY - 60;
    g.finishLine.width = 10;
    g.finishLine.height = 60;
    g.finishLine.x = g.worldWidth - 100;
    g.finishLine.locked = !!g.finishLineLocked;

    if (L !== 4) {
        g.dragon = new Dragon(g.worldWidth, g.canvasHeight, g.assets);
    } else {
        g.dragon = null;
    }
}

function buildGreenHill(g) {
    g.worldWidth = 7000;
    g.levelTheme = 'green';
    g.gravityScale = 1;
    g.waterDrag = 1;
    g.downhillBoost = 0;
    g.hills = [
        { centerX: 1500, width: 500, height: 60 },
        { centerX: 2400, width: 500, height: 80 },
        { centerX: 3300, width: 600, height: 100 },
        { centerX: 4400, width: 700, height: 130 },
        { centerX: 5400, width: 500, height: 80 },
        { centerX: 6300, width: 400, height: 50 },
    ];
    g.obstacles = [
        { x: 500, y: g.groundY - 40, width: 60, height: 40, type: 'jump' },
        { x: 1900, y: g.groundY - 40, width: 60, height: 40, type: 'jump' },
        { x: 2820, y: g.groundY - 40, width: 60, height: 40, type: 'jump' },
        { x: 3800, y: g.groundY - 40, width: 60, height: 40, type: 'jump' },
        { x: 4900, y: g.groundY - 40, width: 60, height: 40, type: 'jump' },
        { x: 5800, y: g.groundY - 40, width: 60, height: 40, type: 'jump' },
        { x: 6700, y: g.groundY - 40, width: 60, height: 40, type: 'jump' },
    ];
    pushRingsFromPlacements(g, [
        { type: 'flat', cx: 230, y: g.groundY - 50, count: 4, spacing: 26 },
        { type: 'arc', cx: 530, count: 5, spacing: 24 },
        { type: 'flat', cx: 900, y: g.groundY - 60, count: 4, spacing: 28 },
        { type: 'hilltop', cx: 1500, lift: 50, count: 5, spacing: 28 },
        { type: 'arc', cx: 1930, count: 5, spacing: 24 },
        { type: 'hilltop', cx: 2400, lift: 50, count: 5, spacing: 28 },
        { type: 'arc', cx: 2850, count: 5, spacing: 24 },
        { type: 'hilltop', cx: 3300, lift: 60, count: 6, spacing: 28 },
        { type: 'arc', cx: 3830, count: 5, spacing: 24 },
        { type: 'hilltop', cx: 4400, lift: 70, count: 7, spacing: 30 },
        { type: 'arc', cx: 4930, count: 5, spacing: 24 },
        { type: 'hilltop', cx: 5400, lift: 50, count: 5, spacing: 28 },
        { type: 'arc', cx: 5830, count: 5, spacing: 24 },
        { type: 'hilltop', cx: 6300, lift: 40, count: 4, spacing: 28 },
        { type: 'arc', cx: 6730, count: 5, spacing: 24 },
        { type: 'flat', cx: 6850, y: g.groundY - 70, count: 4, spacing: 26 },
    ]);
    g.badniks = [
        new Badnik(900, g.groundY - 28, 60),
        new Badnik(2150, g.groundY - 28, 80),
        new Badnik(3050, g.groundY - 28, 70),
        new Badnik(4100, g.groundY - 28, 90),
        new Badnik(5150, g.groundY - 28, 80),
        new Badnik(6500, g.groundY - 28, 70),
    ];
    g.powerUps = [
        new PowerUpBox(700, g.groundY - 90),
        new PowerUpBox(1984, g.groundY - 124),
        new PowerUpBox(3300, g.groundY - 200),
        new PowerUpBox(4400, g.groundY - 240),
        new PowerUpBox(5500, g.groundY - 200),
        new PowerUpBox(6500, g.groundY - 130),
    ];
    g.golfKart = new GolfKart(2050, g.groundY - 40);
}

function buildLavaMarble(g) {
    g.worldWidth = 9200;
    g.levelTheme = 'lava';
    g.gravityScale = 1.08;
    g.waterDrag = 1;
    g.downhillBoost = 0;
    g.hills = [
        { centerX: 1200, width: 700, height: 90 },
        { centerX: 2800, width: 800, height: 120 },
        { centerX: 4600, width: 900, height: 150 },
        { centerX: 6400, width: 700, height: 100 },
        { centerX: 8000, width: 600, height: 70 },
    ];
    for (let x = 1800; x < 8600; x += 520) {
        g.lavaRects.push({ x, y: g.groundY - 2, width: 360, height: 34 });
    }
    g.obstacles = [
        { x: 600, y: g.groundY - 50, width: 70, height: 50, type: 'jump' },
        { x: 2200, y: g.groundY - 55, width: 70, height: 55, type: 'jump' },
        { x: 4000, y: g.groundY - 60, width: 80, height: 60, type: 'jump' },
        { x: 5800, y: g.groundY - 55, width: 70, height: 55, type: 'jump' },
        { x: 7600, y: g.groundY - 50, width: 70, height: 50, type: 'jump' },
    ];
    pushRingsFromPlacements(g, [
        { type: 'arc', cx: 900, count: 6, spacing: 22 },
        { type: 'hilltop', cx: 2800, lift: 70, count: 8, spacing: 26 },
        { type: 'arc', cx: 4600, count: 6, spacing: 22 },
        { type: 'hilltop', cx: 6400, lift: 80, count: 8, spacing: 26 },
        { type: 'flat', cx: 8200, y: g.groundY - 80, count: 5, spacing: 28 },
    ]);
    for (let i = 0; i < 12; i++) {
        g.badniks.push(new Badnik(700 + i * 700, g.groundY - 28, 70 + (i % 4) * 15));
    }
    g.powerUps = [
        new PowerUpBox(1100, g.groundY - 120),
        new PowerUpBox(3500, g.groundY - 200),
        new PowerUpBox(5200, g.groundY - 220),
        new PowerUpBox(7000, g.groundY - 180),
    ];
    g.golfKart = new GolfKart(3000, g.groundY - 40);
    const bx = 7800;
    const by = g.getGroundY(bx + 90) - 210;
    g.megaBoss = {
        x: bx, y: by, width: 180, height: 210, hp: 40, maxHp: 40,
        t: 0, bolts: /** @type {any[]} */ ([]),
    };
}

function buildAquaticRuin(g) {
    g.worldWidth = 7800;
    g.levelTheme = 'aquatic';
    g.gravityScale = 0.42;
    g.waterDrag = 0.86;
    g.downhillBoost = 0;
    g.hills = [
        { centerX: 2000, width: 500, height: 45 },
        { centerX: 4000, width: 600, height: 55 },
        { centerX: 6000, width: 500, height: 40 },
    ];
    g.obstacles = [
        { x: 900, y: g.groundY - 120, width: 40, height: 120, type: 'jump' },
        { x: 2500, y: g.groundY - 100, width: 50, height: 100, type: 'jump' },
        { x: 4500, y: g.groundY - 130, width: 45, height: 130, type: 'jump' },
        { x: 6200, y: g.groundY - 90, width: 50, height: 90, type: 'jump' },
    ];
    pushRingsFromPlacements(g, [
        { type: 'flat', cx: 400, y: g.groundY - 70, count: 5, spacing: 28 },
        { type: 'arc', cx: 1600, count: 6, spacing: 24 },
        { type: 'hilltop', cx: 4000, lift: 55, count: 7, spacing: 28 },
        { type: 'arc', cx: 5800, count: 6, spacing: 24 },
    ]);
    for (let i = 0; i < 8; i++) {
        g.badniks.push(new Badnik(500 + i * 880, g.groundY - 28, 65));
    }
    g.powerUps = [
        new PowerUpBox(1200, g.groundY - 160),
        new PowerUpBox(3800, g.groundY - 200),
        new PowerUpBox(5600, g.groundY - 150),
    ];
    g.golfKart = new GolfKart(3200, g.groundY - 40);
}

function buildDownhillSlalom(g) {
    g.worldWidth = 6800;
    g.levelTheme = 'slalom';
    g.gravityScale = 0.92;
    g.waterDrag = 1;
    g.downhillBoost = 3.4;
    g.hills = [
        { centerX: 1500, width: 900, height: 40 },
        { centerX: 3400, width: 1000, height: 70 },
        { centerX: 5200, width: 900, height: 100 },
    ];
    g.obstacles = [
        { x: 800, y: g.groundY - 35, width: 50, height: 35, type: 'jump' },
        { x: 1800, y: g.groundY - 30, width: 8, height: 70, type: 'jump' },
        { x: 2100, y: g.groundY - 30, width: 8, height: 70, type: 'jump' },
        { x: 3200, y: g.groundY - 30, width: 8, height: 70, type: 'jump' },
        { x: 3500, y: g.groundY - 30, width: 8, height: 70, type: 'jump' },
        { x: 4800, y: g.groundY - 35, width: 50, height: 35, type: 'jump' },
        { x: 5800, y: g.groundY - 40, width: 60, height: 40, type: 'jump' },
    ];
    pushRingsFromPlacements(g, [
        { type: 'flat', cx: 500, y: g.groundY - 55, count: 6, spacing: 30 },
        { type: 'hilltop', cx: 3400, lift: 45, count: 8, spacing: 30 },
        { type: 'arc', cx: 5200, count: 7, spacing: 26 },
    ]);
    for (let i = 0; i < 7; i++) {
        g.badniks.push(new Badnik(600 + i * 900, g.groundY - 28, 55));
    }
    g.powerUps = [
        new PowerUpBox(1400, g.groundY - 100),
        new PowerUpBox(4000, g.groundY - 140),
    ];
    g.golfKart = new GolfKart(2600, g.groundY - 40);
}

function buildSpaceFinale(g) {
    g.worldWidth = 9000;
    g.levelTheme = 'space';
    g.gravityScale = 0.95;
    g.waterDrag = 1;
    g.downhillBoost = 0;
    g.l5Phase = 'race';
    g.hills = [
        { centerX: 2000, width: 400, height: 35 },
        { centerX: 4500, width: 500, height: 50 },
        { centerX: 7000, width: 400, height: 40 },
    ];
    g.obstacles = [
        { x: 700, y: g.groundY - 40, width: 60, height: 40, type: 'jump' },
        { x: 2800, y: g.groundY - 45, width: 70, height: 45, type: 'jump' },
        { x: 5200, y: g.groundY - 50, width: 70, height: 50, type: 'jump' },
        { x: 7800, y: g.groundY - 40, width: 60, height: 40, type: 'jump' },
    ];
    pushRingsFromPlacements(g, [
        { type: 'arc', cx: 1200, count: 7, spacing: 24 },
        { type: 'flat', cx: 4000, y: g.groundY - 65, count: 6, spacing: 28 },
        { type: 'hilltop', cx: 7000, lift: 50, count: 6, spacing: 28 },
    ]);
    for (let i = 0; i < 10; i++) {
        g.badniks.push(new Badnik(400 + i * 820, g.groundY - 28, 60));
    }
    g.powerUps = [
        new PowerUpBox(1500, g.groundY - 110),
        new PowerUpBox(4500, g.groundY - 160),
        new PowerUpBox(7200, g.groundY - 130),
    ];
    g.golfKart = new GolfKart(3600, g.groundY - 40);
}

/** @param {object} g @param {CanvasRenderingContext2D} ctx */
export function drawBackgroundForGame(g, ctx) {
    const th = g.levelTheme || 'green';
    if (th === 'lava') {
        const sky = ctx.createLinearGradient(0, 0, 0, g.canvasHeight);
        sky.addColorStop(0, '#4a0e0e');
        sky.addColorStop(0.5, '#ff6b35');
        sky.addColorStop(1, '#ffd54f');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, g.canvasWidth, g.canvasHeight);
        ctx.fillStyle = '#5d4037';
        for (let i = 0; i < 16; i++) {
            const x = i * 200 - (g.cameraX * 0.2) % 200;
            ctx.fillRect(x, g.groundY - 120, 40, 120);
        }
    } else if (th === 'aquatic') {
        const sky = ctx.createLinearGradient(0, 0, 0, g.canvasHeight);
        sky.addColorStop(0, '#0d3b5c');
        sky.addColorStop(0.6, '#1a6fb5');
        sky.addColorStop(1, '#4fc3f7');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, g.canvasWidth, g.canvasHeight);
        for (let i = 0; i < 30; i++) {
            const x = (i * 67 - (g.cameraX * 0.3) % 200) % (g.canvasWidth + 100);
            const y = 40 + (i * 17) % (g.canvasHeight - 100);
            ctx.fillStyle = 'rgba(255,255,255,0.06)';
            ctx.fillRect(x, y, 2, 2);
        }
    } else if (th === 'slalom') {
        const sky = ctx.createLinearGradient(0, 0, 0, g.canvasHeight);
        sky.addColorStop(0, '#e3f2fd');
        sky.addColorStop(1, '#90caf9');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, g.canvasWidth, g.canvasHeight);
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 12; i++) {
            const x1 = i * 80 - (g.cameraX * 0.8) % 80;
            ctx.beginPath();
            ctx.moveTo(x1, 0);
            ctx.lineTo(x1 + 200, g.canvasHeight);
            ctx.stroke();
        }
    } else if (th === 'space') {
        ctx.fillStyle = '#050510';
        ctx.fillRect(0, 0, g.canvasWidth, g.canvasHeight);
        for (let i = 0; i < 80; i++) {
            const sx = (i * 97 + g.cameraX * 0.05) % g.canvasWidth;
            const sy = (i * 53) % g.canvasHeight;
            ctx.fillStyle = `rgba(255,255,255,${0.2 + (i % 5) * 0.15})`;
            ctx.fillRect(sx, sy, 2, 2);
        }
        const hue = (Date.now() / 30) % 360;
        ctx.strokeStyle = `hsla(${hue}, 90%, 60%, 0.35)`;
        ctx.lineWidth = 4;
        for (let i = 0; i < 6; i++) {
            const y = g.groundY - 20 - i * 14;
            ctx.beginPath();
            ctx.moveTo(0, y);
            for (let x = 0; x <= g.canvasWidth; x += 40) {
                ctx.lineTo(x, y + Math.sin((x + g.cameraX) / 40 + i) * 3);
            }
            ctx.stroke();
        }
    } else {
        const sky = ctx.createLinearGradient(0, 0, 0, g.canvasHeight);
        sky.addColorStop(0, '#ff7e5f');
        sky.addColorStop(0.4, '#feb47b');
        sky.addColorStop(0.7, '#87CEEB');
        sky.addColorStop(1, '#b0e0e6');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, g.canvasWidth, g.canvasHeight);
        ctx.fillStyle = '#5d4e8c';
        for (let i = 0; i < 14; i++) {
            const baseX = i * 220 - (g.cameraX * 0.15) % 220;
            const peakH = 70 + (i % 3) * 20;
            ctx.beginPath();
            ctx.moveTo(baseX, g.groundY);
            ctx.lineTo(baseX + 110, g.groundY - peakH);
            ctx.lineTo(baseX + 220, g.groundY);
            ctx.fill();
        }
        ctx.fillStyle = '#2e7d32';
        for (let i = 0; i < 18; i++) {
            const x = i * 180 - (g.cameraX * 0.4) % 180;
            ctx.beginPath();
            ctx.ellipse(x + 90, g.groundY, 100, 60, 0, 0, Math.PI);
            ctx.fill();
        }
    }

    const samples = [];
    const step = 4;
    for (let sx = -step; sx <= g.canvasWidth + step; sx += step) {
        const worldX = sx + g.cameraX;
        samples.push([sx, g.getGroundY(worldX)]);
    }
    let dirt = '#8B4513';
    let grass = '#7ed957';
    if (th === 'lava') { dirt = '#3e2723'; grass = '#ff6f00'; }
    if (th === 'aquatic') { dirt = '#4a3728'; grass = '#26a69a'; }
    if (th === 'slalom') { dirt = '#eceff1'; grass = '#ffffff'; }
    if (th === 'space') {
        dirt = '#1a237e';
        grass = '#ff4081';
        for (let i = 0; i < samples.length - 1; i++) {
            const [x0, y0] = samples[i];
            const hue = ((x0 + g.cameraX) / 18 + Date.now() / 40) % 360;
            ctx.strokeStyle = `hsl(${hue}, 85%, 55%)`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(samples[i + 1][0], samples[i + 1][1]);
            ctx.stroke();
        }
    }
    ctx.fillStyle = dirt;
    ctx.beginPath();
    ctx.moveTo(samples[0][0], g.canvasHeight);
    for (const [px, py] of samples) ctx.lineTo(px, py);
    ctx.lineTo(samples[samples.length - 1][0], g.canvasHeight);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = grass;
    ctx.beginPath();
    ctx.moveTo(samples[0][0], samples[0][1]);
    for (const [px, py] of samples) ctx.lineTo(px, py);
    ctx.stroke();
    ctx.fillStyle = '#6b3a0e';
    for (let i = 0; i < g.canvasWidth / 20 + 2; i++) {
        const x = i * 20 - (g.cameraX % 20);
        ctx.fillRect(x, g.groundY + 14, 12, 2);
    }
}

/** @param {object} g @param {CanvasRenderingContext2D} ctx */
export function drawLevelDecorations(g, ctx) {
    const th = g.levelTheme || 'green';
    if (th === 'lava' && g.lavaRects) {
        for (const L of g.lavaRects) {
            const sx = L.x - g.cameraX;
            if (sx + L.width < 0 || sx > g.canvasWidth) continue;
            const grad = ctx.createLinearGradient(sx, L.y, sx, L.y + L.height);
            grad.addColorStop(0, '#ffeb3b');
            grad.addColorStop(0.5, '#ff5722');
            grad.addColorStop(1, '#bf360c');
            ctx.fillStyle = grad;
            ctx.fillRect(sx, L.y, L.width, L.height);
        }
    }
    if (g.megaBoss && g.megaBoss.hp > 0) {
        const b = g.megaBoss;
        const sx = b.x - g.cameraX;
        ctx.fillStyle = '#4a148c';
        ctx.fillRect(sx, b.y, b.width, b.height);
        ctx.fillStyle = '#ff1744';
        ctx.fillRect(sx + 40, b.y + 30, 100, 60);
        ctx.fillStyle = '#fff';
        ctx.fillRect(sx + 70, b.y + 10, 40, 25);
        const barW = b.width * (b.hp / b.maxHp);
        ctx.fillStyle = '#000';
        ctx.fillRect(sx, b.y - 14, b.width, 8);
        ctx.fillStyle = '#0f0';
        ctx.fillRect(sx + 2, b.y - 12, Math.max(0, barW - 4), 4);
    }
    if (g.eggBoss && g.eggBoss.hp > 0) {
        const e = g.eggBoss;
        const sx = e.x - g.cameraX;
        ctx.fillStyle = '#c62828';
        ctx.fillRect(sx, e.y, e.width, e.height);
        ctx.fillStyle = '#ffeb3b';
        ctx.beginPath();
        ctx.arc(sx + e.width / 2, e.y + 35, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.fillRect(sx + 30, e.y + 20, 50, 20);
        const barW = e.width * (e.hp / e.maxHp);
        ctx.fillStyle = '#000';
        ctx.fillRect(sx, e.y - 12, e.width, 6);
        ctx.fillStyle = '#ff0';
        ctx.fillRect(sx + 1, e.y - 11, Math.max(0, barW - 2), 4);
    }
    if (g.deathStarCore && g.deathStarCore.hits < 3) {
        const c = g.deathStarCore;
        const sx = c.x - g.cameraX;
        ctx.save();
        ctx.strokeStyle = '#ff1744';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(sx + c.width / 2, c.y + c.height / 2, c.width / 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,0,0,0.25)';
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 10px Arial';
        ctx.fillText(`CORE ${c.hits}/3`, sx, c.y - 8);
        ctx.restore();
    }
}

/** @param {object} g */
export function updateLevelSpecials(g, dt, aabb) {
    const p = g.player;
    if (!p || g.scene !== 'race') return;

    if (g.lavaRects && g.lavaRects.length) {
        for (const L of g.lavaRects) {
            if (aabb(p, L)) {
                const now = performance.now() / 1000;
                if (now > g.invulnUntil + 0.35) g.takeHit(L.x + L.width / 2, L.y);
            }
        }
    }

    if (g.megaBoss && g.megaBoss.hp > 0) {
        const b = g.megaBoss;
        b.t += dt;
        if (b.t > 1.25) {
            b.t = 0;
            b.bolts.push({ x: b.x + 40 + Math.random() * 100, y: b.y + b.height, vx: (Math.random() - 0.5) * 100, vy: 250, w: 14, h: 14, alive: true });
        }
        for (const bolt of b.bolts) {
            if (!bolt.alive) continue;
            bolt.x += bolt.vx * dt;
            bolt.y += bolt.vy * dt;
            bolt.vy += 400 * dt;
            const box = { x: bolt.x, y: bolt.y, width: bolt.w, height: bolt.h };
            if (aabb(p, box)) {
                bolt.alive = false;
                const now = performance.now() / 1000;
                if (now > g.invulnUntil) g.takeHit(bolt.x, bolt.y);
            }
            if (bolt.y > g.groundY + 40) bolt.alive = false;
        }
        b.bolts = b.bolts.filter(x => x.alive);
    }

    if (g.levelIndex === 4) {
        if (g.l5Phase === 'race' && p.x > 5200 && !g.eggBoss) {
            g.l5Phase = 'egg';
            const ex = 5800;
            const ey = g.getGroundY(ex + 50) - 150;
            g.eggBoss = { x: ex, y: ey, width: 110, height: 150, hp: 40, maxHp: 40, t: 0, orbs: [] };
        }
        if (g.eggBoss) {
            const e = g.eggBoss;
            if (e.hp > 0) {
                e.t += dt;
                if (e.t > 1.1) {
                    e.t = 0;
                    const ang = Math.atan2(p.y - e.y, p.x - e.x);
                    e.orbs.push({ x: e.x + e.width / 2, y: e.y + 40, vx: Math.cos(ang) * 220, vy: Math.sin(ang) * 220, w: 14, h: 14, alive: true });
                }
                for (const o of e.orbs) {
                    if (!o.alive) continue;
                    o.x += o.vx * dt;
                    o.y += o.vy * dt;
                    const box = { x: o.x, y: o.y, width: o.w, height: o.h };
                    if (aabb(p, box)) {
                        o.alive = false;
                        const now = performance.now() / 1000;
                        if (now > g.invulnUntil) g.takeHit(o.x, o.y);
                    }
                }
                e.orbs = e.orbs.filter(o => o.alive);
                const eggBox = { x: e.x, y: e.y, width: e.width, height: e.height };
                if (p.velocityY > 0 && p.y + p.height < e.y + 28 && aabb(p, eggBox)) {
                    e.hp -= 3;
                    p.velocityY = -p.jumpPower * 0.55;
                    g.audio.stomp();
                    g.particles.emitExplosion(e.x + e.width / 2, e.y + 20, '#ffeb3b');
                }
            }
            if (e.hp <= 0) {
                g.eggBoss = null;
                g.l5Phase = 'deathstar';
                g.deathStarCore = { x: p.x + 500, y: g.groundY - 120, width: 48, height: 48, hits: 0 };
                g.popups.push(new ComboPopup('DEATH STAR EXPOSED!', p.x, p.y - 40, { color: '#ff1744', size: 22, life: 2 }));
            }
        }
        if (g.l5Phase === 'deathstar' && g.deathStarCore && g.deathStarCore.hits >= 3) {
            g.deathStarCore = null;
            g.l5Phase = 'cleared';
            g.particles.emitExplosion(p.x + 200, p.y - 80, '#ff9800');
            g.popups.push(new ComboPopup("THAT'S NO MOON!", p.x, p.y - 50, { color: '#ffd700', size: 26, life: 2.2 }));
        }
    }
}

/** @param {object} g */
export function drawMegaBossBolts(g, ctx) {
    if (!g.megaBoss || !g.megaBoss.bolts) return;
    for (const bolt of g.megaBoss.bolts) {
        if (!bolt.alive) continue;
        const sx = bolt.x - g.cameraX;
        ctx.fillStyle = '#ffeb3b';
        ctx.fillRect(sx, bolt.y, bolt.w, bolt.h);
    }
}

/** @param {object} g */
export function drawEggBossOrbs(g, ctx) {
    if (!g.eggBoss || !g.eggBoss.orbs) return;
    for (const o of g.eggBoss.orbs) {
        if (!o.alive) continue;
        const sx = o.x - g.cameraX;
        ctx.fillStyle = '#7c4dff';
        ctx.beginPath();
        ctx.arc(sx + o.w / 2, o.y + o.h / 2, o.w / 2, 0, Math.PI * 2);
        ctx.fill();
    }
}
