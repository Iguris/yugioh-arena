function scheduleAI() {
  if (gameState.winner || !isAITurn()) return;
  clearTimeout(gameState.aiTimer);
  gameState.aiTimer = setTimeout(runAIStep, gameState.speed);
}

function runAIStep() {
  if (gameState.winner || !isAITurn()) return;

  const owner = gameState.turnOwner;
  const side = gameState[owner];
  const oppSide = gameState[owner === 'player' ? 'opp' : 'player'];
  const phase = PHASES[gameState.phaseIndex];

  if (phase === 'MAIN 1' || phase === 'MAIN 2') {
    // 1. Ativar magias úteis
    const spellIdx = side.hand.findIndex(c => {
      if (c.type !== 'spell') return false;
      if (c.effect === 'draw_2' && side.deck.length >= 2) return true;
      if (c.effect === 'heal_1000' && side.lp <= 2500) return true;
      if (c.effect === 'destroy_all' && oppSide.monsters.filter(Boolean).length >= 2 && side.monsters.filter(Boolean).length === 0) return true;
      if (c.subType === 'field' && !gameState.fieldSpell) return true;
      return false;
    });
    if (spellIdx !== -1) {
      activateSpell(owner, spellIdx);
      return scheduleAI();
    }

    // 2. Baixar armadilhas se houver espaço
    const trapIdx = side.hand.findIndex(c => c.type === 'trap');
    if (trapIdx !== -1 && side.st.some(s => s === null)) {
      setSpellOrTrap(owner, trapIdx);
      return scheduleAI();
    }

    // 3. Invocar o melhor monstro possível (com ou sem tributo)
    if (!gameState.normalSummonUsed && side.monsters.some(m => m === null)) {
      const monsterCandidates = side.hand
        .map((c, idx) => ({ c, idx }))
        .filter(item => item.c.type === 'monster')
        .sort((a, b) => b.c.atk - a.c.atk);

      for (const item of monsterCandidates) {
        const req = getTributeCount(item.c.level);
        const occupiedIndices = side.monsters.map((m, i) => m ? i : -1).filter(i => i !== -1);
        if (occupiedIndices.length >= req) {
          const tributes = occupiedIndices.slice(0, req);
          summonMonster(owner, item.idx, 'ATK', false, tributes);
          return scheduleAI();
        }
      }
    }

    // Avançar para Battle
    gameState.phaseIndex = PHASES.indexOf('BATTLE');
    renderAll();
    return scheduleAI();
  }

  if (phase === 'BATTLE') {
    const atkIdx = side.monsters.findIndex(m => m && !m.faceDown && m.pos === 'ATK' && !m.hasAttacked);
    if (atkIdx !== -1) {
      const targetIdx = oppSide.monsters.findIndex(m => m !== null);
      if (targetIdx !== -1) {
        resolveAttack(owner, atkIdx, owner === 'player' ? 'opp' : 'player', targetIdx);
      } else {
        resolveAttack(owner, atkIdx, null, null);
      }
      return scheduleAI();
    }
  }

  endTurn();
}
