/* Session-only drink accounting and the post-duel distribution interface. */
(function (namespace) {
  'use strict';
  const SHOT_VALUE = 10;

  namespace.Drinks = class Drinks {
    constructor(ui) {
      this.ui = ui;
      this.stats = new Map();
      this.recipients = document.querySelector('#recipient-list');
      this.recipients.addEventListener('click', (event) => this.change(event.target.closest('button[data-player-id]'), event.target.closest('button[data-player-id]')?.dataset.direction));
      document.querySelector('#all-drink-button').addEventListener('click', () => this.allDrink());
      document.querySelector('#next-duel-button').addEventListener('click', () => this.nextDuel());
      document.querySelector('#end-game-button').addEventListener('click', () => this.endGame());
      document.querySelector('#back-to-lobby-button').addEventListener('click', () => this.ui.showScreen('screen-lobby'));
    }

    reset() { this.stats.clear(); }
    registerPlayers(players) { players.forEach((player) => { if (!this.stats.has(player.id)) this.stats.set(player.id, { name: player.name, given: 0, received: 0 }); }); }
    recordPenalties(penalties, players) { this.registerPlayers(players); penalties.forEach((penalty) => { const record = this.stats.get(penalty.id); if (record) record.received += penalty.amount; }); }

    open({ winner, distributors = [winner], sips, players, onNext, allowDistributorsAsRecipients = false, distributionCredits = null, eligibleRecipients = null }) {
      this.registerPlayers(players);
      this.winner = winner;
      this.distributors = distributors;
      this.total = sips;
      this.remaining = sips;
      this.onNext = onNext;
      this.allPlayers = players;
      this.eligibleRecipients = eligibleRecipients || players;
      this.allMode = false;
      this.allowDistributorsAsRecipients = allowDistributorsAsRecipients;
      this.distributionCredits = distributionCredits;
      this.allocation = new Map(this.manualRecipients().map((player) => [player.id, 0]));
      this.shots = new Map(this.manualRecipients().map((player) => [player.id, 0]));
      const names = distributors.map((player) => player.name).join(' & ');
      document.querySelector('#distribution-winner').textContent = names;
      document.querySelector('#distribution-copy').textContent = `${names} dürfen ${sips} Schlücke an die Mitspieler verteilen.`;
      this.ui.showScreen('screen-distribution');
      this.render();
    }

    manualRecipients() { return this.allowDistributorsAsRecipients ? this.eligibleRecipients : this.eligibleRecipients.filter((player) => !this.distributors.some((distributor) => distributor.id === player.id)); }
    allDrinkRecipients() { return this.eligibleRecipients.filter((player) => !this.distributors.some((distributor) => distributor.id === player.id)); }

    change(button, direction) {
      if (!button || !direction || this.allMode) return;
      const id = button.dataset.playerId;
      const value = this.allocation.get(id) || 0;
      const shots = this.shots.get(id) || 0;
      if (direction === 'plus' && this.remaining > 0) { this.allocation.set(id, value + 1); this.remaining -= 1; }
      if (direction === 'minus' && value > 0) {
        this.allocation.set(id, value - 1);
        this.remaining += 1;
        if (value - 1 < shots * SHOT_VALUE) this.shots.set(id, shots - 1);
      }
      if (direction === 'shot-plus' && this.remaining >= SHOT_VALUE) { this.allocation.set(id, value + SHOT_VALUE); this.shots.set(id, shots + 1); this.remaining -= SHOT_VALUE; }
      if (direction === 'shot-minus' && shots > 0) { this.allocation.set(id, value - SHOT_VALUE); this.shots.set(id, shots - 1); this.remaining += SHOT_VALUE; }
      this.render();
    }

    render() {
      const allRecipients = this.allDrinkRecipients();
      document.querySelector('#sip-remaining').textContent = this.remaining;
      document.querySelector('#distribution-feedback').textContent = this.remaining ? `Noch ${this.remaining} Schluck${this.remaining === 1 ? '' : 'e'} vergeben.` : 'Alles verteilt – weiter zum nächsten Duell oder Spiel beenden.';
      document.querySelector('#next-duel-button').disabled = this.remaining !== 0;
      document.querySelector('#end-game-button').disabled = this.remaining !== 0;
      document.querySelector('#all-drink-button').disabled = this.remaining < allRecipients.length || this.allMode || !allRecipients.length;
      document.querySelector('#all-drink-button').textContent = 'Alle außer Verteilern trinken';
      const recipients = this.allMode ? allRecipients : this.manualRecipients();
      this.recipients.replaceChildren(...recipients.map((player) => this.card(player)));
    }

    allDrink() {
      const recipients = this.allDrinkRecipients();
      if (this.remaining < recipients.length || this.allMode || !recipients.length) return;
      const perPerson = Math.ceil(this.remaining / recipients.length);
      const actualTotal = perPerson * recipients.length;
      this.allMode = true;
      this.total += actualTotal - this.remaining;
      this.remaining = 0;
      this.allocation = new Map(recipients.map((player) => [player.id, perPerson]));
      this.shots = new Map(recipients.map((player) => [player.id, 0]));
      document.querySelector('#distribution-copy').textContent = `Alle außer den Verteilern trinken ${perPerson} Schluck${perPerson === 1 ? '' : 'e'} – insgesamt ${actualTotal}.`;
      this.render();
    }

    card(player) {
      const count = this.allocation.get(player.id) || 0;
      const shots = this.shots.get(player.id) || 0;
      const item = document.createElement('article');
      item.className = 'recipient-card recipient-card--distribution glass-panel';
      item.innerHTML = '<span class="recipient-card__dot" aria-hidden="true"></span><strong></strong><div class="recipient-card__controls"><div class="sip-counter"><button type="button" data-player-id="" data-direction="minus" aria-label="Einen Schluck abziehen">−</button><output></output><button type="button" data-player-id="" data-direction="plus" aria-label="Einen Schluck geben">+</button></div><small class="shot-label"></small><div class="shot-counter"><button type="button" data-player-id="" data-direction="shot-minus" aria-label="Einen Shot zurücknehmen">− Shot</button><button type="button" data-player-id="" data-direction="shot-plus" aria-label="Einen Shot aus zehn Schlücken geben">+ Shot (10)</button></div></div>';
      item.style.setProperty('--player-color', player.color);
      item.querySelector('strong').textContent = player.name;
      item.querySelectorAll('[data-player-id]').forEach((button) => { button.dataset.playerId = player.id; });
      const output = item.querySelector('output');
      output.textContent = count;
      output.setAttribute('aria-label', `${count} Schlücke${shots ? `, davon ${shots} Shot${shots === 1 ? '' : 's'}` : ''}`);
      if (shots) output.title = `${shots} Shot${shots === 1 ? '' : 's'} à ${SHOT_VALUE} Schlücke`;
      item.querySelector('.shot-label').textContent = shots ? `${shots} Shot${shots === 1 ? '' : 's'} = ${shots * SHOT_VALUE} Schlücke` : '';
      item.querySelector('[data-direction="minus"]').disabled = this.allMode || count === 0;
      item.querySelector('[data-direction="plus"]').disabled = this.allMode || this.remaining === 0;
      item.querySelector('[data-direction="shot-minus"]').disabled = this.allMode || shots === 0;
      item.querySelector('[data-direction="shot-plus"]').disabled = this.allMode || this.remaining < SHOT_VALUE;
      return item;
    }

    commit() {
      if (this.distributionCredits) this.distributionCredits.forEach((credit) => { this.stats.get(credit.player.id).given += credit.shots; });
      else {
        const base = Math.floor(this.total / this.distributors.length);
        let remainder = this.total % this.distributors.length;
        this.distributors.forEach((player) => { this.stats.get(player.id).given += base + (remainder-- > 0 ? 1 : 0); });
      }
      this.allocation.forEach((amount, id) => { this.stats.get(id).received += amount; });
    }
    nextDuel() { if (this.remaining !== 0) return; this.commit(); this.onNext(); }
    endGame() { if (this.remaining === 0) this.commit(); this.renderStats(); this.ui.showScreen('screen-stats'); }
    renderStats() { const list = document.querySelector('#stats-list'); const max = Math.max(1, ...[...this.stats.values()].flatMap((record) => [record.given, record.received])); list.replaceChildren(...this.allPlayers.map((player) => { const record = this.stats.get(player.id) || { given: 0, received: 0 }; const row = document.createElement('div'); row.className = 'stats-row'; row.setAttribute('role', 'row'); row.innerHTML = `<strong role="cell"></strong><span role="cell">${record.given}</span><span role="cell">${record.received}</span><div class="stats-bars" aria-label="Balkendiagramm"><i style="--bar:${record.given / max * 100}%"></i><b style="--bar:${record.received / max * 100}%"></b></div>`; row.querySelector('strong').textContent = player.name; return row; })); }
  };
}(window.DUELS = window.DUELS || {}));
