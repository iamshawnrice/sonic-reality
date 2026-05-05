#!/usr/bin/env python3
"""Merge js/sonic-game-class.js + imports + patches -> js/sonic-game.js"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
src = (ROOT / "js/sonic-game-class.js").read_text()

HDR = """import { loadState, saveState } from './storage.js';
import { CHARACTERS, CHARACTER_ORDER } from './characters.js';
import { AudioEngine } from './audio.js';
import { AssetLoader } from './assets.js';
import { ParticleSystem } from './particles.js';
import { ComboPopup } from './popup.js';
import { GolfKart, KartRocket, POWERUP_COLORS, POWERUP_DURATION, POWERUP_LABEL } from './entities.js';
import { drawCharacter } from './drawing.js';
import { aabb, clamp, rand } from './util.js';
import {
    buildLevelForGame,
    drawBackgroundForGame,
    drawLevelDecorations,
    updateLevelSpecials,
    drawMegaBossBolts,
    drawEggBossOrbs,
    LEVEL_NAMES,
    LEVEL_COUNT,
} from './levels.js';

"""

text = HDR + src.replace("class SonicGame", "export default class SonicGame", 1)

text = text.replace(
    """        this.golfKart = null;

        // Active power-up""",
    """        this.golfKart = null;
        this.kartRockets = [];
        this.lastRocketFire = 0;
        this.campaignLevel = 0;
        this.activeCampaignLevel = 0;
        this.levelTimeLimit = 180;

        // Active power-up""",
    1,
)

text = text.replace(
    """        this.gameWon = false;
        this.gameLost = false;
        this.timeRemaining = 180;
        this.lastTimeUpdate = Date.now();""",
    """        this.gameWon = false;
        this.gameLost = false;
        this.activeCampaignLevel = Math.max(0, Math.min(LEVEL_COUNT - 1, this.persisted.campaignLevel | 0));
        this.campaignLevel = this.activeCampaignLevel;
        const TIME_FOR_LEVEL = [180, 240, 220, 200, 300];
        this.levelTimeLimit = TIME_FOR_LEVEL[this.activeCampaignLevel] ?? 180;
        this.timeRemaining = this.levelTimeLimit;
        this.lastTimeUpdate = Date.now();""",
    1,
)

text = text.replace(
    "        this.invulnUntil = 0;\n\n        this.countdownActive = true;",
    "        this.invulnUntil = 0;\n        this.kartRockets = [];\n\n        this.countdownActive = true;",
    1,
)

cpu_old = """        // CPU racers: every other character that wasn't picked
        this.cpuRacers = [];
        let yOffset = 0;
        for (const id of CHARACTER_ORDER) {
            if (id === this.selectedCharacter) continue;
            const cdef = CHARACTERS[id];
            this.cpuRacers.push({
                charId: id,
                name: cdef.name,
                x: 80 - yOffset * 18,
                y: this.groundY - 50,
                width: 30, height: 50,
                velocityX: 0, velocityY: 0,
                onGround: true,
                jumpPower: cdef.jumpPower,
                speed: cdef.baseSpeed - rand(0.05, 0.45),
                gravity: 0.8,
                animationFrame: 0,
                animationSpeed: 0.22,
                finished: false,
                finishTime: 0,
                finishPosition: 0,
                isPlayer: false,
            });
            yOffset++;
        }"""

cpu_new = """        // CPU racers: up to 3 rivals
        this.cpuRacers = [];
        const rivals = CHARACTER_ORDER.filter((id) => {
            if (id === this.selectedCharacter) return false;
            const cd = CHARACTERS[id];
            if (cd.requiresGalaxyClear && !this.persisted.galaxyClear && !this.persisted.unlocked.includes(id)) {
                return false;
            }
            return true;
        }).slice(0, 3);
        let yOffset = 0;
        for (const id of rivals) {
            const cdef = CHARACTERS[id];
            this.cpuRacers.push({
                charId: id,
                name: cdef.name,
                x: 80 - yOffset * 18,
                y: this.groundY - 50,
                width: 30, height: 50,
                velocityX: 0, velocityY: 0,
                onGround: true,
                jumpPower: cdef.jumpPower,
                speed: cdef.baseSpeed - rand(0.05, 0.45),
                gravity: 0.8,
                animationFrame: 0,
                animationSpeed: 0.22,
                finished: false,
                finishTime: 0,
                finishPosition: 0,
                isPlayer: false,
            });
            yOffset++;
        }"""

