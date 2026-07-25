/* Moderated general-knowledge duel: players answer aloud; the game host awards each point. */
(function (namespace) {
  'use strict';
  namespace.Quiz = class Quiz {
    constructor(ui) {
      this.ui = ui;
      this.revealButton = document.querySelector('#quiz-reveal-answer');
      this.solution = document.querySelector('#quiz-solution');
      this.judgeActions = this.solution.querySelector('.quiz-judge-actions');
      this.continueButton = document.querySelector('#quiz-continue');
      this.nextDuelButton = document.querySelector('#quiz-next-duel-button');
      this.revealButton.addEventListener('click', () => this.revealAnswer());
      this.judgeActions.addEventListener('click', (event) => this.judge(event.target.closest('button[data-verdict]')?.dataset.verdict));
      this.continueButton.addEventListener('click', () => this.advance());
    }
    start(players, onComplete) { this.players = players; this.onComplete = onComplete; this.scores = [0, 0]; this.turn = 0; this.judged = false; this.suddenDeath = false; this.used = new Set(); this.ui.showScreen('screen-quiz'); this.renderScore(); this.nextQuestion(); }
    nextQuestion() { this.playerIndex = this.turn % 2; this.question = this.pickQuestion(); this.renderQuestion(); this.ui.highlightPlayers(['#quiz-player-one', '#quiz-player-two'], this.playerIndex); this.setTurn(`${this.players[this.playerIndex].name} ist dran. Antworte laut.`); }
    pickQuestion() { const pool = namespace.QuizData.questions.filter((question) => !this.used.has(question.question)); const question = pool[Math.floor(Math.random() * pool.length)]; this.used.add(question.question); return question; }
    renderQuestion() { document.querySelector('#quiz-category').textContent = this.question.category.toUpperCase(); document.querySelector('#quiz-title').textContent = this.question.question; document.querySelector('#quiz-feedback').textContent = ''; document.querySelector('#quiz-result').hidden = true; document.querySelector('#quiz-solution-text').textContent = this.question.answer; this.solution.hidden = true; this.judgeActions.querySelectorAll('button').forEach((button) => { button.disabled = false; }); this.revealButton.hidden = false; this.revealButton.disabled = false; this.continueButton.hidden = true; }
    revealAnswer() { this.revealButton.hidden = true; this.solution.hidden = false; this.solution.querySelector('button[data-verdict="correct"]').focus(); this.setTurn('Spielleiter entscheidet über die gesagte Antwort.'); }
    judge(verdict) { if (!verdict || this.judged) return; this.judged = true; const correct = verdict === 'correct'; if (correct) this.scores[this.playerIndex] += 1; this.judgeActions.querySelectorAll('button').forEach((button) => { button.disabled = true; }); this.renderScore(); document.querySelector('#quiz-feedback').textContent = correct ? `Punkt für ${this.players[this.playerIndex].name}.` : 'Kein Punkt in dieser Runde.'; this.continueButton.hidden = false; this.continueButton.focus(); }
    advance() { this.judged = false; this.turn += 1; if (!this.suddenDeath && this.turn < 10) return this.nextQuestion(); if (!this.suddenDeath && this.scores[0] === this.scores[1]) { this.suddenDeath = true; this.turn = 0; return this.nextQuestion(); } if (this.suddenDeath && this.turn < 2) return this.nextQuestion(); if (this.suddenDeath && this.scores[0] === this.scores[1]) { this.turn = 0; return this.nextQuestion(); } this.finish(); }
    finish() { const winnerIndex = this.scores[0] > this.scores[1] ? 0 : 1; const winner = this.players[winnerIndex]; const sips = this.scores[0] + this.scores[1]; document.querySelector('#quiz-winner').textContent = winner.name; document.querySelector('#quiz-result-copy').textContent = `${winner.name} gewinnt mit ${this.scores[winnerIndex]} : ${this.scores[1 - winnerIndex]} und darf ${sips} Schlücke verteilen.`; document.querySelector('#quiz-result').hidden = false; this.nextDuelButton.innerHTML = 'Schlücke verteilen <span aria-hidden="true">→</span>'; this.nextDuelButton.onclick = () => this.onComplete({ winner, sips }); this.solution.hidden = true; this.revealButton.hidden = true; this.continueButton.hidden = true; this.setTurn('Das Wissensduell ist entschieden.'); this.ui.announce(`${winner.name} gewinnt das Allgemeinwissensduell.`); }
    renderScore() { document.querySelector('#quiz-player-one').textContent = this.players[0].name; document.querySelector('#quiz-player-two').textContent = this.players[1].name; document.querySelector('#quiz-score-one').textContent = this.scores[0]; document.querySelector('#quiz-score-two').textContent = this.scores[1]; document.querySelector('#quiz-round').textContent = this.suddenDeath ? 'SUDDEN DEATH' : `${Math.floor(this.turn / 2) + 1} VON 5 JE`; }
    setTurn(message) { document.querySelector('#quiz-turn').textContent = message; }
  };
}(window.DUELS = window.DUELS || {}));
