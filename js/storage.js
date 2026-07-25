/* Persistent storage gateway. Keeps browser APIs out of feature modules. */
(function (namespace) {
  'use strict';
  const KEY = 'duells.v0.3.players'; const SETTINGS_KEY = 'duells.v0.3.settings';
  namespace.Storage = class Storage {
    loadPlayers() { try { const saved = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(saved) ? saved.filter(this.isValidPlayer) : []; } catch (_) { return []; } }
    savePlayers(players) { try { localStorage.setItem(KEY, JSON.stringify(players)); return true; } catch (_) { return false; } }
    loadSettings() { try { return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}; } catch (_) { return {}; } }
    saveSettings(settings) { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); return true; } catch (_) { return false; } }
    isValidPlayer(player) { return player && typeof player.id === 'string' && typeof player.name === 'string' && typeof player.color === 'string'; }
  };
}(window.DUELS = window.DUELS || {}));