if cpu_old not in text:
    raise SystemExit("CPU block not found")
text = text.replace(cpu_old, cpu_new, 1)

hi_old = """    handleInput(dt) {
        if (!this.player) return;
        if (this.countdownActive) {
            this.player.velocityX = 0;
            return;
        }
        const def = CHARACTERS[this.player.charId];
        let speed = this.player.speed;
        let jumpPower = this.player.jumpPower;
        if (this.activePower && this.activePower.type === 'speed') speed *= 2;
        if (this.player.kart) {
            speed *= 1.7;
            jumpPower *= 0.55;
        }

        this.player.velocityX = 0;
        if (this.keys['ArrowLeft'])  { this.player.velocityX = -speed; this.player.facingRight = false; }
        if (this.keys['ArrowRight']) { this.player.velocityX = speed;  this.player.facingRight = true; }

        const spaceDown = !!this.keys['Space'];
        if (spaceDown && this.player.onGround) {
            this.player.velocityY = -jumpPower;
            this.player.onGround = false;
            this.hoverHeld = 0;
            this.audio.jump();
            this.particles.emitDust(this.player.x + 15, this.player.y + this.player.height);
        } else if (!this.player.kart && def.canHover && spaceDown && !this.player.onGround && this.player.velocityY > 0 && this.hoverHeld < 5) {
            // hovering: zero out gravity for the frame, and drift
            this.player.velocityY = Math.min(this.player.velocityY, 0.5);
            this.hoverHeld += dt;
            // little hover puffs
            if (Math.random() < 0.5) this.particles.emitTrail(
                this.player.x + 15, this.player.y + this.player.height,
                'rgba(0, 191, 255, 0.6)'
            );
        }
        if (this.player.onGround) this.hoverHeld = 0;
        this.spaceWasDown = spaceDown;
    }"""

hi_new = """    handleInput(dt) {
        if (!this.player) return;
        if (this.countdownActive) {
            this.player.velocityX = 0;
            return;
        }
        const def = CHARACTERS[this.player.charId];
        let speed = this.player.speed;
        let jumpPower = this.player.jumpPower;
        if (this.activePower && this.activePower.type === 'speed') speed *= 2;
        if (this.player.kart) {
            speed *= 1.7;
            jumpPower = CHARACTERS.tails.jumpPower * 0.95;
        }

        this.player.velocityX = 0;
        if (this.keys['ArrowLeft'])  { this.player.velocityX = -speed; this.player.facingRight = false; }
        if (this.keys['ArrowRight']) { this.player.velocityX = speed;  this.player.facingRight = true; }

        const wd = this.waterDrag != null ? this.waterDrag : 1;
        if (wd < 1) this.player.velocityX *= wd;

        const spaceDown = !!this.keys['Space'];
        if (this.player.kart) {
            if (spaceDown && this.player.onGround) {
                this.player.velocityY = -jumpPower;
                this.player.onGround = false;
                this.hoverHeld = 0;
                this.audio.jump();
                this.particles.emitDust(this.player.x + 15, this.player.y + this.player.height);
            } else if (!this.player.onGround && spaceDown) {
                this.player.velocityY -= 13 * 60 * dt;
                if (Math.random() < 0.4) this.particles.emitFlame(this.player.x + 6, this.player.y + this.player.height - 4);
            } else if (!this.player.onGround && !spaceDown) {
                this.player.velocityY += 10 * 60 * dt;
            }
            if (!this.player.onGround) {
                this.player.velocityY = clamp(this.player.velocityY, -320, 320);
            }
        } else if (spaceDown && this.player.onGround) {
            this.player.velocityY = -jumpPower;
            this.player.onGround = false;
            this.hoverHeld = 0;
            this.audio.jump();
            this.particles.emitDust(this.player.x + 15, this.player.y + this.player.height);
        } else if (!this.player.kart && def.canHover && spaceDown && !this.player.onGround && this.player.velocityY > 0 && this.hoverHeld < 5) {
            this.player.velocityY = Math.min(this.player.velocityY, 0.5);
            this.hoverHeld += dt;
            if (Math.random() < 0.5) this.particles.emitTrail(
                this.player.x + 15, this.player.y + this.player.height,
                'rgba(0, 191, 255, 0.6)'
            );
        }
        if (this.player.onGround) this.hoverHeld = 0;
        this.spaceWasDown = spaceDown;

        if (this.player.kart) {
            const nowMs = performance.now();
            const canManual = this.keys['KeyZ'] && nowMs - this.lastRocketFire >= 220;
            const canAuto = nowMs - this.lastRocketFire >= 450;
            if (canManual || canAuto) this.tryFireRocket();
        }
    }"""

