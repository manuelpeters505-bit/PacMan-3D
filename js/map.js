// map.js
// Handles parsing the maze, generating 3D meshes for walls and items, and collision grid

export class GameMap {
    constructor(scene) {
        this.scene = scene;

        // 0 = Empty path
        // 1 = Wall
        // 2 = Pellet
        // 3 = Power Pellet
        // 4 = Ghost Gate
        // Layout based roughly on the classic Pac-Man maze (top-left quarter mirrored, simplified for brevity but maintains shape)
        this.layout = [
            [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
            [1,2,2,2,2,2,2,2,2,2,2,2,2,1,1,2,2,2,2,2,2,2,2,2,2,2,2,1],
            [1,2,1,1,1,1,2,1,1,1,1,1,2,1,1,2,1,1,1,1,1,2,1,1,1,1,2,1],
            [1,3,1,1,1,1,2,1,1,1,1,1,2,1,1,2,1,1,1,1,1,2,1,1,1,1,3,1],
            [1,2,1,1,1,1,2,1,1,1,1,1,2,1,1,2,1,1,1,1,1,2,1,1,1,1,2,1],
            [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
            [1,2,1,1,1,1,2,1,1,2,1,1,1,1,1,1,1,1,2,1,1,2,1,1,1,1,2,1],
            [1,2,1,1,1,1,2,1,1,2,1,1,1,1,1,1,1,1,2,1,1,2,1,1,1,1,2,1],
            [1,2,2,2,2,2,2,1,1,2,2,2,2,1,1,2,2,2,2,1,1,2,2,2,2,2,2,1],
            [1,1,1,1,1,1,2,1,1,1,1,1,0,1,1,0,1,1,1,1,1,2,1,1,1,1,1,1],
            [0,0,0,0,0,1,2,1,1,0,0,0,0,0,0,0,0,0,0,1,1,2,1,0,0,0,0,0],
            [0,0,0,0,0,1,2,1,1,0,1,1,1,4,4,1,1,1,0,1,1,2,1,0,0,0,0,0],
            [1,1,1,1,1,1,2,1,1,0,1,0,0,0,0,0,0,1,0,1,1,2,1,1,1,1,1,1],
            [0,0,0,0,0,0,2,0,0,0,1,0,0,0,0,0,0,1,0,0,0,2,0,0,0,0,0,0],
            [1,1,1,1,1,1,2,1,1,0,1,1,1,1,1,1,1,1,0,1,1,2,1,1,1,1,1,1],
            [0,0,0,0,0,1,2,1,1,0,0,0,0,0,0,0,0,0,0,1,1,2,1,0,0,0,0,0],
            [0,0,0,0,0,1,2,1,1,0,1,1,1,1,1,1,1,1,0,1,1,2,1,0,0,0,0,0],
            [1,1,1,1,1,1,2,1,1,0,1,1,1,1,1,1,1,1,0,1,1,2,1,1,1,1,1,1],
            [1,2,2,2,2,2,2,2,2,2,2,2,2,1,1,2,2,2,2,2,2,2,2,2,2,2,2,1],
            [1,2,1,1,1,1,2,1,1,1,1,1,2,1,1,2,1,1,1,1,1,2,1,1,1,1,2,1],
            [1,3,2,2,1,1,2,2,2,2,2,2,2,0,0,2,2,2,2,2,2,2,1,1,2,2,3,1],
            [1,1,1,2,1,1,2,1,1,2,1,1,1,1,1,1,1,1,2,1,1,2,1,1,2,1,1,1],
            [1,1,1,2,1,1,2,1,1,2,1,1,1,1,1,1,1,1,2,1,1,2,1,1,2,1,1,1],
            [1,2,2,2,2,2,2,1,1,2,2,2,2,1,1,2,2,2,2,1,1,2,2,2,2,2,2,1],
            [1,2,1,1,1,1,1,1,1,1,1,1,2,1,1,2,1,1,1,1,1,1,1,1,1,1,2,1],
            [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
            [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
        ];

        this.width = this.layout[0].length;
        this.height = this.layout.length;

        // Scale of the world blocks
        this.blockSize = 2;

        // Offset to center the map at 0,0
        this.offsetX = (this.width * this.blockSize) / 2 - (this.blockSize / 2);
        this.offsetZ = (this.height * this.blockSize) / 2 - (this.blockSize / 2);

        this.walls = [];
        this.pellets = [];
        this.powerPellets = [];

        this.wallGroup = new THREE.Group();
        this.pelletGroup = new THREE.Group();
        this.scene.add(this.wallGroup);
        this.scene.add(this.pelletGroup);

        // Materials
        this.wallMaterial = new THREE.MeshStandardMaterial({
            color: 0x0022ff,
            roughness: 0.3,
            metalness: 0.8,
            emissive: 0x001155,
            emissiveIntensity: 0.5
        });

        this.pelletMaterial = new THREE.MeshStandardMaterial({
            color: 0xffb8ae,
            emissive: 0xffb8ae,
            emissiveIntensity: 0.5
        });

        this.powerPelletMaterial = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: 0xffffff,
            emissiveIntensity: 0.8
        });

        // Floor
        const floorGeometry = new THREE.PlaneGeometry(this.width * this.blockSize, this.height * this.blockSize);
        const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
        const floor = new THREE.Mesh(floorGeometry, floorMaterial);
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        this.scene.add(floor);
    }

    buildMap() {
        const wallGeom = new THREE.BoxGeometry(this.blockSize, this.blockSize, this.blockSize);
        const pelletGeom = new THREE.SphereGeometry(this.blockSize * 0.1, 8, 8);
        const powerPelletGeom = new THREE.SphereGeometry(this.blockSize * 0.3, 16, 16);

        for (let z = 0; z < this.height; z++) {
            for (let x = 0; x < this.width; x++) {
                const type = this.layout[z][x];

                // Calculate world position
                const posX = x * this.blockSize - this.offsetX;
                const posZ = z * this.blockSize - this.offsetZ;

                if (type === 1) {
                    // Wall
                    const wall = new THREE.Mesh(wallGeom, this.wallMaterial);
                    wall.position.set(posX, this.blockSize / 2, posZ);
                    wall.castShadow = true;
                    wall.receiveShadow = true;
                    this.wallGroup.add(wall);
                } else if (type === 2) {
                    // Pellet
                    const pellet = new THREE.Mesh(pelletGeom, this.pelletMaterial);
                    pellet.position.set(posX, this.blockSize / 2, posZ);
                    pellet.userData = { gridX: x, gridZ: z, type: 'pellet' };
                    this.pelletGroup.add(pellet);
                    this.pellets.push(pellet);
                } else if (type === 3) {
                    // Power Pellet
                    const powerPellet = new THREE.Mesh(powerPelletGeom, this.powerPelletMaterial);
                    powerPellet.position.set(posX, this.blockSize / 2, posZ);
                    powerPellet.userData = { gridX: x, gridZ: z, type: 'powerPellet' };
                    this.pelletGroup.add(powerPellet);
                    this.powerPellets.push(powerPellet);
                }
            }
        }
    }

    // Helper to get grid coordinates from world coordinates
    getGridPos(worldX, worldZ) {
        const gridX = Math.round((worldX + this.offsetX) / this.blockSize);
        const gridZ = Math.round((worldZ + this.offsetZ) / this.blockSize);
        return { x: gridX, z: gridZ };
    }

    // Helper to get world coordinates from grid coordinates
    getWorldPos(gridX, gridZ) {
        const worldX = gridX * this.blockSize - this.offsetX;
        const worldZ = gridZ * this.blockSize - this.offsetZ;
        return { x: worldX, z: worldZ };
    }

    isWall(gridX, gridZ) {
        if (gridZ < 0 || gridZ >= this.height || gridX < 0 || gridX >= this.width) {
            return true; // Out of bounds is treated as wall, except tunnel
        }

        // Handle wrapping tunnel
        if (gridZ === 13) {
            if (gridX < 0) return false;
            if (gridX >= this.width) return false;
        }

        return this.layout[gridZ][gridX] === 1;
    }

    isGhostGate(gridX, gridZ) {
        if (gridZ < 0 || gridZ >= this.height || gridX < 0 || gridX >= this.width) return false;
        return this.layout[gridZ][gridX] === 4;
    }

    // For power pellet pulsing animation
    update(time) {
        const scale = 1 + Math.sin(time * 5) * 0.2;
        this.powerPellets.forEach(p => {
            if (p.visible) {
                p.scale.set(scale, scale, scale);
            }
        });
    }
}
