/* Responsive penalty shootout. Positions are stored as percentages and resolved in physical pixels. */
(function (namespace) {
  'use strict';

  namespace.Penalty = class Penalty {
    constructor(ui) {
      this.ui = ui;
      this.goal = document.querySelector('#penalty-goal');
      this.confirmButton = document.querySelector('#penalty-confirm');
      this.goal.addEventListener('pointerdown', (event) => this.pickPosition(event));
      this.goal.addEventListener('keydown', (event) => this.pickKeyboardPosition(event));
      this.confirmButton.addEventListener('click', () => this.confirm());
      document.querySelector('#penalty-continue').addEventListener('click', () => this.advance());
      document.querySelector('#penalty-next').addEventListener('click', () => this.complete());
    }

    start(players, onComplete) {
      this.players = players;
      this.onComplete = onComplete;
      this.scores = [0, 0];
      this.shotNumber = 0;
      this.ui.showScreen('screen-penalty');
      this.renderScore();
      this.beginShot();
    }

    beginShot() {
      this.shooterIndex = this.shotNumber % 2;
      this.goalkeeperIndex = this.shooterIndex === 0 ? 1 : 0;
      this.phase = 'shooter';
      this.selectedPosition = null;
      this.shotPosition = null;
      this.goalkeeperPosition = null;
      this.clearGoal();
      document.querySelector('#penalty-result').hidden = true;
      document.querySelector('#penalty-final').hidden = true;
      this.confirmButton.hidden = false;
      document.querySelector('#penalty-feedback').textContent = 'Wähle eine Ecke im Tor. Der Kreis zeigt deine Schussfläche.';
      this.renderTurn();
    }

    renderTurn() {
      const active = this.phase === 'shooter' ? this.players[this.shooterIndex] : this.players[this.goalkeeperIndex];
      const role = this.phase === 'shooter' ? 'SCHÜTZE' : 'TORWART';
      document.querySelector('#penalty-turn').textContent = `${active.name} ist ${role}. Gerät weitergeben.`;
      document.querySelector('#penalty-copy').textContent = this.phase === 'shooter' ? 'Setze deinen Schuss. Die Markierung bleibt geheim, bis der Torwart entschieden hat.' : 'Setze deine Parade. Die Schussmarkierung bleibt für dich verborgen.';
      this.confirmButton.hidden = this.phase === 'goalkeeper';
      this.confirmButton.textContent = 'Schuss ausführen';
      this.confirmButton.disabled = !this.selectedPosition;
      this.ui.highlightPlayers(['#penalty-player-one', '#penalty-player-two'], this.phase === 'shooter' ? this.shooterIndex : this.goalkeeperIndex);
      this.goal.focus();
    }

    pickPosition(event) {
      if (this.phase !== 'shooter' && this.phase !== 'goalkeeper') return;
      const rect = this.goal.getBoundingClientRect();
      this.selectedPosition = {
        x: Math.max(0, Math.min(100, (event.clientX - rect.left) / rect.width * 100)),
        y: Math.max(0, Math.min(100, (event.clientY - rect.top) / rect.height * 100))
      };
      this.showSelectedMarker();
      if (this.phase === 'goalkeeper') {
        this.goalkeeperPosition = this.selectedPosition;
        this.resolveShot();
        return;
      }
      this.confirmButton.disabled = false;
      document.querySelector('#penalty-feedback').textContent = 'Position gewählt. Bestätige, wenn du bereit bist.';
    }

    pickKeyboardPosition(event) {
      const keys = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] };
      if (!keys[event.key] || !this.phase) return;
      event.preventDefault();
      const current = this.selectedPosition || { x: 50, y: 50 };
      this.selectedPosition = { x: Math.max(0, Math.min(100, current.x + keys[event.key][0])), y: Math.max(0, Math.min(100, current.y + keys[event.key][1])) };
      this.showSelectedMarker();
      if (this.phase === 'goalkeeper') {
        this.goalkeeperPosition = this.selectedPosition;
        this.resolveShot();
        return;
      }
      this.confirmButton.disabled = false;
      document.querySelector('#penalty-feedback').textContent = 'Position per Tastatur gewählt. Mit Pfeiltasten verschieben oder bestätigen.';
    }

    showSelectedMarker() {
      this.goal.querySelectorAll('.penalty-marker').forEach((marker) => marker.remove());
      this.addMarker(this.selectedPosition, this.phase === 'shooter' ? 'shot' : 'keeper');
    }

    confirm() {
      if (!this.selectedPosition) return;
      if (this.phase === 'shooter') {
        this.shotPosition = this.selectedPosition;
        this.phase = 'goalkeeper';
        this.selectedPosition = null;
        this.clearGoal();
        document.querySelector('#penalty-feedback').textContent = 'Schuss gespeichert. Jetzt übernimmt der Torwart.';
        this.renderTurn();
        return;
      }
      this.goalkeeperPosition = this.selectedPosition;
      this.resolveShot();
    }

    resolveShot() {
      const rect = this.goal.getBoundingClientRect();
      const shotRadius = rect.width * 0.065;
      const keeperRadius = rect.width * 0.10;
      const horizontal = (this.shotPosition.x - this.goalkeeperPosition.x) / 100 * rect.width;
      const vertical = (this.shotPosition.y - this.goalkeeperPosition.y) / 100 * rect.height;
      const distance = Math.hypot(horizontal, vertical);
      const saved = distance <= shotRadius + keeperRadius;
      this.phase = 'resolved';
      if (!saved) this.scores[this.shooterIndex] += 1;
      this.clearGoal();
      this.addMarker(this.shotPosition, 'shot');
      this.addMarker(this.goalkeeperPosition, 'keeper');
      this.goal.classList.toggle('penalty-goal--saved', saved);
      this.goal.classList.toggle('penalty-goal--scored', !saved);
      this.confirmButton.hidden = true;
      this.renderScore();
      document.querySelector('#penalty-result-kicker').textContent = saved ? '🧤 GEHALTEN!' : '⚽ TOOOOR!';
      document.querySelector('#penalty-result-copy').textContent = saved ? `${this.players[this.goalkeeperIndex].name} erreicht den Ball – kein Tor.` : `${this.players[this.shooterIndex].name} trifft und holt den Punkt.`;
      document.querySelector('#penalty-result').hidden = false;
      document.querySelector('#penalty-turn').textContent = saved ? 'PARADE' : 'TOR';
      this.ui.highlightPlayers(['#penalty-player-one', '#penalty-player-two'], -1);
      document.querySelector('#penalty-continue').textContent = this.isFinished() ? 'Endergebnis zeigen →' : 'Nächster Schuss →';
      document.querySelector('#penalty-continue').focus();
    }

    isFinished() { return Math.max(...this.scores) >= 4 || this.shotNumber >= 9; }

    advance() {
      this.shotNumber += 1;
      if (!this.isFinished()) {
        this.renderScore();
        this.beginShot();
        return;
      }
      this.finish();
    }

    finish() {
      const difference = this.scores[0] - this.scores[1];
      document.querySelector('#penalty-result').hidden = true;
      document.querySelector('#penalty-final').hidden = false;
      if (difference === 0) {
        document.querySelector('#penalty-final-copy').textContent = `Unentschieden nach zehn Schüssen: ${this.players[0].name} und ${this.players[1].name} erzielen je ${this.scores[0]} Tore.`;
        document.querySelector('#penalty-next').textContent = 'Neues Duell →';
        this.finalResult = { tie: true };
      } else {
        const winnerIndex = difference > 0 ? 0 : 1;
        const winner = this.players[winnerIndex];
        const sips = this.scores[winnerIndex];
        document.querySelector('#penalty-final-copy').textContent = `${winner.name} gewinnt mit ${this.scores[winnerIndex]} : ${this.scores[1 - winnerIndex]} Toren und darf ${sips} Schluck${sips === 1 ? '' : 'e'} verteilen.`;
        document.querySelector('#penalty-next').textContent = 'Schlücke verteilen →';
        this.finalResult = { winner, sips };
      }
      document.querySelector('#penalty-turn').textContent = 'ABPFIFF';
      document.querySelector('#penalty-next').focus();
    }

    addMarker(position, type) {
      const marker = document.createElement('span');
      marker.className = `penalty-marker penalty-marker--${type}`;
      marker.style.left = `${position.x}%`;
      marker.style.top = `${position.y}%`;
      this.goal.append(marker);
    }
    clearGoal() { this.goal.classList.remove('penalty-goal--saved', 'penalty-goal--scored'); this.goal.querySelectorAll('.penalty-marker').forEach((marker) => marker.remove()); }
    complete() { this.onComplete(this.finalResult); }
    renderScore() { document.querySelector('#penalty-player-one').textContent = this.players[0].name; document.querySelector('#penalty-player-two').textContent = this.players[1].name; document.querySelector('#penalty-score-one').textContent = this.scores[0]; document.querySelector('#penalty-score-two').textContent = this.scores[1]; document.querySelector('#penalty-round').textContent = `SCHUSS ${Math.min(this.shotNumber + 1, 10)} VON 10`; }
  };
}(window.DUELS = window.DUELS || {}));