if hi_old not in text:
    raise SystemExit("handleInput block not found")
text = text.replace(hi_old, hi_new, 1)

text = text.replace(
    "        if (!p.onGround) p.velocityY += p.gravity * 60 * dt;",
    "        if (!p.onGround) p.velocityY += p.gravity * 60 * dt * (this.gravityScale != null ? this.gravityScale : 1);",
    1,
)

text = text.replace(
    "        // X step\n        p.x += p.velocityX * 60 * dt;",
    "        // X step\n        p.x += p.velocityX * 60 * dt;\n        p.x += (this.downhillBoost || 0) * 60 * dt;",
    1,
)

text = text.replace(
    "            if (!r.onGround) r.velocityY += r.gravity * 60 * dt;\n\n            r.x += r.velocityX * 60 * dt;",
    "            if (!r.onGround) r.velocityY += r.gravity * 60 * dt * (this.gravityScale != null ? this.gravityScale : 1);\n\n            r.velocityX *= (this.waterDrag != null ? this.waterDrag : 1);\n            r.x += r.velocityX * 60 * dt;\n            r.x += (this.downhillBoost || 0) * 60 * dt;",
    1,
)

text = text.replace(
    """        this.updateDragon(dt);
        this.updateActivePowerUp();
        this.checkCollisions();""",
    """        this.updateDragon(dt);
        this.updateActivePowerUp();
        this.updateKartRockets(dt);
        updateLevelSpecials(this, dt, aabb);
        this.checkCollisions();""",
    1,
)

text = text.replace(
    """                if (fb.y + fb.height > this.groundY) {
                    fb.alive = false;
                    this.particles.emitExplosion(fb.x + 12, this.groundY - 10, '#ff4500');""",
    """                const ggy = this.getGroundY(fb.x + fb.width / 2);
                if (fb.y + fb.height > ggy) {
                    fb.alive = false;
                    this.particles.emitExplosion(fb.x + 12, ggy - 10, '#ff4500');""",
    1,
)

text = text.replace(
    "        if (!p.finished && aabb(p, this.finishLine)) {",
    "        if (!p.finished && !this.finishLine?.locked && aabb(p, this.finishLine)) {",
    1,
)

text = text.replace(
    "            if (!r.finished && aabb(r, this.finishLine)) {",
    "            if (!r.finished && !this.finishLine?.locked && aabb(r, this.finishLine)) {",
    1,
)

text = text.replace(
    "        if (this.raceResults.length >= 4) {",
    "        if (this.raceResults.length >= 1 + this.cpuRacers.length) {",
    1,
)

er_old = """    endRace() {
        // Save rings to bank (lifetime counted at pickup time, so hits don't reduce it)
        this.persisted.ringBank += this.runRings;
        // Best time
        const me = this.raceResults.find(r => r.isPlayer);
        if (me && this.gameWon) {
            const seconds = 180 - this.timeRemaining;
            if (this.persisted.bestTime === null || seconds < this.persisted.bestTime) {
                this.persisted.bestTime = seconds;
            }
        }
        saveState(this.persisted);
        this.calculateFinishOrder();
        this.scene = 'results';
    }"""

