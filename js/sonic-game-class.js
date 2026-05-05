class SonicGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.timerElement = document.getElementById('timer');
        this.hudRingsElement = document.getElementById('hud-rings');
        this.hudBankElement = document.getElementById('hud-bank');
        this.hudPowerupElement = document.getElementById('hud-powerup');
        this.titleOverlay = document.getElementById('title-overlay');
        this.selectOverlay = document.getElementById('select-overlay');

        this.persisted = loadState();

        // Audio + assets
        this.audio = new AudioEngine();
        this.assets = new AssetLoader();
        this.assetsReady = false;
        this.assets.load({
            title: 'assets/title-background.png',
            dragon: 'assets/dragon.png',
            powerups: 'assets/powerups.png',
            golfkart: 'assets/golfkart.png',
        }).then(() => { this.assetsReady = true; });

        // Layout
        this.applyCanvasSize(this.persisted.portraitMode);

        // World
        this.worldWidth = 7000;
        this.cameraX = 0;
        this.cameraShakeX = 0;
        this.cameraShakeY = 0;
        this.shakeMagnitude = 0;
        this.timeScale = 1;
        this.targetTimeScale = 1;

        // Game state machine: 'title' | 'select' | 'race' | 'results'
        this.scene = 'title';

        // Race-specific state
        this.gameWon = false;
        this.gameLost = false;
        this.countdownActive = false;
        this.countdownNumber = 3;
        this.countdownStartTime = 0;
        this.countdownDuration = 850;
        this.timeRemaining = 180;
        this.lastTimeUpdate = 0;
        this.lastFrameTime = performance.now();
        this.runRings = 0;
        this.ringComboCount = 0;
        this.ringComboLastTime = 0;
        this.invulnUntil = 0;

        // Selected character
        this.selectedCharacter = 'yourSon';
        this.selectIndex = 0;

        // Entities
        this.particles = new ParticleSystem();
        this.popups = [];
        this.rings = [];
        this.badniks = [];
        this.powerUps = [];
        this.obstacles = [];
        this.dragon = null;
        this.player = null;
        this.cpuRacers = [];
        this.afterimages = []; // [{char, x, y, frame, life}]
        this.hills = [];
        this.golfKart = null;

        // Active power-up
        this.activePower = null;     // { type, expires (s), shieldHits }
        this.hoverHeld = 0;          // hover seconds used this jump
        this.spaceWasDown = false;

        this.raceResults = [];
        this.finishOrder = [];

        this.keys = {};
        this.setupInputHandling();
        this.refreshHUD();
        this.showOverlay('title');

        this.gameLoop();
    }

    // --- Layout
    applyCanvasSize(portrait) {
        if (portrait) {
            this.canvas.width = 450;
            this.canvas.height = 800;
        } else {
            this.canvas.width = 800;
            this.canvas.height = 400;
        }
        this.canvasWidth = this.canvas.width;
        this.canvasHeight = this.canvas.height;
        this.groundY = this.canvasHeight - 40;
    }
    togglePortrait() {
        this.persisted.portraitMode = !this.persisted.portraitMode;
        saveState(this.persisted);
        this.applyCanvasSize(this.persisted.portraitMode);
        // Reset positions that depend on canvasHeight
        if (this.scene === 'race' && this.player) {
            this.player.y = Math.min(this.player.y, this.groundY - this.player.height);
        }
    }

    // --- Terrain
    getGroundY(worldX) {
        let y = this.groundY;
        for (const h of this.hills) {
            const dx = worldX - h.centerX;
            const halfW = h.width / 2;
            if (Math.abs(dx) < halfW) {
                const t = dx / halfW;
                const lift = Math.cos(t * Math.PI / 2) * h.height;
                y = Math.min(y, this.groundY - lift);
            }
        }
        return y;
    }

    // --- Overlay HUD
    showOverlay(which) {
        if (this.titleOverlay) this.titleOverlay.style.display = which === 'title' ? 'flex' : 'none';
        if (this.selectOverlay) {
            if (which === 'select') {
                this.selectOverlay.style.display = 'flex';
                this.renderSelectOverlay();
            } else {
                this.selectOverlay.style.display = 'none';
            }
        }
    }
    renderSelectOverlay() {
        if (!this.selectOverlay) return;
        const grid = this.selectOverlay.querySelector('.select-grid');
        if (!grid) return;
        grid.innerHTML = '';
        CHARACTER_ORDER.forEach((id, idx) => {
            const def = CHARACTERS[id];
            const card = document.createElement('div');
            card.className = 'char-card';
            const unlocked = this.persisted.unlocked.includes(id);
            const lifetimeOk = !def.requiresLifetime || this.persisted.lifetimeRings >= def.requiresLifetime;
            const affordable = this.persisted.ringBank >= def.cost;
            const canUnlock = lifetimeOk && affordable;
            if (idx === this.selectIndex) card.classList.add('selected');
            if (!unlocked) card.classList.add('locked');
            let costLabel;
            if (def.requiresLifetime) {
                const have = Math.min(this.persisted.lifetimeRings, def.requiresLifetime);
                costLabel = `Collect ${def.requiresLifetime} rings (${have}/${def.requiresLifetime})`;
            } else {
                costLabel = `${def.cost} rings`;
            }
            card.innerHTML = `
                <div class="char-name">${def.name}</div>
                <div class="char-desc">${def.description}</div>
                <div class="char-status">
                    ${unlocked
                        ? '<span class="badge unlocked">UNLOCKED</span>'
                        : `<span class="badge cost ${canUnlock ? 'affordable' : ''}">${costLabel}</span>`}
                </div>
            `;
            grid.appendChild(card);
        });
        const bank = this.selectOverlay.querySelector('.bank-display');
        if (bank) bank.textContent = `Ring Bank: ${this.persisted.ringBank}`;
    }

    refreshHUD() {
        if (this.hudBankElement) {
            this.hudBankElement.textContent = `BANK ${this.persisted.ringBank}`;
        }
        if (this.hudRingsElement) {
            this.hudRingsElement.textContent = `RINGS ${this.runRings}`;
        }
        if (this.hudPowerupElement) {
            if (this.activePower && this.activePower.type) {
                const p = this.activePower;
                let text = POWERUP_LABEL[p.type];
                if (p.type !== 'shield' && p.expires !== Infinity) {
                    const remaining = Math.max(0, p.expires - performance.now() / 1000);
                    text += ` ${remaining.toFixed(1)}s`;
                }
                this.hudPowerupElement.textContent = text;
                this.hudPowerupElement.style.color = POWERUP_COLORS[p.type];
            } else {
                this.hudPowerupElement.textContent = '';
            }
        }
    }

    // --- Input
    setupInputHandling() {
        document.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
            // Resume / unmute audio on first key
            this.audio.ensure();

            if (e.code === 'Enter') {
                if (this.scene === 'title') {
                    this.scene = 'select';
                    this.showOverlay('select');
                    this.audio.select();
                } else if (this.scene === 'select') {
                    this.attemptSelect();
                } else if (this.scene === 'results') {
                    this.toSelect();
                }
            }
            if (this.scene === 'select') {
                if (e.code === 'ArrowLeft') {
                    this.selectIndex = (this.selectIndex - 1 + CHARACTER_ORDER.length) % CHARACTER_ORDER.length;
                    this.audio.select();
                    this.renderSelectOverlay();
                } else if (e.code === 'ArrowRight') {
                    this.selectIndex = (this.selectIndex + 1) % CHARACTER_ORDER.length;
                    this.audio.select();
                    this.renderSelectOverlay();
                }
            }
            if (e.code === 'KeyR' && (this.gameWon || this.gameLost)) {
                this.toSelect();
            }
            if (e.code === 'KeyT') {
                this.togglePortrait();
            }
            if (e.code === 'KeyM') {
                this.audio.muted = !this.audio.muted;
            }
        });
        document.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
    }

    attemptSelect() {
        const id = CHARACTER_ORDER[this.selectIndex];
        const def = CHARACTERS[id];
        const unlocked = this.persisted.unlocked.includes(id);
        if (!unlocked) {
            if (def.requiresLifetime && this.persisted.lifetimeRings < def.requiresLifetime) {
                this.audio.deny(); return;
            }
            if (this.persisted.ringBank < def.cost) { this.audio.deny(); return; }
            this.persisted.ringBank -= def.cost;
            this.persisted.unlocked.push(id);
            saveState(this.persisted);
            this.audio.powerUp();
            this.refreshHUD();
            this.renderSelectOverlay();
            return;
        }
        this.selectedCharacter = id;
        this.audio.go();
        this.startRace();
    }

    toSelect() {
        this.scene = 'select';
        this.gameWon = false;
        this.gameLost = false;
        this.refreshHUD();
        this.renderSelectOverlay();
        this.showOverlay('select');
    }

    // --- Race setup
    startRace() {
        this.scene = 'race';
        this.showOverlay('none');
        this.gameWon = false;
        this.gameLost = false;
        this.timeRemaining = 180;
        this.lastTimeUpdate = Date.now();
        this.cameraX = 0;
        this.shakeMagnitude = 0;
        this.cameraShakeX = 0; this.cameraShakeY = 0;
        this.timeScale = 1;
        this.targetTimeScale = 1;
        this.activePower = null;
        this.hoverHeld = 0;
        this.runRings = 0;
        this.ringComboCount = 0;
        this.afterimages = [];
        this.particles.particles = [];
        this.popups = [];
        this.invulnUntil = 0;

        this.countdownActive = true;
        this.countdownNumber = 3;
        this.countdownStartTime = Date.now();

        this.buildLevel();

        const def = CHARACTERS[this.selectedCharacter];
        this.player = {
            charId: def.id,
            x: 100,
            y: this.groundY - 50,
            width: 30,
            height: 50,
            velocityX: 0,
            velocityY: 0,
            onGround: true,
            jumpPower: def.jumpPower,
            speed: def.baseSpeed,
            gravity: 0.8,
            animationFrame: 0,
            animationSpeed: 0.25,
            facingRight: true,
            finished: false,
            finishTime: 0,
            finishPosition: 0,
            isPlayer: true,
            kart: false,
        };

        // CPU racers: every other character that wasn't picked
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
        }
        this.raceResults = [];
        this.finishOrder = [];
    }

    buildLevel() {
        buildLevelForGame(this);
    }

    // --- Update + draw loop
    gameLoop() {
        const now = performance.now();
        let dt = (now - this.lastFrameTime) / 1000;
        this.lastFrameTime = now;
        if (dt > 0.1) dt = 0.1; // clamp big lag spikes

        // Smooth time scale
        this.timeScale += (this.targetTimeScale - this.timeScale) * Math.min(1, dt * 6);
        const sdt = dt * this.timeScale;

        if (this.scene === 'race') {
            this.updateRace(sdt);
        }
        // Always animate particles for menu confetti / effects
        this.particles.update(sdt);
        for (const p of this.popups) p.update(sdt);
        this.popups = this.popups.filter(p => p.alive);
        // Decay shake
        this.shakeMagnitude *= Math.pow(0.001, dt);
        if (this.shakeMagnitude < 0.05) this.shakeMagnitude = 0;
        this.cameraShakeX = rand(-1, 1) * this.shakeMagnitude;
        this.cameraShakeY = rand(-1, 1) * this.shakeMagnitude;

        // Refresh HUD periodically
        this.refreshHUD();

        // Render
        this.draw();

        requestAnimationFrame(() => this.gameLoop());
    }

    updateRace(dt) {
        if (this.gameWon || this.gameLost) return;
        this.updateCountdown();
        this.handleInput(dt);
        this.updatePlayer(dt);
        this.updateCPURacers(dt);
        this.updateRings(dt);
        this.updateBadniks(dt);
        this.updateGolfKart(dt);
        this.updatePowerUps(dt);
        this.updateDragon(dt);
        this.updateActivePowerUp();
        this.checkCollisions();
        this.updateAfterimages(dt);
        this.updateTimer();
    }

    updateCountdown() {
        if (!this.countdownActive) return;
        const elapsed = Date.now() - this.countdownStartTime;
        if (elapsed >= this.countdownDuration) {
            const wasNum = this.countdownNumber;
            this.countdownNumber--;
            this.countdownStartTime = Date.now();
            if (wasNum > 0 && this.countdownNumber >= 0) this.audio.countdown();
            if (this.countdownNumber < 0) {
                this.countdownActive = false;
                this.countdownNumber = 0;
                this.audio.go();
            }
        }
    }

    handleInput(dt) {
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
    }

    updatePlayer(dt) {
        if (!this.player) return;
        const p = this.player;
        // gravity (scaled by 60 to roughly match prior step-based motion)
        if (!p.onGround) p.velocityY += p.gravity * 60 * dt;

        // X step
        p.x += p.velocityX * 60 * dt;
        for (const ob of this.obstacles) this.resolveSideCollision(p, ob);

        // Y step
        p.y += p.velocityY * 60 * dt;
        let onPlatform = false;
        for (const ob of this.obstacles) {
            if (this.landOnTop(p, ob)) { onPlatform = true; break; }
        }
        const groundLevel = this.getGroundY(p.x + p.width / 2);
        if (!onPlatform && p.y >= groundLevel - p.height) {
            p.y = groundLevel - p.height;
            p.velocityY = 0;
            const wasAir = !p.onGround;
            p.onGround = true;
            if (wasAir && Math.abs(p.velocityX) > 1.5) {
                this.particles.emitDust(p.x + 15, p.y + p.height);
                this.shakeMagnitude = Math.max(this.shakeMagnitude, 4);
            }
        } else if (!onPlatform) {
            p.onGround = false;
        }

        // running animation + dust
        if (p.onGround && Math.abs(p.velocityX) > 0.1) {
            p.animationFrame += p.animationSpeed;
            if (p.animationFrame >= 4) p.animationFrame = 0;
            if (Math.random() < 0.35) this.particles.emitDust(p.x + 15, p.y + p.height);
            if (this.activePower && this.activePower.type === 'speed') {
                this.particles.emitFlame(p.x + 5, p.y + p.height - 6);
            }
        } else {
            p.animationFrame = 0;
        }

        // bounds
        p.x = clamp(p.x, 0, this.worldWidth - p.width);

        // Camera follows player
        this.cameraX = p.x - this.canvasWidth / 2 + p.width / 2;
        this.cameraX = clamp(this.cameraX, 0, this.worldWidth - this.canvasWidth);

        // Trigger dragon at ~50% world distance once
        if (this.dragon && !this.dragon.active && !this.dragon.exited && p.x > this.worldWidth * 0.5) {
            this.dragon.trigger(p.x);
        }

        // Afterimage (every couple frames at speed)
        if (Math.abs(p.velocityX) > 3) {
            if (Math.random() < 0.5) {
                this.afterimages.push({ charId: p.charId, x: p.x, y: p.y, frame: p.animationFrame, life: 0.25, max: 0.25 });
            }
        }
    }

    updateCPURacers(dt) {
        if (this.countdownActive) return;
        for (const r of this.cpuRacers) {
            if (r.finished) continue;
            r.animationFrame += r.animationSpeed;
            if (r.animationFrame >= 4) r.animationFrame = 0;

            r.velocityX = r.speed;
            // Jump if obstacle ahead
            let shouldJump = false;
            for (const ob of this.obstacles) {
                if (ob.x > r.x && ob.x < r.x + 110 && ob.type === 'jump') { shouldJump = true; break; }
            }
            // Also jump over badniks unless plowThrough
            const cdef = CHARACTERS[r.charId];
            for (const b of this.badniks) {
                if (!b.alive) continue;
                if (b.x > r.x && b.x < r.x + 80 && !cdef.plowThrough) { shouldJump = true; break; }
            }
            if (shouldJump && r.onGround) {
                r.velocityY = -r.jumpPower;
                r.onGround = false;
            }
            if (!r.onGround) r.velocityY += r.gravity * 60 * dt;

            r.x += r.velocityX * 60 * dt;
            for (const ob of this.obstacles) this.resolveSideCollision(r, ob);

            r.y += r.velocityY * 60 * dt;
            let onPlatform = false;
            for (const ob of this.obstacles) {
                if (this.landOnTop(r, ob)) { onPlatform = true; break; }
            }
            const cpuGround = this.getGroundY(r.x + r.width / 2);
            if (!onPlatform && r.y >= cpuGround - r.height) {
                r.y = cpuGround - r.height; r.velocityY = 0; r.onGround = true;
            } else if (!onPlatform) { r.onGround = false; }
            r.x = clamp(r.x, 0, this.worldWidth - r.width);

            // CPU vs badniks: stomp/plow/destroy
            for (const b of this.badniks) {
                if (!b.alive) continue;
                if (aabb(r, b)) {
                    if (cdef.plowThrough) {
                        b.alive = false;
                        this.particles.emitExplosion(b.x + 17, b.y + 14, '#9b59b6');
                    } else if (r.velocityY > 0 && r.y + r.height < b.y + 14) {
                        b.alive = false;
                        r.velocityY = -r.jumpPower * 0.6;
                        this.particles.emitExplosion(b.x + 17, b.y + 14, '#9b59b6');
                    } // else: CPU just bounces awkwardly; ignore
                }
            }

            // afterimage trail for fastest CPUs
            if (Math.abs(r.velocityX) > 3 && Math.random() < 0.18) {
                this.afterimages.push({ charId: r.charId, x: r.x, y: r.y, frame: r.animationFrame, life: 0.22, max: 0.22 });
            }
        }
    }

    updateRings(dt) {
        const magnetActive = this.activePower && this.activePower.type === 'magnet';
        const target = magnetActive && this.player
            ? { cx: this.player.x + this.player.width / 2, cy: this.player.y + this.player.height / 2 }
            : null;
        for (const r of this.rings) r.update(dt, performance.now() / 1000, target);
        // collection happens in checkCollisions
    }

    updateBadniks(dt) {
        const get = (x) => this.getGroundY(x);
        for (const b of this.badniks) b.update(dt, get);
    }

    updateGolfKart(dt) {
        if (!this.golfKart) return;
        const get = (x) => this.getGroundY(x);
        this.golfKart.update(dt, get);
    }

    updatePowerUps(dt) {
        for (const p of this.powerUps) p.update(dt);
    }

    updateDragon(dt) {
        if (!this.dragon) return;
        this.dragon.update(dt);
    }

    updateActivePowerUp() {
        if (!this.activePower) return;
        if (this.activePower.type === 'shield') return; // consumed on hit
        const remaining = this.activePower.expires - performance.now() / 1000;
        if (remaining <= 0) this.activePower = null;
    }

    updateAfterimages(dt) {
        for (const a of this.afterimages) a.life -= dt;
        this.afterimages = this.afterimages.filter(a => a.life > 0);
    }

    updateTimer() {
        if (this.countdownActive) {
            this.lastTimeUpdate = Date.now();
            return;
        }
        const now = Date.now();
        if (now - this.lastTimeUpdate >= 1000) {
            this.timeRemaining--;
            this.lastTimeUpdate = now;
            if (this.timeRemaining <= 0) {
                this.gameLost = true;
                this.endRace();
            }
        }
        if (this.timerElement) {
            const minutes = Math.floor(this.timeRemaining / 60);
            const seconds = this.timeRemaining % 60;
            this.timerElement.textContent = `Time: ${minutes}:${seconds.toString().padStart(2, '0')}`;
        }
    }

    // --- Collision helpers
    resolveSideCollision(actor, obstacle) {
        if (!aabb(actor, obstacle)) return;
        const aBottom = actor.y + actor.height;
        const oTop = obstacle.y;
        const landingFromAbove =
            aBottom <= oTop + 10 &&
            aBottom >= oTop - 10 &&
            actor.velocityY >= 0;
        if (landingFromAbove) return;
        if (actor.velocityX > 0) actor.x = obstacle.x - actor.width;
        else if (actor.velocityX < 0) actor.x = obstacle.x + obstacle.width;
    }
    landOnTop(actor, obstacle) {
        const aBottom = actor.y + actor.height;
        const oTop = obstacle.y;
        const aLeft = actor.x;
        const aRight = actor.x + actor.width;
        const oLeft = obstacle.x;
        const oRight = obstacle.x + obstacle.width;
        if (actor.velocityY >= 0 &&
            aBottom >= oTop &&
            aBottom <= oTop + 12 &&
            aRight > oLeft &&
            aLeft < oRight) {
            actor.y = oTop - actor.height;
            actor.velocityY = 0;
            actor.onGround = true;
            return true;
        }
        return false;
    }

    // --- Collision pass: rings, power-ups, badniks, fireballs, finish
    checkCollisions() {
        if (!this.player) return;
        const p = this.player;
        const def = CHARACTERS[p.charId];
        const now = performance.now() / 1000;

        // Rings
        for (const r of this.rings) {
            if (r.collected) continue;
            if (aabb(p, r)) {
                r.collected = true;
                this.runRings += 1;
                this.persisted.lifetimeRings += 1;
                this.particles.emitSparkle(r.x + r.width / 2, r.y + r.height / 2);
                this.audio.ring();
                this.bumpCombo();
            }
        }

        // Power-up boxes
        for (const box of this.powerUps) {
            if (!box.alive) continue;
            if (aabb(p, box)) {
                box.alive = false;
                this.particles.emitExplosion(box.x + 16, box.y + 16, POWERUP_COLORS[box.type]);
                this.audio.powerUp();
                this.activatePower(box.type);
                this.popups.push(new ComboPopup(POWERUP_LABEL[box.type], box.x + 16, box.y - 10, {
                    color: POWERUP_COLORS[box.type], size: 26, life: 1.4,
                }));
                this.shakeMagnitude = Math.max(this.shakeMagnitude, 8);
            }
        }

        // Golf kart pickup
        if (this.golfKart && this.golfKart.alive && !p.kart && aabb(p, this.golfKart)) {
            this.golfKart.alive = false;
            p.kart = true;
            this.audio.powerUp();
            this.particles.emitExplosion(this.golfKart.x + 32, this.golfKart.y + 20, '#1d8c8c');
            this.particles.emitGold(this.golfKart.x + 32, this.golfKart.y + 20);
            this.popups.push(new ComboPopup('FORE!!!', p.x + 15, p.y - 30, { color: '#fff84a', size: 32, life: 1.6 }));
            this.shakeMagnitude = Math.max(this.shakeMagnitude, 12);
        }

        // Badniks
        for (const b of this.badniks) {
            if (!b.alive) continue;
            if (!aabb(p, b)) continue;
            const star = this.activePower && this.activePower.type === 'star';
            const stomping = p.velocityY > 0 && p.y + p.height - 14 < b.y;
            if (def.plowThrough || star || p.kart) {
                b.alive = false;
                this.particles.emitExplosion(b.x + 17, b.y + 14, '#9b59b6');
                this.audio.boom();
                this.popups.push(new ComboPopup('+100', b.x + 17, b.y - 8, { color: '#fff' }));
                this.shakeMagnitude = Math.max(this.shakeMagnitude, 9);
            } else if (stomping) {
                b.alive = false;
                p.velocityY = -p.jumpPower * 0.7;
                this.particles.emitExplosion(b.x + 17, b.y + 14, '#9b59b6');
                this.audio.stomp();
                this.popups.push(new ComboPopup('STOMP! +100', b.x + 17, b.y - 8, { color: '#ffd700' }));
                this.shakeMagnitude = Math.max(this.shakeMagnitude, 10);
            } else if (now > this.invulnUntil) {
                this.takeHit(b.x + 17, b.y + 14);
            }
        }

        // Dragon fireballs
        if (this.dragon) {
            for (const fb of this.dragon.fireballs) {
                if (!fb.alive) continue;
                // ground impact
                if (fb.y + fb.height > this.groundY) {
                    fb.alive = false;
                    this.particles.emitExplosion(fb.x + 12, this.groundY - 10, '#ff4500');
                    this.audio.boom();
                    this.shakeMagnitude = Math.max(this.shakeMagnitude, 14);
                    continue;
                }
                if (aabb(p, fb)) {
                    fb.alive = false;
                    this.particles.emitExplosion(fb.x + 12, fb.y + 12, '#ff4500');
                    this.audio.boom();
                    if (now > this.invulnUntil) this.takeHit(fb.x + 12, fb.y + 12);
                }
            }
        }

        // Finish line
        if (!p.finished && aabb(p, this.finishLine)) {
            p.finished = true;
            p.finishTime = Date.now();
            this.raceResults.push({ name: 'Your Son (' + CHARACTERS[p.charId].name + ')', time: p.finishTime, isPlayer: true, charId: p.charId });
            this.particles.emitConfetti(this.canvasWidth, this.canvasHeight);
            this.audio.finish();
            this.targetTimeScale = 0.4;
            setTimeout(() => { this.targetTimeScale = 1; }, 800);
            this.popups.push(new ComboPopup('FINISH!', p.x + p.width / 2, p.y - 30, { color: '#00ff66', size: 40, life: 1.6 }));
            this.shakeMagnitude = Math.max(this.shakeMagnitude, 18);
        }
        for (const r of this.cpuRacers) {
            if (!r.finished && aabb(r, this.finishLine)) {
                r.finished = true;
                r.finishTime = Date.now();
                this.raceResults.push({ name: r.name, time: r.finishTime, isPlayer: false, charId: r.charId });
            }
        }

        if (this.raceResults.length >= 4) {
            this.gameWon = true;
            this.endRace();
        }
    }

    bumpCombo() {
        const now = performance.now();
        if (now - this.ringComboLastTime > 2000) this.ringComboCount = 0;
        this.ringComboCount++;
        this.ringComboLastTime = now;
        if (this.ringComboCount >= 5 && this.ringComboCount % 5 === 0 && this.player) {
            const labels = ['EPIC!', 'INSANE!', 'BLAZING!', 'UNHINGED!', 'GO!!!'];
            const txt = `${labels[Math.min(labels.length - 1, Math.floor((this.ringComboCount - 5) / 5))]} x${this.ringComboCount}`;
            this.popups.push(new ComboPopup(txt, this.player.x + 15, this.player.y - 20, { color: '#ff3df0', size: 30, life: 1.4 }));
            this.targetTimeScale = 0.5;
            setTimeout(() => { this.targetTimeScale = 1; }, 350);
            this.shakeMagnitude = Math.max(this.shakeMagnitude, 12);
        }
    }

    activatePower(type) {
        const dur = POWERUP_DURATION[type];
        const expires = type === 'shield' ? Infinity : (performance.now() / 1000) + dur;
        this.activePower = { type, expires };
    }

    takeHit(x, y) {
        const p = this.player;
        // Kart absorbs the first hit (and goes flying)
        if (p.kart) {
            p.kart = false;
            this.particles.emitExplosion(x, y, '#1d8c8c');
            this.particles.emitGold(x, y);
            this.audio.boom();
            this.invulnUntil = performance.now() / 1000 + 1.0;
            this.shakeMagnitude = Math.max(this.shakeMagnitude, 12);
            this.popups.push(new ComboPopup('KART WRECKED', x, y - 20, { color: '#ff6666' }));
            return;
        }
        // Shield absorbs
        if (this.activePower && this.activePower.type === 'shield') {
            this.activePower = null;
            this.particles.emitExplosion(x, y, '#00bfff');
            this.audio.hit();
            this.invulnUntil = performance.now() / 1000 + 1.0;
            this.shakeMagnitude = Math.max(this.shakeMagnitude, 10);
            this.popups.push(new ComboPopup('SHIELD!', x, y - 20, { color: '#00bfff' }));
            return;
        }
        // Star ignores
        if (this.activePower && this.activePower.type === 'star') return;
        const lost = Math.min(this.runRings, 10);
        this.runRings -= lost;
        if (lost > 0) this.particles.emitRingScatter(p.x + p.width / 2, p.y + p.height / 2);
        this.particles.emitExplosion(x, y, '#ff3030');
        this.audio.hit();
        this.invulnUntil = performance.now() / 1000 + 1.0;
        // Knockback
        p.velocityY = -8;
        p.velocityX = -3;
        p.x -= 6;
        this.targetTimeScale = 0.45;
        setTimeout(() => { this.targetTimeScale = 1; }, 280);
        this.shakeMagnitude = Math.max(this.shakeMagnitude, 14);
    }

    endRace() {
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
    }

    calculateFinishOrder() {
        this.raceResults.sort((a, b) => a.time - b.time);
        for (let i = 0; i < this.raceResults.length; i++) this.raceResults[i].position = i + 1;
        this.finishOrder = this.raceResults.map((res, idx) => {
            const diff = res.time - this.raceResults[0].time;
            const sec = Math.floor(diff / 1000);
            const ms = Math.floor((diff % 1000) / 10);
            return { ...res, timeDisplay: idx === 0 ? '1st!' : `+${sec}.${ms.toString().padStart(2, '0')}s` };
        });
    }

    // ------------------------------------------------------------------------
    // RENDERING
    // ------------------------------------------------------------------------
    draw() {
        const ctx = this.ctx;
        ctx.save();
        ctx.translate(this.cameraShakeX, this.cameraShakeY);

        if (this.scene === 'title') this.drawTitle();
        else if (this.scene === 'select') this.drawSelectBackdrop();
        else if (this.scene === 'race' || this.scene === 'results') this.drawRace();

        // Particles + popups draw above gameplay layers (camera-aware)
        this.particles.draw(ctx, this.cameraX);
        for (const p of this.popups) p.draw(ctx, this.cameraX);

        if (this.scene === 'race' && this.countdownActive) this.drawCountdown();
        if (this.scene === 'results') this.drawResults();

        ctx.restore();
    }

    drawTitle() {
        const ctx = this.ctx;
        const img = this.assets.get('title');
        if (img && img.complete && img.naturalWidth > 0) {
            // cover-fit
            const scale = Math.max(this.canvasWidth / img.naturalWidth, this.canvasHeight / img.naturalHeight);
            const w = img.naturalWidth * scale;
            const h = img.naturalHeight * scale;
            const ox = (this.canvasWidth - w) / 2;
            const oy = (this.canvasHeight - h) / 2;
            ctx.drawImage(img, ox, oy, w, h);
        } else {
            ctx.fillStyle = '#87CEEB';
            ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
        }
        // Big logo + flash
        const t = Date.now() / 600;
        const flash = (Math.sin(t * 4) * 0.5 + 0.5);
        ctx.save();
        ctx.font = `900 ${Math.min(76, this.canvasWidth / 8)}px "Arial Black", Arial, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#000';
        ctx.strokeText('SONIC REALITY', this.canvasWidth / 2, this.canvasHeight * 0.32);
        const grad = ctx.createLinearGradient(0, this.canvasHeight * 0.25, 0, this.canvasHeight * 0.4);
        grad.addColorStop(0, '#ffd700');
        grad.addColorStop(1, '#ff7700');
        ctx.fillStyle = grad;
        ctx.fillText('SONIC REALITY', this.canvasWidth / 2, this.canvasHeight * 0.32);

        ctx.font = `bold ${Math.min(28, this.canvasWidth / 22)}px Arial`;
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 4;
        ctx.strokeText('UNHINGED EDITION', this.canvasWidth / 2, this.canvasHeight * 0.42);
        ctx.fillText('UNHINGED EDITION', this.canvasWidth / 2, this.canvasHeight * 0.42);

        ctx.globalAlpha = flash;
        ctx.font = `bold ${Math.min(34, this.canvasWidth / 18)}px Arial`;
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 5;
        ctx.strokeText('PRESS ENTER', this.canvasWidth / 2, this.canvasHeight * 0.62);
        ctx.fillText('PRESS ENTER', this.canvasWidth / 2, this.canvasHeight * 0.62);
        ctx.restore();

        // Bank display
        ctx.save();
        ctx.font = 'bold 16px Arial';
        ctx.fillStyle = '#ffd700';
        ctx.textAlign = 'right';
        ctx.fillText(`Ring Bank: ${this.persisted.ringBank}`, this.canvasWidth - 12, 26);
        if (this.persisted.bestTime !== null) {
            ctx.fillText(`Best: ${this.persisted.bestTime}s`, this.canvasWidth - 12, 46);
        }
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'left';
        ctx.font = '12px Arial';
        ctx.fillText('T = TikTok mode  |  M = mute', 12, this.canvasHeight - 12);
        ctx.restore();
    }

    drawSelectBackdrop() {
        const ctx = this.ctx;
        const img = this.assets.get('title');
        if (img && img.complete && img.naturalWidth > 0) {
            const scale = Math.max(this.canvasWidth / img.naturalWidth, this.canvasHeight / img.naturalHeight);
            const w = img.naturalWidth * scale;
            const h = img.naturalHeight * scale;
            const ox = (this.canvasWidth - w) / 2;
            const oy = (this.canvasHeight - h) / 2;
            ctx.drawImage(img, ox, oy, w, h);
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
        } else {
            ctx.fillStyle = '#1c1c2e';
            ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
        }
    }

    drawRace() {
        this.drawBackground();

        // World-space draws (in render order):
        const ctx = this.ctx;

        // Starting / finish lines
        ctx.fillStyle = '#00FF00';
        ctx.fillRect(this.startLine.x - this.cameraX, this.startLine.y, this.startLine.width, this.startLine.height);
        // Finish: candy stripe
        for (let i = 0; i < 6; i++) {
            ctx.fillStyle = i % 2 ? '#FF0000' : '#FFFFFF';
            ctx.fillRect(this.finishLine.x - this.cameraX, this.finishLine.y + i * 10, this.finishLine.width, 10);
        }
        // Finish flag
        ctx.fillStyle = '#444';
        ctx.fillRect(this.finishLine.x - this.cameraX + 6, this.finishLine.y - 30, 2, 30);
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.moveTo(this.finishLine.x - this.cameraX + 8, this.finishLine.y - 30);
        ctx.lineTo(this.finishLine.x - this.cameraX + 28, this.finishLine.y - 22);
        ctx.lineTo(this.finishLine.x - this.cameraX + 8, this.finishLine.y - 14);
        ctx.fill();

        // Obstacles
        for (const ob of this.obstacles) {
            const sx = ob.x - this.cameraX;
            // checker block
            ctx.fillStyle = '#8B4513';
            ctx.fillRect(sx, ob.y, ob.width, ob.height);
            ctx.fillStyle = '#A0522D';
            for (let row = 0; row < ob.height / 10; row++) {
                for (let col = 0; col < ob.width / 10; col++) {
                    if ((row + col) % 2 === 0) ctx.fillRect(sx + col * 10, ob.y + row * 10, 10, 10);
                }
            }
            ctx.strokeStyle = '#3e1a04';
            ctx.lineWidth = 2;
            ctx.strokeRect(sx, ob.y, ob.width, ob.height);
        }

        // Rings
        for (const r of this.rings) r.draw(ctx, this.cameraX);

        // Power-up boxes
        for (const box of this.powerUps) box.draw(ctx, this.cameraX, this.assets);

        // Golf kart pickup
        if (this.golfKart) this.golfKart.draw(ctx, this.cameraX, this.assets);

        // Badniks
        for (const b of this.badniks) b.draw(ctx, this.cameraX);

        // Dragon (drawn at altitude in front of background)
        if (this.dragon) this.dragon.draw(ctx, this.cameraX);

        // Afterimages first, then characters on top
        for (const a of this.afterimages) {
            ctx.save();
            ctx.globalAlpha = (a.life / a.max) * 0.35;
            const def = CHARACTERS[a.charId];
            drawCharacter(ctx, def, a.x - this.cameraX, a.y, a.frame, { onGround: true, moving: true });
            ctx.restore();
        }

        // CPU racers
        for (const r of this.cpuRacers) {
            if (r.finished) continue;
            const def = CHARACTERS[r.charId];
            drawCharacter(ctx, def, r.x - this.cameraX, r.y, r.animationFrame, {
                onGround: r.onGround,
                moving: Math.abs(r.velocityX) > 0.1,
            });
        }

        // Player
        if (this.player) {
            const p = this.player;
            const def = CHARACTERS[p.charId];
            const star = this.activePower && this.activePower.type === 'star';

            // Speed lines behind player when at max horizontal speed
            if (Math.abs(p.velocityX) > 4 && p.onGround) {
                ctx.save();
                ctx.globalAlpha = 0.4;
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 2;
                for (let i = 0; i < 4; i++) {
                    const yo = (i / 4) * 30 + p.y + 10;
                    ctx.beginPath();
                    ctx.moveTo(p.x - this.cameraX - 20 - i * 6, yo);
                    ctx.lineTo(p.x - this.cameraX - 4 - i * 6, yo);
                    ctx.stroke();
                }
                ctx.restore();
            }

            // invuln blink
            const inv = (performance.now() / 1000) < this.invulnUntil;
            if (inv && Math.floor(Date.now() / 80) % 2 === 0) {
                // skip drawing this frame for blink
            } else {
                if (p.kart) {
                    GolfKart.drawMounted(ctx, p.x - this.cameraX, p.y, p.width, p.height, this.assets);
                }
                drawCharacter(ctx, def, p.x - this.cameraX, p.y - (p.kart ? 6 : 0), p.animationFrame, {
                    onGround: p.onGround,
                    hovering: !p.onGround && this.hoverHeld > 0 && def.canHover && !p.kart,
                    moving: Math.abs(p.velocityX) > 0.1,
                    invincible: !!star,
                });
            }

            // Bubble shield
            if (this.activePower && this.activePower.type === 'shield') {
                ctx.save();
                ctx.globalAlpha = 0.55;
                ctx.strokeStyle = '#00bfff';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(p.x - this.cameraX + p.width / 2, p.y + p.height / 2, 36 + Math.sin(Date.now() / 200) * 2, 0, Math.PI * 2);
                ctx.stroke();
                ctx.fillStyle = 'rgba(0,191,255,0.18)';
                ctx.fill();
                ctx.restore();
            }
        }
    }

    drawBackground() {
        drawBackgroundForGame(this, this.ctx);
    }

    drawCountdown() {
        const ctx = this.ctx;
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
        const text = this.countdownNumber > 0 ? this.countdownNumber.toString() : 'GO!';
        const size = this.countdownNumber > 0 ? 140 : 120;
        const color = this.countdownNumber > 0 ? '#fff' : '#00ff66';
        ctx.save();
        ctx.font = `900 ${size}px "Arial Black", Arial, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 10;
        ctx.strokeStyle = '#000';
        ctx.strokeText(text, this.canvasWidth / 2, this.canvasHeight / 2);
        ctx.fillStyle = color;
        ctx.fillText(text, this.canvasWidth / 2, this.canvasHeight / 2);
        ctx.restore();
    }

    drawResults() {
        const ctx = this.ctx;
        ctx.fillStyle = 'rgba(0,0,0,0.78)';
        ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
        ctx.save();
        ctx.font = '900 36px "Arial Black", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffd700';
        ctx.fillText(this.gameWon ? 'RACE COMPLETE!' : 'TIME UP!', this.canvasWidth / 2, 60);

        ctx.font = 'bold 22px Arial';
        ctx.fillStyle = '#fff';
        ctx.fillText(`Rings collected: ${this.runRings}  |  Bank: ${this.persisted.ringBank}`, this.canvasWidth / 2, 100);

        const startY = 140;
        for (let i = 0; i < this.finishOrder.length; i++) {
            const res = this.finishOrder[i];
            const y = startY + i * 36;
            ctx.font = 'bold 22px Arial';
            ctx.fillStyle = res.isPlayer ? '#00ff66' : (i === 0 ? '#ffd700' : '#fff');
            ctx.textAlign = 'left';
            ctx.fillText(`${i + 1}. ${res.name}`, this.canvasWidth / 2 - 160, y);
            ctx.textAlign = 'right';
            ctx.fillStyle = '#00ff66';
            ctx.fillText(res.timeDisplay, this.canvasWidth / 2 + 160, y);
        }

        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff';
        ctx.font = '16px Arial';
        ctx.fillText('Press R or Enter for character select', this.canvasWidth / 2, this.canvasHeight - 22);
        ctx.restore();
    }
}
