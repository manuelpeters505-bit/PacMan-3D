// minimap.js
// Renders the 2D overhead map to an HTML canvas

export class Minimap {
    constructor(map, player, ghosts) {
        this.map = map;
        this.player = player;
        this.ghosts = ghosts;

        this.canvas = document.getElementById('minimap');
        this.ctx = this.canvas.getContext('2d');

        // Match canvas resolution to its CSS size
        this.canvas.width = 200;
        this.canvas.height = 200;

        // Calculate scaling factors
        this.cellWidth = this.canvas.width / this.map.width;
        this.cellHeight = this.canvas.height / this.map.height;
    }

    draw() {
        // Clear canvas
        this.ctx.fillStyle = '#000000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw Map Walls
        this.ctx.fillStyle = '#0022ff';
        for (let z = 0; z < this.map.height; z++) {
            for (let x = 0; x < this.map.width; x++) {
                if (this.map.layout[z][x] === 1) {
                    this.ctx.fillRect(x * this.cellWidth, z * this.cellHeight, this.cellWidth + 0.5, this.cellHeight + 0.5);
                } else if (this.map.layout[z][x] === 4) {
                    // Ghost Gate
                    this.ctx.fillStyle = '#ff00ff';
                    this.ctx.fillRect(x * this.cellWidth, z * this.cellHeight + this.cellHeight*0.4, this.cellWidth, this.cellHeight*0.2);
                    this.ctx.fillStyle = '#0022ff'; // reset
                }
            }
        }

        // Draw Pellets
        this.ctx.fillStyle = '#ffb8ae';
        this.map.pellets.forEach(p => {
            if (p.visible) {
                const x = p.userData.gridX * this.cellWidth + this.cellWidth / 2;
                const y = p.userData.gridZ * this.cellHeight + this.cellHeight / 2;
                this.ctx.beginPath();
                this.ctx.arc(x, y, 1, 0, Math.PI * 2);
                this.ctx.fill();
            }
        });

        // Draw Power Pellets
        this.ctx.fillStyle = '#ffffff';
        this.map.powerPellets.forEach(p => {
            if (p.visible) {
                const x = p.userData.gridX * this.cellWidth + this.cellWidth / 2;
                const y = p.userData.gridZ * this.cellHeight + this.cellHeight / 2;
                this.ctx.beginPath();
                this.ctx.arc(x, y, 3, 0, Math.PI * 2);
                this.ctx.fill();
            }
        });

        // Draw Player
        this.ctx.fillStyle = '#ffff00';
        const px = (this.player.worldX + this.map.offsetX) / this.map.blockSize * this.cellWidth;
        const pz = (this.player.worldZ + this.map.offsetZ) / this.map.blockSize * this.cellHeight;

        this.ctx.beginPath();
        this.ctx.arc(px, pz, this.cellWidth * 0.8, 0, Math.PI * 2);
        this.ctx.fill();

        // Draw Player direction indicator
        this.ctx.strokeStyle = '#000000';
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.moveTo(px, pz);
        this.ctx.lineTo(px + this.player.currentDir.x * this.cellWidth, pz + this.player.currentDir.z * this.cellHeight);
        this.ctx.stroke();

        // Draw Ghosts
        this.ghosts.forEach(g => {
            if (g.mode === 'frightened') {
                this.ctx.fillStyle = '#0000ff';
            } else if (g.mode === 'dead') {
                this.ctx.fillStyle = '#444444'; // Grey dots for eyes roughly
            } else {
                this.ctx.fillStyle = '#' + g.color.toString(16).padStart(6, '0');
            }

            const gx = (g.worldX + this.map.offsetX) / this.map.blockSize * this.cellWidth;
            const gz = (g.worldZ + this.map.offsetZ) / this.map.blockSize * this.cellHeight;

            this.ctx.beginPath();
            this.ctx.arc(gx, gz, this.cellWidth * 0.8, 0, Math.PI * 2);
            this.ctx.fill();

            // White center for ghosts to stand out
            if (g.mode !== 'dead') {
                this.ctx.fillStyle = '#ffffff';
                this.ctx.beginPath();
                this.ctx.arc(gx, gz, this.cellWidth * 0.3, 0, Math.PI * 2);
                this.ctx.fill();
            }
        });
    }
}