er_new = """    endRace() {
        this.persisted.ringBank += this.runRings;
        const me = this.raceResults.find(r => r.isPlayer);
        if (me && this.gameWon) {
            const seconds = this.levelTimeLimit - this.timeRemaining;
            if (this.persisted.bestTime === null || seconds < this.persisted.bestTime) {
                this.persisted.bestTime = seconds;
            }
            const L = this.activeCampaignLevel;
            if (L === LEVEL_COUNT - 1) {
                this.persisted.ringBank += 2000000000;
                this.persisted.galaxyClear = true;
                if (!this.persisted.unlocked.includes('starRunner')) {
                    this.persisted.unlocked.push('starRunner');
                }
                this.persisted.campaignLevel = 0;
            } else {
                this.persisted.campaignLevel = L + 1;
            }
        }
        saveState(this.persisted);
        this.calculateFinishOrder();
        this.scene = 'results';
    }"""

if er_old not in text:
    raise SystemExit("endRace block not found")
text = text.replace(er_old, er_new, 1)

text = text.replace(
    """    toSelect() {
        this.scene = 'select';
        this.gameWon = false;
        this.gameLost = false;
        this.refreshHUD();""",
    """    toSelect() {
        this.scene = 'select';
        this.gameWon = false;
        this.gameLost = false;
        this.persisted.campaignLevel = 0;
        saveState(this.persisted);
        this.refreshHUD();""",
    1,
)

text = text.replace(
    """        if (!unlocked) {
            if (def.requiresLifetime && this.persisted.lifetimeRings < def.requiresLifetime) {
                this.audio.deny(); return;
            }""",
    """        if (!unlocked) {
            if (def.requiresGalaxyClear && !this.persisted.galaxyClear) {
                this.audio.deny();
                return;
            }
            if (def.requiresLifetime && this.persisted.lifetimeRings < def.requiresLifetime) {
                this.audio.deny(); return;
            }""",
    1,
)

text = text.replace(
    """                } else if (this.scene === 'results') {
                    this.toSelect();
                }""",
    """                } else if (this.scene === 'results') {
                    if (this.gameWon) this.startRace();
                    else this.toSelect();
                }""",
    1,
)

# drawRace: after drawBackground
text = text.replace(
    "    drawRace() {\n        this.drawBackground();\n\n        // World-space draws (in render order):",
    "    drawRace() {\n        this.drawBackground();\n        drawLevelDecorations(this, this.ctx);\n\n        // World-space draws (in render order):",
    1,
)

# draw finish before obstacles - insert mega bolts after obstacles block
# Find "// Obstacles" and insert drawMegaBossBolts after obstacle loop closing brace before "// Rings"

obs_marker = "        }\n\n        // Rings"
if obs_marker not in text:
    raise SystemExit("obstacles/rings marker not found")
text = text.replace(
    obs_marker,
    "        }\n\n        drawMegaBossBolts(this, this.ctx);\n        drawEggBossOrbs(this, this.ctx);\n\n        // Rings",
    1,
)

# draw kart rockets before player - after badniks draw, before dragon
text = text.replace(
    "        for (const b of this.badniks) b.draw(ctx, this.cameraX);\n\n        // Dragon",
    "        for (const b of this.badniks) b.draw(ctx, this.cameraX);\n\n        for (const kr of this.kartRockets) kr.draw(ctx, this.cameraX);\n\n        // Dragon",
    1,
)

# finish line locked visual - replace candy stripe block with extended version
fin_old = """        // Finish: candy stripe
        for (let i = 0; i < 6; i++) {
            ctx.fillStyle = i % 2 ? '#FF0000' : '#FFFFFF';
            ctx.fillRect(this.finishLine.x - this.cameraX, this.finishLine.y + i * 10, this.finishLine.width, 10);
        }"""
