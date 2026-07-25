/* Six-horse race with symmetric random movement and a late-race catch-up curve. */
(function (namespace) {
  'use strict';
  const HORSES = [
    { id:'crimson', name:'Crimson Comet', color:'#ff5f7e' }, { id:'azure', name:'Azure Arrow', color:'#42e8ff' },
    { id:'gold', name:'Golden Gallop', color:'#ffd166' }, { id:'lime', name:'Lime Lightning', color:'#b7ff63' },
    { id:'violet', name:'Violet Viper', color:'#a78bfa' }, { id:'orange', name:'Orange Orbit', color:'#ff9f43' }
  ];
  namespace.HorseRace = class HorseRace {
    constructor(ui) { this.ui = ui; this.betList = document.querySelector('#horse-bet-list'); this.partnerList = document.querySelector('#horse-partner-list'); this.betList.addEventListener('click', (event) => this.placeBet(event.target.closest('button[data-horse]')?.dataset.horse)); this.partnerList.addEventListener('click', (event) => this.selectPartner(event.target.closest('button[data-player]')?.dataset.player)); document.querySelector('#horse-next-button').addEventListener('click', () => this.next()); }
    start(players, onComplete) { this.players = players; this.onComplete = onComplete; this.horses = HORSES.map((horse) => ({ ...horse })); this.bets = new Map(); this.betIndex = 0; this.ui.showScreen('screen-horse-race'); document.querySelector('#horse-race').hidden = true; document.querySelector('#horse-results').hidden = true; document.querySelector('#horse-partners').hidden = true; document.querySelector('#horse-countdown').hidden = true; this.renderBetting(); }
    renderBetting() { const bettor = this.players[this.betIndex]; document.querySelector('#horse-stage').textContent = `Wette ${this.betIndex + 1} von ${this.players.length}`; document.querySelector('#horse-bettor').textContent = `${bettor.name} setzt`; this.betList.replaceChildren(...this.horses.map((horse) => this.betButton(horse))); }
    betButton(horse) { const button = document.createElement('button'); button.type = 'button'; button.className = 'horse-bet glass-panel'; button.dataset.horse = horse.id; button.style.setProperty('--horse-color', horse.color); button.innerHTML = `<span>🐎</span><strong>${horse.name}</strong><small>Nr. ${this.horses.indexOf(horse) + 1}</small>`; return button; }
    placeBet(horseId) { if (!horseId) return; this.bets.set(this.players[this.betIndex].id, horseId); this.betIndex += 1; if (this.betIndex < this.players.length) { this.renderBetting(); return; } this.startCountdown(); }
    async startCountdown() { document.querySelector('#horse-betting').hidden = true; const countdown = document.querySelector('#horse-countdown'); countdown.hidden = false; for (let number = 3; number > 0; number -= 1) { countdown.textContent = number; await namespace.Animation.wait(1000); } countdown.textContent = 'LOS!'; await namespace.Animation.wait(700); countdown.hidden = true; this.startRace(); }
    startRace() { const race = document.querySelector('#horse-race'); race.hidden = false; document.querySelector('#horse-stage').textContent = 'Das Rennen läuft – alles ist noch offen.'; this.positions = this.horses.map(() => 0); this.ranks = []; this.lastFrame = performance.now(); this.raceStarted = this.lastFrame; race.replaceChildren(...this.horses.map((horse, index) => this.lane(horse, index))); requestAnimationFrame((now) => this.tick(now)); }
    lane(horse, index) { const lane = document.createElement('div'); lane.className = 'horse-lane'; lane.dataset.index = index; lane.style.setProperty('--horse-color', horse.color); lane.innerHTML = `<span class="horse-lane__name">${horse.name}</span><div class="horse-lane__track"><span class="horse-lane__horse">🐎</span><i>🏁</i></div>`; return lane; }
    tick(now) { const elapsed = now - this.raceStarted; const delta = Math.min(40, now - this.lastFrame) / 16.67; this.lastFrame = now; const earlyCap = elapsed < 7000 ? 72 : 100; this.positions.forEach((position, index) => { if (this.ranks.includes(index)) return; const leader = Math.max(...this.positions); const catchUp = position < leader - 8 ? 0.2 : position > leader - 2 ? -0.1 : 0; const surge = elapsed > 8200 && Math.random() < 0.035 ? Math.random() * .7 : 0; this.positions[index] = Math.min(earlyCap, position + Math.max(0.1, 0.24 + (Math.random() - 0.5) * 0.42 + catchUp + surge) * delta); if (this.positions[index] >= 100) this.ranks.push(index); }); this.renderRace(); if (this.ranks.length < this.horses.length) { requestAnimationFrame((frame) => this.tick(frame)); return; } this.finishRace(); }
    renderRace() { document.querySelectorAll('.horse-lane').forEach((lane) => { const index = Number(lane.dataset.index); lane.querySelector('.horse-lane__horse').style.left = `${Math.min(92, this.positions[index])}%`; }); }
    finishRace() { this.placements = this.ranks.map((index) => this.horses[index]); document.querySelector('#horse-stage').textContent = 'Zieleinlauf!'; this.showResults(); }
    showResults() { const list = document.querySelector('#horse-result-list'); list.replaceChildren(...this.placements.map((horse, index) => this.resultRow(horse, index + 1))); document.querySelector('#horse-results').hidden = false; this.fifthBettors = this.bettorsForRank(5); document.querySelector('#horse-next-button').textContent = this.fifthBettors.length ? 'Partner bestimmen →' : 'Auswertung übernehmen →'; document.querySelector('#horse-result-effect').textContent = this.fifthBettors.length ? 'Für Platz 5 werden noch Partner ausgewählt.' : this.effectSummary(); }
    resultRow(horse, rank) { const bettors = this.players.filter((player) => this.bets.get(player.id) === horse.id); const row = document.createElement('div'); row.className = 'horse-result-row'; row.style.setProperty('--horse-color', horse.color); row.innerHTML = `<span>${rank}. 🐎 ${horse.name}</span><small></small>`; row.querySelector('small').textContent = bettors.length ? `Wette: ${bettors.map((player) => player.name).join(', ')}` : 'Keine Wette'; return row; }
    bettorsForRank(rank) { const horse = this.placements[rank - 1]; return this.players.filter((player) => this.bets.get(player.id) === horse.id); }
    next() { if (this.fifthBettors?.length && !this.partnerIndex) { this.partnerIndex = 0; this.partners = new Map(); document.querySelector('#horse-results').hidden = true; document.querySelector('#horse-partners').hidden = false; this.renderPartnerChoice(); return; } this.complete(); }
    renderPartnerChoice() { const bettor = this.fifthBettors[this.partnerIndex]; document.querySelector('#horse-partner-copy').textContent = `${bettor.name}: Wähle einen Partner. Ihr trinkt jeweils 1 Shot.`; this.partnerList.replaceChildren(...this.players.filter((player) => player.id !== bettor.id).map((player) => this.partnerButton(player))); }
    partnerButton(player) { const button = document.createElement('button'); button.type = 'button'; button.className = 'recipient-card glass-panel'; button.dataset.player = player.id; button.innerHTML = '<span class="recipient-card__dot" aria-hidden="true"></span><strong></strong>'; button.style.setProperty('--player-color', player.color); button.querySelector('strong').textContent = player.name; return button; }
    selectPartner(id) { const bettor = this.fifthBettors[this.partnerIndex]; this.partners.set(bettor.id, id); this.partnerIndex += 1; if (this.partnerIndex < this.fifthBettors.length) { this.renderPartnerChoice(); return; } document.querySelector('#horse-partners').hidden = true; document.querySelector('#horse-results').hidden = false; document.querySelector('#horse-next-button').textContent = 'Auswertung übernehmen →'; document.querySelector('#horse-result-effect').textContent = this.effectSummary(); }
    effectSummary() { const first = this.bettorsForRank(1); const second = this.bettorsForRank(2); const third = this.bettorsForRank(3); const fifth = this.bettorsForRank(5); const sixth = this.bettorsForRank(6); const messages = []; if (first.length) messages.push('🍻 Alle trinken einen Shot!'); if (second.length) messages.push(`${second.map((player) => player.name).join(', ')} verteilt je 2 Shots.`); if (third.length) messages.push(`${third.map((player) => player.name).join(', ')} verteilt je 1 Shot.`); if (fifth.length) messages.push('Platz 5 trinkt mit Partner.'); if (sixth.length) messages.push(`${sixth.map((player) => player.name).join(', ')} trinkt allein.`); return messages.join(' ' ) || 'Keine Trinkauswirkung – Glück gehabt.'; }
    complete() { const penalties = []; const credits = []; if (this.bettorsForRank(1).length) this.players.forEach((player) => penalties.push({ id: player.id, amount: 1 })); this.bettorsForRank(2).forEach((player) => credits.push({ player, shots: 2 })); this.bettorsForRank(3).forEach((player) => credits.push({ player, shots: 1 })); this.bettorsForRank(5).forEach((player) => { penalties.push({ id: player.id, amount: 1 }); penalties.push({ id: this.partners.get(player.id), amount: 1 }); }); this.bettorsForRank(6).forEach((player) => penalties.push({ id: player.id, amount: 1 })); this.onComplete({ penalties: this.aggregate(penalties), distributionCredits: credits }); }
    aggregate(penalties) { return [...penalties.reduce((map, penalty) => map.set(penalty.id, (map.get(penalty.id) || 0) + penalty.amount), new Map()).entries()].map(([id, amount]) => ({ id, amount })); }
  };
}(window.DUELS = window.DUELS || {}));

