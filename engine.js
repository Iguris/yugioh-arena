const PHASES = ['DRAW', 'MAIN 1', 'BATTLE', 'MAIN 2', 'END'];

let gameState = {
  mode: 'PVE',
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
  player: { lp: 4000, deck: [], hand: [], monsters: Array(5).fill(null), st: Array(5).fill(null), gy: [] },
  opp:    { lp: 4000, deck: [], hand: [], monsters: Array(5).fill(null), st: Array(5).fill(null), gy: [] }
};

/* Timers da animação de LP (correção #4) */
const _lpAnimTimers = { player: null, opp: null };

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
  if (typeof stopEgyptianBGM === 'function') stopEgyptianBGM();
  closeModal();
  document.getElementById('main-menu').style.display = 'flex';
}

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

/* ============================================================
   animateLP — corrigido (bugs #4 e #5):
   - cancela interval anterior por owner
   - limpa AMBAS as classes antes de aplicar a nova
   ============================================================ */
function animateLP(owner, targetLP) {
  if (_lpAnimTimers[owner]) {
    clearInterval(_lpAnimTimers[owner]);
    _lpAnimTimers[owner] = null;
  }

  const startLP = gameState.displayedLP[owner];
  const lpEl = document.getElementById(owner + '-lp');
  const delta = targetLP - startLP;

  if (delta === 0) {
    if (lpEl) lpEl.textContent = targetLP;
    return;
  }

  const bar = document.getElementById(owner + '-info-bar');
  const cls = delta < 0 ? 'lp-damage' : 'lp-heal';
  if (bar) {
    bar.classList.remove('lp-damage', 'lp-heal');
    bar.classList.add(cls);
  }

  if (delta < 0) {
    triggerScreenShake();
    if (typeof vfxDamageFlash === 'function') vfxDamageFlash();
  }
  if (typeof vfxDamageNumber === 'function') vfxDamageNumber(owner, delta);

  let step = 0;
  const steps = 14;
  _lpAnimTimers[owner] = setInterval(() => {
    step++;
    const val = Math.round(startLP + (delta * (step / steps)));
    gameState.displayedLP[owner] = val;
    if (lpEl) lpEl.textContent = val;
    if (step % 2 === 0 && typeof playSound === 'function') playSound('lp_tick');
    if (step >= steps) {
      clearInterval(_lpAnimTimers[owner]);
      _lpAnimTimers[owner] = null;
      gameState.displayedLP[owner] = targetLP;
      if (lpEl) lpEl.textContent = targetLP;
      if (bar) bar.classList.remove(cls);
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
    player: { lp: 4000, deck: createDeck(gameState.playerDeckKey), hand: [], monsters: Array(5).fill(null), st: Array(5).fill(null), gy: [] },
    opp:    { lp: 4000, deck: createDeck(gameState.oppDeckKey), hand: [], monsters: Array(5).fill(null), st: Array(5).fill(null), gy: [] }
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
  if (gameState.mode === 'AIVAI' && !gameState.winner) scheduleAI();
}

function inspectZone(owner, zoneType) {
  const label = getSideLabel(owner);
  if (zoneType === 'gy') {
    const list = gameState[owner].gy;
    const text = list.length ? list.map(c => '• ' + c.name).join('\n') : 'Nenhuma carta no Cemitério.';
    openModal('Cemitério (' + label + ')', text, [{ label: 'Fechar', action: closeModal }]);
  } else if (zoneType === 'extra') {
    const text = FUSION_MONSTERS.map(f => '• ' + f.name + ' (ATK ' + f.atk + ' / DEF ' + f.def + ')').join('\n');
    openModal('Extra Deck 1999 (' + label + ')', text, [{ label: 'Fechar', action: closeModal }]);
  }
}

function inspectSelectedMonster() {
  const idx = gameState.selectedFieldSlot;
  if (idx === null) return;
  const m = gameState.player.monsters[idx];
  if (m) openModal(m.name, '', [{ label: 'Fechar', action: closeModal }], m);
}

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

    if (monster.name === 'Irmãs de Lady Harpia') {
      const harpieCount = side.monsters.filter(m => m && m.name === 'Lady Harpia').length;
      if (harpieCount > 0) { atk += 500 * harpieCount; def += 500 * harpieCount; }
    }

    if (monster.name === 'Dragão de Estimação da Harpia') {
      const harpieCount = side.monsters.filter(m => m && m.name === 'Lady Harpia').length;
      atk += 300 * harpieCount;
      def += 300 * harpieCount;
    }

    if (monster.name && monster.name !== 'Senhor dos Dragões' && monster.name.toLowerCase().includes('dragão')) {
      const lordCount = side.monsters.filter(m => m && m.name === 'Senhor dos Dragões').length;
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
    openModal(card.name, '', [
      { label: 'Ativar Magia', action: () => { closeModal(); activateSpell('player', index); } },
      { label: 'Baixar no Campo', action: () => { closeModal(); setSpellOrTrap('player', index); } },
      { label: 'Cancelar', action: closeModal }
    ], card);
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

  tributeSlots.forEach(s => {
    if (side.monsters[s]) {
      side.gy.push(side.monsters[s]);
      side.monsters[s] = null;
    }
  });

  const slot = side.monsters.findIndex(m => m === null);
  if (slot === -1) return;

  side.hand.splice(handIndex, 1);
  side.monsters[slot] = { ...card, pos, faceDown, hasAttacked: false, canChangePos: false };

  if (owner === gameState.turnOwner) gameState.normalSummonUsed = true;
  if (typeof playSound === 'function') playSound('summon');
  logMsg(getSideLabel(owner) + (faceDown ? ' baixou um monstro' : ' invocou ' + card.name) + ' em ' + pos + '.');

  if (typeof playCutIn === 'function') {
    playCutIn(card, { kind: faceDown ? 'set' : 'summon', owner: owner });
  }

  if (!faceDown) {
    triggerTrapHoleOnSummon(owner, slot);
  }

  cancelSelection();
}

/* ============================================================
   CORREÇÃO #1 — timing de armadilha
   Antes: s.setTurn < gameState.turn  (bloqueia no ciclo certo)
   Agora: s.setTurn < gameState.turn || s.setBy !== gameState.turnOwner
   ============================================================ */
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

  if (typeof playSound === 'function') playSound('trap');
  logMsg('ARMADILHA: Buraco Armadilha destruiu ' + summoned.name + '!');

  if (typeof playCutIn === 'function') {
    playCutIn(trap, { kind: 'trap', owner: oppOwner });
  }

  summonedSide.gy.push(summoned);
  summonedSide.monsters[slotIdx] = null;

  if (typeof playSound === 'function') playSound('destroy');
}

function triggerFlipEffect(owner, slotIdx) {
  const m = gameState[owner].monsters[slotIdx];
  if (!m) return;

  const oppOwner = owner === 'player' ? 'opp' : 'player';
  const oppSide = gameState[oppOwner];

  if (m.name === 'Inseto Devorador de Homens') {
    m.flipBonus = (m.flipBonus || 0) + 500;
    logMsg('Efeito FLIP: ' + m.name + ' ganhou +500 ATK/DEF!');
    if (typeof playSound === 'function') playSound('summon');
  }

  if (m.name === 'Mago do Tempo') {
    const oppMonsters = oppSide.monsters
      .map((mon, i) => mon ? i : -1)
      .filter(i => i !== -1);
    if (oppMonsters.length > 0) {
      const targetSlot = oppMonsters[0];
      const target = oppSide.monsters[targetSlot];
      oppSide.gy.push(target);
      oppSide.monsters[targetSlot] = null;
      logMsg('Efeito FLIP: ' + m.name + ' destruiu ' + target.name + '!');
      if (typeof playSound === 'function') playSound('destroy');
    }
  }
}

/* ============================================================
   setSpellOrTrap — correção #1: adiciona setBy
   ============================================================ */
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

  cancelSelection();
}

function activateSpell(owner, handIndex) {
  const side = gameState[owner];
  const oppOwner = owner === 'player' ? 'opp' : 'player';
  const oppSide = gameState[oppOwner];
  const card = side.hand[handIndex];
  if (!card) return;

  if (card.effect === 'fusion_summon') {
    const fieldPool = side.monsters
      .map((m, i) => m ? { src: 'field', idx: i, name: m.name } : null)
      .filter(Boolean);
    const handPool = side.hand
      .map((c, i) => (i !== handIndex && c.type === 'monster') ? { src: 'hand', idx: i, name: c.name } : null)
      .filter(Boolean);

    const combo = findFusionCombo([...fieldPool, ...handPool]);
    if (!combo) {
      logMsg('Polimerização: nenhum par de materiais válido encontrado!');
      cancelSelection();
      return;
    }

    const fieldMaterialsCount = combo.materials.filter(m => m.src === 'field').length;
    const hasEmptySlot = side.monsters.some(m => m === null);
    if (fieldMaterialsCount === 0 && !hasEmptySlot) {
      logMsg('Polimerização: sem espaço no campo para a Fusão!');
      cancelSelection();
      return;
    }

    const handRemovals = [handIndex];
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

    side.monsters[empty] = {
      ...combo.result,
      uid: combo.result.id + '_' + Date.now(),
      pos: 'ATK',
      faceDown: false,
      hasAttacked: false,
      canChangePos: false
    };
    if (typeof playSound === 'function') playSound('fusion');
    logMsg('FUSÃO! ' + getSideLabel(owner) + ' invocou ' + combo.result.name + '!');

    if (typeof playCutIn === 'function') {
      playCutIn(card, { kind: 'spell', owner: owner });
      playCutIn(combo.result, { kind: 'fusion', owner: owner });
    }

    cancelSelection();
    return;
  }

  side.hand.splice(handIndex, 1);
  if (typeof playSound === 'function') playSound('spell');
  logMsg(getSideLabel(owner) + ' ativou ' + card.name + '!');

  if (typeof playCutIn === 'function') {
    playCutIn(card, { kind: 'spell', owner: owner });
  }

  if (card.effect === 'destroy_all') {
    [side, oppSide].forEach(s => s.monsters.forEach((m, i) => {
      if (m) { s.gy.push(m); s.monsters[i] = null; }
    }));
    if (typeof playSound === 'function') playSound('destroy');
    side.gy.push(card);
  } else if (card.effect === 'destroy_opp_monsters') {
    oppSide.monsters.forEach((m, i) => {
      if (m) { oppSide.gy.push(m); oppSide.monsters[i] = null; }
    });
    if (typeof playSound === 'function') playSound('destroy');
    side.gy.push(card);
  } else if (card.effect === 'destroy_lowest') {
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
      oppSide.gy.push(t);
      oppSide.monsters[lowIdx] = null;
      if (typeof playSound === 'function') playSound('destroy');
      logMsg('Fissura destruiu ' + t.name + '!');
    }
    side.gy.push(card);
  } else if (card.effect === 'draw_2') {
    drawCard(owner);
    drawCard(owner);
    side.gy.push(card);
  } else if (card.effect === 'heal_1000') {
    side.lp += 1000;
    side.gy.push(card);
  } else if (card.subType === 'field') {
    if (gameState.fieldSpell) {
      gameState[gameState.fieldSpell.owner].gy.push(gameState.fieldSpell.card);
    }
    gameState.fieldSpell = { card, owner };
  }

  cancelSelection();
  checkLPWin();
}

