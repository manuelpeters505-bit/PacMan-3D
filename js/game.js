// game.js
// Main game loop, scoring, state management (start, play, game over)

import { Engine3D } from './engine.js';
import { GameMap } from './map.js';
import { Player } from './player.js';
import { Ghost } from './ghosts.js';
import { AudioSystem } from './audio.js';
import { Minimap } from './minimap.js';

export class Game {
    constructor() {
        this.engine = new Engine3D('game-container');
        this.map = new GameMap(this.engine.scene);
        this.audio = new AudioSystem();

        this.score = 0;
        this.highScore = localStorage.getItem('pacman3d_highscore') || 0;
        this.lives = 3;

        this.gameState = 'START'; // START, PLAYING, GAMEOVER

        this.clock = new THREE.Clock();

        this.initUI();
        this.setupGame();

        // Start loop
        this.engine.renderer.setAnimationLoop(this.gameLoop.bind(this));
    }

    initUI() {
        this.scoreEl = document.getElementById('score');
        this.highScoreEl = document.getElementById('high-score');
        this.livesContainer = document.getElementById('lives-container');
        this.overlay = document.getElementById('message-overlay');
        this.mainMessage = document.getElementById('main-message');
        this.subMessage = document.getElementById('sub-message');

        this.highScoreEl.innerText = this.highScore;
        this.updateLivesUI();

        const overlay = document.getElementById('message-overlay');
        const startBtn = document.getElementById('start-btn');

        const handleStart = () => {
            if (this.gameState === 'PLAYING') return; // Ignore if already playing

            this.audio.init(); // Must be triggered by user interaction
            if (this.gameState === 'GAMEOVER') {
                this.resetGameFull();
            } else {
                this.startGame();
            }
        };

        // Allow clicking either the button or the entire overlay
        startBtn.addEventListener('click', handleStart);
        overlay.addEventListener('click', handleStart);
    }

    setupGame() {
        this.map.buildMap();
        this.player = new Player(this.engine.camera, this.map);

        // Spawn ghosts (Blinky: red, Pinky: pink, Inky: cyan, Clyde: orange)
        this.ghosts = [
            new Ghost(this.engine.scene, this.map, 'blinky', 13, 11, 0xff0000),
            new Ghost(this.engine.scene, this.map, 'pinky', 14, 11, 0xffb8ff),
            new Ghost(this.engine.scene, this.map, 'inky', 12, 11, 0x00ffff),
            new Ghost(this.engine.scene, this.map, 'clyde', 15, 11, 0xffb852)
        ];

        this.minimap = new Minimap(this.map, this.player, this.ghosts);
    }

    startGame() {
        this.gameState = 'PLAYING';
        this.overlay.classList.add('hidden');
        this.audio.playStartSound();
        this.clock.start();
    }

    updateLivesUI() {
        this.livesContainer.innerHTML = '';
        for (let i = 0; i < this.lives; i++) {
            const life = document.createElement('div');
            life.className = 'life-icon';
            this.livesContainer.appendChild(life);
        }
    }

    addScore(points) {
        this.score += points;
        this.scoreEl.innerText = this.score;
        if (this.score > this.highScore) {
            this.highScore = this.score;
            this.highScoreEl.innerText = this.highScore;
            localStorage.setItem('pacman3d_highscore', this.highScore);
        }
    }

    checkCollisions() {
        // Pellet collision
        for (let i = this.map.pellets.length - 1; i >= 0; i--) {
            const p = this.map.pellets[i];
            if (p.visible && p.userData.gridX === this.player.gridX && p.userData.gridZ === this.player.gridZ) {
                p.visible = false;
                this.addScore(10);
                this.audio.playChomp();

                // Check win condition
                this.checkWin();
            }
        }

        // Power Pellet collision
        for (let i = this.map.powerPellets.length - 1; i >= 0; i--) {
            const p = this.map.powerPellets[i];
            if (p.visible && p.userData.gridX === this.player.gridX && p.userData.gridZ === this.player.gridZ) {
                p.visible = false;
                this.addScore(50);
                this.audio.playPowerUp();

                this.ghosts.forEach(g => g.setFrightened());
                this.checkWin();
            }
        }

        // Ghost collision
        for (let ghost of this.ghosts) {
            if (ghost.gridX === this.player.gridX && ghost.gridZ === this.player.gridZ) {
                if (ghost.mode === 'frightened') {
                    // Eat ghost
                    ghost.setDead();
                    this.addScore(200);
                    this.audio.playEatGhost();
                } else if (ghost.mode !== 'dead') {
                    // Die
                    this.handlePlayerDeath();
                }
            }
        }
    }

    checkWin() {
        let allEaten = true;
        for (let p of this.map.pellets) { if (p.visible) allEaten = false; }
        for (let p of this.map.powerPellets) { if (p.visible) allEaten = false; }

        if (allEaten) {
            this.gameState = 'START'; // Pause loop
            this.audio.playWinSound();
            this.mainMessage.innerText = "LEVEL CLEARED!";
            this.subMessage.innerText = `Score: ${this.score}`;
            document.getElementById('start-btn').innerText = "NEXT LEVEL";
            this.overlay.classList.remove('hidden');

            // In a full game, we'd reset map here and increase difficulty.
            // For now, we reset everything but keep score.
            this.resetPositions();
            this.map.pellets.forEach(p => p.visible = true);
            this.map.powerPellets.forEach(p => p.visible = true);
        }
    }

    handlePlayerDeath() {
        this.gameState = 'START';
        this.audio.playDeathSound();
        this.lives--;
        this.updateLivesUI();

        if (this.lives <= 0) {
            // Game Over
            this.gameState = 'GAMEOVER';
            this.mainMessage.innerText = "GAME OVER";
            this.subMessage.innerText = `Final Score: ${this.score}`;
            document.getElementById('start-btn').innerText = "TRY AGAIN";
            this.overlay.classList.remove('hidden');
        } else {
            // Reset for next life
            setTimeout(() => {
                this.resetPositions();
                this.gameState = 'PLAYING';
            }, 1500);
        }
    }

    resetPositions() {
        this.player.resetPosition();
        this.ghosts.forEach(g => g.reset());
    }

    resetGameFull() {
        this.score = 0;
        this.scoreEl.innerText = this.score;
        this.lives = 3;
        this.updateLivesUI();
        this.map.pellets.forEach(p => p.visible = true);
        this.map.powerPellets.forEach(p => p.visible = true);
        this.resetPositions();
        this.startGame();
    }

    gameLoop() {
        const delta = Math.min(this.clock.getDelta(), 0.1); // Cap delta to prevent huge jumps

        if (this.gameState === 'PLAYING') {
            this.player.update(delta);
            this.map.update(this.clock.elapsedTime); // Power pellet pulsing

            this.ghosts.forEach(g => {
                g.update(delta, this.player.gridX, this.player.gridZ, this.player.currentDir);
            });

            this.checkCollisions();
            this.minimap.draw();
        }

        this.engine.render();
    }
}
