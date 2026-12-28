const PHASES = ['DRAW', 'MAIN 1', 'BATTLE', 'MAIN 2', 'END'];

let gameState = {
  mode: 'PVE',
  speed: 1000,
  turn: 1,
  turnOwner: 'player',
  phaseIndex: 1,
  normalSummonUsed: false,
  fieldSpell: null,
  winner: null,
  selectedHandIndex: null,
  selectedFieldSlot: null,
  tributeRequired: 0,
  tributeSelected: [],
  pendingSummonCard: null,
  attackTargetMode: false,
  aiTimer: null,
  displayedLP: { player: 4000, opp: 4000 },
  player: { lp: 4000, deck: [], hand: [], monsters: Array(5).fill(null), st: Array(5).fill(null), gy: [], banish: [] },
  opp:    { lp: 4000, deck: [], hand: [], monsters: Array(5).fill(null), st: Array(5).fill(null), gy: [], banish: [] }
};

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

function setGameSpeed(val) {
  gameState.speed = Number(val);
}

function initGame() {
  clearTimeout(gameState.aiTimer);
  gameState = {
    ...gameState,
    turn: 1,
    turnOwner: 'player',
    phaseIndex: 1,
    normalSummonUsed: false,
    fieldSpell: null,
    winner: null,
    selectedHandIndex: null,
    selectedFieldSlot: null,
    tributeRequired: 0,
    tributeSelected: [],
    pendingSummonCard: null,
    attackTargetMode: false,
    aiTimer: null,
    displayedLP: { player: 4000, opp: 4000 },
    player: { lp: 4000, deck: createDeck(), hand: [], monsters: Array(5).fill(null), st: Array(5).fill(null), gy: [], banish: [] },
    opp:    { lp: 4000, deck: createDeck(), hand: [], monsters: Array(5).fill(null), st: Array(5).fill(null), gy: [], banish: [] }
  };

  document.getElementById('battle-log').innerHTML = '';
  closeModal();

  for (let i = 0; i < 4; i++) {
    drawCard('player', false);
    drawCard('opp', false);
  }

  logMsg('Arena Mobile 3D iniciada! Duelo pronto.');
  renderAll();

  if (gameState.mode === 'AIVAI') {
    scheduleAI();
  }
}

function inspectZone(owner, zoneType) {
  const labelOwner = owner === 'player' ? 'Seu' : 'Oponente';
  if (zoneType === 'gy') {
    const list = gameState[owner].gy;
    const text = list.length ? list.map(c => '• ' + c.name).join('\n') : 'Nenhuma carta no Cemitério.';
    openModal('Cemitério (' + labelOwner + ')', text, [{ label: 'Fechar', action: closeModal }]);
  } else if (zoneType === 'extra') {
    const text = FUSION_MONSTERS.map(f => '• ' + f.name + ' (ATK ' + f.atk + ' / DEF ' + f.def + ')').join('\n');
    openModal('Extra Deck (' + labelOwner + ')', text, [{ label: 'Fechar', action: closeModal }]);
  }
}

function drawCard(owner, announce = true) {
  const side = gameState[owner];
  if (side.deck.length === 0) {
    checkDeckOut(owner);
    return null;
  }
  const card = side.deck.pop();
  if (side.hand.length < 7) {
    side.hand.push(card);
    if (announce) {
      if (typeof playSound === 'function') playSound('draw');
      logMsg((owner === 'player' ? 'Você' : 'Faraó IA') + ' comprou ' + card.name + '.');
    }
  } else {
    side.gy.push(card);
    if (announce) logMsg('Mão cheia! ' + card.name + ' foi para o Cemitério.');
  }
  return card;
}

function checkDeckOut(owner) {
  if (gameState.winner) return;
  gameState.winner = owner === 'player' ? 'opp' : 'player';
  logMsg(owner === 'player' ? 'Seu Deck acabou!' : 'O Deck da IA acabou!');
  openEndModal();
}