/* Pacing layer: clear mid-race gaps with a fair, genuinely unpredictable final sprint. */
(function (namespace) {
  'use strict';

  const shuffledIndices = (length) => {
    const indices = Array.from({ length }, (_, index) => index);
    for (let index = indices.length - 1; index > 0; index -= 1) {
      const other = Math.floor(Math.random() * (index + 1));
      [indices[index], indices[other]] = [indices[other], indices[index]];
    }
    return indices;
  };

  namespace.HorseRace.prototype.startRace = function startRace() {
    const race = document.querySelector('#horse-race');
    race.hidden = false;
    document.querySelector('#horse-stage').textContent = 'Das Rennen läuft – noch kann alles passieren.';
    this.positions = this.horses.map(() => 0);
    this.ranks = [];
    this.earlyOrder = shuffledIndices(this.horses.length);
    this.finishOrder = shuffledIndices(this.horses.length);
    this.earlyRank = new Map(this.earlyOrder.map((horseIndex, rank) => [horseIndex, rank]));
    this.finishRank = new Map(this.finishOrder.map((horseIndex, rank) => [horseIndex, rank]));
    this.raceDuration = 13500;
    this.latePhaseStarted = false;
    this.lastFrame = performance.now();
    this.raceStarted = this.lastFrame;
    race.replaceChildren(...this.horses.map((horse, index) => this.lane(horse, index)));
    requestAnimationFrame((now) => this.tick(now));
  };

  namespace.HorseRace.prototype.tick = function tick(now) {
    const elapsed = now - this.raceStarted;
    const progress = Math.min(1, elapsed / this.raceDuration);
    const delta = Math.min(40, now - this.lastFrame) / 16.67;
    this.lastFrame = now;

    if (progress >= 0.9 && !this.latePhaseStarted) {
      this.latePhaseStarted = true;
      this.lateStartPositions = [...this.positions];
      document.querySelector('#horse-stage').textContent = 'LETZTE 10 % – Comebacks sind jetzt möglich!';
    }

    this.positions.forEach((position, index) => {
      if (this.ranks.includes(index)) return;
      const target = this.raceTarget(index, progress);
      const randomStride = (Math.random() - 0.5) * 0.11 * delta;
      const nextPosition = Math.min(target, Math.max(position, position + (target - position) * 0.14 * delta + randomStride));
      this.positions[index] = nextPosition;

      const finishMoment = 0.42 + this.finishRank.get(index) * 0.095;
      if (progress >= 0.9 && (progress - 0.9) / 0.1 >= finishMoment) {
        this.positions[index] = 100;
        this.ranks.push(index);
      }
    });

    this.renderRace();
    if (this.ranks.length < this.horses.length) {
      requestAnimationFrame((frame) => this.tick(frame));
      return;
    }
    this.finishRace();
  };

  namespace.HorseRace.prototype.raceTarget = function raceTarget(index, progress) {
    if (progress < 0.9) {
      // The mid-race leader has a visible advantage, but it says nothing about the finish order.
      const pace = 0.95 - this.earlyRank.get(index) * 0.043;
      const strideWave = Math.sin(progress * 26 + index * 1.7) * 1.15;
      return Math.min(88, Math.max(0, progress * 100 * pace + strideWave));
    }
    const lateProgress = (progress - 0.9) / 0.1;
    const finishMoment = 0.42 + this.finishRank.get(index) * 0.095;
    const sprint = Math.min(1, lateProgress / finishMoment);
    const easedSprint = 1 - (1 - sprint) ** 3;
    const start = this.lateStartPositions[index];
    return start + (100 - start) * easedSprint;
  };
}(window.DUELS = window.DUELS || {}));
