// player.js
// Handles player movement, camera updating, input processing, and pellet consumption

export class Player {
    constructor(camera, gameMap) {
        this.camera = camera;
        this.map = gameMap;

        // Starting position in grid coordinates
        this.gridX = 14;
        this.gridZ = 23;

        // Direction vectors: [x, z, angle]
        this.DIRECTIONS = {
            UP: { x: 0, z: -1, angle: Math.PI },
            DOWN: { x: 0, z: 1, angle: 0 },
            LEFT: { x: -1, z: 0, angle: -Math.PI / 2 },
            RIGHT: { x: 1, z: 0, angle: Math.PI / 2 }
        };

        this.currentDir = this.DIRECTIONS.LEFT;
        this.nextDir = this.DIRECTIONS.LEFT;

        // Smooth movement state
        this.worldX = 0;
        this.worldZ = 0;
        this.targetX = 0;
        this.targetZ = 0;
        this.isMoving = false;

        // Speed parameters
        this.baseSpeed = 6.0; // units per second
        this.speed = this.baseSpeed;

        // Camera bobbing parameters
        this.bobTime = 0;

        this.initPosition();
        this.setupInputs();
    }

    initPosition() {
        const pos = this.map.getWorldPos(this.gridX, this.gridZ);
        this.worldX = pos.x;
        this.worldZ = pos.z;
        this.targetX = this.worldX;
        this.targetZ = this.worldZ;

        this.camera.position.set(this.worldX, this.map.blockSize * 0.5, this.worldZ);
        this.camera.rotation.y = this.currentDir.angle;
    }

    setupInputs() {
        // Keyboard
        window.addEventListener('keydown', (e) => {
            switch(e.key) {
                case 'ArrowUp':
                case 'w':
                case 'W':
                    this.nextDir = this.DIRECTIONS.UP;
                    break;
                case 'ArrowDown':
                case 's':
                case 'S':
                    this.nextDir = this.DIRECTIONS.DOWN;
                    break;
                case 'ArrowLeft':
                case 'a':
                case 'A':
                    this.nextDir = this.DIRECTIONS.LEFT;
                    break;
                case 'ArrowRight':
                case 'd':
                case 'D':
                    this.nextDir = this.DIRECTIONS.RIGHT;
                    break;
            }
        });

        // Touch (Swipe) on the whole document to ensure it works
        let touchStartX = 0;
        let touchStartY = 0;

        document.addEventListener('touchstart', (e) => {
            // Only process swipe if game is running (optional, but good practice)
            touchStartX = e.changedTouches[0].screenX;
            touchStartY = e.changedTouches[0].screenY;
        }, { passive: true });

        document.addEventListener('touchend', (e) => {
            const touchEndX = e.changedTouches[0].screenX;
            const touchEndY = e.changedTouches[0].screenY;
            this.handleSwipe(touchStartX, touchStartY, touchEndX, touchEndY);
        }, { passive: true });
    }

    handleSwipe(startX, startY, endX, endY) {
        const dx = endX - startX;
        const dy = endY - startY;
        const minSwipeDistance = 30;

        if (Math.abs(dx) > Math.abs(dy)) {
            if (Math.abs(dx) > minSwipeDistance) {
                if (dx > 0) this.nextDir = this.DIRECTIONS.RIGHT;
                else this.nextDir = this.DIRECTIONS.LEFT;
            }
        } else {
            if (Math.abs(dy) > minSwipeDistance) {
                if (dy > 0) this.nextDir = this.DIRECTIONS.DOWN;
                else this.nextDir = this.DIRECTIONS.UP;
            }
        }
    }

    update(delta) {
        if (!this.isMoving) {
            // Attempt to turn if we have a new direction queued
            if (this.nextDir !== this.currentDir) {
                const checkX = this.gridX + this.nextDir.x;
                const checkZ = this.gridZ + this.nextDir.z;
                if (!this.map.isWall(checkX, checkZ) && !this.map.isGhostGate(checkX, checkZ)) {
                    this.currentDir = this.nextDir;
                }
            }

            // Move forward if possible
            const forwardX = this.gridX + this.currentDir.x;
            const forwardZ = this.gridZ + this.currentDir.z;

            if (!this.map.isWall(forwardX, forwardZ) && !this.map.isGhostGate(forwardX, forwardZ)) {
                this.gridX = forwardX;
                this.gridZ = forwardZ;

                // Handle Tunnel wrapping
                if (this.gridX < 0) {
                    this.gridX = this.map.width - 1;
                    const newPos = this.map.getWorldPos(this.gridX, this.gridZ);
                    this.worldX = newPos.x;
                } else if (this.gridX >= this.map.width) {
                    this.gridX = 0;
                    const newPos = this.map.getWorldPos(this.gridX, this.gridZ);
                    this.worldX = newPos.x;
                }

                const targetPos = this.map.getWorldPos(this.gridX, this.gridZ);
                this.targetX = targetPos.x;
                this.targetZ = targetPos.z;
                this.isMoving = true;
            }
        }

        if (this.isMoving) {
            // Interpolate towards target
            const dx = this.targetX - this.worldX;
            const dz = this.targetZ - this.worldZ;
            const dist = Math.sqrt(dx*dx + dz*dz);
            const moveAmt = this.speed * delta;

            if (dist <= moveAmt) {
                // Arrived at next grid cell
                this.worldX = this.targetX;
                this.worldZ = this.targetZ;
                this.isMoving = false;
            } else {
                this.worldX += (dx / dist) * moveAmt;
                this.worldZ += (dz / dist) * moveAmt;
            }

            // Head bobbing effect
            this.bobTime += delta * 15;
        }

        // Apply to camera
        const bobOffset = this.isMoving ? Math.sin(this.bobTime) * 0.05 : 0;
        this.camera.position.set(this.worldX, (this.map.blockSize * 0.5) + bobOffset, this.worldZ);

        // Smoothly rotate camera towards current direction
        // Handle angle wrapping for smooth rotation
        let targetAngle = this.currentDir.angle;
        let currentAngle = this.camera.rotation.y;

        while (currentAngle - targetAngle > Math.PI) targetAngle += Math.PI * 2;
        while (targetAngle - currentAngle > Math.PI) targetAngle -= Math.PI * 2;

        this.camera.rotation.y += (targetAngle - currentAngle) * 10 * delta;
    }

    resetPosition() {
        this.gridX = 14;
        this.gridZ = 23;
        this.currentDir = this.DIRECTIONS.LEFT;
        this.nextDir = this.DIRECTIONS.LEFT;
        this.isMoving = false;
        this.initPosition();
    }
}
