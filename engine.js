const PHASES = ['DRAW', 'MAIN 1', 'BATTLE', 'MAIN 2', 'END'];
const PHASE_SHORT = { DRAW: 'DRW', 'MAIN 1': 'M1', BATTLE: 'BTL', 'MAIN 2': 'M2', END: 'END' };
const STATS_STORAGE_KEY = 'ygo1999_duel_stats';

let gameState = {
  mode: 'PVE',
  aiDifficulty: 'hard',
  playerDeckKey: 'YUGI',
  oppDeckKey: 'KAIBA',
  speed: 1000,
  turn: 1,
  turnOwner: 'player',
  phaseIndex: 0,
  normalSummonUsed: false,
  fieldSpell: null,
  winner: null,
  selectedHandIndex: null,
  selectedFieldSlot: null,
  tributeRequired: 0,
  tributeSelected: [],
  pendingSummonCard: null,
  attackTargetMode: false,
  discardMode: false,
  aiTimer: null,
  inDamageStep: false,
  displayedLP: { player: 4000, opp: 4000 },
  player: { lp: 4000, deck: [], extraDeck: [], hand: [], monsters: Array(5).fill(null), st: Array(5).fill(null), gy: [] },
  opp:    { lp: 4000, deck: [], extraDeck: [], hand: [], monsters: Array(5).fill(null), st: Array(5).fill(null), gy: [] }
};

const _lpAnimTimers = { player: null, opp: null };
const _lastTargetLP = { player: 4000, opp: 4000 };

/* ============================================================
   ESTATÍSTICAS DE CAMPANHA (localStorage)
   ============================================================ */
function loadDuelStats() {
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        wins: Number(parsed.wins) || 0,
        losses: Number(parsed.losses) || 0,
        vsWins: parsed.vsWins || {}
      };
    }
  } catch (e) {}
  return { wins: 0, losses: 0, vsWins: {} };
}

function recordDuelResult(won) {
  if (gameState.mode !== 'PVE') return;
  const stats = loadDuelStats();
  if (won) {
    stats.wins++;
    const oppKey = gameState.oppDeckKey;
    stats.vsWins[oppKey] = (stats.vsWins[oppKey] || 0) + 1;
  } else {
    stats.losses++;
  }
  try {
    localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch (e) {}
  renderMenuStats();
}

function renderMenuStats() {
  const stats = loadDuelStats();
  const pill = document.getElementById('menu-stats-pill');
  if (pill) {
    pill.textContent = `🏆 ${stats.wins} VITÓRIA${stats.wins === 1 ? '' : 'S'} • 💀 ${stats.losses} DERROTA${stats.losses === 1 ? '' : 'S'}`;
  }
  document.querySelectorAll('[data-win-badge]').forEach(el => {
    const key = el.dataset.winBadge;
    const count = stats.vsWins[key] || 0;
    el.textContent = count > 0 ? '★'.repeat(Math.min(count, 3)) + (count > 3 ? '+' : '') : '';
  });
}

/* ============================================================
   CONTROLES DE MENU & ATALHOS DE TECLADO
   ============================================================ */
function getSideLabel(owner) {
  if (gameState.mode === 'AIVAI') {
    const pName = (CHARACTER_PROFILES[gameState.playerDeckKey]?.title || 'IA 1').split(' ')[1] || 'IA 1';
    const oName = (CHARACTER_PROFILES[gameState.oppDeckKey]?.title || 'IA 2').split(' ')[1] || 'IA 2';
    return owner === 'player' ? pName + ' (IA 1)' : oName + ' (IA 2)';
  }
  return owner === 'player' ? 'Você' : 'Oponente';
}

function selectMenuChar(side, charKey) {
  if (typeof playSound === 'function') playSound('draw');
  if (side === 'player') gameState.playerDeckKey = charKey;
  else gameState.oppDeckKey = charKey;
  const gridId = side === 'player' ? 'player-char-grid' : 'opp-char-grid';
  document.querySelectorAll('#' + gridId + ' .char-card').forEach(el => {
    el.classList.toggle('selected', el.dataset.char === charKey);
  });
}

function selectMenuMode(mode) {
  if (typeof playSound === 'function') playSound('draw');
  gameState.mode = mode;
  document.getElementById('menu-mode-pve').classList.toggle('active', mode === 'PVE');
  document.getElementById('menu-mode-aivai').classList.toggle('active', mode === 'AIVAI');
}

function selectMenuDifficulty(diff) {
  if (typeof playSound === 'function') playSound('draw');
  gameState.aiDifficulty = diff;
  document.getElementById('menu-diff-normal').classList.toggle('active', diff === 'normal');
  document.getElementById('menu-diff-hard').classList.toggle('active', diff === 'hard');
}

function startDuelFromMenu() {
  if (typeof playSound === 'function') playSound('summon');
  if (typeof startEgyptianBGM === 'function') startEgyptianBGM();
  document.getElementById('main-menu').style.display = 'none';
  document.getElementById('mode-pve').classList.toggle('active', gameState.mode === 'PVE');
  document.getElementById('mode-aivai').classList.toggle('active', gameState.mode === 'AIVAI');
  initGame();
}

function returnToMenu() {
  clearTimeout(gameState.aiTimer);
  if (typeof killCutIn === 'function') killCutIn();
  if (typeof _resetVFXState === 'function') _resetVFXState();
  if (typeof stopEgyptianBGM === 'function') stopEgyptianBGM();
  closeModal();
  renderMenuStats();
  document.getElementById('main-menu').style.display = 'flex';
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const modal = document.getElementById('modal-overlay');
    if (modal && modal.style.display !== 'none' && !gameState.discardMode) {
      closeModal();
      return;
    }
    if (gameState.selectedFieldSlot !== null || gameState.tributeRequired > 0) {
      cancelSelection();
    }
  } else if ((e.key === ' ' || e.key === 'Enter') && typeof isCutInBusy === 'function' && isCutInBusy()) {
    const modal = document.getElementById('modal-overlay');
    if (!modal || modal.style.display === 'none') {
      e.preventDefault();
      if (typeof skipCurrentCutIn === 'function') skipCurrentCutIn();
    }
  }
});

document.addEventListener('DOMContentLoaded', renderMenuStats);

/* ============================================================
   LOG, SHAKE & ANIMAÇÃO DE LP
   ============================================================ */
function logMsg(text) {
  const el = document.getElementById('battle-log');
  if (!el) return;
  const div = document.createElement('div');
  div.className = 'log-entry';
  div.textContent = text;
  el.prepend(div);
}

function triggerScreenShake() {
  const container = document.getElementById('game-container');
  if (!container) return;
  container.classList.remove('shake-hit');
  void container.offsetWidth;
  container.classList.add('shake-hit');
}

function animateLP(owner, targetLP) {
  const prevTarget = _lastTargetLP[owner];
  _lastTargetLP[owner] = targetLP;

  const lpEl = document.getElementById(owner + '-lp');
  const startLP = gameState.displayedLP[owner];

  if (targetLP !== prevTarget) {
    const realDelta = targetLP - prevTarget;
    const bar = document.getElementById(owner + '-info-bar');
    const cls = realDelta < 0 ? 'lp-damage' : 'lp-heal';
    if (bar) {
      bar.classList.remove('lp-damage', 'lp-heal');
      bar.classList.add(cls);
    }
    if (realDelta < 0) {
      triggerScreenShake();
      if (typeof vfxDamageFlash === 'function') vfxDamageFlash();
    }
    if (typeof vfxDamageNumber === 'function') vfxDamageNumber(owner, realDelta);
  }

  const animDelta = targetLP - startLP;
  if (animDelta === 0) {
    if (lpEl) lpEl.textContent = targetLP;
    return;
  }

  if (_lpAnimTimers[owner]) {
    clearInterval(_lpAnimTimers[owner]);
    _lpAnimTimers[owner] = null;
  }

  let step = 0;
  const steps = 14;
  _lpAnimTimers[owner] = setInterval(() => {
    step++;
    const val = Math.round(startLP + (animDelta * (step / steps)));
    gameState.displayedLP[owner] = val;
    if (lpEl) lpEl.textContent = val;
    if (step % 2 === 0 && typeof playSound === 'function') playSound('lp_tick');
    if (step >= steps) {
      clearInterval(_lpAnimTimers[owner]);
      _lpAnimTimers[owner] = null;
      gameState.displayedLP[owner] = targetLP;
      if (lpEl) lpEl.textContent = targetLP;
      const bar = document.getElementById(owner + '-info-bar');
      if (bar) bar.classList.remove('lp-damage', 'lp-heal');
    }
  }, 30);
}