function getEffectiveStats(monster, owner) {
  let atk = monster.atk;
  let def = monster.def;
  const fs = gameState.fieldSpell;
  if (fs) {
    if (fs.card.effect === 'field_yami' && monster.attr === 'DARK') { atk += 300; def += 300; }
    if (fs.card.effect === 'field_forest' && monster.attr === 'EARTH') { atk += 300; def += 300; }
  }
  if (monster.id === 'c10') {
    const dmCount = gameState[owner].gy.filter(c => c.id === 'c6').length;
    atk += dmCount * 300;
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
  const phase = PHASES[gameState.phaseIndex];
  if (phase !== 'MAIN 1' && phase !== 'MAIN 2') {
    logMsg('Você só pode jogar cartas da mão na Main Phase.');
    return;
  }

  const card = gameState.player.hand[index];
  if (!card) return;

  cancelSelection();
  gameState.selectedHandIndex = index;

  if (card.type === 'monster') {
    const req = getTributeCount(card.level);
    const availableTributes = gameState.player.monsters.filter(m => m !== null).length;
    const emptySlot = gameState.player.monsters.findIndex(m => m === null);

    if (gameState.normalSummonUsed) {
      logMsg('Você já realizou sua Invocação Normal neste turno.');
      return;
    }
    if (req > 0 && availableTributes < req) {
      logMsg('Precisa de ' + req + ' tributo(s) para ' + card.name + '.');
      return;
    }
    if (emptySlot === -1 && req === 0) {
      logMsg('Sua zona de monstros está cheia.');
      return;
    }

    const tribLabel = req ? ' • Requer ' + req + ' tributo(s)' : '';
    openModal(
      card.name,
      'Nível ' + card.level + ' • ATK ' + card.atk + ' / DEF ' + card.def + tribLabel,
      [
        { label: 'Invocar em Ataque', action: () => beginMonsterSummon(index, 'ATK', false) },
        { label: 'Baixar em Defesa', action: () => beginMonsterSummon(index, 'DEF', true) },
        { label: 'Cancelar', action: closeModal }
      ]
    );
  } else if (card.type === 'spell') {
    openModal(
      card.name,
      card.desc,
      [
        { label: 'Ativar Magia', action: () => { closeModal(); activateSpell('player', index); } },
        { label: 'Baixar no Campo', action: () => { closeModal(); setSpellOrTrap('player', index); } },
        { label: 'Cancelar', action: closeModal }
      ]
    );
  } else if (card.type === 'trap') {
    openModal(
      card.name,
      card.desc,
      [
        { label: 'Baixar Armadilha', action: () => { closeModal(); setSpellOrTrap('player', index); } },
        { label: 'Cancelar', action: closeModal }
      ]
    );
  }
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
  const who = owner === 'player' ? 'Você' : 'Faraó IA';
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
  logMsg((owner === 'player' ? 'Você' : 'Faraó IA') + ' baixou uma carta em Magia/Armadilha.');
  cancelSelection();
}

function activateSpell(owner, handIndex) {
  const side = gameState[owner];
  const oppSide = gameState[owner === 'player' ? 'opp' : 'player'];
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
    logMsg('INVOCAÇÃO-FUSÃO! ' + (owner === 'player' ? 'Você' : 'Faraó IA') + ' invocou ' + fusionTemplate.name + ' (ATK ' + fusionTemplate.atk + ')!');
    cancelSelection();
    return;
  }

  side.hand.splice(handIndex, 1);
  if (typeof playSound === 'function') playSound('spell');
  logMsg((owner === 'player' ? 'Você' : 'Faraó IA') + ' ativou ' + card.name + '!');

  if (card.effect === 'destroy_all') {
    [side, oppSide].forEach(s => {
      s.monsters.forEach((m, i) => { if (m) { s.gy.push(m); s.monsters[i] = null; } });
    });
    if (typeof playSound === 'function') playSound('destroy');
    logMsg('Todos os monstros no campo foram destruídos!');
    side.gy.push(card);
  } else if (card.effect === 'draw_2') {
    drawCard(owner);
    drawCard(owner);
    side.gy.push(card);
  } else if (card.effect === 'heal_1000') {
    side.lp += 1000;
    logMsg((owner === 'player' ? 'Você' : 'Faraó IA') + ' recuperou 1000 LP!');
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
  if (gameState.winner) return;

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
  defSide.st[trapIdx] = null;
  defSide.gy.push(trap);
  if (typeof playSound === 'function') playSound('trap');
  logMsg('ARMADILHA ATIVADA: ' + trap.name + '!');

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
    const stats = getEffectiveStats(attacker, attackerOwner);
    atkSide.lp = Math.max(0, atkSide.lp - stats.atk);
    logMsg('Ataque negado! ' + (attackerOwner === 'player' ? 'Você' : 'Faraó IA') + ' sofreu ' + stats.atk + ' de dano!');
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
          logMsg('Defesa sólida! ' + (atkOwner === 'player' ? 'Você' : 'Faraó IA') + ' sofreu ' + diff + ' de dano.');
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
  if (gameState.winner) return;
  cancelSelection();

  gameState.phaseIndex++;
  if (gameState.phaseIndex >= PHASES.length) {
    endTurn();
    return;
  }

  const phase = PHASES[gameState.phaseIndex];
  if (phase === 'DRAW' && gameState.turn > 1) {
    drawCard(gameState.turnOwner);
  }

  renderAll();
  if (isAITurn()) scheduleAI();
}

function endTurn() {
  gameState.turnOwner = gameState.turnOwner === 'player' ? 'opp' : 'player';
  if (gameState.turnOwner === 'player') gameState.turn++;

  gameState.phaseIndex = 0;
  gameState.normalSummonUsed = false;

  const activeSide = gameState[gameState.turnOwner];
  activeSide.monsters.forEach(m => {
    if (m) {
      m.hasAttacked = false;
      m.canChangePos = false;
    }
  });

  drawCard(gameState.turnOwner);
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

function openModal(title, desc, buttons) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-desc').textContent = desc;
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
  const winText = playerWon ? 'Vitória do Duelista!' : 'Vitória do Faraó IA!';
  openModal('Fim de Duelo', winText, [{ label: 'Jogar Novamente', action: initGame }]);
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
  document.getElementById('turn-owner').textContent = gameState.turnOwner === 'player' ? 'SEU TURNO' : 'TURNO IA';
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
  if (selMonster && gameState.turnOwner === 'player' && !isAITurn() && (phase === 'MAIN 1' || phase === 'MAIN 2')) {
    fieldActions.style.display = 'flex';
    document.getElementById('flip-summon-btn').style.display = selMonster.faceDown ? 'inline-block' : 'none';
    document.getElementById('change-pos-btn').style.display = !selMonster.faceDown ? 'inline-block' : 'none';
  } else {
    fieldActions.style.display = 'none';
  }

  document.getElementById('next-phase-btn').disabled = isAITurn() || Boolean(gameState.winner);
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
    let typeClass = 'normal';
    if (card.type === 'spell') typeClass = 'spell';
    else if (card.type === 'trap') typeClass = 'trap';
    else if (card.subType === 'effect') typeClass = 'effect';
    else if (card.subType === 'fusion') typeClass = 'fusion';

    div.className = 'hand-card ' + typeClass;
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
