// ghosts.js
// Handles Ghost creation, AI (Chase, Scatter, Frightened), and movement

export class Ghost {
    constructor(scene, map, type, startX, startZ, color) {
        this.scene = scene;
        this.map = map;
        this.type = type; // 'blinky', 'pinky', 'inky', 'clyde'

        // Grid position
        this.gridX = startX;
        this.gridZ = startZ;

        // Spawn position to return to
        this.spawnX = startX;
        this.spawnZ = startZ;

        // Visuals
        this.color = color;
        this.normalColor = color;
        this.frightenedColor = 0x0000ff;

        this.createMesh();

        // Movement state
        this.worldX = 0;
        this.worldZ = 0;
        this.targetX = 0;
        this.targetZ = 0;
        this.isMoving = false;

        this.baseSpeed = 5.0; // Slightly slower than player
        this.speed = this.baseSpeed;

        this.DIRECTIONS = [
            { x: 0, z: -1 }, // UP
            { x: -1, z: 0 }, // LEFT
            { x: 0, z: 1 },  // DOWN
            { x: 1, z: 0 }   // RIGHT
        ];

        this.currentDir = this.DIRECTIONS[1];

        // AI Modes: scatter, chase, frightened, dead
        this.mode = 'scatter';
        this.modeTimer = 0;

        this.initPosition();
    }