fin_new = """        // Finish: candy stripe (dimmed when locked)
        const flLocked = !!this.finishLine?.locked;
        for (let i = 0; i < 6; i++) {
            ctx.fillStyle = flLocked ? (i % 2 ? '#663333' : '#888888') : (i % 2 ? '#FF0000' : '#FFFFFF');
            ctx.fillRect(this.finishLine.x - this.cameraX, this.finishLine.y + i * 10, this.finishLine.width, 10);
        }
        if (flLocked) {
            ctx.fillStyle = 'rgba(0,0,0,0.45)';
            ctx.fillRect(this.finishLine.x - this.cameraX - 4, this.finishLine.y - 36, this.finishLine.width + 8, 76);
            ctx.fillStyle = '#ff1744';
            ctx.font = 'bold 11px Arial';
            ctx.fillText('LOCKED', this.finishLine.x - this.cameraX - 2, this.finishLine.y - 8);
        }"""
if fin_old not in text:
    raise SystemExit("finish stripe block not found")
text = text.replace(fin_old, fin_new, 1)

# drawResults hint
text = text.replace(
    "        ctx.fillText('Press R or Enter for character select', this.canvasWidth / 2, this.canvasHeight - 22);",
    "        const hint = this.gameWon ? 'Enter = next level  |  R = character select' : 'Press R or Enter for character select';\n        ctx.fillText(hint, this.canvasWidth / 2, this.canvasHeight - 22);",
    1,
)

# refreshHUD level pill
rh_old = """    refreshHUD() {
        if (this.hudBankElement) {
            this.hudBankElement.textContent = `BANK ${this.persisted.ringBank}`;
        }"""
rh_new = """    refreshHUD() {
        const levelEl = document.getElementById('hud-level');
        if (levelEl) {
            if (this.scene === 'race') {
                const n = LEVEL_NAMES[this.campaignLevel] || 'Race';
                levelEl.textContent = `LV ${this.campaignLevel + 1}: ${n}`;
            } else {
                levelEl.textContent = `Campaign Lv ${(this.persisted.campaignLevel | 0) + 1}`;
            }
        }
        if (this.hudBankElement) {
            this.hudBankElement.textContent = `BANK ${this.persisted.ringBank}`;
        }"""
if rh_old not in text:
    raise SystemExit("refreshHUD start not found")
text = text.replace(rh_old, rh_new, 1)

# renderSelectOverlay galaxy hint
card_inner = """            card.innerHTML = `
                <div class="char-name">${def.name}</div>
                <div class="char-desc">${def.description}</div>
                <div class="char-status">"""
card_repl = """            const galaxyHint = def.requiresGalaxyClear && !this.persisted.galaxyClear
                ? '<div style="color:#f88;font-size:11px;margin-top:6px;font-weight:800">Clear level 5 (galaxy) to unlock</div>'
                : '';
            card.innerHTML = `
                <div class="char-name">${def.name}</div>
                <div class="char-desc">${def.description}</div>
                ${galaxyHint}
                <div class="char-status">"""
if card_inner not in text:
    raise SystemExit("card innerHTML not found")
text = text.replace(card_inner, card_repl, 1)

# Insert tryFireRocket + updateKartRockets before bumpCombo (after checkCollisions closing)
insert_anchor = "        if (this.raceResults.length >= 1 + this.cpuRacers.length) {\n            this.gameWon = true;\n            this.endRace();\n        }\n    }\n\n    bumpCombo() {"
if insert_anchor not in text:
    raise SystemExit("checkCollisions anchor not found")

