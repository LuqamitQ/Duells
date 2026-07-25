/* Individual higher/lower duel: five private questions per player before a possible sudden death. */
(function (namespace) {
  'use strict';
  const QUESTIONS = [
    { category: 'Höhe in Metern', left: ['Mount Everest', 8849], right: ['K2', 8611] },
    { category: 'Grand-Slam-Titel im Einzel', left: ['Serena Williams', 23], right: ['Steffi Graf', 22] },
    { category: 'Länge in Kilometern', left: ['Nil', 6650], right: ['Amazonas', 6400] },
    { category: 'Anzahl der Monde', left: ['Jupiter', 95], right: ['Saturn', 146] },
    { category: 'Höhe in Metern', left: ['Eiffelturm', 330], right: ['Freiheitsstatue', 93] },
    { category: 'Zähne als Erwachsener', left: ['Mensch', 32], right: ['Hund', 42] },
    { category: 'Länge in Kilometern', left: ['Golden Gate Bridge', 2.7], right: ['Sydney Harbour Bridge', 1.1] },
    { category: 'Anzahl der Felder', left: ['Schachbrett', 64], right: ['Damebrett', 100] },
    { category: 'Einwohner in Millionen', left: ['Berlin', 3.9], right: ['Hamburg', 1.9] },
    { category: 'Länge in Metern', left: ['Titanic', 269], right: ['Eiffelturm', 330] },
    { category: 'Anzahl der Tasten', left: ['Klavier', 88], right: ['Computer-Tastatur (DE)', 105] },
    { category: 'Höhe in Metern', left: ['Zugspitze', 2962], right: ['Mont Blanc', 4806] }
  ];

  namespace.HigherLower = class HigherLower {
    constructor(ui) {
      this.ui = ui;
      this.options = document.querySelector('#higher-lower-options');
      this.continueButton = document.querySelector('#higher-lower-continue');
      this.nextDuelButton = document.querySelector('#higher-lower-next-duel-button');
      this.options.addEventListener('click', (event) => this.answer(event.target.closest('button[data-side]')?.dataset.side));
      this.continueButton.addEventListener('click', () => this.advance());
    }

    start(players, onComplete) {
      this.players = players;
      this.onComplete = onComplete;
      this.scores = [0, 0];
      this.round = 0;
      this.suddenTurn = 0;
      this.suddenDeath = false;
      this.questions = this.shuffle(QUESTIONS);
      this.questionIndex = 0;
      this.ui.showScreen('screen-higher-lower');
      this.renderScore();
      this.beginRound();
    }

    beginRound() {
      this.playerIndex = this.suddenDeath ? this.suddenTurn % 2 : this.round % 2;
      this.question = this.questions[this.questionIndex % this.questions.length];
      this.questionIndex += 1;
      this.renderQuestion();
      this.ui.highlightPlayers(['#higher-lower-player-one', '#higher-lower-player-two'], this.playerIndex);
      this.setTurn(this.players[this.playerIndex].name, 'ist dran. Wähle die höhere Antwort.');
    }

    renderQuestion() {
      document.querySelector('#higher-lower-category').textContent = this.question.category;
      document.querySelector('#higher-lower-feedback').textContent = '';
      document.querySelector('#higher-lower-result').hidden = true;
      this.continueButton.hidden = true;
      this.options.replaceChildren(this.createOption('left'), this.createOption('right'));
    }

    createOption(side) {
      const [label] = this.question[side];
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'higher-lower-option';
      button.dataset.side = side;
      button.innerHTML = '<span>WAS IST HÖHER?</span><strong></strong><em></em>';
      button.querySelector('strong').textContent = label;
      return button;
    }

    answer(side) {
      if (!side || this.answered) return;
      this.answered = true;
      const correct = this.question.left[1] > this.question.right[1] ? 'left' : 'right';
      const won = side === correct;
      if (won) this.scores[this.playerIndex] += 1;
      this.options.querySelectorAll('button').forEach((button) => {
        const optionSide = button.dataset.side;
        button.disabled = true;
        button.classList.toggle('higher-lower-option--correct', optionSide === correct);
        button.classList.toggle('higher-lower-option--wrong', optionSide === side && !won);
        button.querySelector('em').textContent = `${this.question[optionSide][1]} ${this.unit()}`;
      });
      this.renderScore();
      document.querySelector('#higher-lower-feedback').textContent = won ? `Richtig! Punkt für ${this.players[this.playerIndex].name}.` : 'Daneben – die richtige Antwort leuchtet auf.';
      this.continueButton.hidden = false;
      this.continueButton.focus();
    }

    advance() {
      this.answered = false;
      if (!this.suddenDeath) {
        this.round += 1;
        if (this.round < 10) { this.renderScore(); this.beginRound(); return; }
        if (this.scores[0] === this.scores[1]) { this.suddenDeath = true; this.suddenTurn = 0; this.renderScore(); this.beginRound(); return; }
        this.finish();
        return;
      }
      this.suddenTurn += 1;
      if (this.suddenTurn < 2) { this.beginRound(); return; }
      if (this.scores[0] === this.scores[1]) { this.suddenTurn = 0; this.beginRound(); return; }
      this.finish();
    }

    finish() {
      const winnerIndex = this.scores[0] > this.scores[1] ? 0 : 1;
      const winner = this.players[winnerIndex];
      const sips = this.scores[0] + this.scores[1];
      document.querySelector('#higher-lower-winner').textContent = winner.name;
      document.querySelector('#higher-lower-result-copy').textContent = `${winner.name} gewinnt mit ${this.scores[winnerIndex]} : ${this.scores[1 - winnerIndex]} und darf ${sips} Schlücke verteilen.`;
      document.querySelector('#higher-lower-result').hidden = false;
      this.nextDuelButton.innerHTML = 'Schlücke verteilen <span aria-hidden="true">→</span>';
      this.nextDuelButton.onclick = () => this.onComplete({ winner, sips });
      this.continueButton.hidden = true;
      this.options.replaceChildren();
      this.setTurn('', 'Das Higher-Lower-Duell ist entschieden.');
      this.ui.announce(`${winner.name} gewinnt Higher Lower und darf ${sips} Schlücke verteilen.`);
    }

    renderScore() {
      document.querySelector('#higher-lower-player-one').textContent = this.players[0].name;
      document.querySelector('#higher-lower-player-two').textContent = this.players[1].name;
      document.querySelector('#higher-lower-score-one').textContent = this.scores[0];
      document.querySelector('#higher-lower-score-two').textContent = this.scores[1];
      document.querySelector('#higher-lower-round').textContent = this.suddenDeath ? `STECHEN · ${this.suddenTurn + 1} VON 2` : `RUNDE ${Math.floor(this.round / 2) + 1} VON 5`;
    }

    setTurn(name, text) {
      const turn = document.querySelector('#higher-lower-turn');
      turn.replaceChildren();
      if (name) { const nameElement = document.createElement('strong'); nameElement.className = 'active-turn-name'; nameElement.textContent = name; turn.append(nameElement, document.createTextNode(` ${text}`)); return; }
      turn.textContent = text;
    }
    unit() { return this.question.category.includes('Metern') ? 'm' : this.question.category.includes('Kilometern') ? 'km' : ''; }
    shuffle(list) { return [...list].sort(() => Math.random() - 0.5); }
  };
}(window.DUELS = window.DUELS || {}));