function setGameMode(mode) {
  gameState.mode = mode;
  document.getElementById('mode-pve').classList.toggle('active', mode === 'PVE');
  document.getElementById('mode-aivai').classList.toggle('active', mode === 'AIVAI');
  initGame();
}

function setGameSpeed(val) {
  gameState.speed = Number(val);
}

function initGame() {
  clearTimeout(gameState.aiTimer);
  if (_lpAnimTimers.player) { clearInterval(_lpAnimTimers.player); _lpAnimTimers.player = null; }
  if (_lpAnimTimers.opp) { clearInterval(_lpAnimTimers.opp); _lpAnimTimers.opp = null; }
  _lastTargetLP.player = 4000;
  _lastTargetLP.opp = 4000;

  if (typeof killCutIn === 'function') killCutIn();
  if (typeof _resetVFXState === 'function') _resetVFXState();

  const pInfo = CHARACTER_PROFILES[gameState.playerDeckKey] || { title: 'DUELISTA' };
  const oInfo = CHARACTER_PROFILES[gameState.oppDeckKey] || { title: 'OPONENTE' };

  document.getElementById('player-name-label').textContent = gameState.mode === 'AIVAI' ? pInfo.title + ' IA' : pInfo.title;
  document.getElementById('opp-name-label').textContent = oInfo.title + ' IA';

  gameState = {
    ...gameState,
    turn: 1,
    turnOwner: 'player',
    phaseIndex: 0,
    normalSummonUsed: false,
    fieldSpell: null,
    winner: null,
    selectedHandIndex: null,
    selectedFieldSlot: null,
    tributeRequired: 0,
    tributeSelected: [],
    pendingSummonCard: null,
    attackTargetMode: false,
    discardMode: false,
    aiTimer: null,
    inDamageStep: false,
    displayedLP: { player: 4000, opp: 4000 },
    player: { lp: 4000, deck: createDeck(gameState.playerDeckKey), extraDeck: createExtraDeck(), hand: [], monsters: Array(5).fill(null), st: Array(5).fill(null), gy: [] },
    opp:    { lp: 4000, deck: createDeck(gameState.oppDeckKey), extraDeck: createExtraDeck(), hand: [], monsters: Array(5).fill(null), st: Array(5).fill(null), gy: [] }
  };

  document.getElementById('battle-log').innerHTML = '';
  closeModal();

  const menuEl = document.getElementById('main-menu');
  if (menuEl && menuEl.style.display === 'none' && typeof startEgyptianBGM === 'function') {
    startEgyptianBGM();
  }

  for (let i = 0; i < 5; i++) {
    drawCard('player', false);
    drawCard('opp', false);
  }
  drawCard('player', true);
  gameState.phaseIndex = 1;

  logMsg('Regras 1999-2004: Turno 1 sem Battle Phase. Limite de 6 na End Phase.');
  renderAll();

  if (menuEl && menuEl.style.display === 'none' && typeof vfxDuelStart === 'function') {
    vfxDuelStart();
  }

  if (gameState.mode === 'AIVAI' && !gameState.winner) scheduleAI();
}

/* ============================================================
   INSPEÇÃO VISUAL DE ZONAS & GUIA DE FUSÕES
   ============================================================ */
function inspectZone(owner, zoneType) {
  const label = getSideLabel(owner);
  if (zoneType === 'gy') {
    const list = gameState[owner].gy;
    if (!list.length) {
      openModal('Cemitério (' + label + ')', 'Nenhuma carta no Cemitério.', [{ label: 'Fechar', action: closeModal }]);
      return;
    }
    openCardsGridModal('Cemitério (' + label + ')', list);
  } else if (zoneType === 'extra') {
    const list = gameState[owner].extraDeck;
    if (!list.length) {
      openModal('Extra Deck (' + label + ')', 'Extra Deck vazio.', [{ label: 'Fechar', action: closeModal }]);
      return;
    }
    openCardsGridModal('Extra Deck 1999 (' + label + ')', list);
  }
}

function openCardsGridModal(title, cardsList) {
  openModal(title, 'Toque em uma carta para inspecionar:', [{ label: 'Fechar', action: closeModal }], null, cardsList);
}

function openFusionGuideModal() {
  const list = FUSION_RECIPES.map(r => {
    const res = FUSION_MONSTERS.find(f => f.id === r.result);
    return {
      ...res,
      desc: `Materiais: ${r.materials[0]} + ${r.materials[1]}`
    };
  });
  openModal(
    'Guia de Fusões 1999',
    'Ative Polimerização com 2 materiais (mão ou campo):',
    [{ label: 'Fechar', action: closeModal }],
    null,
    list
  );
}

function inspectSelectedMonster() {
  const idx = gameState.selectedFieldSlot;
  if (idx === null) return;
  const m = gameState.player.monsters[idx];
  if (m) openModal(m.name, '', [{ label: 'Fechar', action: closeModal }], m);
}

/* ============================================================
   COMPRA, ESTATÍSTICAS & DICIONÁRIO DE EFEITOS
   ============================================================ */
function drawCard(owner, announce = true) {
  const side = gameState[owner];
  if (side.deck.length === 0) {
    checkDeckOut(owner);
    return null;
  }
  const card = side.deck.pop();
  side.hand.push(card);
  if (announce) {
    if (typeof playSound === 'function') playSound('draw');
    if (typeof vfxCinematicDraw === 'function') vfxCinematicDraw(owner);
    logMsg(getSideLabel(owner) + ' comprou ' + card.name + ' (' + side.hand.length + ' na mão).');
  }
  return card;
}

function checkDeckOut(owner) {
  if (gameState.winner) return;
  gameState.winner = owner === 'player' ? 'opp' : 'player';
  logMsg('Deck de ' + getSideLabel(owner) + ' acabou!');
  openEndModal();
}

function getEffectiveStats(monster, ownerKey) {
  let atk = monster.atk;
  let def = monster.def;

  if (monster.flipBonus) { atk += monster.flipBonus; def += monster.flipBonus; }

  const fs = gameState.fieldSpell;
  if (fs) {
    if (fs.card.effect === 'field_yami' && monster.attr === 'DARK') { atk += 300; def += 300; }
    if (fs.card.effect === 'field_forest' && monster.attr === 'EARTH') { atk += 300; def += 300; }
    if (fs.card.effect === 'field_mountain' && (monster.attr === 'LIGHT' || monster.attr === 'WIND')) { atk += 300; def += 300; }
  }

  if (ownerKey && gameState[ownerKey]) {
    const side = gameState[ownerKey];

    if (monster.effect === 'harpie_sisters' || monster.name === 'Irmãs de Lady Harpia') {
      const harpieCount = side.monsters.filter(m => m && m.name === 'Lady Harpia').length;
      if (harpieCount > 0) { atk += 500 * harpieCount; def += 500 * harpieCount; }
    }

    if (monster.effect === 'harpie_pet' || monster.name === 'Dragão de Estimação da Harpia') {
      const harpieCount = side.monsters.filter(m => m && m.name === 'Lady Harpia').length;
      atk += 300 * harpieCount;
      def += 300 * harpieCount;
    }

    if (monster.name && monster.name !== 'Senhor dos Dragões' && monster.name.toLowerCase().includes('dragão')) {
      const lordCount = side.monsters.filter(m => m && (m.effect === 'lord_of_d' || m.name === 'Senhor dos Dragões')).length;
      if (lordCount > 0) { atk += 300 * lordCount; def += 300 * lordCount; }
    }
  }

  return { atk: Math.max(0, atk), def: Math.max(0, def) };
}

function getTributeCount(level) {
  return level >= 7 ? 2 : (level >= 5 ? 1 : 0);
}

