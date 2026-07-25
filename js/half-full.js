/* One-round hidden-capacity risk game. The capacity is deliberately never rendered. */
(function (namespace) {
  'use strict';

  namespace.HalfFull = class HalfFull {
    constructor(ui) {
      this.ui = ui;
      this.addButton = document.querySelector('#half-full-add');
      this.passButton = document.querySelector('#half-full-pass');
      this.nextButton = document.querySelector('#half-full-next');
      this.addButton.addEventListener('click', () => this.addSip());
      this.passButton.addEventListener('click', () => this.passTurn());
      this.nextButton.addEventListener('click', () => this.complete());
    }

    start(players, onComplete) {
      this.players = players;
      this.onComplete = onComplete;
      // Inclusive range: 8 to 17. It is never placed in text or an HTML attribute.
      this.capacity = 8 + Math.floor(Math.random() * 10);
      this.fill = 0;
      this.turnIndex = 0;
      this.turnNumber = 1;
      this.addedThisTurn = false;
      this.finished = false;
      this.result = null;
      this.ui.showScreen('screen-half-full');
      document.querySelector('#half-full-result').hidden = true;
      document.querySelector('#half-full-actions').hidden = false;
      document.querySelector('#mystery-glass').classList.remove('mystery-glass--overflow');
      this.render();
    }

    addSip() {
      if (this.finished) return;
      this.fill += 1;
      this.addedThisTurn = true;
      if (this.fill > this.capacity) {
        this.overflow();
        return;
      }
      this.render();
    }

    passTurn() {
      if (this.finished || !this.addedThisTurn) return;
      this.turnIndex = this.turnIndex === 0 ? 1 : 0;
      this.turnNumber += 1;
      this.addedThisTurn = false;
      this.render();
    }

    overflow() {
      this.finished = true;
      const loser = this.players[this.turnIndex];
      const winner = this.players[this.turnIndex === 0 ? 1 : 0];
      const glassSips = this.fill - 1;
      const loserPenalty = Math.ceil(glassSips / 2);
      const distributableSips = glassSips - loserPenalty;
      this.result = { winner, sips: distributableSips, penalties: [{ id: loser.id, amount: loserPenalty }] };
      document.querySelector('#half-full-actions').hidden = true;
      document.querySelector('#mystery-glass').classList.add('mystery-glass--overflow');
      document.querySelector('#mystery-liquid').style.height = '100%';
      document.querySelector('#half-full-result-copy').textContent = `${loser.name} lässt das Glas überlaufen und trinkt automatisch ${loserPenalty} Schluck${loserPenalty === 1 ? '' : 'e'}. ${winner.name} verteilt die übrigen ${distributableSips} Schluck${distributableSips === 1 ? '' : 'e'}.`;
      document.querySelector('#half-full-next').textContent = `${winner.name} darf ${distributableSips} Schlücke verteilen`;
      document.querySelector('#half-full-result').hidden = false;
    }

    complete() {
      if (this.result) this.onComplete(this.result);
    }

    render() {
      const activePlayer = this.players[this.turnIndex];
      // Intentional noisy estimate: it never exposes exact capacity or headroom.
      const estimatedPercent = Math.min(88, 9 + this.fill * 5 + (this.fill % 3) * 2);
      const hint = this.fill < 4 ? 'Das Glas wirkt noch recht leer …' : this.fill < 8 ? 'Der Füllstand ist schwer einzuschätzen …' : this.fill < 12 ? 'Das Glas wirkt ziemlich voll …' : 'Ein weiterer Schluck könnte riskant sein …';
      document.querySelector('#half-full-round').textContent = `ZUG ${this.turnNumber}`;
      document.querySelector('#half-full-turn').textContent = `${activePlayer.name} ist dran`;
      document.querySelector('#half-full-hint').textContent = hint;
      document.querySelector('#mystery-liquid').style.height = `${estimatedPercent}%`;
      this.passButton.disabled = !this.addedThisTurn;
    }
  };
}(window.DUELS = window.DUELS || {}));
