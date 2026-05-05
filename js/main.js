import SonicGame from './sonic-game.js';

function refitGameCanvas(game) {
    const cw = game.canvas.width;
    const ch = game.canvas.height;
    const maxW = window.innerWidth - 20;
    const maxH = window.innerHeight - 24;
    const scale = Math.min(maxW / cw, maxH / ch, 6);
    const w = Math.max(1, Math.floor(cw * scale));
    const h = Math.max(1, Math.floor(ch * scale));
    game.canvas.style.width = `${w}px`;
    game.canvas.style.height = `${h}px`;
}

window.addEventListener('resize', () => {
    if (window.__sonicGame) refitGameCanvas(window.__sonicGame);
});
document.addEventListener('fullscreenchange', () => {
    if (window.__sonicGame) refitGameCanvas(window.__sonicGame);
});

document.addEventListener('keydown', (e) => {
    if (e.code === 'KeyF') {
        const shell = document.getElementById('game-shell');
        if (!shell) return;
        e.preventDefault();
        if (!document.fullscreenElement) {
            shell.requestFullscreen?.().catch(() => {});
        } else {
            document.exitFullscreen?.().catch(() => {});
        }
    }
});

const game = new SonicGame();
window.__sonicGame = game;
game.refitDisplay = () => refitGameCanvas(game);
refitGameCanvas(game);
