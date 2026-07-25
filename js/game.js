/* Game-round orchestration and registry of playable mini games. */
(function (namespace) {
  'use strict';

  const GAMES = [
    { id: 'higher-lower', name: 'Higher Lower', playable: true },
    { id: 'quiz', name: 'Quiz', playable: true },
    { id: 'association', name: 'Assoziation', playable: true, requiresPlayers: 4 },
    { id: 'flags', name: 'Spaß mit Flaggen', playable: true },
    { id: 'music', name: 'Musik', playable: false },
    { id: 'forehead', name: 'Stirnraten', playable: true },
    { id: 'meier', name: 'Meiern', playable: true },
    { id: 'bomb', name: 'Bomb', playable: true },
    { id: 'invisible-timer', name: 'Unsichtbarer Timer', playable: true },
    { id: 'imposter', name: 'Imposter', playable: true, requiresPlayers: 4 },
    { id: 'horse-race', name: 'Pferderennen', playable: true },
    { id: 'half-full', name: 'Halbleer / Halbvoll', playable: true },
    { id: 'last-price', name: 'Was letzte Preis?!', playable: true },
    { id: 'penalty', name: '11 Meter Schießen', playable: true },
    { id: 'reaction', name: 'Reakte!', playable: true },
    { id: 'listing', name: 'Aufzählen', playable: true, requiresPlayers: 4 }
  ];

  namespace.Game = class Game {
    constructor(ui, wheel, settings) {
      this.ui = ui;
      this.wheel = wheel;
      this.settings = settings;
      this.lastDuelKey = '';
      this.currentPlayers = [];
      this.runId = 0;
      this.higherLower = new namespace.HigherLower(ui);
      this.quiz = new namespace.Quiz(ui);
      this.association = new namespace.Association(ui);
      this.flags = new namespace.Flags(ui);
      this.music = new namespace.Music(ui);
      this.forehead = new namespace.Forehead(ui);
      this.meier = new namespace.Meier(ui);
      this.bomb = new namespace.Bomb(ui);
      this.invisibleTimer = new namespace.InvisibleTimer(ui);
      this.imposter = new namespace.Imposter(ui);
      this.horseRace = new namespace.HorseRace(ui);
      this.halfFull = new namespace.HalfFull(ui);
      this.lastPrice = new namespace.LastPrice(ui);
      this.penalty = new namespace.Penalty(ui);
      this.reaction = new namespace.Reaction(ui);
      this.listing = new namespace.Listing(ui);
      this.drinks = new namespace.Drinks(ui);
    }

    startSession(players) {
      this.lastDuelKey = '';
      this.drinks.reset();
      this.start(players);
    }

    startSpecific(players, gameId) {
      const game = GAMES.find((entry) => entry.id === gameId && entry.playable);
      if (!game || players.length < 2 || game.requiresPlayers && players.length < game.requiresPlayers || game.id === 'music' && !this.settings.getTracks().length) return false;
      this.forcedGameId = gameId;
      this.startSession(players);
      return true;
    }

    async start(players) {
      if (players.length < 2) return;
      const run = ++this.runId;
      const forcedGameId = this.forcedGameId;
      this.forcedGameId = null;
      this.currentPlayers = players;
      this.ui.showScreen('screen-draw');
      const first = await this.wheel.select(players);
      if (run !== this.runId) return;
      await namespace.Animation.wait(500);
      const opponents = players.filter((player) => player.id !== first.id && (players.length === 2 || [first.id, player.id].sort().join(':') !== this.lastDuelKey));
      const second = await this.wheel.select(opponents);
      if (run !== this.runId) return;
      this.lastDuelKey = [first.id, second.id].sort().join(':');
      this.currentDuel = [first, second];
      await namespace.Animation.wait(500);
      if (run !== this.runId) return;
      await this.showDuel(first, second);
      if (run !== this.runId) return;
      if (forcedGameId) {
        this.selectedGame = GAMES.find((game) => game.id === forcedGameId);
        this.beginSelectedGame();
        return;
      }
      await this.chooseGame();
    }

    async showDuel(first, second) {
      this.ui.showScreen('screen-duel');
      document.querySelector('#duel-player-one').textContent = first.name;
      document.querySelector('#duel-player-two').textContent = second.name;
      await namespace.Animation.wait(2300);
    }

    async chooseGame() {
      this.ui.showScreen('screen-game-select');
      const button = document.querySelector('#new-duel-button');
      const reroll = document.querySelector('#reroll-game-button');
      button.hidden = true;
      reroll.hidden = true;
      const games = GAMES.filter((game) => game.playable && this.settings.isEnabled(game.id) && (!game.requiresPlayers || this.currentPlayers.length >= game.requiresPlayers) && (game.id !== 'music' || this.settings.getTracks().length));
      this.selectedGame = await this.wheel.select(games);
      const labels = {
        'higher-lower': 'Higher Lower starten', quiz: 'Quiz starten', association: 'Assoziation starten', flags: 'Flaggen starten', music: 'Musik starten', forehead: 'Stirnraten starten', meier: 'Meiern starten', bomb: 'Bomb starten', 'invisible-timer': 'Unsichtbaren Timer starten', imposter: 'Imposter starten', 'horse-race': 'Pferderennen starten', 'half-full': 'Halbleer / Halbvoll starten', 'last-price': 'Was letzte Preis?! starten', penalty: '11 Meter Schießen starten', reaction: 'Reakte! starten', listing: 'Aufzählen starten'
      };
      button.innerHTML = `${labels[this.selectedGame.id]} <span aria-hidden="true">→</span>`;
      document.querySelector('#game-status').textContent = `${this.selectedGame.name} ist bereit.`;
      button.hidden = false;
      reroll.hidden = false;
    }

    rerollDuel() { this.start(this.currentPlayers); }
    rerollGame() { this.chooseGame(); }
    cancel() { this.runId += 1; }

    beginSelectedGame() {
      const finish = (result) => {
        if (result.tie) { this.start(this.currentPlayers); return; }
        if (result.penalties) this.drinks.recordPenalties(result.penalties, this.currentPlayers);
        if (result.distributionCredits?.length) {
          const distributors = result.distributionCredits.map((credit) => credit.player);
          this.drinks.open({ winner: distributors[0], distributors, sips: result.distributionCredits.reduce((sum, credit) => sum + credit.shots, 0), distributionCredits: result.distributionCredits, players: this.currentPlayers, onNext: () => this.start(this.currentPlayers) });
          return;
        }
        if (result.penalties && !('sips' in result)) { this.start(this.currentPlayers); return; }
        this.drinks.open({ ...result, players: this.currentPlayers, onNext: () => this.start(this.currentPlayers) });
      };
      const id = this.selectedGame?.id;
      if (id === 'higher-lower') this.higherLower.start(this.currentDuel, finish);
      else if (id === 'quiz') this.quiz.start(this.currentDuel, finish);
      else if (id === 'association') this.association.begin(this.currentDuel, this.currentPlayers, finish);
      else if (id === 'flags') this.flags.start(this.currentDuel, finish);
      else if (id === 'music') this.music.start(this.currentDuel, this.settings.getTracks(), finish, this.settings.getSpotifyUrl());
      else if (id === 'forehead') this.forehead.start(this.currentDuel, finish);
      else if (id === 'meier') this.meier.start(this.currentDuel, finish);
      else if (id === 'bomb') this.bomb.start(this.currentPlayers, finish);
      else if (id === 'invisible-timer') this.invisibleTimer.start(this.currentDuel, finish);
      else if (id === 'imposter') this.imposter.start(this.currentDuel, this.currentPlayers, finish);
      else if (id === 'horse-race') this.horseRace.start(this.currentDuel, finish);
      else if (id === 'half-full') this.halfFull.start(this.currentDuel, finish);
      else if (id === 'last-price') this.lastPrice.start(this.currentDuel, finish);
      else if (id === 'penalty') this.penalty.start(this.currentDuel, finish);
      else if (id === 'reaction') this.reaction.start(this.currentDuel, finish);
      else if (id === 'listing') this.listing.start(this.currentDuel, this.currentPlayers, finish);
    }
  };
}(window.DUELS = window.DUELS || {}));
