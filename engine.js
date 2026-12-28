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
  displayedLP: { player: 4000, opp: 4000 },
  player: { lp: 4000, deck: [], hand: [], monsters: Array(5).fill(null), st: Array(5).fill(null), gy: [] },
  opp:    { lp: 4000, deck: [], hand: [], monsters: Array(5).fill(null), st: Array(5).fill(null), gy: [] }
};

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
  if (side === 'player') {
    gameState.playerDeckKey = charKey;
  } else {
    gameState.oppDeckKey = charKey;
  }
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

function animateLP(owner, targetLP) {
  const startLP = gameState.displayedLP[owner];
  const lpEl = document.getElementById(owner + '-lp');
  if (startLP === targetLP) {
    if (lpEl) lpEl.textContent = targetLP;
    return;
  }
  const bar = document.getElementById(owner + '-info-bar');
  const cls = targetLP < startLP ? 'lp-damage' : 'lp-heal';
  if (bar) bar.classList.add(cls);
  if (targetLP < startLP) triggerScreenShake();

  let step = 0;
  const steps = 14;
  const timer = setInterval(() => {
    step++;
    const val = Math.round(startLP + ((targetLP - startLP) * (step / steps)));
    gameState.displayedLP[owner] = val;
    if (lpEl) lpEl.textContent = val;
    if (step % 2 === 0 && typeof playSound === 'function') playSound('lp_tick');
    if (step >= steps) {
      clearInterval(timer);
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

  logMsg('Mão inicial: 5 cartas + 1 saque por turno. Limite de 6 na End Phase.');
  renderAll();
  if (gameState.mode === 'AIVAI') scheduleAI();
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

function getEffectiveStats(monster) {
  let atk = monster.atk;
  let def = monster.def;
  const fs = gameState.fieldSpell;
  if (fs) {
    if (fs.card.effect === 'field_yami' && monster.attr === 'DARK') { atk += 300; def += 300; }
    if (fs.card.effect === 'field_forest' && monster.attr === 'EARTH') { atk += 300; def += 300; }
    if (fs.card.effect === 'field_mountain' && (monster.attr === 'LIGHT' || monster.attr === 'WIND')) { atk += 300; def += 300; }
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
  cancelSelection();
}

function setSpellOrTrap(owner, handIndex) {
  const side = gameState[owner];
  const slot = side.st.findIndex(s => s === null);
  if (slot === -1) return;
  const card = side.hand.splice(handIndex, 1)[0];
  side.st[slot] = { ...card, setTurn: gameState.turn };
  if (typeof playSound === 'function') playSound('draw');
  logMsg(getSideLabel(owner) + ' baixou uma carta Mágica/Armadilha.');
  cancelSelection();
}

function activateSpell(owner, handIndex) {
  const side = gameState[owner];
  const oppOwner = owner === 'player' ? 'opp' : 'player';
  const oppSide = gameState[oppOwner];
  const card = side.hand[handIndex];
  if (!card) return;

  if (card.effect === 'fusion_summon') {
    const mons = side.monsters.map((m, i) => m ? i : -1).filter(i => i !== -1);
    if (mons.length < 2) {
      logMsg('Precisa de 2 monstros no campo para Polimerização!');
      return;
    }
    side.hand.splice(handIndex, 1);
    side.gy.push(card);
    for (let k = 0; k < 2; k++) {
      side.gy.push(side.monsters[mons[k]]);
      side.monsters[mons[k]] = null;
    }
    const tpl = FUSION_MONSTERS[Math.floor(Math.random() * FUSION_MONSTERS.length)];
    const empty = side.monsters.findIndex(m => m === null);
    side.monsters[empty] = {
      ...tpl,
      uid: tpl.id + '_' + Date.now(),
      pos: 'ATK',
      faceDown: false,
      hasAttacked: false,
      canChangePos: false
    };
    if (typeof playSound === 'function') playSound('fusion');
    logMsg('FUSÃO! ' + getSideLabel(owner) + ' invocou ' + tpl.name + '!');
    cancelSelection();
    return;
  }

  side.hand.splice(handIndex, 1);
  if (typeof playSound === 'function') playSound('spell');
  logMsg(getSideLabel(owner) + ' ativou ' + card.name + '!');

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
        const st = getEffectiveStats(m);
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
    if (gameState.selectedFieldSlot !== null) {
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
  const trapIdx = defSide.st.findIndex(s => s && s.type === 'trap' && s.setTurn < gameState.turn);
  if (trapIdx === -1) return false;
  const trap = defSide.st[trapIdx];
  const stats = getEffectiveStats(attacker);
  if (trap.effect === 'trap_hole' && stats.atk < 1000) return false;

  defSide.st[trapIdx] = null;
  defSide.gy.push(trap);
  if (typeof playSound === 'function') playSound('trap');
  logMsg('ARMADILHA: ' + trap.name + '!');

  if (trap.effect === 'trap_hole') {
    atkSide.gy.push(attacker);
    atkSide.monsters[atkSlot] = null;
    if (typeof playSound === 'function') playSound('destroy');
    return true;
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

  if (!triggerTrapOnAttack(defSideOwner, atkOwner, atkSlot)) {
    if (typeof playSound === 'function') playSound('attack');
    const atkStats = getEffectiveStats(attacker);
    if (defSlot === null) {
      gameState[defSideOwner].lp = Math.max(0, gameState[defSideOwner].lp - atkStats.atk);
      logMsg(attacker.name + ' atacou diretamente (-' + atkStats.atk + ' LP)!');
    } else {
      const defSide = gameState[defSideOwner];
      const defender = defSide.monsters[defSlot];
      if (!defender) return;
      defender.faceDown = false;
      const defStats = getEffectiveStats(defender);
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
  renderAll();
}

function nextPhase() {
  if (gameState.winner || gameState.discardMode) return;
  cancelSelection();
  gameState.phaseIndex++;
  if (gameState.phaseIndex >= PHASES.length) {
    endTurn();
    return;
  }
  renderAll();
  if (isAITurn()) scheduleAI();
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

function completeTurnSwitch() {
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
  if (isAITurn()) scheduleAI();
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
    const stars = previewCard.type === 'monster' ? '★'.repeat(Math.min(previewCard.level, 12)) : (previewCard.type === 'spell' ? '[MAGIA]' : '[ARMADILHA]');
    const footer = previewCard.type === 'monster' ? 'ATK/' + previewCard.atk + '  DEF/' + previewCard.def : (previewCard.attr || 'EFEITO');
    previewEl.innerHTML =
      '<div class="preview-header"><span>' + previewCard.name + '</span><span>' + (previewCard.attr || '') + '</span></div>' +
      '<div class="preview-stars">' + stars + '</div>' +
      '<div class="preview-art">' + (previewCard.icon || '𓂀') + '</div>' +
      '<div class="preview-lore">' + previewCard.desc + '</div>' +
      '<div class="preview-footer">' + footer + '</div>';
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

  renderST('opp-st-field', gameState.opp.st);
  renderST('player-st-field', gameState.player.st);
  renderMonsters('opp-monster-field', gameState.opp, 'opp');
  renderMonsters('player-monster-field', gameState.player, 'player');
  renderHand();

  const phase = PHASES[gameState.phaseIndex];
  const selM = gameState.selectedFieldSlot !== null
    ? gameState.player.monsters[gameState.selectedFieldSlot]
    : null;
  const oppHasM = gameState.opp.monsters.some(Boolean);
  const canDirect = phase === 'BATTLE' && selM && !selM.faceDown && selM.pos === 'ATK' && !selM.hasAttacked && !oppHasM;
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
}

function renderST(elId, slots) {
  const el = document.getElementById(elId);
  el.innerHTML = '';
  slots.forEach(c => {
    const div = document.createElement('div');
    div.className = 'st-slot' + (c ? ' occupied' : '');
    div.textContent = c ? '𓂀 SET' : '';
    el.appendChild(div);
  });
}

function renderMonsters(elId, side, owner) {
  const el = document.getElementById(elId);
  el.innerHTML = '';
  const oppOwner = gameState.turnOwner === 'player' ? 'opp' : 'player';
  side.monsters.forEach((m, i) => {
    const div = document.createElement('div');
    div.className = 'slot';
    if (m) {
      const sub = m.subType === 'fusion' ? 'card-fusion' : (m.subType === 'effect' ? 'card-effect' : 'card-normal');
      div.classList.add('occupied', sub, m.faceDown ? 'face-down' : (m.pos === 'ATK' ? 'atk-pos' : 'def-pos'));
      if (m.hasAttacked) div.classList.add('has-attacked');
      if (owner === 'player' && gameState.selectedFieldSlot === i) div.classList.add('selected');
      if (owner === 'player' && gameState.tributeSelected.includes(i)) div.classList.add('tribute-selected');
      if (gameState.attackTargetMode && owner === oppOwner) div.classList.add('targetable');
      if (m.faceDown) {
        div.innerHTML =
          '<div class="monster-name">𓂀</div>' +
          '<div class="monster-pos">' + m.pos + '</div>';
      } else {
        const st = getEffectiveStats(m);
        div.innerHTML =
          '<div class="monster-name">' + m.name + '</div>' +
          '<div class="monster-pos">' + m.pos + '</div>' +
          '<div class="monster-stats">' + st.atk + '/' + st.def + '</div>';
      }
    }
    div.onclick = () => onMonsterSlotClick(owner, i);
    el.appendChild(div);
  });
}

function renderHand() {
  const el = document.getElementById('player-hand');
  document.getElementById('hand-count').textContent = gameState.player.hand.length;
  el.innerHTML = '';
  gameState.player.hand.forEach((card, idx) => {
    const div = document.createElement('div');
    div.className = 'hand-card ' + getCardTypeClass(card);
    const badge = card.type === 'monster' ? '★' + card.level : (card.subType === 'fusion_spell' ? 'FUSÃO' : card.type.toUpperCase());
    const stats = card.type === 'monster' ? (card.atk + '/' + card.def) : 'EFEITO';
    div.innerHTML =
      '<div class="card-name">' + card.name + '</div>' +
      '<div class="card-level">' + badge + '</div>' +
      '<div class="card-stats">' + stats + '</div>';
    div.onclick = () => onHandCardClick(idx);
    el.appendChild(div);
  });
}

window.addEventListener('DOMContentLoaded', initGame);