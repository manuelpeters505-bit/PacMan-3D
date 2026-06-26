// main.js
// Entry point

import { Game } from './game.js';

window.onload = () => {
    // Only instantiate Game once DOM is loaded
    const game = new Game();
};