function cancelSelection() {
  gameState.selectedHandIndex = null;
  gameState.selectedFieldSlot = null;
  gameState.tributeRequired = 0;
  gameState.tributeSelected = [];
  gameState.pendingSummonCard = null;
  gameState.attackTargetMode = false;
  if (typeof vfxClearAttackPreview === 'function') vfxClearAttackPreview();
  renderAll();
}

function onHandCardClick(index) {
  if (gameState.winner || isAITurn()) return;
  const card = gameState.player.hand[index];
  if (!card) return;

  if (gameState.discardMode) {
    const discarded = gameState.player.hand.splice(index, 1)[0];
    gameState.player.gy.push(discarded);
    if (typeof playSound === 'function') playSound('draw');
    if (typeof vfxCinematicDiscard === 'function') vfxCinematicDiscard('player');
    logMsg('End Phase: Você descartou ' + discarded.name + '.');
    if (gameState.player.hand.length > 6) {
      openEndPhaseDiscardModal();
    } else {
      gameState.discardMode = false;
      closeModal();
      completeTurnSwitch();
    }
    return;
  }

  const phase = PHASES[gameState.phaseIndex];
  const isMain = (phase === 'MAIN 1' || phase === 'MAIN 2');
  cancelSelection();
  gameState.selectedHandIndex = index;

  if (!isMain) {
    openModal(card.name, 'Só pode jogar cartas na Main Phase.', [{ label: 'Fechar', action: closeModal }], card);
    return;
  }

  if (card.type === 'monster') {
    const req = getTributeCount(card.level);
    const avail = gameState.player.monsters.filter(Boolean).length;
    const empty = gameState.player.monsters.findIndex(m => m === null);
    const btns = [];
    if (gameState.normalSummonUsed) {
      btns.push({ label: 'Invocação Normal já usada', action: closeModal });
    } else if (req > 0 && avail < req) {
      btns.push({ label: 'Requer ' + req + ' Tributo(s)', action: closeModal });
    } else if (empty === -1 && req === 0) {
      btns.push({ label: 'Campo cheio', action: closeModal });
    } else {
      btns.push({ label: 'Invocar em Ataque (ATK)', action: () => beginMonsterSummon(index, 'ATK', false) });
      btns.push({ label: 'Baixar em Defesa (DEF)', action: () => beginMonsterSummon(index, 'DEF', true) });
    }
    btns.push({ label: 'Cancelar', action: closeModal });
    openModal(card.name, '', btns, card);
  } else if (card.type === 'spell') {
    const btns = [
      { label: 'Ativar Magia', action: () => { closeModal(); activateSpellCard('player', 'hand', index); } }
    ];
    if (card.subType !== 'field') {
      btns.push({ label: 'Baixar no Campo', action: () => { closeModal(); setSpellOrTrap('player', index); } });
    }
    btns.push({ label: 'Cancelar', action: closeModal });
    openModal(card.name, '', btns, card);
  } else if (card.type === 'trap') {
    openModal(card.name, '', [
      { label: 'Baixar Armadilha', action: () => { closeModal(); setSpellOrTrap('player', index); } },
      { label: 'Cancelar', action: closeModal }
    ], card);
  }
}

function openEndPhaseDiscardModal() {
  const excess = gameState.player.hand.length - 6;
  const btns = gameState.player.hand.map((c, idx) => ({
    label: 'Descartar: ' + c.name + (c.type === 'monster' ? ' (' + c.atk + '/' + c.def + ')' : ''),
    action: () => onHandCardClick(idx)
  }));
  openModal('End Phase — Limite 6 Cartas', 'Descarte ' + excess + ' carta(s) excedente(s):', btns);
  renderAll();
}

function beginMonsterSummon(handIndex, pos, faceDown) {
  closeModal();
  const card = gameState.player.hand[handIndex];
  const req = getTributeCount(card.level);
  if (req === 0) {
    summonMonster('player', handIndex, pos, faceDown, []);
  } else {
    gameState.tributeRequired = req;
    gameState.tributeSelected = [];
    gameState.pendingSummonCard = { handIndex, pos, faceDown };
    logMsg('Selecione ' + req + ' monstro(s) e clique em TRIBUTAR.');
    renderAll();
  }
}

function confirmTributeSummon() {
  const p = gameState.pendingSummonCard;
  if (!p || gameState.tributeSelected.length !== gameState.tributeRequired) return;
  summonMonster('player', p.handIndex, p.pos, p.faceDown, [...gameState.tributeSelected]);
}

function summonMonster(owner, handIndex, pos, faceDown, tributeSlots) {
  const side = gameState[owner];
  const card = side.hand[handIndex];
  if (!card) return;

  const usedTributes = Array.isArray(tributeSlots) ? [...tributeSlots] : [];

  usedTributes.forEach(s => {
    if (side.monsters[s]) {
      side.gy.push(side.monsters[s]);
      side.monsters[s] = null;
    }
  });

  const slot = side.monsters.findIndex(m => m === null);
  if (slot === -1) return;

  side.hand.splice(handIndex, 1);
  side.monsters[slot] = { ...card, pos, faceDown, hasAttacked: false, canChangePos: true };

  if (owner === gameState.turnOwner) gameState.normalSummonUsed = true;
  if (typeof playSound === 'function') playSound(faceDown ? 'draw' : 'summon');
  logMsg(getSideLabel(owner) + (faceDown ? ' baixou um monstro' : ' invocou ' + card.name) + ' em ' + pos + '.');

  if (typeof playCutIn === 'function') {
    playCutIn(card, { kind: faceDown ? 'set' : 'summon', owner: owner });
  }

  if (faceDown) {
    if (typeof vfxCinematicDefense === 'function') {
      vfxCinematicDefense(owner, slot, 'SET DEF');
    }
  } else {
    const rare = typeof isRareCard === 'function' ? isRareCard(card) : false;
    if (typeof vfxCinematicSummon === 'function') {
      vfxCinematicSummon(owner, slot, rare, usedTributes);
    }
    triggerTrapHoleOnSummon(owner, slot);
  }

  cancelSelection();
}

function triggerTrapHoleOnSummon(summonOwner, slotIdx) {
  const summonedSide = gameState[summonOwner];
  const summoned = summonedSide.monsters[slotIdx];
  if (!summoned || summoned.faceDown) return;

  const oppOwner = summonOwner === 'player' ? 'opp' : 'player';
  const oppSide = gameState[oppOwner];

  const trapIdx = oppSide.st.findIndex(s =>
    s && s.type === 'trap' && s.effect === 'trap_hole' &&
    (s.setTurn < gameState.turn || s.setBy !== gameState.turnOwner)
  );
  if (trapIdx === -1) return;

  const stats = getEffectiveStats(summoned, summonOwner);
  if (stats.atk < 1000) return;

  const trap = oppSide.st[trapIdx];
  oppSide.st[trapIdx] = null;
  oppSide.gy.push(trap);

  logMsg('ARMADILHA: Buraco Armadilha destruiu ' + summoned.name + '!');

  if (typeof playCutIn === 'function') {
    playCutIn(trap, { kind: 'trap', owner: oppOwner });
  }
  if (typeof vfxCinematicTrap === 'function') {
    vfxCinematicTrap(oppOwner, trapIdx, 'trap_hole', { targetOwner: summonOwner, targetSlot: slotIdx });
  } else if (typeof playSound === 'function') {
    playSound('trap');
  }

  summonedSide.gy.push(summoned);
  summonedSide.monsters[slotIdx] = null;

  setTimeout(() => {
    if (typeof vfxCinematicDestroy === 'function') {
      vfxCinematicDestroy(summonOwner, slotIdx, 'monster');
    } else if (typeof playSound === 'function') {
      playSound('destroy');
    }
  }, 220);
}

