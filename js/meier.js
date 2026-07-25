/* Two-turn Meier duel: roll, show or hide the dice, then resolve everything in one fair summary. */
(function (namespace) {
  'use strict';
  const PIP_POSITIONS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

  namespace.Meier = class Meier {
    constructor(ui) {
      this.ui = ui;
      this.rollButton = document.querySelector('#meier-roll-button');
      this.showButton = document.querySelector('#meier-truth-button');
      this.hideButton = document.querySelector('#meier-bluff-button');
      this.exposeButton = document.querySelector('#meier-expose-button');
      this.passButton = document.querySelector('#meier-pass-button');
      this.rollButton.textContent = 'Würfeln';
      this.showButton.textContent = 'Würfel zeigen';
      this.hideButton.textContent = 'Würfel verdecken';
      this.exposeButton.textContent = 'Becher hoch';
      this.passButton.textContent = 'Würfeln';
      this.passButton.className = 'button button--primary button--large';
      this.rollButton.addEventListener('click', () => this.roll());
      this.showButton.addEventListener('click', () => this.showDice());
      this.hideButton.addEventListener('click', () => this.hideDice());
      this.exposeButton.addEventListener('click', () => this.expose());
      this.passButton.addEventListener('click', () => this.believeAndContinue());
      document.querySelector('#meier-continue').addEventListener('click', () => this.complete());
    }

    start(players, onComplete) {
      this.players = players; this.onComplete = onComplete; this.round = 1; this.roller = 0;
      this.penalties = []; this.history = []; this.rolling = false;
      this.ui.showScreen('screen-meier'); this.setupTurn();
    }

    setupTurn() {
      this.dice = []; this.choice = null;
      this.toggle('meier-roll-actions', false); this.toggle('meier-claim-actions', true); this.toggle('meier-challenge-actions', true); this.toggle('meier-continue', true);
      this.rollButton.disabled = false;
      document.querySelector('#meier-round').textContent = `ZUG ${this.round} VON 2`;
      this.setTurn(this.players[this.roller], 'ist dran.');
      const dice = document.querySelector('#meier-dice'); dice.classList.remove('meier-dice--hidden'); dice.replaceChildren();
      document.querySelector('#meier-history')?.remove();
      document.querySelector('#meier-feedback').textContent = 'Würfle die zwei Würfel.';
    }

    async roll() {
      if (this.rolling) return;
      this.rolling = true; this.rollButton.disabled = true;
      document.querySelector('#meier-feedback').textContent = 'Die Würfel rollen …';
      for (let frame = 0; frame < 9; frame += 1) { this.renderDice([this.randomDie(), this.randomDie()], true); await namespace.Animation.wait(75 + frame * 8); }
      this.dice = [this.randomDie(), this.randomDie()].sort((first, second) => second - first);
      this.renderDice(this.dice, false); this.rolling = false;
      this.toggle('meier-roll-actions', true);
      if (this.isMeier()) { this.players.forEach((player) => this.penalties.push({ id: player.id, amount: 1 })); this.record('MEIER – automatisch aufgedeckt', 'Alle trinken 1 Schluck'); document.querySelector('#meier-feedback').textContent = 'MEIER! Automatisch aufgedeckt – alle trinken einen Schluck.'; this.endTurn(); return; }
      this.toggle('meier-claim-actions', false);
      document.querySelector('#meier-feedback').textContent = 'Zeigst du die Würfel oder verdeckst du sie?';
    }

    showDice() {
      this.record('Würfel gezeigt', 'Kein Bluff – niemand trinkt');
      document.querySelector('#meier-feedback').textContent = 'Würfel gezeigt. Dieser Zug ist sicher.';
      this.endTurn();
    }

    hideDice() {
      this.choice = 'hidden';
      document.querySelector('#meier-dice').classList.add('meier-dice--hidden');
      this.toggle('meier-claim-actions', true); this.toggle('meier-challenge-actions', false);
      this.setTurn(this.players[1 - this.roller], 'Becher hoch oder würfeln?');
      document.querySelector('#meier-feedback').textContent = 'Der Wurf wurde verdeckt – vielleicht wurde gelogen.';
    }

    expose() {
      document.querySelector('#meier-dice').classList.remove('meier-dice--hidden');
      const loser = this.players[this.roller];
      this.penalties.push({ id: loser.id, amount: 3 });
      this.record('Verdeckt → Becher hoch', `${loser.name} wurde erwischt und trinkt 3 Schlücke`);
      document.querySelector('#meier-feedback').textContent = `${loser.name} wurde erwischt und trinkt 3 Schlücke.`;
      this.endTurn();
    }

    believeAndContinue() {
      this.record('Verdeckt → geglaubt', 'Bluff nicht aufgedeckt – niemand trinkt');
      document.querySelector('#meier-feedback').textContent = 'Dem verdeckten Wurf wurde geglaubt.';
      this.endTurn();
    }

    endTurn() {
      this.toggle('meier-challenge-actions', true); this.toggle('meier-claim-actions', true); this.toggle('meier-roll-actions', true);
      if (this.round < 2) { this.round += 1; this.roller = 1 - this.roller; setTimeout(() => this.setupTurn(), 950); return; }
      this.showSummary();
    }

    record(action, result) { this.history.push({ player: this.players[this.roller], dice: [...this.dice], action, result }); }
    randomDie() { return 1 + Math.floor(Math.random() * 6); }
    isMeier() { return this.dice.includes(1) && this.dice.includes(2); }
    renderDice(values, rolling) { document.querySelector('#meier-dice').replaceChildren(...values.map((value, index) => this.die(value, rolling, index))); }

    die(value, rolling, index) {
      const die = document.createElement('span'); die.className = `meier-die${rolling ? ' meier-die--rolling' : ''}`;
      die.style.setProperty('--die-delay', `${index * 55}ms`); die.setAttribute('role', 'img'); die.setAttribute('aria-label', `Würfel zeigt ${value}`);
      const activePips = new Set(PIP_POSITIONS[value]);
      for (let position = 0; position < 9; position += 1) { const pip = document.createElement('i'); if (activePips.has(position)) pip.className = 'meier-die__pip--active'; die.append(pip); }
      return die;
    }

    showSummary() {
      document.querySelector('#meier-round').textContent = 'AUSWERTUNG';
      document.querySelector('#meier-turn').textContent = 'Die zwei Züge im Überblick.';
      const totals = new Map(this.players.map((player) => [player.id, 0]));
      this.penalties.forEach((penalty) => totals.set(penalty.id, totals.get(penalty.id) + penalty.amount));
      const history = document.createElement('section'); history.id = 'meier-history'; history.className = 'meier-history glass-panel';
      const rows = this.history.map((entry, index) => `<li><strong>Zug ${index + 1}: ${entry.player.name}</strong><span>🎲 ${entry.dice.join(' · ')} · ${entry.action}</span><small>${entry.result}</small></li>`).join('');
      const summary = this.players.map((player) => { const amount = totals.get(player.id); return `<article class="meier-summary-card ${amount ? 'meier-summary-card--drink' : 'meier-summary-card--safe'}"><strong>${player.name}</strong><span>${amount ? `${amount} Schluck${amount === 1 ? '' : 'e'} trinken` : 'Trinkt nicht'}</span></article>`; }).join('');
      history.innerHTML = `<p class="eyebrow">WÜRFEL-HISTORIE</p><ol>${rows}</ol><div class="meier-summary">${summary}</div>`;
      document.querySelector('#meier-dice').insertAdjacentElement('afterend', history);
      document.querySelector('#meier-feedback').textContent = 'Finale Trinkentscheidung:';
      this.toggle('meier-continue', false);
      document.querySelector('#meier-continue').innerHTML = 'Nächstes Duell <span aria-hidden="true">→</span>';
    }

    complete() { this.onComplete({ penalties: this.aggregatePenalties() }); }
    aggregatePenalties() { return [...this.penalties.reduce((map, penalty) => map.set(penalty.id, (map.get(penalty.id) || 0) + penalty.amount), new Map()).entries()].map(([id, amount]) => ({ id, amount })); }
    setTurn(player, text) { const turn = document.querySelector('#meier-turn'); const name = document.createElement('strong'); name.className = 'active-turn-name'; name.textContent = player.name; turn.replaceChildren(name, document.createTextNode(` ${text}`)); }
    toggle(id, hidden) { document.querySelector(`#${id}`).hidden = hidden; }
  };
}(window.DUELS = window.DUELS || {}));
