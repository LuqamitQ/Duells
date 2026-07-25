/* Guided score bridge for a separate forehead-guessing app. Categories stay off-screen and scores use a touch counter. */
(function (namespace) {
  'use strict';
  namespace.Forehead = class Forehead {
    constructor(ui) {
      this.ui = ui;
      this.stage = document.querySelector('#forehead-cards');
      this.stage.addEventListener('click', (event) => this.handleAction(event.target.closest('button[data-action]')));
    }

    start(players, onComplete) {
      this.players = players;
      this.onComplete = onComplete;
      this.scores = [0, 0];
      this.index = 0;
      this.phase = 'category';
      document.querySelector('#forehead-title').textContent = 'Stirnraten';
      document.querySelector('#forehead-feedback').textContent = '';
      this.ui.showScreen('screen-forehead');
      this.render();
    }

    render() {
      const chooser = this.players[this.index];
      const guesser = this.players[1 - this.index];
      if (this.phase === 'category') {
        this.stage.replaceChildren(this.categoryCard(chooser, guesser));
        return;
      }
      this.stage.replaceChildren(this.counterCard(guesser));
    }

    categoryCard(chooser, guesser) {
      const card = document.createElement('article');
      card.className = 'forehead-play-card glass-panel';
      card.innerHTML = '<p class="eyebrow">KATEGORIE WÄHLEN</p><strong class="timer-player-name"></strong><h2>wählt eine Stirnraten-Kategorie</h2><p>für <b></b>. Stellt die Kategorie jetzt in eurer externen Stirnraten-App ein.</p><button class="button button--primary button--large" type="button" data-action="category-ready">Kategorie gewählt – weiter →</button>';
      card.querySelector('.timer-player-name').textContent = chooser.name;
      card.querySelector('b').textContent = guesser.name;
      return card;
    }

    counterCard(guesser) {
      const card = document.createElement('article');
      card.className = 'forehead-play-card glass-panel';
      card.innerHTML = '<p class="eyebrow">ERGEBNIS EINTRAGEN</p><strong class="timer-player-name"></strong><h2>Wie viele Begriffe wurden geschafft?</h2><p>Tippe nach jedem geschafften Wort auf <b>+1</b>.</p><div class="forehead-counter"><button type="button" data-action="minus" aria-label="Einen Begriff abziehen">−</button><output aria-live="polite">0</output><button type="button" data-action="plus" aria-label="Einen Begriff hinzufügen">+1</button></div><button class="button button--primary button--large" type="button" data-action="score-ready">Ergebnis übernehmen →</button>';
      card.querySelector('.timer-player-name').textContent = guesser.name;
      card.querySelector('output').textContent = this.scores[1 - this.index];
      return card;
    }

    handleAction(button) {
      if (!button) return;
      const action = button.dataset.action;
      const scoreIndex = 1 - this.index;
      if (action === 'category-ready') { this.phase = 'counter'; this.render(); return; }
      if (action === 'plus') { this.scores[scoreIndex] += 1; this.render(); return; }
      if (action === 'minus' && this.scores[scoreIndex] > 0) { this.scores[scoreIndex] -= 1; this.render(); return; }
      if (action === 'score-ready') {
        this.index += 1;
        if (this.index < 2) { this.phase = 'category'; this.render(); return; }
        this.finish();
      }
    }

    finish() {
      const total = this.scores[0] + this.scores[1];
      const winnerIndex = this.scores[0] > this.scores[1] ? 0 : this.scores[1] > this.scores[0] ? 1 : null;
      const result = winnerIndex === null ? { winner: this.players[0], distributors: this.players, sips: total } : { winner: this.players[winnerIndex], sips: total };
      this.onComplete(result);
    }
  };
}(window.DUELS = window.DUELS || {}));