const FLIP_HANDLERS = {
  man_eater_bug(owner, slotIdx, m) {
    if (gameState[owner].monsters[slotIdx] === m) {
      m.flipBonus = (m.flipBonus || 0) + 500;
      logMsg('Efeito FLIP: ' + m.name + ' ganhou +500 ATK/DEF!');
      if (typeof vfxCinematicPosition === 'function') vfxCinematicPosition(owner, slotIdx, 'ATK');
      if (typeof playSound === 'function') playSound('summon');
    }
  },
  time_wizard(owner, slotIdx, m) {
    const oppOwner = owner === 'player' ? 'opp' : 'player';
    const oppSide = gameState[oppOwner];
    const oppMonsters = oppSide.monsters
      .map((mon, i) => mon ? i : -1)
      .filter(i => i !== -1);
    if (oppMonsters.length > 0) {
      const targetSlot = oppMonsters[0];
      const target = oppSide.monsters[targetSlot];
      oppSide.gy.push(target);
      oppSide.monsters[targetSlot] = null;
      logMsg('Efeito FLIP: ' + m.name + ' destruiu ' + target.name + '!');
      if (typeof vfxCinematicDestroy === 'function') {
        vfxCinematicDestroy(oppOwner, targetSlot, 'monster');
      } else if (typeof playSound === 'function') {
        playSound('destroy');
      }
    }
  }
};

function triggerFlipEffect(owner, slotIdx, monsterRef = null) {
  const m = gameState[owner].monsters[slotIdx] || monsterRef;
  if (!m) return;
  let key = m.effect;
  if (!key) {
    if (m.name === 'Inseto Devorador de Homens') key = 'man_eater_bug';
    else if (m.name === 'Mago do Tempo') key = 'time_wizard';
  }
  if (key && FLIP_HANDLERS[key]) {
    FLIP_HANDLERS[key](owner, slotIdx, m);
  }
}

function setSpellOrTrap(owner, handIndex) {
  const side = gameState[owner];
  const slot = side.st.findIndex(s => s === null);
  if (slot === -1) return;
  const card = side.hand.splice(handIndex, 1)[0];
  side.st[slot] = { ...card, setTurn: gameState.turn, setBy: owner };
  if (typeof playSound === 'function') playSound('draw');
  logMsg(getSideLabel(owner) + ' baixou uma carta Mágica/Armadilha.');

  if (typeof playCutIn === 'function') {
    playCutIn(card, { kind: 'set', owner: owner });
  }
  if (typeof vfxCinematicSetST === 'function') {
    vfxCinematicSetST(owner, slot);
  }

  cancelSelection();
}

/* ============================================================
   MAGIAS & FUSÕES (SUPORTE MÃO OU S/T + ESCOLHA DE FUSÃO)
   ============================================================ */
function getValidFusions(owner, excludeHandIdx = -1) {
  const side = gameState[owner];
  const fieldPool = side.monsters
    .map((m, i) => m ? { src: 'field', idx: i, name: m.name } : null)
    .filter(Boolean);
  const handPool = side.hand
    .map((c, i) => (i !== excludeHandIdx && c.type === 'monster') ? { src: 'hand', idx: i, name: c.name } : null)
    .filter(Boolean);

  const hasEmptySlot = side.monsters.some(m => m === null);
  const all = typeof findAllFusionCombos === 'function'
    ? findAllFusionCombos([...fieldPool, ...handPool])
    : (findFusionCombo([...fieldPool, ...handPool]) ? [findFusionCombo([...fieldPool, ...handPool])] : []);

  return all.filter(combo => {
    const inExtra = side.extraDeck.some(f => f.id === combo.result.id);
    if (!inExtra) return false;
    const usesField = combo.materials.some(m => m.src === 'field');
    return usesField || hasEmptySlot;
  });
}

function executeFusionSummon(owner, sourceType, sourceIdx, combo) {
  const side = gameState[owner];
  let polyCard = null;

  const handRemovals = [];
  if (sourceType === 'hand') {
    polyCard = side.hand[sourceIdx];
    handRemovals.push(sourceIdx);
  } else if (sourceType === 'st') {
    polyCard = side.st[sourceIdx];
    side.st[sourceIdx] = null;
    if (polyCard) side.gy.push(polyCard);
  }

  const materialSources = combo.materials.map(m => ({ src: m.src, idx: m.idx }));

  combo.materials.filter(m => m.src === 'hand').forEach(m => handRemovals.push(m.idx));
  handRemovals.sort((a, b) => b - a);
  handRemovals.forEach(idx => {
    const removed = side.hand.splice(idx, 1)[0];
    if (removed) side.gy.push(removed);
  });

  combo.materials.filter(m => m.src === 'field').forEach(m => {
    side.gy.push(side.monsters[m.idx]);
    side.monsters[m.idx] = null;
  });

  const empty = side.monsters.findIndex(m => m === null);
  if (empty === -1) { logMsg('Sem espaço!'); return; }

  const exIdx = side.extraDeck.findIndex(f => f.id === combo.result.id);
  const fusionCard = exIdx !== -1
    ? side.extraDeck.splice(exIdx, 1)[0]
    : { ...combo.result, uid: combo.result.id + '_' + Date.now() };

  side.monsters[empty] = {
    ...fusionCard,
    pos: 'ATK',
    faceDown: false,
    hasAttacked: false,
    canChangePos: true
  };

  logMsg('FUSÃO! ' + getSideLabel(owner) + ' invocou ' + fusionCard.name + '!');

  if (typeof playCutIn === 'function') {
    if (polyCard) playCutIn(polyCard, { kind: 'spell', owner: owner });
    playCutIn(fusionCard, { kind: 'fusion', owner: owner });
  }
  if (typeof vfxCinematicFusion === 'function') {
    vfxCinematicFusion(owner, empty, materialSources);
  } else if (typeof playSound === 'function') {
    playSound('fusion');
  }

  cancelSelection();
}

const SPELL_HANDLERS = {
  destroy_all(owner, oppOwner, side, oppSide, card, targets) {
    [{ s: side, o: owner }, { s: oppSide, o: oppOwner }].forEach(({ s, o }) => {
      s.monsters.forEach((m, i) => {
        if (m) {
          targets.push({ owner: o, slot: i });
          s.gy.push(m);
          s.monsters[i] = null;
        }
      });
    });
    side.gy.push(card);
  },
  destroy_opp_monsters(owner, oppOwner, side, oppSide, card, targets) {
    oppSide.monsters.forEach((m, i) => {
      if (m) {
        targets.push({ owner: oppOwner, slot: i });
        oppSide.gy.push(m);
        oppSide.monsters[i] = null;
      }
    });
    side.gy.push(card);
  },
  destroy_lowest(owner, oppOwner, side, oppSide, card, targets) {
    let lowIdx = -1;
    let lowAtk = Infinity;
    oppSide.monsters.forEach((m, i) => {
      if (m && !m.faceDown) {
        const st = getEffectiveStats(m, oppOwner);
        if (st.atk < lowAtk) { lowAtk = st.atk; lowIdx = i; }
      }
    });
    if (lowIdx !== -1) {
      const t = oppSide.monsters[lowIdx];
      targets.push({ owner: oppOwner, slot: lowIdx });
      oppSide.gy.push(t);
      oppSide.monsters[lowIdx] = null;
      logMsg('Fissura destruiu ' + t.name + '!');
    }
    side.gy.push(card);
  },
  draw_2(owner, oppOwner, side, oppSide, card) {
    drawCard(owner);
    drawCard(owner);
    side.gy.push(card);
  },
  heal_1000(owner, oppOwner, side, oppSide, card) {
    side.lp += 1000;
    side.gy.push(card);
  }
};