ROCKET_METHODS = """
    tryFireRocket() {
        if (!this.player || !this.player.kart || this.countdownActive) return;
        const now = performance.now();
        if (now - this.lastRocketFire < 200) return;
        this.lastRocketFire = now;
        const p = this.player;
        const facing = p.facingRight;
        const rx = facing ? p.x + p.width - 4 : p.x - 10;
        const ry = p.y + p.height * 0.32;
        this.kartRockets.push(new KartRocket(rx, ry, facing));
        this.audio.rocket();
    }

    updateKartRockets(dt) {
        const boost = this.downhillBoost || 0;
        for (const kr of this.kartRockets) {
            if (!kr.alive) continue;
            kr.x += boost * 60 * dt;
            kr.update(dt);
            for (const b of this.badniks) {
                if (!b.alive || !kr.alive) continue;
                if (aabb(kr, b)) {
                    b.alive = false;
                    kr.alive = false;
                    this.particles.emitExplosion(b.x + 17, b.y + 14, '#ff9800');
                    this.audio.boom();
                    break;
                }
            }
            if (!kr.alive) continue;
            if (this.megaBoss && this.megaBoss.hp > 0) {
                const mb = this.megaBoss;
                if (aabb(kr, mb)) {
                    kr.alive = false;
                    mb.hp -= 4;
                    this.particles.emitExplosion(kr.x, kr.y, '#e040fb');
                    this.audio.boom();
                    if (mb.hp <= 0) {
                        this.popups.push(new ComboPopup('MEGA BOSS DOWN!', mb.x + mb.width / 2, mb.y - 20, { color: '#ffd700', size: 24, life: 2 }));
                        this.megaBoss = null;
                    }
                }
            }
            if (!kr.alive) continue;
            if (this.eggBoss && this.eggBoss.hp > 0) {
                const e = this.eggBoss;
                const box = { x: e.x, y: e.y, width: e.width, height: e.height };
                if (aabb(kr, box)) {
                    kr.alive = false;
                    e.hp -= 2;
                    this.particles.emitExplosion(kr.x, kr.y, '#ffeb3b');
                    this.audio.hit();
                    if (e.hp <= 0) e.hp = 0;
                }
            }
            if (!kr.alive) continue;
            if (this.deathStarCore && this.deathStarCore.hits < 3) {
                const c = this.deathStarCore;
                if (aabb(kr, c)) {
                    kr.alive = false;
                    c.hits += 1;
                    this.particles.emitExplosion(c.x + c.width / 2, c.y + c.height / 2, '#ff5722');
                    this.audio.boom();
                    this.shakeMagnitude = Math.max(this.shakeMagnitude, 16);
                }
            }
        }
        this.kartRockets = this.kartRockets.filter((k) => k.alive);
    }

"""

text = text.replace(
    insert_anchor,
    insert_anchor.replace("\n\n    bumpCombo() {", "\n\n" + ROCKET_METHODS + "    bumpCombo() {", 1),
    1,
)

# togglePortrait refit
text = text.replace(
    """        if (this.scene === 'race' && this.player) {
            this.player.y = Math.min(this.player.y, this.groundY - this.player.height);
        }
    }""",
    """        if (this.scene === 'race' && this.player) {
            this.player.y = Math.min(this.player.y, this.groundY - this.player.height);
        }
        if (typeof this.refitDisplay === 'function') this.refitDisplay();
    }""",
    1,
)

text = text.replace(
    "        ctx.fillText(`Rings collected: ${this.runRings}  |  Bank: ${this.persisted.ringBank}`, this.canvasWidth / 2, 100);\n\n        const startY = 140;",
    "        ctx.fillText(`Rings collected: ${this.runRings}  |  Bank: ${this.persisted.ringBank}`, this.canvasWidth / 2, 100);\n\n        if (this.gameWon && this.activeCampaignLevel === LEVEL_COUNT - 1) {\n            ctx.font = 'bold 16px Arial';\n            ctx.fillStyle = '#ff3df0';\n            ctx.fillText('Galaxy finale bonus: +2,000,000,000 rings · Star Runner unlocked', this.canvasWidth / 2, 124);\n        }\n\n        const startY = this.gameWon && this.activeCampaignLevel === LEVEL_COUNT - 1 ? 154 : 140;",
    1,
)

out = ROOT / "js/sonic-game.js"
out.write_text(text)
print("Wrote", out, "lines", len(text.splitlines()))
