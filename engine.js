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
  player: { lp: 4000, deck: [], hand: [], monsters: Array(5).fill(null), st: Array(5).fill(null), gy: [], banish: [] },
  opp:    { lp: 4000, deck: [], hand: [], monsters: Array(5).fill(null), st: Array(5).fill(null), gy: [], banish: [] }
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

  const steps = 14;
  let currentStep = 0;
  const interval = setInterval(() => {
    currentStep++;
    const val = Math.round(startLP + ((targetLP - startLP) * (currentStep / steps)));
    gameState.displayedLP[owner] = val;
    if (lpEl) lpEl.textContent = val;
    if (currentStep % 2 === 0 && typeof playSound === 'function') playSound('lp_tick');

    if (currentStep >= steps) {
      clearInterval(interval);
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

function setPlayerDeck(deckKey) {
  gameState.playerDeckKey = deckKey;
  gameState.oppDeckKey = deckKey === 'KAIBA' ? 'YUGI' : 'KAIBA';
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
    player: { lp: 4000, deck: createDeck(gameState.playerDeckKey), hand: [], monsters: Array(5).fill(null), st: Array(5).fill(null), gy: [], banish: [] },
    opp:    { lp: 4000, deck: createDeck(gameState.oppDeckKey), hand: [], monsters: Array(5).fill(null), st: Array(5).fill(null), gy: [], banish: [] }
  };

  document.getElementById('battle-log').innerHTML = '';
  closeModal();

  if (document.getElementById('main-menu')?.style.display === 'none' && typeof startEgyptianBGM === 'function') {
    startEgyptianBGM();
  }

  // Regra Oficial: 5 cartas iniciais para cada duelista
  for (let i = 0; i < 5; i++) {
    drawCard('player', false);
    drawCard('opp', false);
  }

  // Saque do Turno 1 (vai para 6 cartas)
  drawCard('player', true);
  gameState.phaseIndex = 1;

  logMsg('Mão inicial: 5 cartas + 1 saque por turno. Limite de 6 na End Phase.');
  renderAll();

  if (gameState.mode === 'AIVAI') {
    scheduleAI();
  }
}

function inspectZone(owner, zoneType) {
  const labelOwner = getSideLabel(owner);
  if (zoneType === 'gy') {
    const list = gameState[owner].gy;
    const text = list.length ? list.map(c => '• ' + c.name).join('\n') : 'Nenhuma carta no Cemitério.';
    openModal('Cemitério (' + labelOwner + ')', text, [{ label: 'Fechar', action: closeModal }]);
  } else if (zoneType === 'extra') {
    const text = FUSION_MONSTERS.map(f => '• ' + f.name + ' (ATK ' + f.atk + ' / DEF ' + f.def + ')').join('\n');
    openModal('Extra Deck 1999 (' + labelOwner + ')', text, [{ label: 'Fechar', action: closeModal }]);
  }
}

function inspectSelectedMonster() {
  const idx = gameState.selectedFieldSlot;
  if (idx === null) return;
  const m = gameState.player.monsters[idx];
  if (!m) return;
  openModal(m.name, '', [{ label: 'Fechar', action: closeModal }], m);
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

function getEffectiveStats(monster, owner) {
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
  if (level >= 7) return 2;
  if (level >= 5) return 1;
  return 0;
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
    logMsg('End Phase: Você descartou ' + discarded.name + ' para o Cemitério.');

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
  const isMainPhase = (phase === 'MAIN 1' || phase === 'MAIN 2');

  cancelSelection();
  gameState.selectedHandIndex = index;

  if (!isMainPhase) {
    openModal(card.name, 'Você só pode jogar cartas na Main Phase.', [{ label: 'Fechar', action: closeModal }], card);
    return;
  }

  if (card.type === 'monster') {
    const req = getTributeCount(card.level);
    const availableTributes = gameState.player.monsters.filter(m => m !== null).length;
    const emptySlot = gameState.player.monsters.findIndex(m => m === null);

    const buttons = [];
    if (gameState.normalSummonUsed) {
      buttons.push({ label: 'Invocação Normal já usada neste turno', action: closeModal });
    } else if (req > 0 && availableTributes < req) {
      buttons.push({ label: 'Requer ' + req + ' Tributo(s) no campo', action: closeModal });
    } else if (emptySlot === -1 && req === 0) {
      buttons.push({ label: 'Campo de Monstros cheio', action: closeModal });
    } else {
      buttons.push({ label: 'Invocar em Ataque (ATK)', action: () => beginMonsterSummon(index, 'ATK', false) });
      buttons.push({ label: 'Baixar em Defesa (DEF)', action: () => beginMonsterSummon(index, 'DEF', true) });
    }
    buttons.push({ label: 'Cancelar', action: closeModal });

    openModal(card.name, '', buttons, card);
  } else if (card.type === 'spell') {
    openModal(
      card.name,
      '',
      [
        { label: 'Ativar Magia', action: () => { closeModal(); activateSpell('player', index); } },
        { label: 'Baixar no Campo', action: () => { closeModal(); setSpellOrTrap('player', index); } },
        { label: 'Cancelar', action: closeModal }
      ],
      card
    );
  } else if (card.type === 'trap') {
    openModal(
      card.name,
      '',
      [
        { label: 'Baixar Armadilha', action: () => { closeModal(); setSpellOrTrap('player', index); } },
        { label: 'Cancelar', action: closeModal }
      ],
      card
    );
  }
}

function openEndPhaseDiscardModal() {
  const excess = gameState.player.hand.length - 6;
  const buttons = gameState.player.hand.map((c, idx) => ({
    label: 'Descartar: ' + c.name + (c.type === 'monster' ? ' (' + c.atk + '/' + c.def + ')' : ''),
    action: () => onHandCardClick(idx)
  }));
  openModal(
    'End Phase — Limite de 6 Cartas',
    'Você tem ' + gameState.player.hand.length + ' cartas na mão. Escolha ' + excess + ' carta(s) para descartar ao Cemitério:',
    buttons
  );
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
    logMsg('Selecione ' + req + ' monstro(s) seu(s) para tributar e clique em "TRIBUTAR".');
    renderAll();
  }
}

function confirmTributeSummon() {
  const pending = gameState.pendingSummonCard;
  if (!pending) return;
  if (gameState.tributeSelected.length !== gameState.tributeRequired) {
    logMsg('Selecione exatamente ' + gameState.tributeRequired + ' tributo(s).');
    return;
  }
  summonMonster('player', pending.handIndex, pending.pos, pending.faceDown, [...gameState.tributeSelected]);
}

function summonMonster(owner, handIndex, pos, faceDown, tributeSlots) {
  const side = gameState[owner];
  const card = side.hand[handIndex];
  if (!card) return;

  tributeSlots.forEach(slotIdx => {
    const trib = side.monsters[slotIdx];
    if (trib) {
      side.gy.push(trib);
      side.monsters[slotIdx] = null;
    }
  });

  const targetSlot = side.monsters.findIndex(m => m === null);
  if (targetSlot === -1) return;

  side.hand.splice(handIndex, 1);
  side.monsters[targetSlot] = {
    ...card,
    pos,
    faceDown,
    hasAttacked: false,
    canChangePos: false
  };

  if (owner === gameState.turnOwner) {
    gameState.normalSummonUsed = true;
  }

  if (typeof playSound === 'function') playSound('summon');
  const tribText = tributeSlots.length ? ' (tributando ' + tributeSlots.length + ')' : '';
  const who = getSideLabel(owner);
  const actionWord = faceDown ? 'baixou' : 'invocou';
  const cardLabel = faceDown ? 'um monstro' : card.name;
  logMsg(who + ' ' + actionWord + ' ' + cardLabel + ' em ' + pos + tribText + '.');
  cancelSelection();
}

function setSpellOrTrap(owner, handIndex) {
  const side = gameState[owner];
  const slotIdx = side.st.findIndex(s => s === null);
  if (slotIdx === -1) {
    logMsg('Zona de Magias/Armadilhas cheia.');
    return;
  }
  const card = side.hand.splice(handIndex, 1)[0];
  side.st[slotIdx] = { ...card, setTurn: gameState.turn };
  if (typeof playSound === 'function') playSound('draw');
  logMsg(getSideLabel(owner) + ' baixou uma carta em Magia/Armadilha.');
  cancelSelection();
}

function activateSpell(owner, handIndex) {
  const side = gameState[owner];
  const oppOwner = owner === 'player' ? 'opp' : 'player';
  const oppSide = gameState[oppOwner];
  const card = side.hand[handIndex];
  if (!card) return;

  if (card.effect === 'fusion_summon') {
    const fieldMonsters = side.monsters.map((m, i) => m ? i : -1).filter(i => i !== -1);
    if (fieldMonsters.length < 2) {
      logMsg('Precisa de pelo menos 2 monstros no seu campo para ativar Polimerização!');
      return;
    }
    side.hand.splice(handIndex, 1);
    side.gy.push(card);

    for (let k = 0; k < 2; k++) {
      const idx = fieldMonsters[k];
      side.gy.push(side.monsters[idx]);
      side.monsters[idx] = null;
    }

    const fusionTemplate = FUSION_MONSTERS[Math.floor(Math.random() * FUSION_MONSTERS.length)];
    const emptySlot = side.monsters.findIndex(m => m === null);
    side.monsters[emptySlot] = {
      ...fusionTemplate,
      uid: fusionTemplate.id + '_' + Math.random().toString(36).substr(2, 5),
      pos: 'ATK',
      faceDown: false,
      hasAttacked: false,
      canChangePos: false
    };
    if (typeof playSound === 'function') playSound('fusion');
    logMsg('INVOCAÇÃO-FUSÃO! ' + getSideLabel(owner) + ' invocou ' + fusionTemplate.name + ' (ATK ' + fusionTemplate.atk + ')!');
    cancelSelection();
    return;
  }

  side.hand.splice(handIndex, 1);
  if (typeof playSound === 'function') playSound('spell');
  logMsg(getSideLabel(owner) + ' ativou ' + card.name + '!');

  if (card.effect === 'destroy_all') {
    [side, oppSide].forEach(s => {
      s.monsters.forEach((m, i) => { if (m) { s.gy.push(m); s.monsters[i] = null; } });
    });
    if (typeof playSound === 'function') playSound('destroy');
    logMsg('Todos os monstros no campo foram destruídos!');
    side.gy.push(card);
  } else if (card.effect === 'destroy_opp_monsters') {
    oppSide.monsters.forEach((m, i) => { if (m) { oppSide.gy.push(m); oppSide.monsters[i] = null; } });
    if (typeof playSound === 'function') playSound('destroy');
    logMsg('Raigeki fulminou todos os monstros de ' + getSideLabel(oppOwner) + '!');
    side.gy.push(card);
  } else if (card.effect === 'destroy_lowest') {
    let lowestIdx = -1;
    let lowestAtk = Infinity;
    oppSide.monsters.forEach((m, i) => {
      if (m && !m.faceDown) {
        const st = getEffectiveStats(m, oppOwner);
        if (st.atk < lowestAtk) { lowestAtk = st.atk; lowestIdx = i; }
      }
    });
    if (lowestIdx !== -1) {
      const target = oppSide.monsters[lowestIdx];
      oppSide.gy.push(target);
      oppSide.monsters[lowestIdx] = null;
      if (typeof playSound === 'function') playSound('destroy');
      logMsg('Fissura destruiu ' + target.name + '!');
    } else {
      logMsg('Nenhum monstro virado para cima encontrado.');
    }
    side.gy.push(card);
  } else if (card.effect === 'draw_2') {
    drawCard(owner);
    drawCard(owner);
    side.gy.push(card);
  } else if (card.effect === 'heal_1000') {
    side.lp += 1000;
    logMsg(getSideLabel(owner) + ' recuperou 1000 LP!');
    side.gy.push(card);
  } else if (card.subType === 'field') {
    if (gameState.fieldSpell) {
      const prevOwner = gameState.fieldSpell.owner;
      gameState[prevOwner].gy.push(gameState.fieldSpell.card);
    }
    gameState.fieldSpell = { card, owner };
    logMsg('Projeção holográfica alterada para ' + card.name + '!');
  }

  cancelSelection();
  checkLPWin();
}

function onMonsterSlotClick(owner, slotIdx) {
  if (gameState.winner || gameState.discardMode) return;

  if (owner === 'player' && gameState.tributeRequired > 0 && gameState.player.monsters[slotIdx]) {
    const posInArr = gameState.tributeSelected.indexOf(slotIdx);
    if (posInArr >= 0) {
      gameState.tributeSelected.splice(posInArr, 1);
    } else if (gameState.tributeSelected.length < gameState.tributeRequired) {
      gameState.tributeSelected.push(slotIdx);
    }
    renderAll();
    return;
  }

  if (gameState.attackTargetMode && owner !== gameState.turnOwner) {
    const attackerSlot = gameState.selectedFieldSlot;
    if (attackerSlot !== null) {
      resolveAttack(gameState.turnOwner, attackerSlot, owner, slotIdx);
    }
    return;
  }

  if (owner === 'opp' && !gameState.attackTargetMode) {
    const oppM = gameState.opp.monsters[slotIdx];
    if (oppM && !oppM.faceDown) {
      openModal(oppM.name, '', [{ label: 'Fechar', action: closeModal }], oppM);
    }
    return;
  }

  if (owner === 'player' && gameState.turnOwner === 'player' && !isAITurn()) {
    const monster = gameState.player.monsters[slotIdx];
    if (!monster) return;

    const phase = PHASES[gameState.phaseIndex];
    gameState.selectedFieldSlot = slotIdx;
    gameState.attackTargetMode = (phase === 'BATTLE' && !monster.faceDown && monster.pos === 'ATK' && !monster.hasAttacked);
    renderAll();
  }
}

function executeDirectAttack() {
  const attackerSlot = gameState.selectedFieldSlot;
  if (attackerSlot === null) return;
  resolveAttack(gameState.turnOwner, attackerSlot, null, null);
}

function triggerTrapOnAttack(defenderOwner, attackerOwner, attackerSlot) {
  const defSide = gameState[defenderOwner];
  const atkSide = gameState[attackerOwner];
  const attacker = atkSide.monsters[attackerSlot];
  if (!attacker) return false;

  const trapIdx = defSide.st.findIndex(s => s && s.type === 'trap' && s.setTurn < gameState.turn);
  if (trapIdx === -1) return false;

  const trap = defSide.st[trapIdx];
  const stats = getEffectiveStats(attacker, attackerOwner);

  if (trap.effect === 'trap_hole' && stats.atk < 1000) return false;

  defSide.st[trapIdx] = null;
  defSide.gy.push(trap);
  if (typeof playSound === 'function') playSound('trap');
  logMsg('ARMADILHA ATIVADA: ' + trap.name + '!');

  if (trap.effect === 'trap_hole') {
    atkSide.gy.push(attacker);
    atkSide.monsters[attackerSlot] = null;
    if (typeof playSound === 'function') playSound('destroy');
    logMsg('Buraco Armadilha destruiu ' + attacker.name + '!');
    return true;
  }

  if (trap.effect === 'mirror_force') {
    atkSide.monsters.forEach((m, i) => {
      if (m && m.pos === 'ATK') {
        atkSide.gy.push(m);
        atkSide.monsters[i] = null;
      }
    });
    if (typeof playSound === 'function') playSound('destroy');
    logMsg('Todos os monstros em Ataque do atacante foram destruídos!');
    return true;
  }

  if (trap.effect === 'magic_cylinder') {
    atkSide.lp = Math.max(0, atkSide.lp - stats.atk);
    logMsg('Ataque negado! ' + getSideLabel(attackerOwner) + ' sofreu ' + stats.atk + ' de dano!');
    return true;
  }

  return false;
}

function resolveAttack(atkOwner, atkSlot, defOwner, defSlot) {
  const atkSide = gameState[atkOwner];
  const attacker = atkSide.monsters[atkSlot];
  if (!attacker || attacker.hasAttacked || attacker.faceDown || attacker.pos !== 'ATK') return;

  attacker.hasAttacked = true;
  const defenderSideOwner = atkOwner === 'player' ? 'opp' : 'player';

  const negated = triggerTrapOnAttack(defenderSideOwner, atkOwner, atkSlot);
  if (!negated) {
    if (typeof playSound === 'function') playSound('attack');
    const atkStats = getEffectiveStats(attacker, atkOwner);

    if (defSlot === null) {
      gameState[defenderSideOwner].lp = Math.max(0, gameState[defenderSideOwner].lp - atkStats.atk);
      logMsg(attacker.name + ' atacou diretamente causando ' + atkStats.atk + ' de dano!');
    } else {
      const defSide = gameState[defenderSideOwner];
      const defender = defSide.monsters[defSlot];
      if (!defender) return;

      defender.faceDown = false;
      const defStats = getEffectiveStats(defender, defenderSideOwner);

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
          defSide.gy.push(defender); defSide.monsters[defSlot] = null;
          atkSide.gy.push(attacker); atkSide.monsters[atkSlot] = null;
          if (typeof playSound === 'function') playSound('destroy');
          logMsg('Ambos os monstros foram destruídos em batalha!');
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
          logMsg('Defesa sólida! ' + getSideLabel(atkOwner) + ' sofreu ' + diff + ' de dano.');
        } else {
          logMsg('Empate na defesa! Nenhum monstro destruído.');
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
  logMsg(m.name + ' mudou para ' + m.pos + '.');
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
  logMsg('Flip Summon: ' + m.name + ' foi revelado em ATK!');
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
    logMsg('End Phase: ' + getSideLabel(owner) + ' descartou ' + discarded.name + ' (limite de 6 cartas).');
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

  const nextSide = gameState[gameState.turnOwner];
  nextSide.monsters.forEach(m => {
    if (m) {
      m.hasAttacked = false;
      m.canChangePos = false;
    }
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

    const starsOrType = previewCard.type === 'monster'
      ? '★'.repeat(Math.min(previewCard.level, 12))
      : (previewCard.type === 'spell' ? '[CARTA MÁGICA]' : '[CARTA ARMADILHA]');

    const footerText = previewCard.type === 'monster'
      ? 'ATK/' + previewCard.atk + '  DEF/' + previewCard.def
      : (previewCard.attr || 'EFEITO');

    previewEl.innerHTML =
      '<div class="preview-header"><span>' + previewCard.name + '</span><span>' + (previewCard.attr || '') + '</span></div>' +
      '<div class="preview-stars">' + starsOrType + '</div>' +
      '<div class="preview-art">' + (previewCard.icon || '𓂀') + '</div>' +
      '<div class="preview-lore">' + previewCard.desc + '</div>' +
      '<div class="preview-footer">' + footerText + '</div>';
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
  const playerWon = gameState.winner === 'player';
  if (typeof playSound === 'function') playSound(playerWon ? 'win' : 'lose');
  const winText = 'Vitória de ' + getSideLabel(gameState.winner) + '!';
  openModal('Fim de Duelo', winText, [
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
  if (gameState.fieldSpell && gameState.fieldSpell.card.fieldTheme) {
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
    fsBar.textContent = '🌍 CAMPO ATIVO: ' + gameState.fieldSpell.card.name + ' — ' + gameState.fieldSpell.card.desc;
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
  const selMonster = gameState.selectedFieldSlot !== null ? gameState.player.monsters[gameState.selectedFieldSlot] : null;
  const oppHasMonsters = gameState.opp.monsters.some(m => m !== null);

  const canDirectAttack = phase === 'BATTLE' && selMonster && !selMonster.faceDown && selMonster.pos === 'ATK' && !selMonster.hasAttacked && !oppHasMonsters;
  document.getElementById('direct-attack-btn').style.display = canDirectAttack ? 'inline-block' : 'none';
  document.getElementById('confirm-tribute-btn').style.display = gameState.tributeRequired > 0 ? 'inline-block' : 'none';
  document.getElementById('cancel-action-btn').style.display = (gameState.tributeRequired > 0 || gameState.selectedFieldSlot !== null) ? 'inline-block' : 'none';

  const fieldActions = document.getElementById('field-actions');
  if (selMonster && gameState.turnOwner === 'player' && !isAITurn()) {
    fieldActions.style.display = 'flex';
    const isMain = (phase === 'MAIN 1' || phase === 'MAIN 2');
    document.getElementById('flip-summon-btn').style.display = (isMain && selMonster.faceDown) ? 'inline-block' : 'none';
    document.getElementById('change-pos-btn').style.display = (isMain && !selMonster.faceDown) ? 'inline-block' : 'none';
  } else {
    fieldActions.style.display = 'none';
  }

  document.getElementById('next-phase-btn').disabled = isAITurn() || Boolean(gameState.winner) || gameState.discardMode;
}

function renderST(elId, slots) {
  const el = document.getElementById(elId);
  el.innerHTML = '';
  slots.forEach(card => {
    const div = document.createElement('div');
    div.className = 'st-slot' + (card ? ' occupied' : '');
    div.textContent = card ? '𓂀 SET' : '';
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
      const subClass = m.subType === 'fusion' ? 'card-fusion' : (m.subType === 'effect' ? 'card-effect' : 'card-normal');
      div.classList.add('occupied', subClass, m.faceDown ? 'face-down' : (m.pos === 'ATK' ? 'atk-pos' : 'def-pos'));
      if (m.hasAttacked) div.classList.add('has-attacked');
      if (owner === 'player' && gameState.selectedFieldSlot === i) div.classList.add('selected');
      if (owner === 'player' && gameState.tributeSelected.includes(i)) div.classList.add('tribute-selected');
      if (gameState.attackTargetMode && owner === oppOwner) div.classList.add('targetable');

      if (m.faceDown) {
        div.innerHTML = '<div class="monster-name">𓂀</div><div class="monster-pos">' + m.pos + '</div>';
      } else {
        const stats = getEffectiveStats(m, owner);
        div.innerHTML =
          '<div class="monster-name">' + m.name + '</div>' +
          '<div class="monster-pos">' + m.pos + '</div>' +
          '<div class="monster-stats">' + stats.atk + '/' + stats.def + '</div>';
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
    const badge = card.type === 'monster'
      ? '★' + card.level
      : (card.subType === 'fusion_spell' ? 'FUSÃO' : card.type.toUpperCase());
    const statsText = card.type === 'monster' ? (card.atk + '/' + card.def) : 'EFEITO';

    div.innerHTML =
      '<div class="card-name">' + card.name + '</div>' +
      '<div class="card-level">' + badge + '</div>' +
      '<div class="card-stats">' + statsText + '</div>';
    div.onclick = () => onHandCardClick(idx);
    el.appendChild(div);
  });
}

window.addEventListener('DOMContentLoaded', initGame);