function activateSpellCard(owner, sourceType, sourceIdx) {
  const side = gameState[owner];
  const oppOwner = owner === 'player' ? 'opp' : 'player';
  const oppSide = gameState[oppOwner];
  const card = sourceType === 'hand' ? side.hand[sourceIdx] : side.st[sourceIdx];
  if (!card) return false;

  if (card.effect === 'fusion_summon') {
    const validCombos = getValidFusions(owner, sourceType === 'hand' ? sourceIdx : -1);
    if (validCombos.length === 0) {
      logMsg('Polimerização: nenhum par de materiais válido (ou sem espaço/Extra Deck)!');
      cancelSelection();
      return false;
    }

    if (validCombos.length === 1 || owner === 'opp' || isAITurn()) {
      executeFusionSummon(owner, sourceType, sourceIdx, validCombos[0]);
      return true;
    }

    const btns = validCombos.map(combo => ({
      label: `${combo.result.icon} ${combo.result.name} (${combo.materials[0].name} + ${combo.materials[1].name})`,
      action: () => {
        closeModal();
        executeFusionSummon(owner, sourceType, sourceIdx, combo);
      }
    }));
    btns.push({ label: 'Cancelar', action: closeModal });
    openModal('Escolher Fusão', 'Selecione qual Monstro de Fusão invocar:', btns, card);
    return true;
  }

  if (sourceType === 'hand') side.hand.splice(sourceIdx, 1);
  else side.st[sourceIdx] = null;

  logMsg(getSideLabel(owner) + ' ativou ' + card.name + '!');

  if (typeof playCutIn === 'function') {
    playCutIn(card, { kind: 'spell', owner: owner });
  }

  const spellTargets = [];

  if (SPELL_HANDLERS[card.effect]) {
    SPELL_HANDLERS[card.effect](owner, oppOwner, side, oppSide, card, spellTargets);
  } else if (card.subType === 'field') {
    if (gameState.fieldSpell) {
      gameState[gameState.fieldSpell.owner].gy.push(gameState.fieldSpell.card);
    }
    gameState.fieldSpell = { card, owner };
  }

  const stVfxSlot = sourceType === 'st' ? sourceIdx : null;
  if (typeof vfxCinematicSpell === 'function') {
    vfxCinematicSpell(owner, stVfxSlot, card.effect, spellTargets);
  } else if (typeof playSound === 'function') {
    playSound('spell');
  }

  if (spellTargets.length > 0) {
    setTimeout(() => {
      spellTargets.forEach(t => {
        if (typeof vfxCinematicDestroy === 'function') {
          vfxCinematicDestroy(t.owner, t.slot, 'monster');
        }
      });
    }, 240);
  }

  cancelSelection();
  checkLPWin();
  return true;
}

function activateSpell(owner, handIndex) {
  return activateSpellCard(owner, 'hand', handIndex);
}

function activateSetSpell(owner, stIdx) {
  return activateSpellCard(owner, 'st', stIdx);
}

function onSTSlotClick(owner, slotIdx) {
  if (gameState.winner || isAITurn()) return;
  if (owner !== 'player') return;

  const card = gameState.player.st[slotIdx];
  if (!card) return;

  if (card.type === 'trap') {
    openModal(
      card.name,
      'Armadilhas são ativadas automaticamente quando sua condição é satisfeita.',
      [{ label: 'OK', action: closeModal }],
      card
    );
    return;
  }

  if (card.type === 'spell') {
    const phase = PHASES[gameState.phaseIndex];
    const isMain = (phase === 'MAIN 1' || phase === 'MAIN 2');
    if (!isMain) {
      openModal(card.name, 'Só pode ativar Magias baixadas na Main Phase.',
        [{ label: 'Fechar', action: closeModal }], card);
      return;
    }
    openModal(card.name, 'Ativar esta Magia baixada?', [
      { label: 'Ativar', action: () => { closeModal(); activateSetSpell('player', slotIdx); } },
      { label: 'Cancelar', action: closeModal }
    ], card);
  }
}

/* ============================================================
   COMBATE, CLIQUE NO CAMPO & PRÉVIA DE DANO
   ============================================================ */
function getAttackPreviewInfo(atkOwner, atkSlot, defOwner, defSlot) {
  const attacker = gameState[atkOwner].monsters[atkSlot];
  if (!attacker) return { label: '', outcome: 'neutral' };
  const atkSt = getEffectiveStats(attacker, atkOwner);

  if (defSlot === null) {
    return { label: 'Direto -' + atkSt.atk + ' LP', outcome: 'win' };
  }

  const defender = gameState[defOwner].monsters[defSlot];
  if (!defender || defender.faceDown) {
    return { label: 'ATK ' + atkSt.atk + ' ⚔ ?', outcome: 'neutral' };
  }

  const defSt = getEffectiveStats(defender, defOwner);
  if (defender.pos === 'ATK') {
    const diff = atkSt.atk - defSt.atk;
    if (diff > 0) return { label: `${atkSt.atk} ⚔ ${defSt.atk} (+${diff})`, outcome: 'win' };
    if (diff < 0) return { label: `${atkSt.atk} ⚔ ${defSt.atk} (${diff} LP)`, outcome: 'lose' };
    return { label: `${atkSt.atk} ⚔ ${defSt.atk} (EMPATE)`, outcome: 'tie' };
  } else {
    const diff = atkSt.atk - defSt.def;
    if (diff > 0) return { label: `${atkSt.atk} ⚔ DEF ${defSt.def} (DESTRÓI)`, outcome: 'win' };
    if (diff < 0) return { label: `${atkSt.atk} ⚔ DEF ${defSt.def} (${diff} LP)`, outcome: 'lose' };
    return { label: `${atkSt.atk} ⚔ DEF ${defSt.def} (EMPATE)`, outcome: 'tie' };
  }
}

function canPlayerDirectAttack() {
  const phase = PHASES[gameState.phaseIndex];
  const selM = gameState.selectedFieldSlot !== null
    ? gameState.player.monsters[gameState.selectedFieldSlot]
    : null;
  const oppHasM = gameState.opp.monsters.some(Boolean);
  return phase === 'BATTLE' && selM && !selM.faceDown && selM.pos === 'ATK' && !selM.hasAttacked && !oppHasM && !isAITurn();
}

function onOppBarClick() {
  if (canPlayerDirectAttack()) {
    executeDirectAttack();
  }
}

function onOppBarEnter() {
  if (canPlayerDirectAttack() && typeof vfxPreviewAttack === 'function') {
    const info = getAttackPreviewInfo('player', gameState.selectedFieldSlot, 'opp', null);
    vfxPreviewAttack('player', gameState.selectedFieldSlot, 'opp', null, info.label, info.outcome);
  }
}

function onOppBarLeave() {
  if (canPlayerDirectAttack() && typeof vfxClearAttackPreview === 'function') {
    vfxClearAttackPreview();
  }
}

function onMonsterSlotClick(owner, slotIdx) {
  if (gameState.winner || gameState.discardMode) return;
  if (owner === 'player' && gameState.tributeRequired > 0 && gameState.player.monsters[slotIdx]) {
    const pos = gameState.tributeSelected.indexOf(slotIdx);
    if (pos >= 0) gameState.tributeSelected.splice(pos, 1);
    else if (gameState.tributeSelected.length < gameState.tributeRequired) gameState.tributeSelected.push(slotIdx);
    renderAll();
    return;
  }
  if (gameState.attackTargetMode && owner !== gameState.turnOwner) {
    if (gameState.selectedFieldSlot !== null && gameState[owner].monsters[slotIdx]) {
      resolveAttack(gameState.turnOwner, gameState.selectedFieldSlot, owner, slotIdx);
    }
    return;
  }
  if (owner === 'opp' && !gameState.attackTargetMode) {
    const oppM = gameState.opp.monsters[slotIdx];
    if (oppM && !oppM.faceDown) openModal(oppM.name, '', [{ label: 'Fechar', action: closeModal }], oppM);
    return;
  }
  if (owner === 'player' && gameState.turnOwner === 'player' && !isAITurn()) {
    const m = gameState.player.monsters[slotIdx];
    if (!m) return;
    const phase = PHASES[gameState.phaseIndex];
    gameState.selectedFieldSlot = slotIdx;
    gameState.attackTargetMode = (phase === 'BATTLE' && !m.faceDown && m.pos === 'ATK' && !m.hasAttacked);
    renderAll();

    if (gameState.attackTargetMode && typeof vfxPreviewAttack === 'function') {
      const oppHasM = gameState.opp.monsters.some(Boolean);
      if (!oppHasM) {
        const info = getAttackPreviewInfo('player', slotIdx, 'opp', null);
        vfxPreviewAttack('player', slotIdx, 'opp', null, info.label, info.outcome);
      } else {
        const firstTarget = gameState.opp.monsters.findIndex(Boolean);
        if (firstTarget !== -1) {
          const info = getAttackPreviewInfo('player', slotIdx, 'opp', firstTarget);
          vfxPreviewAttack('player', slotIdx, 'opp', firstTarget, info.label, info.outcome);
        }
      }
    }
  }
}

function executeDirectAttack() {
  if (gameState.selectedFieldSlot !== null) {
    resolveAttack(gameState.turnOwner, gameState.selectedFieldSlot, null, null);
  }
}

