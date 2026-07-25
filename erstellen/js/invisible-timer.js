/* One-round precision duel. The target is visible; only the running time is hidden. */
(function (namespace) {
  'use strict';

  namespace.InvisibleTimer = class InvisibleTimer {
    constructor(ui) {
      this.ui = ui;
      this.button = document.querySelector('#timer-button');
      this.button.addEventListener('click', () => this.toggleTimer());
      document.querySelector('#timer-next-button').addEventListener('click', () => this.complete());
    }

    start(players, onComplete) {
      this.players = players;
      this.onComplete = onComplete;
      this.target = 2 + Math.floor(Math.random() * 59);
      this.turn = 0;
      this.times = [];
      this.running = false;
      this.ui.showScreen('screen-invisible-timer');
      document.querySelector('#timer-results').hidden = true;
      document.querySelector('#timer-target-value').textContent = this.target;
      document.querySelector('#timer-target').hidden = false;
      document.querySelector('#timer-play').hidden = false;
      this.prepareTurn();
    }

    prepareTurn() {
      this.running = false;
      this.button.textContent = 'Timer starten';
      document.querySelector('#timer-player-name').textContent = `${this.players[this.turn].name} ist dran`;
      document.querySelector('#timer-stage').textContent = `Ziel: ${this.target} Sekunden – die Zeit läuft erst nach deinem Startklick.`;
    }

    toggleTimer() {
      if (!this.running) {
        this.running = true;
        this.startedAt = performance.now();
        this.button.textContent = 'Timer stoppen';
        document.querySelector('#timer-stage').textContent = `Ziel: ${this.target} Sekunden – laufende Zeit bleibt unsichtbar.`;
        return;
      }
      const seconds = (performance.now() - this.startedAt) / 1000;
      this.times.push(seconds);
      this.running = false;
      this.turn += 1;
      if (this.turn < 2) {
        document.querySelector('#timer-stage').textContent = `${this.players[0].name} ist fertig. Gerät weitergeben.`;
        this.prepareTurn();
        return;
      }
      this.showResults();
    }

    showResults() {
      const deviations = this.times.map((time) => Math.abs(time - this.target));
      const tie = Math.abs(deviations[0] - deviations[1]) < 0.05;
      const winnerIndex = deviations[0] < deviations[1] ? 0 : 1;
      const loserIndex = 1 - winnerIndex;
      const sips = tie ? 0 : Math.ceil(deviations[loserIndex]);
      const grid = document.querySelector('#timer-result-grid');
      grid.replaceChildren(...this.players.map((player, index) => this.resultCard(player, this.times[index], deviations[index])));
      document.querySelector('#timer-stage').textContent = 'Die eine Runde ist beendet.';
      document.querySelector('#timer-winner').textContent = tie ? 'Unentschieden – niemand verteilt Schlücke.' : `${this.players[winnerIndex].name} gewinnt und darf ${sips} Schluck${sips === 1 ? '' : 'e'} verteilen.`;
      document.querySelector('#timer-results').hidden = false;
      this.result = tie ? { tie: true } : { winner: this.players[winnerIndex], sips };
    }

    resultCard(player, time, deviation) {
      const card = document.createElement('article');
      card.className = 'timer-result-card';
      card.innerHTML = '<strong></strong><span></span><small></small>';
      card.querySelector('strong').textContent = player.name;
      card.querySelector('span').textContent = `${time.toFixed(1)} s`;
      card.querySelector('small').textContent = `Abweichung: ${deviation.toFixed(1)} s`;
      return card;
    }

    complete() { this.onComplete(this.result); }
  };
}(window.DUELS = window.DUELS || {}));
