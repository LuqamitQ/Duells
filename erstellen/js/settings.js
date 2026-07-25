/* Persistent rotation configuration; local audio files remain in-memory for browser security. */
(function (namespace) {
  'use strict';
  const GAMES = ['higher-lower', 'quiz', 'association', 'flags', 'music', 'forehead', 'meier', 'bomb', 'invisible-timer', 'imposter', 'horse-race', 'half-full', 'last-price', 'penalty', 'reaction', 'listing'];
  const NAMES = {
    'higher-lower': 'Higher Lower', quiz: 'Allgemeinwissen', association: 'Assoziation', flags: 'Spaß mit Flaggen', music: 'Musik', forehead: 'Stirnraten', meier: 'Meiern', bomb: 'Bomb', 'invisible-timer': 'Unsichtbarer Timer', imposter: 'Imposter', 'horse-race': 'Pferderennen', 'half-full': 'Halbleer / Halbvoll', 'last-price': 'Was letzte Preis?!', penalty: '11 Meter Schießen', reaction: 'Reakte!', listing: 'Aufzählen'
  };

  namespace.Settings = class Settings {
    constructor(storage, ui) {
      this.storage = storage;
      this.ui = ui;
      const saved = storage.loadSettings();
      // New games join existing rotations once; players can immediately disable them in settings.
      this.enabled = new Set([...(Array.isArray(saved.enabledGames) ? saved.enabledGames : GAMES), 'half-full', 'last-price', 'penalty', 'reaction', 'listing']);
      this.spotifyUrl = saved.spotifyUrl || '';
      this.tracks = [];
      this.list = document.querySelector('#game-toggle-list');
      this.spotify = document.querySelector('#spotify-playlist');
      this.files = document.querySelector('#music-files');
      this.feedback = document.querySelector('#settings-feedback');
      document.querySelector('#settings-form').addEventListener('submit', (event) => { event.preventDefault(); this.save(); });
      this.files.addEventListener('change', () => {
        this.tracks = [...this.files.files].map((file) => ({ name: file.name.replace(/\.[^.]+$/, ''), url: URL.createObjectURL(file) }));
        this.updateFeedback();
      });
      this.render();
    }

    render() {
      this.spotify.value = this.spotifyUrl;
      this.list.replaceChildren(...GAMES.map((id) => {
        const label = document.createElement('label');
        label.className = 'game-toggle glass-panel';
        label.innerHTML = `<input type="checkbox" value="${id}"><span></span><strong></strong>`;
        label.querySelector('input').checked = this.enabled.has(id);
        label.querySelector('strong').textContent = NAMES[id];
        return label;
      }));
      this.updateFeedback();
    }

    save() {
      const selected = new Set([...this.list.querySelectorAll('input:checked')].map((input) => input.value));
      if (!selected.size || selected.size === 1 && selected.has('music') && !this.tracks.length) {
        this.feedback.textContent = 'Aktiviere mindestens ein spielbares Spiel oder lade Songs für Musik.';
        return;
      }
      this.enabled = selected;
      this.spotifyUrl = this.spotify.value.trim();
      this.storage.saveSettings({ enabledGames: [...this.enabled], spotifyUrl: this.spotifyUrl });
      this.updateFeedback('Gespeichert.');
    }

    updateFeedback(message) {
      this.feedback.textContent = message || `${this.tracks.length ? `${this.tracks.length} lokale Songs geladen.` : 'Keine lokalen Songs geladen.'} Dateien bleiben bis zum Neuladen verfügbar.`;
    }
    isEnabled(id) { return this.enabled.has(id); }
    getTracks() { return [...this.tracks]; }
    getSpotifyUrl() { return this.spotifyUrl; }
  };
}(window.DUELS = window.DUELS || {}));