function triggerTrapOnAttack(defOwner, atkOwner, atkSlot) {
  const defSide = gameState[defOwner];
  const atkSide = gameState[atkOwner];
  const attacker = atkSide.monsters[atkSlot];
  if (!attacker) return false;

  const trapIdx = defSide.st.findIndex(s =>
    s && s.type === 'trap' &&
    (s.setTurn < gameState.turn || s.setBy !== gameState.turnOwner) &&
    (s.effect === 'mirror_force' || s.effect === 'magic_cylinder')
  );
  if (trapIdx === -1) return false;

  const trap = defSide.st[trapIdx];
  const stats = getEffectiveStats(attacker, atkOwner);

  defSide.st[trapIdx] = null;
  defSide.gy.push(trap);
  logMsg('ARMADILHA: ' + trap.name + '!');

  if (typeof playCutIn === 'function') {
    playCutIn(trap, { kind: 'trap', owner: defOwner });
  }
  if (typeof vfxCinematicTrap === 'function') {
    vfxCinematicTrap(defOwner, trapIdx, trap.effect, { atkOwner, atkSlot });
  } else if (typeof playSound === 'function') {
    playSound('trap');
  }

  if (trap.effect === 'mirror_force') {
    const destroyedSlots = [];
    atkSide.monsters.forEach((m, i) => {
      if (m && m.pos === 'ATK') {
        destroyedSlots.push(i);
        atkSide.gy.push(m);
        atkSide.monsters[i] = null;
      }
    });
    setTimeout(() => {
      destroyedSlots.forEach(i => {
        if (typeof vfxCinematicDestroy === 'function') vfxCinematicDestroy(atkOwner, i, 'monster');
      });
    }, 220);
    return true;
  }
  if (trap.effect === 'magic_cylinder') {
    atkSide.lp = Math.max(0, atkSide.lp - stats.atk);
    logMsg('Cilindro Mágico causou ' + stats.atk + ' de dano!');
    return true;
  }
  return false;
}

function resolveAttack(atkOwner, atkSlot, defOwner, defSlot) {
  const atkSide = gameState[atkOwner];
  const attacker = atkSide.monsters[atkSlot];
  if (!attacker || attacker.hasAttacked || attacker.faceDown || attacker.pos !== 'ATK') return;
  attacker.hasAttacked = true;
  attacker.canChangePos = true;
  const defSideOwner = atkOwner === 'player' ? 'opp' : 'player';
  const atkStats = getEffectiveStats(attacker, atkOwner);
  const preview = getAttackPreviewInfo(atkOwner, atkSlot, defSideOwner, defSlot);

  const intercepted = triggerTrapOnAttack(defSideOwner, atkOwner, atkSlot);

  if (typeof vfxCinematicAttack === 'function') {
    vfxCinematicAttack(atkOwner, atkSlot, defSideOwner, defSlot, preview.label, intercepted, preview.outcome);
  } else if (typeof vfxAttackArrow === 'function') {
    vfxAttackArrow(atkOwner, atkSlot, defSideOwner, defSlot, preview.label, preview.outcome);
  }

  if (!intercepted) {
    if (defSlot === null) {
      gameState[defSideOwner].lp = Math.max(0, gameState[defSideOwner].lp - atkStats.atk);
      logMsg(attacker.name + ' atacou diretamente (-' + atkStats.atk + ' LP)!');
    } else {
      const defSide = gameState[defSideOwner];
      const defender = defSide.monsters[defSlot];
      if (!defender) return;
      const wasFaceDown = defender.faceDown;
      defender.faceDown = false;

      if (wasFaceDown) {
        if (typeof playCutIn === 'function') {
          playCutIn(defender, { kind: 'flip', owner: defSideOwner });
        }
        if (typeof vfxCinematicFlip === 'function') {
          vfxCinematicFlip(defSideOwner, defSlot, defender.name);
        }
      }

      const defStats = getEffectiveStats(defender, defSideOwner);

      if (defender.pos === 'ATK') {
        if (atkStats.atk > defStats.atk) {
          const diff = atkStats.atk - defStats.atk;
          defSide.lp = Math.max(0, defSide.lp - diff);
          defSide.gy.push(defender);
          defSide.monsters[defSlot] = null;
          setTimeout(() => {
            if (typeof vfxCinematicDestroy === 'function') vfxCinematicDestroy(defSideOwner, defSlot, 'monster');
          }, 180);
          logMsg(attacker.name + ' destruiu ' + defender.name + ' (-' + diff + ' LP)!');
        } else if (atkStats.atk < defStats.atk) {
          const diff = defStats.atk - atkStats.atk;
          atkSide.lp = Math.max(0, atkSide.lp - diff);
          atkSide.gy.push(attacker);
          atkSide.monsters[atkSlot] = null;
          setTimeout(() => {
            if (typeof vfxCinematicDestroy === 'function') vfxCinematicDestroy(atkOwner, atkSlot, 'monster');
          }, 180);
          logMsg(defender.name + ' repeliu ' + attacker.name + ' (-' + diff + ' LP)!');
        } else {
          defSide.gy.push(defender);
          defSide.monsters[defSlot] = null;
          atkSide.gy.push(attacker);
          atkSide.monsters[atkSlot] = null;
          setTimeout(() => {
            if (typeof vfxCinematicDestroy === 'function') {
              vfxCinematicDestroy(defSideOwner, defSlot, 'monster');
              vfxCinematicDestroy(atkOwner, atkSlot, 'monster');
            }
          }, 180);
          logMsg('Empate em ATK: ambos destruídos!');
        }
      } else {
        if (atkStats.atk > defStats.def) {
          defSide.gy.push(defender);
          defSide.monsters[defSlot] = null;
          setTimeout(() => {
            if (typeof vfxCinematicDestroy === 'function') vfxCinematicDestroy(defSideOwner, defSlot, 'monster');
          }, 180);
          logMsg(attacker.name + ' destruiu ' + defender.name + ' em Defesa!');
        } else if (atkStats.atk < defStats.def) {
          const diff = defStats.def - atkStats.atk;
          atkSide.lp = Math.max(0, atkSide.lp - diff);
          setTimeout(() => {
            if (typeof vfxCinematicDefense === 'function') vfxCinematicDefense(defSideOwner, defSlot, 'BLOQUEIO!');
          }, 160);
          logMsg('Defesa bloqueou! -' + diff + ' LP no atacante.');
        } else {
          setTimeout(() => {
            if (typeof vfxCinematicDefense === 'function') vfxCinematicDefense(defSideOwner, defSlot, 'DEFESA!');
          }, 160);
          logMsg('Empate na defesa!');
        }
      }

      if (wasFaceDown) {
        triggerFlipEffect(defSideOwner, defSlot, defender);
      }
    }
  }
  cancelSelection();
  checkLPWin();
}

function changeMonsterPosition(owner = 'player', slotIdx = null) {
  const idx = slotIdx !== null ? slotIdx : gameState.selectedFieldSlot;
  if (idx === null) return;
  const m = gameState[owner].monsters[idx];
  if (!m || m.faceDown || m.canChangePos) return;
  m.pos = m.pos === 'ATK' ? 'DEF' : 'ATK';
  m.canChangePos = true;
  if (typeof vfxCinematicPosition === 'function') {
    vfxCinematicPosition(owner, idx, m.pos);
  } else if (typeof playSound === 'function') {
    playSound('draw');
  }
  logMsg(getSideLabel(owner) + ' mudou ' + m.name + ' para ' + m.pos + '.');
  renderAll();
}

function flipSummonMonster(owner = 'player', slotIdx = null) {
  const idx = slotIdx !== null ? slotIdx : gameState.selectedFieldSlot;
  if (idx === null) return;
  const m = gameState[owner].monsters[idx];
  if (!m || !m.faceDown || m.canChangePos) return;
  m.faceDown = false;
  m.pos = 'ATK';
  m.canChangePos = true;
  if (typeof playSound === 'function') playSound('summon');
  logMsg('Flip Summon (' + getSideLabel(owner) + '): ' + m.name + '!');

  if (typeof playCutIn === 'function') {
    playCutIn(m, { kind: 'flip', owner: owner });
  }
  if (typeof vfxCinematicFlip === 'function') {
    vfxCinematicFlip(owner, idx, m.name);
  }

  triggerTrapHoleOnSummon(owner, idx);

  if (gameState[owner].monsters[idx] === m) {
    triggerFlipEffect(owner, idx, m);
  }

  renderAll();
}