/* ============================================================
   CORREÇÃO #2 — ativar magia baixada no campo (ST zone)
   ============================================================ */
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

function activateSetSpell(owner, stIdx) {
  const side = gameState[owner];
  const card = side.st[stIdx];
  if (!card || card.type !== 'spell') return;

  side.st[stIdx] = null;
  side.hand.unshift(card);
  activateSpell(owner, 0);

  /* Se a ativação falhou, o card ainda está em hand[0] — devolve ao ST */
  if (side.hand[0] === card) {
    side.hand.shift();
    side.st[stIdx] = card;
    renderAll();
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
    /* CORREÇÃO #3 — usa gameState[owner] em vez de gameState.opp hardcoded */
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
      const st = getEffectiveStats(m, 'player');
      if (!oppHasM) {
        vfxPreviewAttack('player', slotIdx, 'opp', null, 'Direto -' + st.atk + ' LP');
      } else {
        const firstTarget = gameState.opp.monsters.findIndex(Boolean);
        if (firstTarget !== -1) {
          vfxPreviewAttack('player', slotIdx, 'opp', firstTarget, 'ATK ' + st.atk);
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

/* ============================================================
   CORREÇÃO #1 — triggerTrapOnAttack com setBy
   ============================================================ */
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
  if (typeof playSound === 'function') playSound('trap');
  logMsg('ARMADILHA: ' + trap.name + '!');

  if (typeof playCutIn === 'function') {
    playCutIn(trap, { kind: 'trap', owner: defOwner });
  }

  if (trap.effect === 'mirror_force') {
    atkSide.monsters.forEach((m, i) => {
      if (m && m.pos === 'ATK') { atkSide.gy.push(m); atkSide.monsters[i] = null; }
    });
    if (typeof playSound === 'function') playSound('destroy');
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
  const defSideOwner = atkOwner === 'player' ? 'opp' : 'player';
  const atkStats = getEffectiveStats(attacker, atkOwner);

  if (typeof vfxAttackArrow === 'function') {
    let arrowText = '';
    if (defSlot === null) {
      arrowText = 'Direto -' + atkStats.atk + ' LP';
    } else {
      const defMon = gameState[defSideOwner].monsters[defSlot];
      if (defMon && !defMon.faceDown) {
        const defSt = getEffectiveStats(defMon, defSideOwner);
        const targetVal = defMon.pos === 'ATK' ? defSt.atk : defSt.def;
        arrowText = atkStats.atk + ' ⚔ ' + targetVal;
      } else {
        arrowText = 'ATK ' + atkStats.atk + ' ⚔ ?';
      }
    }
    vfxAttackArrow(atkOwner, atkSlot, defSideOwner, defSlot, arrowText);
  }

  if (!triggerTrapOnAttack(defSideOwner, atkOwner, atkSlot)) {
    if (typeof playSound === 'function') playSound('attack');
    if (defSlot === null) {
      gameState[defSideOwner].lp = Math.max(0, gameState[defSideOwner].lp - atkStats.atk);
      logMsg(attacker.name + ' atacou diretamente (-' + atkStats.atk + ' LP)!');
    } else {
      const defSide = gameState[defSideOwner];
      const defender = defSide.monsters[defSlot];
      if (!defender) return;
      const wasFaceDown = defender.faceDown;
      defender.faceDown = false;

      if (wasFaceDown && typeof playCutIn === 'function') {
        playCutIn(defender, { kind: 'flip', owner: defSideOwner });
      }

      const defStats = getEffectiveStats(defender, defSideOwner);

      if (defender.pos === 'ATK') {
        if (atkStats.atk > defStats.atk) {
          const diff = atkStats.atk - defStats.atk;
          defSide.lp = Math.max(0, defSide.lp - diff);
          defSide.gy.push(defender);
          defSide.monsters[defSlot] = null;
          if (typeof playSound === 'function') playSound('destroy');
          logMsg(attacker.name + ' destruiu ' + defender.name + ' (-' + diff + ' LP)!');
        } else if (atkStats.atk < defStats.atk) {
          const diff = defStats.atk - atkStats.atk;
          atkSide.lp = Math.max(0, atkSide.lp - diff);
          atkSide.gy.push(attacker);
          atkSide.monsters[atkSlot] = null;
          if (typeof playSound === 'function') playSound('destroy');
          logMsg(defender.name + ' repeliu ' + attacker.name + ' (-' + diff + ' LP)!');
        } else {
          defSide.gy.push(defender);
          defSide.monsters[defSlot] = null;
          atkSide.gy.push(attacker);
          atkSide.monsters[atkSlot] = null;
          if (typeof playSound === 'function') playSound('destroy');
          logMsg('Empate em ATK: ambos destruídos!');
        }
      } else {
        if (atkStats.atk > defStats.def) {
          defSide.gy.push(defender);
          defSide.monsters[defSlot] = null;
          if (typeof playSound === 'function') playSound('destroy');
          logMsg(attacker.name + ' destruiu ' + defender.name + ' em Defesa!');
        } else if (atkStats.atk < defStats.def) {
          const diff = defStats.def - atkStats.atk;
          atkSide.lp = Math.max(0, atkSide.lp - diff);
          logMsg('Defesa bloqueou! -' + diff + ' LP no atacante.');
        } else {
          logMsg('Empate na defesa!');
        }
      }

      if (wasFaceDown && defSide.monsters[defSlot] === defender) {
        triggerFlipEffect(defSideOwner, defSlot);
      }
    }
  }
  cancelSelection();
  checkLPWin();
}

function changeMonsterPosition() {
  const idx = gameState.selectedFieldSlot;
  if (idx === null) return;
  const m = gameState.player.monsters[idx];
  if (!m || m.faceDown || m.canChangePos) return;
  m.pos = m.pos === 'ATK' ? 'DEF' : 'ATK';
  m.canChangePos = true;
  if (typeof playSound === 'function') playSound('draw');
  renderAll();
}

function flipSummonMonster() {
  const idx = gameState.selectedFieldSlot;
  if (idx === null) return;
  const m = gameState.player.monsters[idx];
  if (!m || !m.faceDown) return;
  m.faceDown = false;
  m.pos = 'ATK';
  m.canChangePos = true;
  if (typeof playSound === 'function') playSound('summon');
  logMsg('Flip Summon: ' + m.name + '!');

  if (typeof playCutIn === 'function') {
    playCutIn(m, { kind: 'flip', owner: 'player' });
  }

  triggerTrapHoleOnSummon('player', idx);

  if (gameState.player.monsters[idx] === m) {
    triggerFlipEffect('player', idx);
  }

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

/* ============================================================
   CORREÇÃO #6 — guarda scheduleAI quando winner está definido
   ============================================================ */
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

function getCardTypeClass(card) {
  if (card.type === 'spell') return 'spell';
  if (card.type === 'trap') return 'trap';
  if (card.subType === 'effect') return 'effect';
  if (card.subType === 'fusion') return 'fusion';
  return 'normal';
}

function openModal(title, desc, buttons, previewCard = null) {
  const titleEl = document.getElementById('modal-title');
  const descEl = document.getElementById('modal-desc');
  const previewEl = document.getElementById('modal-card-preview');

  if (previewCard) {
    titleEl.style.display = 'none';
    previewEl.style.display = 'flex';
    previewEl.className = 'card-preview-frame ' + getCardTypeClass(previewCard);

    if (typeof getPreviewCardHTML === 'function') {
      previewEl.innerHTML = getPreviewCardHTML(previewCard);
    } else {
      const stars = previewCard.type === 'monster'
        ? '★'.repeat(Math.min(previewCard.level, 12))
        : (previewCard.type === 'spell' ? '[MAGIA]' : '[ARMADILHA]');
      const footer = previewCard.type === 'monster'
        ? 'ATK/' + previewCard.atk + '  DEF/' + previewCard.def
        : (previewCard.attr || 'EFEITO');
      previewEl.innerHTML =
        '<div class="preview-header"><span>' + previewCard.name + '</span><span>' + (previewCard.attr || '') + '</span></div>' +
        '<div class="preview-stars">' + stars + '</div>' +
        '<div class="preview-art">' + (previewCard.icon || '𓂀') + '</div>' +
        '<div class="preview-lore">' + previewCard.desc + '</div>' +
        '<div class="preview-footer">' + footer + '</div>';
    }
  } else {
    titleEl.style.display = 'block';
    titleEl.textContent = title;
    previewEl.style.display = 'none';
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

  document.getElementById('modal-overlay').style.display = 'flex';
}

function openEndModal() {
  if (typeof killCutIn === 'function') killCutIn();
  if (typeof vfxClearAttackPreview === 'function') vfxClearAttackPreview();
  const won = gameState.winner === 'player';
  if (typeof playSound === 'function') playSound(won ? 'win' : 'lose');
  openModal('Fim de Duelo', 'Vitória de ' + getSideLabel(gameState.winner) + '!', [
    { label: 'Revanche Rápida', action: initGame },
    { label: 'Voltar ao Menu 1999', action: returnToMenu }
  ]);
}

function closeModal() {
  document.getElementById('modal-overlay').style.display = 'none';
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
  document.getElementById('current-phase').textContent = PHASES[gameState.phaseIndex];
  document.getElementById('phase-bar').classList.toggle('opponent-turn', gameState.turnOwner === 'opp');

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
  const canDirect = phase === 'BATTLE' && selM && !selM.faceDown && selM.pos === 'ATK' && !selM.hasAttacked && !oppHasM;

  const oppBar = document.getElementById('opp-info-bar');
  if (oppBar) oppBar.classList.toggle('direct-targetable', canDirect);

  document.getElementById('direct-attack-btn').style.display = canDirect ? 'inline-block' : 'none';
  document.getElementById('confirm-tribute-btn').style.display = gameState.tributeRequired > 0 ? 'inline-block' : 'none';
  document.getElementById('cancel-action-btn').style.display = (gameState.tributeRequired > 0 || gameState.selectedFieldSlot !== null) ? 'inline-block' : 'none';
  const fa = document.getElementById('field-actions');
  if (selM && gameState.turnOwner === 'player' && !isAITurn()) {
    fa.style.display = 'flex';
    const isMain = (phase === 'MAIN 1' || phase === 'MAIN 2');
    document.getElementById('flip-summon-btn').style.display = (isMain && selM.faceDown) ? 'inline-block' : 'none';
    document.getElementById('change-pos-btn').style.display = (isMain && !selM.faceDown) ? 'inline-block' : 'none';
  } else {
    fa.style.display = 'none';
  }
  document.getElementById('next-phase-btn').disabled = isAITurn() || Boolean(gameState.winner) || gameState.discardMode;

  if (typeof vfxPhaseBanner === 'function') {
    vfxPhaseBanner(PHASES[gameState.phaseIndex], gameState.phaseIndex);
  }
}

/* ============================================================
   CORREÇÃO #2 — renderST agora recebe owner e adiciona onclick
   ============================================================ */
function renderST(elId, slots, owner) {
  const el = document.getElementById(elId);
  el.innerHTML = '';
  slots.forEach((c, i) => {
    const div = document.createElement('div');
    div.className = 'st-slot' + (c ? ' occupied' : '');
    div.textContent = c ? '𓂀 SET' : '';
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
        const attacker = gameState.player.monsters[gameState.selectedFieldSlot];
        if (!attacker) return;
        const atkSt = getEffectiveStats(attacker, 'player');
        let label = 'ATK ' + atkSt.atk + ' ⚔ ?';
        if (!m.faceDown) {
          const defSt = getEffectiveStats(m, owner);
          const defVal = m.pos === 'ATK' ? defSt.atk : defSt.def;
          label = atkSt.atk + ' ⚔ ' + defVal;
        }
        vfxPreviewAttack('player', gameState.selectedFieldSlot, owner, i, label);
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