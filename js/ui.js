/* Centralized DOM rendering and screen transitions. */
(function (namespace) {
  'use strict';
  namespace.UI = class UI {
    constructor() { this.screens = [...document.querySelectorAll('.screen')]; this.playerList = document.querySelector('#player-list'); this.emptyState = document.querySelector('#empty-state'); this.counter = document.querySelector('#player-counter'); this.startButton = document.querySelector('#begin-game-button'); this.startHint = document.querySelector('#start-hint'); this.feedback = document.querySelector('#player-form-feedback'); this.live = document.querySelector('#live-region'); }
    showScreen(id) { this.screens.forEach((screen) => { const active = screen.id === id; screen.hidden = !active; screen.classList.toggle('screen--active', active); }); document.querySelector('#main-content').focus({ preventScroll: true }); }
    renderPlayers(players) { this.playerList.replaceChildren(); this.emptyState.hidden = players.length > 0; players.forEach((player) => this.playerList.append(this.createPlayerCard(player))); this.counter.textContent = `${players.length} / 20`; const ready = players.length >= 2; this.startButton.disabled = !ready; this.startHint.textContent = ready ? 'Die Arena ist bereit.' : `Noch ${2 - players.length} Spieler ${players.length === 1 ? 'fehlt' : 'fehlen'}.`; }
    createPlayerCard(player) { const item = document.createElement('li'); item.className = 'player-card'; item.style.setProperty('--player-color', player.color); item.innerHTML = `<span class="player-card__dot" aria-hidden="true"></span><span class="player-card__name"></span><span class="card-actions"><button type="button" data-action="rename" data-id="${player.id}" aria-label="${this.escape(player.name)} umbenennen">✎</button><button type="button" data-action="delete" data-id="${player.id}" aria-label="${this.escape(player.name)} löschen">×</button></span>`; item.querySelector('.player-card__name').textContent = player.name; return item; }
    setFeedback(message) { this.feedback.textContent = message; }
    announce(message) { this.live.textContent = ''; setTimeout(() => { this.live.textContent = message; }, 30); }
    setWheel(name, spinning, winner) { const card = document.querySelector('.screen:not([hidden]) .wheel-card'); if (!card) return; card.classList.toggle('wheel-card--spinning', spinning); card.classList.toggle('wheel-card--winner', winner); const nameElement = card.querySelector('.wheel-name'); nameElement.textContent = name; }
    highlightPlayers(selectors, activeIndex) { selectors.forEach((selector, index) => { const element = document.querySelector(selector); if (element) element.classList.toggle('player-is-active', index === activeIndex); }); }
    escape(value) { const node = document.createElement('span'); node.textContent = value; return node.innerHTML; }
  };

  /* Applies the same active-name treatment to every game screen without duplicating markup in each game. */
  namespace.ActivePlayerHighlighter = class ActivePlayerHighlighter {
    constructor(getPlayers) {
      this.getPlayers = getPlayers;
      this.scheduled = false;
      this.observer = new MutationObserver(() => this.schedule());
      this.observer.observe(document.body, { childList: true, characterData: true, subtree: true });
      this.schedule();
    }

    schedule() {
      if (this.scheduled) return;
      this.scheduled = true;
      requestAnimationFrame(() => { this.scheduled = false; this.refresh(); });
    }

    refresh() {
      const players = this.getPlayers().filter((player) => player.name).sort((first, second) => second.name.length - first.name.length);
      if (!players.length) return;
      document.querySelectorAll('p, strong, span, h2, h3').forEach((element) => this.highlight(element, players));
    }

    highlight(element, players) {
      if (element.closest('button, input, textarea, select') || element.classList.contains('active-turn-name')) return;
      const source = element.textContent.trim();
      if (!source || element.dataset.activePlayerSource === source) return;
      const player = players.find((entry) => source.includes(entry.name));
      const isTurnCopy = /\b(ist dran|setzt|würfelt|wählt|schätzt|zählt|nennt|becher hoch|gerät|bereit)\b/i.test(source);
      if (!player || !isTurnCopy) return;
      const nameIndex = source.indexOf(player.name);
      const before = source.slice(0, nameIndex);
      const after = source.slice(nameIndex + player.name.length);
      const name = document.createElement('span');
      name.className = 'active-turn-name';
      name.textContent = player.name;
      element.replaceChildren(document.createTextNode(before), name, document.createTextNode(after));
      element.dataset.activePlayerSource = source;
    }
  };
}(window.DUELS = window.DUELS || {}));