/* ============================================================
   FASES & TURNOS
   ============================================================ */
function jumpToPhase(targetPhaseName) {
  if (gameState.winner || gameState.discardMode || isAITurn()) return;
  const targetIdx = PHASES.indexOf(targetPhaseName);
  if (targetIdx <= gameState.phaseIndex) return;

  cancelSelection();

  if (gameState.turn === 1 && gameState.turnOwner === 'player' && targetPhaseName === 'BATTLE') {
    logMsg('Turno 1: sem Battle Phase. Indo para End Phase.');
    endTurn();
    return;
  }

  if (targetPhaseName === 'END') {
    endTurn();
    return;
  }

  gameState.phaseIndex = targetIdx;
  renderAll();
}

function nextPhase() {
  if (gameState.winner || gameState.discardMode) return;
  cancelSelection();

  const nextIdx = gameState.phaseIndex + 1;

  if (gameState.turn === 1 && gameState.turnOwner === 'player'
      && nextIdx === PHASES.indexOf('BATTLE')) {
    logMsg('Turno 1: sem Battle Phase. Encerrando turno.');
    endTurn();
    return;
  }

  gameState.phaseIndex++;
  if (gameState.phaseIndex >= PHASES.length) {
    endTurn();
    return;
  }
  renderAll();
  if (isAITurn() && !gameState.winner) scheduleAI();
}

function enforceHandLimitForAI(owner) {
  const side = gameState[owner];
  while (side.hand.length > 6) {
    side.hand.sort((a, b) => (a.atk || 0) - (b.atk || 0));
    const discarded = side.hand.shift();
    side.gy.push(discarded);
    if (typeof vfxCinematicDiscard === 'function') vfxCinematicDiscard(owner);
    logMsg('End Phase: ' + getSideLabel(owner) + ' descartou ' + discarded.name + ' (limite 6).');
  }
}

function endTurn() {
  if (gameState.winner) return;
  const activeOwner = gameState.turnOwner;
  const activeSide = gameState[activeOwner];
  if (activeSide.hand.length > 6) {
    gameState.phaseIndex = PHASES.indexOf('END');
    if (activeOwner === 'player' && !isAITurn()) {
      gameState.discardMode = true;
      openEndPhaseDiscardModal();
      return;
    } else {
      enforceHandLimitForAI(activeOwner);
    }
  }
  completeTurnSwitch();
}

function completeTurnSwitch() {
  if (typeof killCutIn === 'function') killCutIn();
  if (typeof vfxClearAttackPreview === 'function') vfxClearAttackPreview();
  gameState.turnOwner = gameState.turnOwner === 'player' ? 'opp' : 'player';
  if (gameState.turnOwner === 'player') gameState.turn++;
  gameState.phaseIndex = 0;
  gameState.normalSummonUsed = false;
  gameState[gameState.turnOwner].monsters.forEach(m => {
    if (m) { m.hasAttacked = false; m.canChangePos = false; }
  });

  if (typeof vfxTurnBanner === 'function') {
    vfxTurnBanner(gameState.turnOwner, gameState.turn);
  }

  drawCard(gameState.turnOwner, true);
  gameState.phaseIndex = 1;
  renderAll();
  if (isAITurn() && !gameState.winner) scheduleAI();
}

function checkLPWin() {
  if (gameState.winner) return;
  if (gameState.player.lp <= 0) gameState.winner = 'opp';
  else if (gameState.opp.lp <= 0) gameState.winner = 'player';
  if (gameState.winner) openEndModal();
}

function isAITurn() {
  return gameState.mode === 'AIVAI' || (gameState.mode === 'PVE' && gameState.turnOwner === 'opp');
}

/* ============================================================
   MODAIS & RENDERIZAÇÃO
   ============================================================ */
function getCardTypeClass(card) {
  if (card.type === 'spell') return 'spell';
  if (card.type === 'trap') return 'trap';
  if (card.subType === 'effect') return 'effect';
  if (card.subType === 'fusion') return 'fusion';
  return 'normal';
}

function openModal(title, desc, buttons, previewCard = null, cardsGridList = null) {
  const titleEl = document.getElementById('modal-title');
  const descEl = document.getElementById('modal-desc');
  const previewEl = document.getElementById('modal-card-preview');
  const gridEl = document.getElementById('modal-cards-grid');

  if (previewCard) {
    titleEl.style.display = 'none';
    previewEl.style.display = 'flex';
    previewEl.className = 'card-preview-frame ' + getCardTypeClass(previewCard);

    if (typeof getPreviewCardHTML === 'function') {
      previewEl.innerHTML = getPreviewCardHTML(previewCard);
    } else {
      previewEl.textContent = previewCard.name;
    }
  } else {
    titleEl.style.display = 'block';
    titleEl.textContent = title;
    previewEl.style.display = 'none';
  }

  if (gridEl) {
    if (Array.isArray(cardsGridList) && cardsGridList.length > 0) {
      gridEl.style.display = 'flex';
      gridEl.innerHTML = '';
      cardsGridList.forEach(c => {
        const item = document.createElement('div');
        item.className = 'mini-card-item ' + getCardTypeClass(c);
        item.innerHTML = typeof getMiniCardHTML === 'function' ? getMiniCardHTML(c) : c.name;
        item.onclick = () => {
          openModal(c.name, '', [
            { label: '⬅ Voltar', action: () => openModal(title, desc, buttons, null, cardsGridList) },
            { label: 'Fechar', action: closeModal }
          ], c);
        };
        gridEl.appendChild(item);
      });
    } else {
      gridEl.style.display = 'none';
      gridEl.innerHTML = '';
    }
  }

  descEl.style.display = desc ? 'block' : 'none';
  descEl.textContent = desc;

  const box = document.getElementById('modal-buttons');
  box.innerHTML = '';
  buttons.forEach(b => {
    const btn = document.createElement('button');
    btn.textContent = b.label;
    btn.onclick = b.action;
    box.appendChild(btn);
  });

  const overlay = document.getElementById('modal-overlay');
  overlay.style.display = 'flex';
  overlay.setAttribute('aria-hidden', 'false');
}

function openEndModal() {
  if (typeof killCutIn === 'function') killCutIn();
  if (typeof vfxClearAttackPreview === 'function') vfxClearAttackPreview();
  const won = gameState.winner === 'player';
  recordDuelResult(won);
  if (typeof playSound === 'function') playSound(won ? 'win' : 'lose');
  if (typeof vfxDuelFinish === 'function') vfxDuelFinish(won);
  openModal('Fim de Duelo', 'Vitória de ' + getSideLabel(gameState.winner) + '!', [
    { label: 'Revanche Rápida', action: initGame },
    { label: 'Voltar ao Menu 1999', action: returnToMenu }
  ]);
}

function closeModal() {
  const overlay = document.getElementById('modal-overlay');
  overlay.style.display = 'none';
  overlay.setAttribute('aria-hidden', 'true');
}

function renderPhasePills() {
  const container = document.getElementById('phase-pills');
  if (!container) return;
  container.innerHTML = '';

  const currentIdx = gameState.phaseIndex;
  const isTurn1Player = gameState.turn === 1 && gameState.turnOwner === 'player';

  PHASES.forEach((ph, idx) => {
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'phase-pill';
    pill.textContent = PHASE_SHORT[ph] || ph;

    if (idx === currentIdx) pill.classList.add('active');
    else if (idx < currentIdx) pill.classList.add('done');

    const blockedBattle = isTurn1Player && ph === 'BATTLE';
    const clickable = !isAITurn() && !gameState.winner && !gameState.discardMode && idx > currentIdx && !blockedBattle;

    if (blockedBattle) pill.classList.add('locked');
    if (clickable) {
      pill.classList.add('clickable');
      pill.title = 'Ir para ' + ph;
      pill.onclick = () => jumpToPhase(ph);
    } else {
      pill.disabled = true;
    }

    container.appendChild(pill);
  });
}

