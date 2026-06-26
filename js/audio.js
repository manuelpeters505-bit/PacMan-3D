// audio.js
// Uses Web Audio API to generate synthetic retro/modern sounds

export class AudioSystem {
    constructor() {
        this.ctx = null;
        this.initialized = false;
        this.chompToggle = false;
    }

    init() {
        if (!this.initialized) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            this.initialized = true;
        } else if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    playTone(freq, type, duration, volStart = 0.1, volEnd = 0, pitchSlide = 0) {
        if (!this.initialized) return;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

        if (pitchSlide !== 0) {
            osc.frequency.exponentialRampToValueAtTime(freq * pitchSlide, this.ctx.currentTime + duration);
        }

        gain.gain.setValueAtTime(volStart, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(Math.max(volEnd, 0.001), this.ctx.currentTime + duration);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    }

    playChomp() {
        if (!this.initialized) return;
        this.chompToggle = !this.chompToggle;
        const freq = this.chompToggle ? 300 : 450;
        this.playTone(freq, 'triangle', 0.15, 0.1, 0.01, 0.8);
    }

    playPowerUp() {
        if (!this.initialized) return;
        // Rising arpeggio effect
        let now = this.ctx.currentTime;
        const notes = [440, 554, 659, 880]; // A major
        notes.forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;

            gain.gain.setValueAtTime(0.1, now + i * 0.1);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.3);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(now + i * 0.1);
            osc.stop(now + i * 0.1 + 0.3);
        });
    }

    playEatGhost() {
        if (!this.initialized) return;
        this.playTone(800, 'square', 0.3, 0.1, 0.001, 2.0); // Zapp!
        setTimeout(() => this.playTone(1200, 'square', 0.2, 0.1, 0.001, 0.5), 100);
    }

    playDeathSound() {
        if (!this.initialized) return;
        // Classic descending wobble
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(50, this.ctx.currentTime + 1.0);

        gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 1.0);

        // Add some LFO for wobble
        const lfo = this.ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 10;
        const lfoGain = this.ctx.createGain();
        lfoGain.gain.value = 50;

        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        lfo.start();
        lfo.stop(this.ctx.currentTime + 1.0);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start();
        osc.stop(this.ctx.currentTime + 1.0);
    }

    playStartSound() {
        if (!this.initialized) return;
        // Short intro jingle
        let now = this.ctx.currentTime;
        const notes = [440, 440, 880, 440, 349, 392, 440];
        const times = [0,   0.2, 0.4, 0.6, 0.8, 1.0, 1.2];

        notes.forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'square';
            osc.frequency.value = freq;

            gain.gain.setValueAtTime(0.05, now + times[i]);
            gain.gain.exponentialRampToValueAtTime(0.001, now + times[i] + 0.15);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(now + times[i]);
            osc.stop(now + times[i] + 0.15);
        });
    }

    playWinSound() {
        if (!this.initialized) return;
        let now = this.ctx.currentTime;
        const notes = [523.25, 659.25, 783.99, 1046.50]; // C E G C
        notes.forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;

            gain.gain.setValueAtTime(0.1, now + i * 0.15);
            if (i === notes.length - 1) {
                gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.15 + 1.0);
                osc.stop(now + i * 0.15 + 1.0);
            } else {
                gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.15 + 0.15);
                osc.stop(now + i * 0.15 + 0.15);
            }

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now + i * 0.15);
        });
    }
}