    createMesh() {
        // Simple ghost shape: cylinder with sphere top
        this.group = new THREE.Group();

        const mat = new THREE.MeshStandardMaterial({
            color: this.color,
            roughness: 0.2,
            metalness: 0.1,
            emissive: this.color,
            emissiveIntensity: 0.4
        });
        this.material = mat;

        const bodyGeom = new THREE.CylinderGeometry(0.8, 0.8, 1.2, 16);
        const body = new THREE.Mesh(bodyGeom, mat);
        body.position.y = 0.6;
        body.castShadow = true;

        const headGeom = new THREE.SphereGeometry(0.8, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2);
        const head = new THREE.Mesh(headGeom, mat);
        head.position.y = 1.2;
        head.castShadow = true;

        // Eyes
        const eyeGeom = new THREE.SphereGeometry(0.2, 8, 8);
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const pupilGeom = new THREE.SphereGeometry(0.1, 8, 8);
        const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0000ff });

        const leftEye = new THREE.Mesh(eyeGeom, eyeMat);
        leftEye.position.set(-0.3, 1.3, -0.7);
        const rightEye = new THREE.Mesh(eyeGeom, eyeMat);
        rightEye.position.set(0.3, 1.3, -0.7);

        const leftPupil = new THREE.Mesh(pupilGeom, pupilMat);
        leftPupil.position.set(-0.3, 1.3, -0.85);
        const rightPupil = new THREE.Mesh(pupilGeom, pupilMat);
        rightPupil.position.set(0.3, 1.3, -0.85);

        this.eyesGroup = new THREE.Group();
        this.eyesGroup.add(leftEye, rightEye, leftPupil, rightPupil);

        this.group.add(body, head, this.eyesGroup);

        // Light attached to ghost
        this.light = new THREE.PointLight(this.color, 0.5, 5);
        this.light.position.y = 1;
        this.group.add(this.light);

        this.scene.add(this.group);
    }

    initPosition() {
        const pos = this.map.getWorldPos(this.gridX, this.gridZ);
        this.worldX = pos.x;
        this.worldZ = pos.z;
        this.targetX = this.worldX;
        this.targetZ = this.worldZ;
        this.group.position.set(this.worldX, 0, this.worldZ);
    }

    setFrightened() {
        if (this.mode === 'dead') return;
        this.mode = 'frightened';
        this.modeTimer = 0;
        this.speed = this.baseSpeed * 0.6; // Slower when frightened
        this.material.color.setHex(this.frightenedColor);
        this.material.emissive.setHex(this.frightenedColor);
        this.light.color.setHex(this.frightenedColor);
        // Reverse direction
        this.currentDir = { x: -this.currentDir.x, z: -this.currentDir.z };
    }

    setDead() {
        this.mode = 'dead';
        this.speed = this.baseSpeed * 2.0; // Fast return to base
        // Make body transparent/invisible, keep eyes
        this.material.opacity = 0.2;
        this.material.transparent = true;
        this.light.intensity = 0;
    }

    reset() {
        this.gridX = this.spawnX;
        this.gridZ = this.spawnZ;
        this.mode = 'scatter';
        this.modeTimer = 0;
        this.speed = this.baseSpeed;

        this.material.color.setHex(this.normalColor);
        this.material.emissive.setHex(this.normalColor);
        this.material.opacity = 1.0;
        this.material.transparent = false;
        this.light.color.setHex(this.normalColor);
        this.light.intensity = 0.5;

        this.isMoving = false;
        this.initPosition();
    }

    update(delta, playerGridX, playerGridZ, playerDir) {
        // Mode switching logic (simplified timing)
        if (this.mode !== 'frightened' && this.mode !== 'dead') {
            this.modeTimer += delta;
            if (this.mode === 'scatter' && this.modeTimer > 7) {
                this.mode = 'chase';
                this.modeTimer = 0;
                // Reverse dir on mode switch
                this.currentDir = { x: -this.currentDir.x, z: -this.currentDir.z };
            } else if (this.mode === 'chase' && this.modeTimer > 20) {
                this.mode = 'scatter';
                this.modeTimer = 0;
                this.currentDir = { x: -this.currentDir.x, z: -this.currentDir.z };
            }
        } else if (this.mode === 'frightened') {
            this.modeTimer += delta;
            // Flicker near end of frightened mode
            if (this.modeTimer > 6) {
                const isWhite = Math.floor(this.modeTimer * 10) % 2 === 0;
                const col = isWhite ? 0xffffff : this.frightenedColor;
                this.material.color.setHex(col);
                this.material.emissive.setHex(col);
            }
            if (this.modeTimer > 8) {
                this.mode = 'chase';
                this.modeTimer = 0;
                this.speed = this.baseSpeed;
                this.material.color.setHex(this.normalColor);
                this.material.emissive.setHex(this.normalColor);
                this.light.color.setHex(this.normalColor);
            }
        }

        // Target selection based on mode and personality
        let targetGridX = 0;
        let targetGridZ = 0;

        if (this.mode === 'dead') {
            targetGridX = this.spawnX;
            targetGridZ = this.spawnZ;
            // Revive when reaching home
            if (this.gridX === this.spawnX && this.gridZ === this.spawnZ) {
                this.reset();
                return;
            }
        } else if (this.mode === 'frightened') {
            // Random target
            targetGridX = Math.floor(Math.random() * this.map.width);
            targetGridZ = Math.floor(Math.random() * this.map.height);
        } else if (this.mode === 'scatter') {
            // Corners
            switch(this.type) {
                case 'blinky': targetGridX = this.map.width - 2; targetGridZ = 1; break; // Top Right
                case 'pinky': targetGridX = 1; targetGridZ = 1; break; // Top Left
                case 'inky': targetGridX = this.map.width - 2; targetGridZ = this.map.height - 2; break; // Bottom Right
                case 'clyde': targetGridX = 1; targetGridZ = this.map.height - 2; break; // Bottom Left
            }
        } else {
            // Chase mode logic
            if (this.type === 'blinky') {
                targetGridX = playerGridX;
                targetGridZ = playerGridZ;
            } else if (this.type === 'pinky') {
                targetGridX = playerGridX + playerDir.x * 4;
                targetGridZ = playerGridZ + playerDir.z * 4;
            } else if (this.type === 'clyde') {
                const dist = Math.abs(this.gridX - playerGridX) + Math.abs(this.gridZ - playerGridZ);
                if (dist > 8) {
                    targetGridX = playerGridX;
                    targetGridZ = playerGridZ;
                } else {
                    targetGridX = 1; targetGridZ = this.map.height - 2; // Scatter
                }
            } else {
                // Inky (simplified: just aim somewhere near player)
                targetGridX = playerGridX - playerDir.x * 2;
                targetGridZ = playerGridZ - playerDir.z * 2;
            }
        }

        // Movement execution
        if (!this.isMoving) {
            let bestDist = Infinity;
            let bestDir = null;

            // Get valid moves (cannot reverse directly unless specified by mode change, handled above)
            for (let dir of this.DIRECTIONS) {
                // Don't reverse direction directly (unless it's the only way, e.g. dead end)
                if (dir.x === -this.currentDir.x && dir.z === -this.currentDir.z) {
                    continue;
                }

                const checkX = this.gridX + dir.x;
                const checkZ = this.gridZ + dir.z;

                // Handle Ghost Gate logic (only dead ghosts can enter, any can exit)
                let isGate = this.map.isGhostGate(checkX, checkZ);
                if (isGate && this.mode !== 'dead' && this.gridZ < 12) {
                     continue; // Prevent going back into ghost house if not dead
                }

                if (!this.map.isWall(checkX, checkZ)) {
                    // Calculate straight line distance to target
                    const dx = checkX - targetGridX;
                    const dz = checkZ - targetGridZ;
                    const distSq = dx*dx + dz*dz;

                    // Frightened mode picks random valid turn
                    if (this.mode === 'frightened' && Math.random() < 0.3) {
                        bestDir = dir;
                        break;
                    }

                    if (distSq < bestDist) {
                        bestDist = distSq;
                        bestDir = dir;
                    }
                }
            }

            // Fallback if trapped (shouldn't happen in proper maze, but safe guard)
            if (!bestDir) {
                bestDir = { x: -this.currentDir.x, z: -this.currentDir.z };
            }

            this.currentDir = bestDir;
            this.gridX += this.currentDir.x;
            this.gridZ += this.currentDir.z;

            // Tunnel wrap
            if (this.gridX < 0) this.gridX = this.map.width - 1;
            if (this.gridX >= this.map.width) this.gridX = 0;

            const targetPos = this.map.getWorldPos(this.gridX, this.gridZ);
            this.targetX = targetPos.x;
            this.targetZ = targetPos.z;
            this.isMoving = true;

            // Look direction
            this.eyesGroup.rotation.y = Math.atan2(this.currentDir.x, this.currentDir.z);
        }

        if (this.isMoving) {
            const dx = this.targetX - this.worldX;
            const dz = this.targetZ - this.worldZ;
            const dist = Math.sqrt(dx*dx + dz*dz);
            const moveAmt = this.speed * delta;

            if (dist <= moveAmt) {
                this.worldX = this.targetX;
                this.worldZ = this.targetZ;
                this.isMoving = false;
            } else {
                this.worldX += (dx / dist) * moveAmt;
                this.worldZ += (dz / dist) * moveAmt;
            }

            // Floating animation
            const floatOffset = Math.sin(Date.now() * 0.005 + this.spawnX) * 0.2;
            this.group.position.set(this.worldX, floatOffset, this.worldZ);
        }
    }
}
