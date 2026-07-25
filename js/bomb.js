/* Pass-the-device protection game with a post-choice bunker outcome. */
(function (namespace) {
  'use strict';

  namespace.Bomb = class Bomb {
    constructor(ui) {
      this.ui = ui;
      this.options = document.querySelector('#bomb-options');
      this.options.addEventListener('click', (event) => this.choose(event.target.closest('button[data-id]')?.dataset.id));
      document.querySelector('#bomb-continue').addEventListener('click', () => this.onComplete({ penalties: this.penalties }));
    }

    start(players, onComplete) {
      this.players = players;
      this.onComplete = onComplete;
      this.index = 0;
      this.choices = new Map();
      this.penalties = [];
      this.ui.showScreen('screen-bomb');
      this.next();
    }

    next() {
      const player = this.players[this.index];
      document.querySelector('#bomb-turn').textContent = `${player.name} ist dran – Gerät weitergeben.`;
      document.querySelector('#bomb-copy').textContent = 'Wähle genau einen Schutzpartner. Nur gegenseitige Wahl bildet ein Paar.';
      document.querySelector('#bomb-feedback').textContent = 'Wähle genau einen Schutzpartner.';
      document.querySelector('#bomb-results').hidden = true;
      document.querySelector('#bomb-continue').hidden = true;
      this.options.replaceChildren(...this.players.filter((candidate) => candidate.id !== player.id).map((candidate) => this.button(candidate)));
    }

    button(player) {
      const button = document.createElement('button');
      button.className = 'recipient-card glass-panel';
      button.dataset.id = player.id;
      button.type = 'button';
      button.innerHTML = '<span class="recipient-card__dot"></span><strong></strong>';
      button.style.setProperty('--player-color', player.color);
      button.querySelector('strong').textContent = player.name;
      return button;
    }

    choose(id) {
      if (!id || this.index >= this.players.length) return;
      this.choices.set(this.players[this.index].id, id);
      this.index += 1;
      if (this.index < this.players.length) {
        this.next();
        return;
      }
      this.resolve();
    }

    mutualPairs() {
      const pairs = [];
      const seen = new Set();
      this.players.forEach((player) => {
        const partnerId = this.choices.get(player.id);
        if (!partnerId || seen.has(player.id) || seen.has(partnerId)) return;
        if (this.choices.get(partnerId) === player.id) {
          const partner = this.players.find((candidate) => candidate.id === partnerId);
          if (partner) {
            pairs.push([player, partner]);
            seen.add(player.id);
            seen.add(partner.id);
          }
        }
      });
      return pairs;
    }

    async resolve() {
      const pairs = this.mutualPairs();
      const pairedPlayers = new Set(pairs.flat());
      this.options.replaceChildren();
      document.querySelector('#bomb-results').hidden = true;
      document.querySelector('#bomb-continue').hidden = true;
      document.querySelector('#bomb-turn').textContent = 'ANALYSIERE BOMBE …';
      document.querySelector('#bomb-copy').textContent = 'Bunkertüren, Zünder und Schutzpaare werden überprüft.';
      document.querySelector('#bomb-feedback').textContent = 'Die Spannung steigt …';
      await namespace.Animation.wait(1100);
      document.querySelector('#bomb-turn').textContent = 'PRÜFE NOTFALLTÜREN …';
      document.querySelector('#bomb-feedback').textContent = 'Entscheidung wird berechnet …';
      await namespace.Animation.wait(950);

      // A single random draw produces an exact 75% / 25% split for the two outcomes.
      const bombIsLive = Math.random() < 0.75;
      const hit = bombIsLive
        ? this.players.filter((player) => !pairedPlayers.has(player))
        : this.players;
      this.penalties = hit.map((player) => ({ id: player.id, amount: 7 }));
      this.renderResults({ bombIsLive, pairs, pairedPlayers, hit });
    }

    renderResults({ bombIsLive, pairs, pairedPlayers, hit }) {
      const results = document.querySelector('#bomb-results');
      const pairNames = pairs.map(([first, second]) => `${first.name} & ${second.name}`).join(' · ');
      results.hidden = false;
      results.replaceChildren(...this.players.map((player) => {
        const inPair = pairedPlayers.has(player);
        const safe = bombIsLive && inPair;
        const card = document.createElement('article');
        card.className = `bomb-result ${safe ? 'bomb-result--safe' : 'bomb-result--hit'} glass-panel`;
        const label = safe ? 'SICHER · BUNKER VERLASSEN' : inPair && !bombIsLive ? 'BUNKERFEST · 7 SCHLÜCKE' : 'GETROFFEN · 7 SCHLÜCKE';
        card.innerHTML = `<strong></strong><span>${label}</span>`;
        card.querySelector('strong').textContent = player.name;
        return card;
      }));

      if (bombIsLive) {
        document.querySelector('#bomb-turn').textContent = '💣 DIE BOMBE WAR SCHARF!';
        document.querySelector('#bomb-copy').textContent = '💥 Bombenentschärfung erfolgreich! Die Paare haben überlebt und entkommen.';
        document.querySelector('#bomb-feedback').textContent = pairs.length ? `Sicher aus dem Bunker: ${pairNames}. Nicht geschützte Spieler trinken 7 Schlücke.` : 'Keine gegenseitigen Paare – alle Spieler wurden getroffen.';
      } else {
        document.querySelector('#bomb-turn').textContent = '☢️ BUNKER-FEHLFUNKTION!';
        document.querySelector('#bomb-copy').textContent = 'Die Bombe war unscharf und die Notfalltüren haben versagt.';
        document.querySelector('#bomb-feedback').textContent = pairs.length ? `Im Bunker zurückgeblieben: ${pairNames}. Alle getroffenen Spieler trinken 7 Schlücke.` : 'Keine Paare im Bunker – alle Spieler wurden getroffen.';
      }
      document.querySelector('#bomb-continue').hidden = false;
    }
  };
}(window.DUELS = window.DUELS || {}));
