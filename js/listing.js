/* Team bidding game with a reusable random category pool and visible referee counters. */
(function (namespace) {
  'use strict';

  const CATEGORIES = [
    'Hauptstädte', 'Länder', 'deutsche Städte', 'Inseln', 'Flüsse', 'Gebirge', 'Automarken', 'Motorradmarken',
    'Hunderassen', 'Katzenrassen', 'Fußballvereine', 'Fußballspieler', 'Tennisprofis', 'Olympische Sportarten',
    'Bands', 'deutsche Musiker', 'Sängerinnen', 'Rapper', 'Filme', 'Serien', 'Animationsfilme', 'Disney-Figuren',
    'Videospiele', 'Konsolen', 'Brettspiele', 'Kartenspiele', 'Superhelden', 'Bösewichte', 'Prominente', 'Schauspieler',
    'Schauspielerinnen', 'YouTuber', 'Streamer', 'Social-Media-Apps', 'Getränke', 'Biersorten', 'Cocktails', 'Spirituosen',
    'Eissorten', 'Pizzabeläge', 'Fast-Food-Ketten', 'Obstsorten', 'Gemüsesorten', 'Süßigkeiten', 'Schokoladenmarken',
    'Käsesorten', 'Gewürze', 'Restaurantketten', 'Kleidungsmarken', 'Schuhmarken', 'Luxusmarken', 'Parfümmarken',
    'Berufe', 'Schulfächer', 'Studiengänge', 'Sprachen', 'Tiere', 'Vogelarten', 'Meerestiere', 'Insekten', 'Bäume',
    'Blumen', 'Farben', 'Instrumente', 'Tanzstile', 'Festivals', 'Feiertage', 'Sternzeichen', 'Planeten', 'Chemische Elemente',
    'Erfindungen', 'Bücher', 'Märchenfiguren', 'Mythologische Figuren', 'Harry-Potter-Figuren', 'Star-Wars-Figuren',
    'Pokémon', 'Anime-Charaktere', 'TV-Shows', 'Reality-TV-Formate', 'Deutsche Bundesländer', 'Europäische Länder',
    'Hauptstädte Europas', 'Urlaubsziele', 'Flughäfen', 'Automodelle', 'Sportmarken', 'Smartphone-Marken', 'Haushaltsgeräte',
    'Möbelhäuser', 'Streamingdienste', 'Podcasts', 'Apps', 'Emoji-Namen', 'Redewendungen', 'Dinge im Kühlschrank'
  ];

  namespace.Listing = class Listing {
    constructor(ui) {
      this.ui = ui;
      this.content = document.querySelector('#listing-content');
      this.feedback = document.querySelector('#listing-feedback');
      this.result = document.querySelector('#listing-result');
      this.content.addEventListener('click', (event) => this.handleAction(event.target.closest('button[data-action]')));
      document.querySelector('#listing-next').addEventListener('click', () => this.complete());
    }

    start(captains, players, onComplete) {
      this.captains = captains;
      this.players = players;
      this.onComplete = onComplete;
      this.category = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
      this.partners = [];
      this.partnerIndex = 0;
      this.result.hidden = true;
      this.ui.showScreen('screen-listing');
      this.renderCategoryDecision();
    }

    handleAction(button) {
      if (!button) return;
      const { action, id } = button.dataset;
      if (action === 'reveal-category') this.chooseCategoryVisibility(true);
      if (action === 'hide-category') this.chooseCategoryVisibility(false);
      if (action === 'partner') this.choosePartner(id);
      if (action === 'start-bidding') this.startBidding();
      if (action === 'bid-plus') this.changeBid(1);
      if (action === 'bid-minus') this.changeBid(-1);
      if (action === 'bid') this.placeBid();
      if (action === 'pass') this.pass();
      if (action === 'performer') this.selectPerformer(id);
      if (action === 'count-plus') this.changeCount(1);
      if (action === 'count-minus') this.changeCount(-1);
      if (action === 'check') this.checkResult();
    }

    setStage(stage, copy) {
      document.querySelector('#listing-stage').textContent = stage;
      document.querySelector('#listing-copy').textContent = copy;
      this.feedback.textContent = '';
    }

    renderCategoryDecision() {
      const firstDuelist = this.captains[0];
      this.setStage('KATEGORIE AUSGELOST', `${firstDuelist.name} entscheidet: direkt verraten oder erst nach der Teambildung aufdecken?`);
      const panel = this.createPanel('Die Kategorie steht fest', `Ausgelost wurde: ${this.category}`);
      const actions = document.createElement('div');
      actions.className = 'listing-reveal-actions';
      actions.innerHTML = '<button class="button button--primary" type="button" data-action="reveal-category">Kategorie preisgeben</button><button class="button button--ghost" type="button" data-action="hide-category">Bis zur Teambildung geheim halten</button>';
      panel.append(actions);
      this.content.replaceChildren(panel);
    }

    chooseCategoryVisibility(visible) {
      this.categoryVisible = visible;
      this.renderPartnerPick();
    }

    renderPartnerPick() {
      const captain = this.captains[this.partnerIndex];
      const unavailable = new Set([...this.captains, ...this.partners].map((player) => player.id));
      const candidates = this.players.filter((player) => !unavailable.has(player.id));
      const categoryCopy = this.categoryVisible ? ` Kategorie: ${this.category}.` : ' Die Kategorie bleibt bis danach geheim.';
      this.setStage('TEAMS BILDEN', `${captain.name} wählt einen Teampartner.${categoryCopy}`);
      this.content.replaceChildren(this.createPanel(
        `${captain.name} wählt`,
        'Jedes Team besteht aus genau zwei Spielern.',
        candidates.map((player) => this.playerButton(player, 'partner', 'Als Partner wählen'))
      ));
    }

    choosePartner(id) {
      const player = this.players.find((entry) => entry.id === id);
      if (!player || this.partners.some((partner) => partner.id === id) || this.captains.some((captain) => captain.id === id)) return;
      this.partners.push(player);
      this.partnerIndex += 1;
      if (this.partnerIndex < this.captains.length) {
        this.renderPartnerPick();
        return;
      }
      this.teams = this.captains.map((captain, index) => [captain, this.partners[index]]);
      if (this.categoryVisible) this.startBidding();
      else this.renderHiddenCategoryReveal();
    }

    renderHiddenCategoryReveal() {
      this.setStage('KATEGORIE AUFDECKEN', 'Die Teams stehen – jetzt wird die geheime Kategorie aufgedeckt.');
      const panel = this.createPanel('Eure Kategorie', this.category);
      const button = document.createElement('button');
      button.className = 'button button--primary button--large';
      button.type = 'button';
      button.dataset.action = 'start-bidding';
      button.textContent = 'Bietrunde starten →';
      panel.append(button);
      this.content.replaceChildren(panel);
    }

    startBidding() {
      this.bidderIndex = 0;
      this.highBid = 0;
      this.highBidderIndex = null;
      this.renderBidding();
    }

    renderBidding() {
      const bidder = this.captains[this.bidderIndex];
      this.bidValue = Math.max(this.highBid + 1, this.bidValue || 1);
      this.setStage('BIETRUNDE', `${bidder.name} ist dran. Kategorie: ${this.category}`);
      const panel = this.createPanel(`${bidder.name} bietet`, `Höchstes Gebot: ${this.highBid || 'noch keines'} Begriff${this.highBid === 1 ? '' : 'e'}.`);
      const counter = document.createElement('div');
      counter.className = 'listing-counter glass-panel';
      counter.innerHTML = '<button class="button button--ghost" type="button" data-action="bid-minus" aria-label="Gebot senken">−</button><output aria-live="polite"></output><button class="button button--primary" type="button" data-action="bid-plus" aria-label="Gebot erhöhen">+1</button>';
      counter.querySelector('output').textContent = this.bidValue;
      panel.append(counter);
      const actions = document.createElement('div');
      actions.className = 'listing-reveal-actions';
      actions.innerHTML = `<button class="button button--primary" type="button" data-action="bid">${this.bidValue} bieten</button><button class="button button--ghost" type="button" data-action="pass" ${this.highBid ? '' : 'disabled'}>Passen</button>`;
      panel.append(actions);
      this.content.replaceChildren(panel);
    }

    changeBid(change) {
      this.bidValue = Math.max(this.highBid + 1, this.bidValue + change);
      this.renderBidding();
    }

    placeBid() {
      if (this.bidValue <= this.highBid) return;
      this.highBid = this.bidValue;
      this.highBidderIndex = this.bidderIndex;
      this.bidderIndex = this.bidderIndex === 0 ? 1 : 0;
      this.bidValue = this.highBid + 1;
      this.renderBidding();
    }

    pass() {
      if (this.highBidderIndex === null) return;
      this.performingTeam = this.teams[this.highBidderIndex];
      this.opposingTeam = this.teams[this.highBidderIndex === 0 ? 1 : 0];
      this.renderPerformerPick();
    }

    renderPerformerPick() {
      const captain = this.captains[this.highBidderIndex];
      this.setStage('HÖCHSTES GEBOT', `${captain.name}s Team muss ${this.highBid} Begriffe aus „${this.category}“ aufzählen.`);
      this.content.replaceChildren(this.createPanel(
        'Wer zählt auf?',
        `${captain.name}, wähle den Spieler, der die Begriffe selbst aufzählt.`,
        this.performingTeam.map((player) => this.playerButton(player, 'performer', 'Dieser Spieler zählt auf'))
      ));
    }

    selectPerformer(id) {
      this.performer = this.performingTeam.find((player) => player.id === id);
      if (!this.performer) return;
      this.count = 0;
      this.renderCounter();
    }

    renderCounter() {
      this.setStage('AUFZÄHLEN', `${this.performer.name} zählt Begriffe aus „${this.category}“ auf.`);
      const panel = this.createPanel(`${this.highBid} Begriffe schaffen`, `${this.performer.name} ist ausgewählt und zählt selbst auf. +1 nur für passende, genannte Begriffe.`);
      const counter = document.createElement('div');
      counter.className = 'listing-counter glass-panel';
      counter.innerHTML = '<button class="button button--ghost" type="button" data-action="count-minus" aria-label="Einen Begriff abziehen">−</button><output aria-live="polite">0</output><button class="button button--primary" type="button" data-action="count-plus" aria-label="Einen Begriff zählen">+1</button>';
      panel.append(counter);
      const check = document.createElement('button');
      check.className = 'button button--primary button--large';
      check.type = 'button';
      check.dataset.action = 'check';
      check.textContent = 'Ergebnis prüfen →';
      panel.append(check);
      this.content.replaceChildren(panel);
    }

    changeCount(change) {
      this.count = Math.max(0, this.count + change);
      const output = this.content.querySelector('output');
      if (output) output.textContent = this.count;
    }

    checkResult() {
      const won = this.count >= this.highBid;
      const teamNames = this.performingTeam.map((player) => player.name).join(' & ');
      if (won) {
        this.finalResult = { winner: this.performingTeam[0], distributors: this.performingTeam, eligibleRecipients: this.opposingTeam, sips: this.highBid };
        this.showResult('GESCHAFFT!', `${teamNames} hat ${this.highBid} Begriffe geschafft. Das Team darf ${this.highBid} Schlücke ausschließlich an ${this.opposingTeam.map((player) => player.name).join(' & ')} verteilen.`, 'Schlücke verteilen →');
        return;
      }
      const firstAmount = Math.ceil(this.highBid / 2);
      const secondAmount = Math.floor(this.highBid / 2);
      this.finalResult = { penalties: [{ id: this.performingTeam[0].id, amount: firstAmount }, { id: this.performingTeam[1].id, amount: secondAmount }] };
      this.showResult('NICHT GESCHAFFT', `${teamNames} hat nur ${this.count} von ${this.highBid} Begriffen geschafft. ${this.performingTeam[0].name} trinkt ${firstAmount}, ${this.performingTeam[1].name} trinkt ${secondAmount} Schluck${secondAmount === 1 ? '' : 'e'}.`, 'Nächstes Duell →');
    }

    showResult(kicker, copy, buttonText) {
      this.content.replaceChildren();
      this.feedback.textContent = '';
      document.querySelector('#listing-result-kicker').textContent = kicker;
      document.querySelector('#listing-result-copy').textContent = copy;
      const button = document.querySelector('#listing-next');
      button.textContent = buttonText;
      this.result.hidden = false;
      button.focus();
    }

    complete() { if (this.finalResult) this.onComplete(this.finalResult); }

    createPanel(title, copy, children = []) {
      const panel = document.createElement('section');
      panel.className = 'listing-panel glass-panel';
      const heading = document.createElement('h3');
      heading.textContent = title;
      const text = document.createElement('p');
      text.textContent = copy;
      const list = document.createElement('div');
      list.className = 'recipient-list listing-choice-list';
      list.append(...children);
      panel.append(heading, text);
      if (children.length) panel.append(list);
      return panel;
    }

    playerButton(player, action, label) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'recipient-card glass-panel listing-player-button';
      button.dataset.action = action;
      button.dataset.id = player.id;
      button.style.setProperty('--player-color', player.color);
      button.innerHTML = '<span class="recipient-card__dot" aria-hidden="true"></span><strong></strong><small></small>';
      button.querySelector('strong').textContent = player.name;
      button.querySelector('small').textContent = label;
      return button;
    }
  };
}(window.DUELS = window.DUELS || {}));
