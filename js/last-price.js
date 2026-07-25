/* Five-round price-estimation duel. Both players submit privately before each reveal. */
(function (namespace) {
  'use strict';

  namespace.LastPrice = class LastPrice {
    constructor(ui) {
      this.ui = ui;
      this.form = document.querySelector('#price-form');
      this.input = document.querySelector('#price-input');
      this.description = document.querySelector('#price-description') || this.createDescription();
      this.form.addEventListener('submit', (event) => { event.preventDefault(); this.submitGuess(); });
      document.querySelector('#price-continue').addEventListener('click', () => this.advance());
      document.querySelector('#price-next').addEventListener('click', () => this.complete());
    }

    start(players, onComplete) {
      this.players = players;
      this.onComplete = onComplete;
      this.scores = [0, 0];
      this.round = 0;
      this.firstPlayer = Math.random() < 0.5 ? 0 : 1;
      this.items = this.shuffle(namespace.PriceData.items).slice(0, 5);
      this.ui.showScreen('screen-last-price');
      this.renderScore();
      this.beginRound();
    }

    beginRound() {
      this.item = this.items[this.round];
      this.order = [(this.firstPlayer + this.round) % 2, (this.firstPlayer + this.round + 1) % 2];
      this.guessIndex = 0;
      this.guesses = [];
      document.querySelector('#price-category').textContent = `${this.item.category.toUpperCase()} · EBAY-ARCHIVPREIS`;
      document.querySelector('#price-item').textContent = this.item.name;
      this.description.textContent = this.item.description;
      document.querySelector('#price-result').hidden = true;
      document.querySelector('#price-final').hidden = true;
      this.form.hidden = false;
      document.querySelector('#price-feedback').textContent = 'Gib deine Schätzung ab, ohne den Preis zu verraten.';
      this.setActivePlayer();
    }

    setActivePlayer() {
      const player = this.players[this.order[this.guessIndex]];
      document.querySelector('#price-turn').textContent = `${player.name} ist dran – Gerät weitergeben.`;
      this.ui.highlightPlayers(['#price-player-one', '#price-player-two'], this.order[this.guessIndex]);
      this.input.value = '';
      this.input.focus();
    }

    submitGuess() {
      const normalised = this.input.value.trim().replace(',', '.');
      const value = Number(normalised);
      if (!Number.isFinite(value) || value < 0) {
        document.querySelector('#price-feedback').textContent = 'Bitte gib einen gültigen Preis ab 0 € ein.';
        this.input.focus();
        return;
      }
      this.guesses[this.order[this.guessIndex]] = value;
      this.guessIndex += 1;
      if (this.guessIndex < 2) {
        document.querySelector('#price-feedback').textContent = 'Schätzung gespeichert. Jetzt ist der andere Spieler dran.';
        this.setActivePlayer();
        return;
      }
      this.reveal();
    }

    reveal() {
      this.form.hidden = true;
      const distances = this.guesses.map((guess) => Math.abs(guess - this.item.price));
      const comparison = distances[0] - distances[1];
      const winners = comparison === 0 ? [0, 1] : [comparison < 0 ? 0 : 1];
      winners.forEach((index) => { this.scores[index] += 1; });
      this.renderScore();
      document.querySelector('#price-real').textContent = this.formatEuro(this.item.price);
      const grid = document.querySelector('#price-result-grid');
      grid.replaceChildren(...this.players.map((player, index) => this.resultCard(player, this.guesses[index], distances[index], winners.includes(index))));
      document.querySelector('#price-round-winner').textContent = winners.length === 2 ? 'Exakt gleich nah – beide erhalten einen Punkt.' : `${this.players[winners[0]].name} gewinnt diese Runde und erhält einen Punkt.`;
      document.querySelector('#price-turn').textContent = 'PREIS AUFGELÖST';
      this.ui.highlightPlayers(['#price-player-one', '#price-player-two'], -1);
      document.querySelector('#price-result').hidden = false;
      document.querySelector('#price-continue').textContent = this.round === 4 ? 'Endergebnis zeigen →' : 'Nächste Runde →';
      document.querySelector('#price-continue').focus();
    }

    resultCard(player, guess, distance, won) {
      const card = document.createElement('article');
      card.className = `price-result-card ${won ? 'price-result-card--winner' : ''}`;
      card.innerHTML = '<strong></strong><span></span><small></small>';
      card.querySelector('strong').textContent = player.name;
      card.querySelector('span').textContent = `Tipp: ${this.formatEuro(guess)}`;
      card.querySelector('small').textContent = `${this.formatEuro(distance)} daneben`;
      return card;
    }

    advance() {
      this.round += 1;
      if (this.round < 5) {
        this.renderScore();
        this.beginRound();
        return;
      }
      this.finish();
    }

    finish() {
      const comparison = this.scores[0] - this.scores[1];
      const final = document.querySelector('#price-final');
      document.querySelector('#price-result').hidden = true;
      final.hidden = false;
      if (comparison === 0) {
        document.querySelector('#price-final-copy').textContent = `Unentschieden: ${this.players[0].name} und ${this.players[1].name} erzielen je ${this.scores[0]} Punkte. Keine Schlücke werden verteilt.`;
        document.querySelector('#price-next').textContent = 'Neues Duell →';
        this.finalResult = { tie: true };
      } else {
        const winnerIndex = comparison > 0 ? 0 : 1;
        const winner = this.players[winnerIndex];
        const sips = this.scores[winnerIndex];
        document.querySelector('#price-final-copy').textContent = `${winner.name} gewinnt mit ${this.scores[winnerIndex]} : ${this.scores[1 - winnerIndex]} und darf ${sips} Schluck${sips === 1 ? '' : 'e'} verteilen.`;
        document.querySelector('#price-next').textContent = 'Schlücke verteilen →';
        this.finalResult = { winner, sips };
      }
      document.querySelector('#price-turn').textContent = 'ENDSTAND';
      document.querySelector('#price-next').focus();
    }

    complete() { this.onComplete(this.finalResult); }
    createDescription() { const description = document.createElement('p'); description.id = 'price-description'; description.className = 'price-description'; document.querySelector('#price-item').insertAdjacentElement('afterend', description); return description; }
    renderScore() {
      document.querySelector('#price-player-one').textContent = this.players[0].name;
      document.querySelector('#price-player-two').textContent = this.players[1].name;
      document.querySelector('#price-score-one').textContent = this.scores[0];
      document.querySelector('#price-score-two').textContent = this.scores[1];
      document.querySelector('#price-round').textContent = `RUNDE ${Math.min(this.round + 1, 5)} VON 5`;
    }
    formatEuro(value) { return `${value.toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} €`; }
    shuffle(items) { return [...items].sort(() => Math.random() - 0.5); }
  };
}(window.DUELS = window.DUELS || {}));