function renderAll() {
  const container = document.getElementById('game-container');
  container.className = '';
  if (gameState.fieldSpell?.card.fieldTheme) {
    container.classList.add('field-' + gameState.fieldSpell.card.fieldTheme);
  }

  animateLP('opp', gameState.opp.lp);
  animateLP('player', gameState.player.lp);
  document.getElementById('opp-hand-count').textContent = gameState.opp.hand.length;
  document.getElementById('opp-deck-count').textContent = gameState.opp.deck.length;
  document.getElementById('opp-gy-count').textContent = gameState.opp.gy.length;
  document.getElementById('player-deck-count').textContent = gameState.player.deck.length;
  document.getElementById('player-gy-count').textContent = gameState.player.gy.length;

  const oppExEl = document.getElementById('opp-extra-count');
  const plyExEl = document.getElementById('player-extra-count');
  if (oppExEl) oppExEl.textContent = gameState.opp.extraDeck.length;
  if (plyExEl) plyExEl.textContent = gameState.player.extraDeck.length;

  const fsBar = document.getElementById('field-spell-bar');
  if (gameState.fieldSpell) {
    fsBar.className = 'field-spell-bar active';
    fsBar.textContent = '🌍 CAMPO: ' + gameState.fieldSpell.card.name + ' — ' + gameState.fieldSpell.card.desc;
  } else {
    fsBar.className = 'field-spell-bar empty';
    fsBar.textContent = '[ SISTEMA HOLOGRÁFICO: SEM CAMPO ATIVO ]';
  }

  document.getElementById('turn-num').textContent = gameState.turn;
  document.getElementById('turn-owner').textContent = gameState.mode === 'AIVAI'
    ? (gameState.turnOwner === 'player' ? 'TURNO IA 1' : 'TURNO IA 2')
    : (gameState.turnOwner === 'player' ? 'SEU TURNO' : 'TURNO IA');
  document.getElementById('phase-bar').classList.toggle('opponent-turn', gameState.turnOwner === 'opp');
  renderPhasePills();

  renderST('opp-st-field', gameState.opp.st, 'opp');
  renderST('player-st-field', gameState.player.st, 'player');
  renderMonsters('opp-monster-field', gameState.opp, 'opp');
  renderMonsters('player-monster-field', gameState.player, 'player');
  renderHand();

  const phase = PHASES[gameState.phaseIndex];
  const selM = gameState.selectedFieldSlot !== null
    ? gameState.player.monsters[gameState.selectedFieldSlot]
    : null;
  const oppHasM = gameState.opp.monsters.some(Boolean);
  const canDirect = phase === 'BATTLE' && selM && !selM.faceDown && selM.pos === 'ATK' && !selM.hasAttacked && !oppHasM && !isAITurn();

  const oppBar = document.getElementById('opp-info-bar');
  if (oppBar) oppBar.classList.toggle('direct-targetable', Boolean(canDirect));

  document.getElementById('direct-attack-btn').style.display = canDirect ? 'inline-block' : 'none';
  document.getElementById('confirm-tribute-btn').style.display = gameState.tributeRequired > 0 ? 'inline-block' : 'none';
  document.getElementById('cancel-action-btn').style.display = (gameState.tributeRequired > 0 || gameState.selectedFieldSlot !== null) ? 'inline-block' : 'none';
  const fa = document.getElementById('field-actions');
  if (selM && gameState.turnOwner === 'player' && !isAITurn()) {
    fa.style.display = 'flex';
    const isMain = (phase === 'MAIN 1' || phase === 'MAIN 2');
    document.getElementById('flip-summon-btn').style.display = (isMain && selM.faceDown && !selM.canChangePos) ? 'inline-block' : 'none';
    document.getElementById('change-pos-btn').style.display = (isMain && !selM.faceDown && !selM.canChangePos) ? 'inline-block' : 'none';
  } else {
    fa.style.display = 'none';
  }
  document.getElementById('next-phase-btn').disabled = isAITurn() || Boolean(gameState.winner) || gameState.discardMode;

  if (typeof vfxPhaseBanner === 'function') {
    vfxPhaseBanner(PHASES[gameState.phaseIndex], gameState.phaseIndex);
  }
}

function renderST(elId, slots, owner) {
  const el = document.getElementById(elId);
  el.innerHTML = '';
  slots.forEach((c, i) => {
    const div = document.createElement('div');
    let cls = 'slot st-slot';
    if (c) {
      cls += ' occupied';
      if (owner === 'player' && c.type === 'spell') cls += ' card-spell';
    }
    div.className = cls;
    div.textContent = c ? (owner === 'player' ? ((c.icon || '𓂀') + ' SET') : '𓂀 SET') : '';
    if (owner === 'player') {
      div.onclick = () => onSTSlotClick('player', i);
    }
    el.appendChild(div);
  });
}

function renderMonsters(elId, side, owner) {
  const el = document.getElementById(elId);
  el.innerHTML = '';
  const oppOwner = gameState.turnOwner === 'player' ? 'opp' : 'player';
  const phase = PHASES[gameState.phaseIndex];

  side.monsters.forEach((m, i) => {
    const div = document.createElement('div');
    div.className = 'slot';

    if (m) {
      const sub = m.subType === 'fusion' ? 'card-fusion' : (m.subType === 'effect' ? 'card-effect' : 'card-normal');
      div.classList.add('occupied', sub, m.faceDown ? 'face-down' : (m.pos === 'ATK' ? 'atk-pos' : 'def-pos'));
      if (m.hasAttacked) div.classList.add('has-attacked');

      if (phase === 'BATTLE' && owner === gameState.turnOwner && !m.faceDown && m.pos === 'ATK' && !m.hasAttacked && !isAITurn()) {
        div.classList.add('can-attack');
      }

      if (owner === 'player' && gameState.selectedFieldSlot === i) div.classList.add('selected');
      if (owner === 'player' && gameState.tributeSelected.includes(i)) div.classList.add('tribute-selected');
      if (gameState.attackTargetMode && owner === oppOwner) div.classList.add('targetable');

      if (typeof getSlotCardHTML === 'function') {
        if (m.faceDown) {
          div.innerHTML = getSlotCardHTML(m, 0, 0, m.pos, true);
        } else {
          const st = getEffectiveStats(m, owner);
          div.innerHTML = getSlotCardHTML(m, st.atk, st.def, m.pos, false);
        }
      } else {
        if (m.faceDown) {
          div.innerHTML =
            '<div class="monster-name">𓂀</div>' +
            '<div class="monster-pos">' + m.pos + '</div>';
        } else {
          const st = getEffectiveStats(m, owner);
          div.innerHTML =
            '<div class="monster-name">' + m.name + '</div>' +
            '<div class="monster-pos">' + m.pos + '</div>' +
            '<div class="monster-stats">' + st.atk + '/' + st.def + '</div>';
        }
      }
    }

    div.onmouseenter = () => {
      if (gameState.attackTargetMode && owner !== gameState.turnOwner && m && gameState.selectedFieldSlot !== null && typeof vfxPreviewAttack === 'function') {
        const info = getAttackPreviewInfo('player', gameState.selectedFieldSlot, owner, i);
        vfxPreviewAttack('player', gameState.selectedFieldSlot, owner, i, info.label, info.outcome);
      }
    };

    div.onclick = () => onMonsterSlotClick(owner, i);
    el.appendChild(div);
  });

  if (typeof vfxAnimateNewCards === 'function') vfxAnimateNewCards(elId, side);
}

function renderHand() {
  const el = document.getElementById('player-hand');
  document.getElementById('hand-count').textContent = gameState.player.hand.length;
  el.innerHTML = '';

  gameState.player.hand.forEach((card, idx) => {
    const div = document.createElement('div');
    div.className = 'hand-card ' + getCardTypeClass(card);

    if (typeof getHandCardHTML === 'function') {
      div.innerHTML = getHandCardHTML(card);
    } else {
      const badge = card.type === 'monster'
        ? '★' + card.level
        : (card.subType === 'fusion_spell' ? 'FUSÃO' : card.type.toUpperCase());
      const stats = card.type === 'monster'
        ? (card.atk + '/' + card.def)
        : 'EFEITO';
      div.innerHTML =
        '<div class="card-name">' + card.name + '</div>' +
        '<div class="card-level">' + badge + '</div>' +
        '<div class="card-stats">' + stats + '</div>';
    }

    div.onclick = () => onHandCardClick(idx);
    el.appendChild(div);
  });
}