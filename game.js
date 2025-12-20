class SonicGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.timerElement = document.getElementById('timer');

        // Game state
        this.gameRunning = true;
        this.gameWon = false;
        this.gameLost = false;

        // Countdown state
        this.countdownActive = true;
        this.countdownNumber = 3;
        this.countdownStartTime = Date.now();
        this.countdownDuration = 1000; // 1 second per number

        // Timer (3 minutes = 180 seconds)
        this.timeRemaining = 180;
        this.lastTimeUpdate = Date.now();

        // Canvas dimensions
        this.canvasWidth = this.canvas.width;
        this.canvasHeight = this.canvas.height;

        // Camera/scroll position
        this.cameraX = 0;

        // World dimensions (much wider than canvas for scrolling)
        this.worldWidth = 4000;

        // Player character
        this.player = {
            x: 100,
            y: this.canvasHeight - 80,
            width: 30,
            height: 40,
            velocityX: 0,
            velocityY: 0,
            onGround: true,
            speed: 4.5, // Matches Super Sonic speed with hoverboard!
            jumpPower: 15,
            gravity: 0.8,
            // Animation properties
            animationFrame: 0,
            animationSpeed: 0.2,
            lastAnimationUpdate: 0,
            finished: false,
            finishTime: 0,
            finishPosition: 0
        };

        // Background layers for parallax effect
        this.backgrounds = [
            { x: 0, speed: 0.1, color: '#87CEEB' }, // Sky
            { x: 0, speed: 0.3, color: '#98FB98' }, // Hills
            { x: 0, speed: 0.6, color: '#228B22' }  // Trees
        ];

        // Ground level
        this.groundY = this.canvasHeight - 40;

        // Starting line
        this.startLine = { x: 0, y: this.groundY - 60, width: 10, height: 60 };

        // Finish line (positioned to take ~2 minutes to reach)
        this.finishLine = { x: this.worldWidth - 100, y: this.groundY - 60, width: 10, height: 60 };

        // Obstacles (all jump type platforms)
        this.obstacles = [
            { x: 500, y: this.groundY - 40, width: 60, height: 40, type: 'jump' },
            { x: 1200, y: this.groundY - 40, width: 60, height: 40, type: 'jump' },
            { x: 2000, y: this.groundY - 40, width: 60, height: 40, type: 'jump' },
            { x: 2800, y: this.groundY - 40, width: 60, height: 40, type: 'jump' },
            { x: 3600, y: this.groundY - 40, width: 60, height: 40, type: 'jump' }
        ];

        // CPU Racers
        this.cpuRacers = [
            {
                name: 'Super Sonic',
                x: 80,
                y: this.canvasHeight - 80,
                width: 30,
                height: 40,
                velocityX: 0,
                velocityY: 0,
                onGround: true,
                speed: 4.5, // Fastest
                jumpPower: 16,
                gravity: 0.8,
                animationFrame: 0,
                animationSpeed: 0.25,
                finished: false,
                finishTime: 0,
                finishPosition: 0,
                color: '#FFD700', // Gold
                hairColor: '#FFD700',
                shoeColor: '#FF0000'
            },
            {
                name: 'Tails',
                x: 60,
                y: this.canvasHeight - 80,
                width: 30,
                height: 40,
                velocityX: 0,
                velocityY: 0,
                onGround: true,
                speed: 4.0, // Medium
                jumpPower: 14,
                gravity: 0.8,
                animationFrame: 0,
                animationSpeed: 0.2,
                finished: false,
                finishTime: 0,
                finishPosition: 0,
                color: '#FFA500', // Orange
                hairColor: '#FFA500',
                shoeColor: '#FF0000'
            },
            {
                name: 'Knuckles',
                x: 40,
                y: this.canvasHeight - 80,
                width: 30,
                height: 40,
                velocityX: 0,
                velocityY: 0,
                onGround: true,
                speed: 3.5, // Slowest but steady
                jumpPower: 13,
                gravity: 0.8,
                animationFrame: 0,
                animationSpeed: 0.15,
                finished: false,
                finishTime: 0,
                finishPosition: 0,
                color: '#FF4500', // Red-orange
                hairColor: '#FF4500',
                shoeColor: '#FF0000'
            }
        ];

        // Race results
        this.raceResults = [];
        this.finishOrder = [];

        // Input handling
        this.keys = {};
        this.setupInputHandling();

        // Start game loop
        this.gameLoop();
    }

    setupInputHandling() {
        document.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
        });

        document.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
    }

    handleInput() {
        // Don't allow input during countdown
        if (this.countdownActive) {
            this.player.velocityX = 0;
            return;
        }

        // Reset velocity
        this.player.velocityX = 0;

        // Left movement
        if (this.keys['ArrowLeft']) {
            this.player.velocityX = -this.player.speed;
        }

        // Right movement
        if (this.keys['ArrowRight']) {
            this.player.velocityX = this.player.speed;
        }

        // Jumping
        if (this.keys['Space'] && this.player.onGround) {
            this.player.velocityY = -this.player.jumpPower;
            this.player.onGround = false;
        }
    }

    updatePlayer() {
        // Apply gravity
        if (!this.player.onGround) {
            this.player.velocityY += this.player.gravity;
        }

        // Update X position first and check for side collisions
        this.player.x += this.player.velocityX;

        // Check for side collisions (walls)
        for (let obstacle of this.obstacles) {
            if (this.isColliding(this.player, obstacle)) {
                const playerLeft = this.player.x;
                const playerRight = this.player.x + this.player.width;
                const playerTop = this.player.y;
                const playerBottom = this.player.y + this.player.height;
                const obstacleLeft = obstacle.x;
                const obstacleRight = obstacle.x + obstacle.width;
                const obstacleTop = obstacle.y;
                const obstacleBottom = obstacle.y + obstacle.height;

                // Only treat as wall if NOT landing on top
                // Check if we're NOT landing from above (player bottom is not near obstacle top)
                const isLandingOnTop = playerBottom <= obstacleTop + 5 &&
                    playerBottom >= obstacleTop - 10 &&
                    playerRight > obstacleLeft &&
                    playerLeft < obstacleRight &&
                    this.player.velocityY >= 0;

                if (!isLandingOnTop) {
                    // Side collision - push back horizontally
                    if (this.player.velocityX > 0) {
                        // Moving right, hit left side of obstacle
                        this.player.x = obstacleLeft - this.player.width;
                    } else if (this.player.velocityX < 0) {
                        // Moving left, hit right side of obstacle
                        this.player.x = obstacleRight;
                    }
                }
            }
        }

        // Update Y position
        this.player.y += this.player.velocityY;

        // Update running animation
        if (this.player.onGround && Math.abs(this.player.velocityX) > 0) {
            this.player.animationFrame += this.player.animationSpeed;
            if (this.player.animationFrame >= 4) {
                this.player.animationFrame = 0;
            }
        } else {
            this.player.animationFrame = 0;
        }

        // Check for platform/obstacle collision (land on top)
        let onPlatform = false;
        for (let obstacle of this.obstacles) {
            // Check if player is landing on top of obstacle
            const playerBottom = this.player.y + this.player.height;
            const obstacleTop = obstacle.y;
            const playerLeft = this.player.x;
            const playerRight = this.player.x + this.player.width;
            const obstacleLeft = obstacle.x;
            const obstacleRight = obstacle.x + obstacle.width;

            // Check if player's feet are above the obstacle and within its horizontal bounds
            if (this.player.velocityY >= 0 && // Falling or at rest
                playerBottom >= obstacleTop &&
                playerBottom <= obstacleTop + 10 && // Allow small overlap for landing
                playerRight > obstacleLeft &&
                playerLeft < obstacleRight) {

                // Land on top of obstacle
                this.player.y = obstacleTop - this.player.height;
                this.player.velocityY = 0;
                this.player.onGround = true;
                onPlatform = true;
                break;
            }
        }

        // Ground collision (only if not on a platform)
        if (!onPlatform && this.player.y >= this.groundY - this.player.height) {
            this.player.y = this.groundY - this.player.height;
            this.player.velocityY = 0;
            this.player.onGround = true;
        } else if (!onPlatform) {
            // Not on ground or platform
            this.player.onGround = false;
        }

        // Keep player in world bounds
        if (this.player.x < 0) this.player.x = 0;
        if (this.player.x > this.worldWidth - this.player.width) {
            this.player.x = this.worldWidth - this.player.width;
        }

        // Update camera to follow player
        this.cameraX = this.player.x - this.canvasWidth / 2;
        this.cameraX = Math.max(0, Math.min(this.cameraX, this.worldWidth - this.canvasWidth));

        // Update CPU racers
        this.updateCPURacers();
    }

    updateCPURacers() {
        // Don't move CPU racers during countdown
        if (this.countdownActive) {
            return;
        }

        for (let racer of this.cpuRacers) {
            if (racer.finished) continue;

            // Update animation
            racer.animationFrame += racer.animationSpeed;
            if (racer.animationFrame >= 4) {
                racer.animationFrame = 0;
            }

            // Simple AI: always move right and jump over obstacles
            racer.velocityX = racer.speed;

            // Check for obstacles ahead and jump if needed
            let shouldJump = false;
            for (let obstacle of this.obstacles) {
                if (obstacle.x > racer.x && obstacle.x < racer.x + 100) {
                    if (obstacle.type === 'jump') {
                        shouldJump = true;
                        break;
                    }
                }
            }

            // Jump over obstacles
            if (shouldJump && racer.onGround) {
                racer.velocityY = -racer.jumpPower;
                racer.onGround = false;
            }

            // Apply gravity
            if (!racer.onGround) {
                racer.velocityY += racer.gravity;
            }

            // Update X position first and check for side collisions
            racer.x += racer.velocityX;

            // Check for side collisions (walls)
            for (let obstacle of this.obstacles) {
                if (this.isColliding(racer, obstacle)) {
                    const racerLeft = racer.x;
                    const racerRight = racer.x + racer.width;
                    const racerTop = racer.y;
                    const racerBottom = racer.y + racer.height;
                    const obstacleLeft = obstacle.x;
                    const obstacleRight = obstacle.x + obstacle.width;
                    const obstacleTop = obstacle.y;
                    const obstacleBottom = obstacle.y + obstacle.height;

                    // Only treat as wall if NOT landing on top
                    // Check if we're NOT landing from above (racer bottom is not near obstacle top)
                    const isLandingOnTop = racerBottom <= obstacleTop + 5 &&
                        racerBottom >= obstacleTop - 10 &&
                        racerRight > obstacleLeft &&
                        racerLeft < obstacleRight &&
                        racer.velocityY >= 0;

                    if (!isLandingOnTop) {
                        // Side collision - push back horizontally
                        if (racer.velocityX > 0) {
                            // Moving right, hit left side of obstacle
                            racer.x = obstacleLeft - racer.width;
                        } else if (racer.velocityX < 0) {
                            // Moving left, hit right side of obstacle
                            racer.x = obstacleRight;
                        }
                    }
                }
            }

            // Update Y position
            racer.y += racer.velocityY;

            // Check for platform/obstacle collision (land on top)
            let onPlatform = false;
            for (let obstacle of this.obstacles) {
                // Check if racer is landing on top of obstacle
                const racerBottom = racer.y + racer.height;
                const obstacleTop = obstacle.y;
                const racerLeft = racer.x;
                const racerRight = racer.x + racer.width;
                const obstacleLeft = obstacle.x;
                const obstacleRight = obstacle.x + obstacle.width;

                // Check if racer's feet are above the obstacle and within its horizontal bounds
                if (racer.velocityY >= 0 && // Falling or at rest
                    racerBottom >= obstacleTop &&
                    racerBottom <= obstacleTop + 10 && // Allow small overlap for landing
                    racerRight > obstacleLeft &&
                    racerLeft < obstacleRight) {

                    // Land on top of obstacle
                    racer.y = obstacleTop - racer.height;
                    racer.velocityY = 0;
                    racer.onGround = true;
                    onPlatform = true;
                    break;
                }
            }

            // Ground collision (only if not on a platform)
            if (!onPlatform && racer.y >= this.groundY - racer.height) {
                racer.y = this.groundY - racer.height;
                racer.velocityY = 0;
                racer.onGround = true;
            } else if (!onPlatform) {
                // Not on ground or platform
                racer.onGround = false;
            }

            // Keep racer in world bounds
            if (racer.x > this.worldWidth - racer.width) {
                racer.x = this.worldWidth - racer.width;
            }
        }
    }

    checkCollisions() {
        // Check finish line collision for player
        if (this.isColliding(this.player, this.finishLine) && !this.player.finished) {
            this.player.finished = true;
            this.player.finishTime = Date.now();
            this.player.finishPosition = this.raceResults.length + 1;
            this.raceResults.push({
                name: 'Your Son',
                position: this.player.finishPosition,
                time: this.player.finishTime
            });

            // Check if all racers have finished
            if (this.raceResults.length >= 4) {
                this.gameWon = true;
                this.gameRunning = false;
                this.calculateFinishOrder();
            }
        }

        // Check finish line collision for CPU racers
        for (let racer of this.cpuRacers) {
            if (this.isColliding(racer, this.finishLine) && !racer.finished) {
                racer.finished = true;
                racer.finishTime = Date.now();
                racer.finishPosition = this.raceResults.length + 1;
                this.raceResults.push({
                    name: racer.name,
                    position: racer.finishPosition,
                    time: racer.finishTime
                });

                // Check if all racers have finished
                if (this.raceResults.length >= 4) {
                    this.gameWon = true;
                    this.gameRunning = false;
                    this.calculateFinishOrder();
                }
            }
        }
    }

    isColliding(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
            rect1.x + rect1.width > rect2.x &&
            rect1.y < rect2.y + rect2.height &&
            rect1.y + rect1.height > rect2.y;
    }

    updateCountdown() {
        if (!this.countdownActive) return;

        // Update timer display during countdown
        const countdownText = this.countdownNumber > 0 ? `Get Ready: ${this.countdownNumber}` : 'GO!';
        this.timerElement.textContent = countdownText;

        const currentTime = Date.now();
        const elapsed = currentTime - this.countdownStartTime;

        if (elapsed >= this.countdownDuration) {
            this.countdownNumber--;
            this.countdownStartTime = currentTime;

            if (this.countdownNumber < 0) {
                // Countdown finished, race starts!
                this.countdownActive = false;
                this.countdownNumber = 0;
                // Reset timer display to show actual time
                const minutes = Math.floor(this.timeRemaining / 60);
                const seconds = this.timeRemaining % 60;
                this.timerElement.textContent = `Time: ${minutes}:${seconds.toString().padStart(2, '0')}`;
            }
        }
    }

    updateTimer() {
        // Don't update timer during countdown
        if (this.countdownActive) return;

        const currentTime = Date.now();
        if (currentTime - this.lastTimeUpdate >= 1000) { // 1 second
            this.timeRemaining--;
            this.lastTimeUpdate = currentTime;

            if (this.timeRemaining <= 0) {
                this.gameLost = true;
                this.gameRunning = false;
            }

            // Update timer display
            const minutes = Math.floor(this.timeRemaining / 60);
            const seconds = this.timeRemaining % 60;
            this.timerElement.textContent = `Time: ${minutes}:${seconds.toString().padStart(2, '0')}`;
        }
    }

    calculateFinishOrder() {
        // Sort results by finish time
        this.raceResults.sort((a, b) => a.time - b.time);

        // Update positions based on actual finish order
        for (let i = 0; i < this.raceResults.length; i++) {
            this.raceResults[i].position = i + 1;
        }

        // Create finish order display
        this.finishOrder = this.raceResults.map((result, index) => {
            const timeDiff = result.time - this.raceResults[0].time;
            const seconds = Math.floor(timeDiff / 1000);
            const milliseconds = Math.floor((timeDiff % 1000) / 10);
            return {
                ...result,
                timeDisplay: index === 0 ? '1st Place!' : `+${seconds}.${milliseconds.toString().padStart(2, '0')}s`
            };
        });
    }

    drawBackground() {
        // Clear canvas
        this.ctx.fillStyle = '#87CEEB';
        this.ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);

        // Draw parallax backgrounds
        this.ctx.fillStyle = '#98FB98';
        this.ctx.fillRect(0, this.groundY - 100, this.canvasWidth, 100);

        // Draw distant hills
        this.ctx.fillStyle = '#228B22';
        for (let i = 0; i < 20; i++) {
            const hillX = ((i * 200) - this.cameraX * 0.3) % (this.canvasWidth + 200) - 100;
            const hillHeight = 60 + Math.sin(i * 0.5) * 20;
            this.ctx.fillRect(hillX, this.groundY - hillHeight, 200, hillHeight);
        }

        // Draw ground
        this.ctx.fillStyle = '#8B4513';
        this.ctx.fillRect(0, this.groundY, this.canvasWidth, this.canvasHeight - this.groundY);
    }

    drawGameElements() {
        // Draw starting line
        this.ctx.fillStyle = '#00FF00';
        this.ctx.fillRect(
            this.startLine.x - this.cameraX,
            this.startLine.y,
            this.startLine.width,
            this.startLine.height
        );

        // Draw finish line
        this.ctx.fillStyle = '#FF0000';
        this.ctx.fillRect(
            this.finishLine.x - this.cameraX,
            this.finishLine.y,
            this.finishLine.width,
            this.finishLine.height
        );

        // Draw obstacles
        this.ctx.fillStyle = '#8B4513';
        for (let obstacle of this.obstacles) {
            this.ctx.fillRect(
                obstacle.x - this.cameraX,
                obstacle.y,
                obstacle.width,
                obstacle.height
            );
        }

        // Draw CPU racers
        this.drawCPURacers();

        // Draw player character (your son!)
        this.drawPlayer();
    }

    drawCPURacers() {
        for (let racer of this.cpuRacers) {
            if (racer.finished) continue;

            const racerX = racer.x - this.cameraX;
            const racerY = racer.y;
            const frame = Math.floor(racer.animationFrame);

            // Draw shorts
            this.ctx.fillStyle = racer.color;
            this.ctx.fillRect(racerX + 5, racerY + 25, 20, 15);

            // Draw t-shirt
            this.ctx.fillStyle = racer.color;
            this.ctx.fillRect(racerX + 5, racerY + 10, 20, 15);

            // Draw head
            this.ctx.fillStyle = '#FFE4B5';
            this.ctx.fillRect(racerX + 8, racerY, 14, 12);

            // Draw hair
            this.ctx.fillStyle = racer.hairColor;
            this.ctx.fillRect(racerX + 6, racerY - 2, 18, 8);

            // Draw arms with animation
            this.ctx.fillStyle = '#FFE4B5';
            if (Math.abs(racer.velocityX) > 0 && racer.onGround) {
                if (frame === 0 || frame === 2) {
                    this.ctx.fillRect(racerX + 2, racerY + 10, 4, 14);
                    this.ctx.fillRect(racerX + 24, racerY + 14, 4, 10);
                } else {
                    this.ctx.fillRect(racerX + 2, racerY + 14, 4, 10);
                    this.ctx.fillRect(racerX + 24, racerY + 10, 4, 14);
                }
            } else {
                this.ctx.fillRect(racerX + 2, racerY + 12, 4, 12);
                this.ctx.fillRect(racerX + 24, racerY + 12, 4, 12);
            }

            // Draw legs with animation
            this.ctx.fillStyle = '#FFE4B5';
            if (Math.abs(racer.velocityX) > 0 && racer.onGround) {
                if (frame === 0 || frame === 2) {
                    this.ctx.fillRect(racerX + 8, racerY + 38, 6, 10);
                    this.ctx.fillRect(racerX + 16, racerY + 42, 6, 6);
                } else {
                    this.ctx.fillRect(racerX + 8, racerY + 42, 6, 6);
                    this.ctx.fillRect(racerX + 16, racerY + 38, 6, 10);
                }
            } else {
                this.ctx.fillRect(racerX + 8, racerY + 40, 6, 8);
                this.ctx.fillRect(racerX + 16, racerY + 40, 6, 8);
            }

            // Draw shoes
            this.ctx.fillStyle = racer.shoeColor;
            if (Math.abs(racer.velocityX) > 0 && racer.onGround) {
                if (frame === 0 || frame === 2) {
                    this.ctx.fillRect(racerX + 6, racerY + 46, 8, 6);
                    this.ctx.fillRect(racerX + 16, racerY + 50, 8, 2);
                } else {
                    this.ctx.fillRect(racerX + 6, racerY + 50, 8, 2);
                    this.ctx.fillRect(racerX + 16, racerY + 46, 8, 6);
                }
            } else {
                this.ctx.fillRect(racerX + 6, racerY + 48, 8, 4);
                this.ctx.fillRect(racerX + 16, racerY + 48, 8, 4);
            }
        }
    }

    drawPlayer() {
        const playerX = this.player.x - this.cameraX;
        const playerY = this.player.y;
        const frame = Math.floor(this.player.animationFrame);

        // Draw shorts (bottom half)
        this.ctx.fillStyle = '#4169E1'; // Blue shorts
        this.ctx.fillRect(playerX + 5, playerY + 25, 20, 15);

        // Draw t-shirt (top half)
        this.ctx.fillStyle = '#FF6B6B'; // Red t-shirt
        this.ctx.fillRect(playerX + 5, playerY + 10, 20, 15);

        // Draw head
        this.ctx.fillStyle = '#FFE4B5'; // Skin tone
        this.ctx.fillRect(playerX + 8, playerY, 14, 12);

        // Draw shaggy blond hair
        this.ctx.fillStyle = '#FFD700'; // Blond hair
        this.ctx.fillRect(playerX + 6, playerY - 2, 18, 8);
        // Add some hair texture
        this.ctx.fillStyle = '#FFA500'; // Darker blond for texture
        this.ctx.fillRect(playerX + 7, playerY - 1, 16, 6);

        // Draw arms with running animation
        this.ctx.fillStyle = '#FFE4B5'; // Skin tone
        if (Math.abs(this.player.velocityX) > 0 && this.player.onGround) {
            // Running arm animation
            if (frame === 0 || frame === 2) {
                // Left arm up, right arm down
                this.ctx.fillRect(playerX + 2, playerY + 10, 4, 14);
                this.ctx.fillRect(playerX + 24, playerY + 14, 4, 10);
            } else {
                // Left arm down, right arm up
                this.ctx.fillRect(playerX + 2, playerY + 14, 4, 10);
                this.ctx.fillRect(playerX + 24, playerY + 10, 4, 14);
            }
        } else {
            // Standing arms
            this.ctx.fillRect(playerX + 2, playerY + 12, 4, 12);
            this.ctx.fillRect(playerX + 24, playerY + 12, 4, 12);
        }

        // Draw legs with running animation
        this.ctx.fillStyle = '#FFE4B5'; // Skin tone
        if (Math.abs(this.player.velocityX) > 0 && this.player.onGround) {
            // Running leg animation
            if (frame === 0 || frame === 2) {
                // Left leg forward, right leg back
                this.ctx.fillRect(playerX + 8, playerY + 38, 6, 10);
                this.ctx.fillRect(playerX + 16, playerY + 42, 6, 6);
            } else {
                // Left leg back, right leg forward
                this.ctx.fillRect(playerX + 8, playerY + 42, 6, 6);
                this.ctx.fillRect(playerX + 16, playerY + 38, 6, 10);
            }
        } else {
            // Standing legs
            this.ctx.fillRect(playerX + 8, playerY + 40, 6, 8);
            this.ctx.fillRect(playerX + 16, playerY + 40, 6, 8);
        }

        // Draw high-top shoes with running animation
        this.ctx.fillStyle = '#FF0000'; // Red shoes
        if (Math.abs(this.player.velocityX) > 0 && this.player.onGround) {
            // Running shoe animation
            if (frame === 0 || frame === 2) {
                // Left shoe forward, right shoe back
                this.ctx.fillRect(playerX + 6, playerY + 46, 8, 6);
                this.ctx.fillRect(playerX + 16, playerY + 50, 8, 2);
            } else {
                // Left shoe back, right shoe forward
                this.ctx.fillRect(playerX + 6, playerY + 50, 8, 2);
                this.ctx.fillRect(playerX + 16, playerY + 46, 8, 6);
            }
        } else {
            // Standing shoes
            this.ctx.fillRect(playerX + 6, playerY + 48, 8, 4);
            this.ctx.fillRect(playerX + 16, playerY + 48, 8, 4);
        }

        // Shoe details
        this.ctx.fillStyle = '#FFFFFF'; // White shoe details
        if (Math.abs(this.player.velocityX) > 0 && this.player.onGround) {
            if (frame === 0 || frame === 2) {
                this.ctx.fillRect(playerX + 7, playerY + 47, 6, 2);
                this.ctx.fillRect(playerX + 17, playerY + 51, 6, 1);
            } else {
                this.ctx.fillRect(playerX + 7, playerY + 51, 6, 1);
                this.ctx.fillRect(playerX + 17, playerY + 47, 6, 2);
            }
        } else {
            this.ctx.fillRect(playerX + 7, playerY + 49, 6, 2);
            this.ctx.fillRect(playerX + 17, playerY + 49, 6, 2);
        }

        // Draw smart watch on left arm
        this.ctx.fillStyle = '#000000'; // Black watch
        this.ctx.fillRect(playerX + 1, playerY + 16, 6, 4);
        this.ctx.fillStyle = '#00FF00'; // Green watch screen
        this.ctx.fillRect(playerX + 2, playerY + 17, 4, 2);

        // Draw hoverboard (under the feet when on ground)
        if (this.player.onGround) {
            const hoverboardY = playerY + 52; // Position below the shoes

            // Hoverboard glow effect
            this.ctx.fillStyle = 'rgba(0, 191, 255, 0.3)'; // Cyan glow
            this.ctx.fillRect(playerX + 3, hoverboardY + 3, 26, 4);

            // Main hoverboard body
            this.ctx.fillStyle = '#1E90FF'; // Dodger blue
            this.ctx.fillRect(playerX + 4, hoverboardY + 2, 24, 6);

            // Hoverboard details
            this.ctx.fillStyle = '#00BFFF'; // Deep sky blue
            this.ctx.fillRect(playerX + 6, hoverboardY + 3, 20, 4);

            // Center line
            this.ctx.fillStyle = '#FFFFFF';
            this.ctx.fillRect(playerX + 15, hoverboardY + 1, 2, 8);

            // Hoverboard edges (rounded effect)
            this.ctx.fillStyle = '#4169E1';
            this.ctx.fillRect(playerX + 4, hoverboardY + 2, 24, 2);
            this.ctx.fillRect(playerX + 4, hoverboardY + 6, 24, 2);
        }
    }

    drawUI() {
        // Draw countdown overlay
        if (this.countdownActive) {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
            this.ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);

            const countdownText = this.countdownNumber > 0 ? this.countdownNumber.toString() : 'GO!';
            const fontSize = this.countdownNumber > 0 ? '120px' : '100px';
            const color = this.countdownNumber > 0 ? '#FFFFFF' : '#00FF00';

            this.ctx.fillStyle = color;
            this.ctx.font = `bold ${fontSize} Arial`;
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(countdownText, this.canvasWidth / 2, this.canvasHeight / 2);
            return; // Don't draw other UI during countdown
        }

        // Draw race results if game is won
        if (this.gameWon && this.finishOrder.length > 0) {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
            this.ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);

            this.ctx.fillStyle = '#FFD700';
            this.ctx.font = '36px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('🏁 RACE RESULTS 🏁', this.canvasWidth / 2, 80);

            // Draw finish order
            for (let i = 0; i < this.finishOrder.length; i++) {
                const result = this.finishOrder[i];
                const yPos = 140 + (i * 50);

                // Position indicator
                this.ctx.fillStyle = i === 0 ? '#FFD700' : '#FFFFFF';
                this.ctx.font = '24px Arial';
                this.ctx.fillText(`${result.position}. ${result.name}`, this.canvasWidth / 2 - 100, yPos);

                // Time display
                this.ctx.fillStyle = '#00FF00';
                this.ctx.font = '20px Arial';
                this.ctx.fillText(result.timeDisplay, this.canvasWidth / 2 + 100, yPos);
            }

            this.ctx.fillStyle = '#FFFFFF';
            this.ctx.font = '20px Arial';
            this.ctx.fillText('Press R to restart', this.canvasWidth / 2, this.canvasHeight - 50);
        } else if (this.gameLost) {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            this.ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);

            this.ctx.fillStyle = '#FF0000';
            this.ctx.font = '48px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('GAME OVER', this.canvasWidth / 2, this.canvasHeight / 2);

            this.ctx.fillStyle = '#FFFFFF';
            this.ctx.font = '24px Arial';
            this.ctx.fillText('Press R to restart', this.canvasWidth / 2, this.canvasHeight / 2 + 50);
        }
    }

    restart() {
        // Reset game state
        this.gameRunning = true;
        this.gameWon = false;
        this.gameLost = false;
        this.timeRemaining = 180;
        this.lastTimeUpdate = Date.now();
        this.cameraX = 0;

        // Reset countdown
        this.countdownActive = true;
        this.countdownNumber = 3;
        this.countdownStartTime = Date.now();

        // Reset player
        this.player.x = 100;
        this.player.y = this.canvasHeight - 80;
        this.player.velocityX = 0;
        this.player.velocityY = 0;
        this.player.onGround = true;
        this.player.animationFrame = 0;
        this.player.finished = false;
        this.player.finishTime = 0;
        this.player.finishPosition = 0;

        // Reset CPU racers
        for (let racer of this.cpuRacers) {
            racer.x = 80 - (this.cpuRacers.indexOf(racer) * 20);
            racer.y = this.canvasHeight - 80;
            racer.velocityX = 0;
            racer.velocityY = 0;
            racer.onGround = true;
            racer.animationFrame = 0;
            racer.finished = false;
            racer.finishTime = 0;
            racer.finishPosition = 0;
        }

        // Reset race results
        this.raceResults = [];
        this.finishOrder = [];

        // Update timer display
        this.timerElement.textContent = 'Time: 3:00';
    }

    gameLoop() {
        if (this.gameRunning) {
            this.updateCountdown();
            this.handleInput();
            this.updatePlayer();
            this.checkCollisions();
            this.updateTimer();
        }

        this.drawBackground();
        this.drawGameElements();
        this.drawUI();

        requestAnimationFrame(() => this.gameLoop());
    }
}

// Handle restart key
document.addEventListener('keydown', (e) => {
    if (e.code === 'KeyR' && (game.gameWon || game.gameLost)) {
        game.restart();
    }
});

// Start the game when page loads
let game;
window.addEventListener('load', () => {
    game = new SonicGame();
}); 