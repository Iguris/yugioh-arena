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
    const myCount = side.monsters.filter(Boolean).length;
    const oppCount = oppSide.monsters.filter(Boolean).length;
    const oppFaceUpCount = oppSide.monsters.filter(m => m && !m.faceDown).length;

    // 1. Ativar Magias Estratégicas (sem limite de mão durante a Main Phase)
    const spellIdx = side.hand.findIndex(c => {
      if (c.type !== 'spell') return false;
      if (c.effect === 'draw_2' && side.deck.length >= 2) return true;
      if (c.effect === 'heal_1000' && side.lp <= 2800) return true;
      if (c.effect === 'destroy_opp_monsters' && oppCount >= 1) return true;
      if (c.effect === 'destroy_lowest' && oppFaceUpCount >= 1) return true;
      if (c.effect === 'destroy_all' && oppCount >= 2 && myCount === 0) return true;
      if (c.effect === 'fusion_summon' && myCount >= 2) return true;
      if (c.subType === 'field' && !gameState.fieldSpell) return true;
      return false;
    });

    if (spellIdx !== -1) {
      activateSpell(owner, spellIdx);
      return scheduleAI();
    }

    // 2. Baixar Armadilhas ou Magias extras se tiver mais de 6 cartas na mão (para não precisar descartar à toa)
    const trapIdx = side.hand.findIndex(c => c.type === 'trap');
    if (trapIdx !== -1 && side.st.some(s => s === null)) {
      setSpellOrTrap(owner, trapIdx);
      return scheduleAI();
    }

    if (side.hand.length > 6 && side.st.some(s => s === null)) {
      const extraSpellIdx = side.hand.findIndex(c => c.type === 'spell');
      if (extraSpellIdx !== -1) {
        setSpellOrTrap(owner, extraSpellIdx);
        return scheduleAI();
      }
    }

    // 3. Invocar o melhor monstro possível (com ou sem tributo)
    if (!gameState.normalSummonUsed) {
      const monsterCandidates = side.hand
        .map((c, idx) => ({ c, idx }))
        .filter(item => item.c.type === 'monster')
        .sort((a, b) => b.c.atk - a.c.atk);

      for (const item of monsterCandidates) {
        const req = getTributeCount(item.c.level);
        const occupiedIndices = side.monsters
          .map((m, i) => m ? { i, atk: m.atk } : null)
          .filter(Boolean)
          .sort((a, b) => a.atk - b.atk)
          .map(x => x.i);

        const hasSlotAfterTribute = (side.monsters.filter(m => m === null).length + req) >= 1;
        if (occupiedIndices.length >= req && hasSlotAfterTribute) {
          const tributes = occupiedIndices.slice(0, req);
          const summonInDef = item.c.def > item.c.atk && item.c.atk < 1000;
          summonMonster(owner, item.idx, summonInDef ? 'DEF' : 'ATK', summonInDef, tributes);
          return scheduleAI();
        }
      }
    }

    // Avançar para Battle Phase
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

  // Encerra o turno e aplica o limite oficial de 6 cartas na End Phase para a IA ativa
  endTurn();
}
