/* Formula-1-light reaction duel with performance-based millisecond timing. */
(function (namespace) {
  'use strict';

  namespace.Reaction = class Reaction {
    constructor(ui) {
      this.ui = ui;
      this.lights = document.querySelector('#reaction-lights');
      this.readyButton = document.querySelector('#reaction-ready');
      this.reactionButton = document.querySelector('#reaction-button');
      this.continueButton = document.querySelector('#reaction-continue');
      this.readyButton.addEventListener('click', () => this.ready());
      this.reactionButton.addEventListener('click', () => this.react());
      this.continueButton.addEventListener('click', () => this.advance());
      document.querySelector('#reaction-next').addEventListener('click', () => this.complete());
    }

    start(players, onComplete) {
      this.players = players;
      this.onComplete = onComplete;
      this.index = 0;
      this.results = [];
      this.timerId = null;
      this.ui.showScreen('screen-reaction');
      this.beginPlayer();
    }

    beginPlayer() {
      clearTimeout(this.timerId);
      this.phase = 'ready';
      this.lights.classList.remove('reaction-lights--green');
      this.readyButton.hidden = false;
      this.readyButton.textContent = `${this.players[this.index].name}: Bereit`;
      this.reactionButton.disabled = true;
      this.continueButton.hidden = true;
      document.querySelector('#reaction-result').hidden = true;
      document.querySelector('#reaction-player').textContent = `${this.players[this.index].name} ist dran`;
      document.querySelector('#reaction-status').textContent = 'BEREIT?';
      document.querySelector('#reaction-feedback').textContent = 'Erst bereit machen, dann nur bei Grün drücken.';
      this.ui.announce(`${this.players[this.index].name} ist bereit für den Reaktionstest.`);
    }

    ready() {
      if (this.phase !== 'ready') return;
      this.phase = 'waiting';
      this.readyButton.hidden = true;
      this.reactionButton.disabled = false;
      document.querySelector('#reaction-status').textContent = 'WARTEN …';
      document.querySelector('#reaction-feedback').textContent = 'Nicht zu früh drücken!';
      const delay = 2000 + Math.random() * 4000;
      this.timerId = setTimeout(() => this.goGreen(), delay);
    }

    goGreen() {
      if (this.phase !== 'waiting') return;
      this.phase = 'green';
      this.greenAt = performance.now();
      this.lights.classList.add('reaction-lights--green');
      document.querySelector('#reaction-status').textContent = 'GRÜN!';
      document.querySelector('#reaction-feedback').textContent = 'JETZT!';
    }

    react() {
      if (this.phase !== 'waiting' && this.phase !== 'green') return;
      clearTimeout(this.timerId);
      const player = this.players[this.index];
      if (this.phase === 'waiting') {
        this.results[this.index] = { falseStart: true };
        document.querySelector('#reaction-status').textContent = 'FEHLSTART!';
        document.querySelector('#reaction-feedback').textContent = `${player.name} war zu früh.`;
      } else {
        const milliseconds = Math.round(performance.now() - this.greenAt);
        this.results[this.index] = { milliseconds, falseStart: false };
        document.querySelector('#reaction-status').textContent = `${milliseconds} MS`;
        document.querySelector('#reaction-feedback').textContent = `${player.name}: ${milliseconds} ms – stark reagiert!`;
      }
      this.phase = 'complete';
      this.reactionButton.disabled = true;
      this.continueButton.hidden = false;
      this.continueButton.textContent = this.index === 0 ? `Weitergeben an ${this.players[1].name} →` : this.results.every((result) => result.falseStart) ? 'Duell wiederholen →' : 'Auswertung zeigen →';
      this.continueButton.focus();
    }

    advance() {
      if (this.index === 0) {
        this.index = 1;
        this.beginPlayer();
        return;
      }
      if (this.results.every((result) => result.falseStart)) {
        this.index = 0;
        this.results = [];
        this.beginPlayer();
        return;
      }
      this.finish();
    }

    finish() {
      const [first, second] = this.results;
      let winnerIndex = null;
      if (first.falseStart && !second.falseStart) winnerIndex = 1;
      else if (second.falseStart && !first.falseStart) winnerIndex = 0;
      else if (first.milliseconds !== second.milliseconds) winnerIndex = first.milliseconds < second.milliseconds ? 0 : 1;
      const grid = document.querySelector('#reaction-result-grid');
      grid.replaceChildren(...this.players.map((player, index) => this.card(player, this.results[index], winnerIndex === index)));
      const result = document.querySelector('#reaction-result');
      if (winnerIndex === null) {
        document.querySelector('#reaction-winner').textContent = 'Exakt gleich schnell – Unentschieden, keine Schlücke.';
        document.querySelector('#reaction-next').textContent = 'Neues Duell →';
        this.finalResult = { tie: true };
      } else {
        const winner = this.players[winnerIndex];
        document.querySelector('#reaction-winner').textContent = `${winner.name} gewinnt und darf 3 Schlücke verteilen!`;
        document.querySelector('#reaction-next').textContent = '3 Schlücke verteilen →';
        this.finalResult = { winner, sips: 3 };
      }
      this.lights.classList.remove('reaction-lights--green');
      this.reactionButton.disabled = true;
      this.continueButton.hidden = true;
      document.querySelector('#reaction-player').textContent = 'AUSWERTUNG';
      document.querySelector('#reaction-status').textContent = 'ZIEL';
      result.hidden = false;
      document.querySelector('#reaction-next').focus();
    }

    card(player, result, won) {
      const card = document.createElement('article');
      card.className = `price-result-card ${won ? 'price-result-card--winner' : ''}`;
      card.innerHTML = '<strong></strong><span></span>';
      card.querySelector('strong').textContent = player.name;
      card.querySelector('span').textContent = result.falseStart ? 'FEHLSTART' : `${result.milliseconds} ms`;
      return card;
    }
    complete() { this.onComplete(this.finalResult); }
  };
}(window.DUELS = window.DUELS || {}));
