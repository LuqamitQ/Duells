/* Reusable non-canvas selector animation. It never chooses the same player twice. */
(function (namespace) {
  'use strict';
  namespace.Wheel = class Wheel {
    constructor(ui) { this.ui = ui; }
    async select(players, excludedId) { const choices = players.filter((player) => player.id !== excludedId); if (!choices.length) throw new Error('No eligible player.'); const winner = choices[Math.floor(Math.random() * choices.length)]; const duration = 2450; const start = performance.now(); this.ui.setWheel('…', true, false); return new Promise((resolve) => { const tick = (now) => { const elapsed = now - start; const progress = Math.min(elapsed / duration, 1); const interval = 55 + (progress * progress * 310); const shown = choices[Math.floor(Math.random() * choices.length)]; this.ui.setWheel(progress === 1 ? winner.name : shown.name, progress < 1, progress === 1); if (progress < 1) window.setTimeout(() => requestAnimationFrame(tick), interval); else resolve(winner); }; requestAnimationFrame(tick); }); }
  };
}(window.DUELS = window.DUELS || {}));
