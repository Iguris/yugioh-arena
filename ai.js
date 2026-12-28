function scheduleAI() {
  if (gameState.winner || !isAITurn()) return;
  clearTimeout(gameState.aiTimer);
  gameState.aiTimer = setTimeout(runAIStep, gameState.speed);
}

function runAIStep() {
  if (gameState.winner || !isAITurn()) return;

  // Aguarda o cut-in atual terminar para não cortar as animações no meio
  if (typeof isCutInBusy === 'function' && isCutInBusy()) {
    clearTimeout(gameState.aiTimer);
    gameState.aiTimer = setTimeout(runAIStep, Math.min(280, gameState.speed));
    return;
  }

  const owner = gameState.turnOwner;
  const side = gameState[owner];
  const oppSide = gameState[owner === 'player' ? 'opp' : 'player'];

  if (!side || !oppSide) return;

  const phase = PHASES[gameState.phaseIndex];

  if (phase === 'MAIN 1' || phase === 'MAIN 2') {
    const myCount = side.monsters.filter(Boolean).length;
    const oppCount = oppSide.monsters.filter(Boolean).length;
    const oppFaceUp = oppSide.monsters.filter(m => m && !m.faceDown).length;

    const spellIdx = side.hand.findIndex(c => {
      if (!c || c.type !== 'spell') return false;

      if (c.effect === 'draw_2' && side.deck.length >= 2) return true;
      if (c.effect === 'heal_1000' && side.lp <= 2800) return true;
      if (c.effect === 'destroy_opp_monsters' && oppCount >= 1) return true;
      if (c.effect === 'destroy_lowest' && oppFaceUp >= 1) return true;
      if (c.effect === 'destroy_all' && oppCount >= 2 && myCount === 0) return true;

      if (c.effect === 'fusion_summon') {
        const handMonsters = side.hand
          .filter(h => h && h !== c && h.type === 'monster').length;

        if (myCount + handMonsters >= 2 && typeof findFusionCombo === 'function') {
          const fieldPool = side.monsters
            .map((m, i) => m ? { src: 'field', idx: i, name: m.name } : null)
            .filter(Boolean);
          const handPool = side.hand
            .map((h, i) => (h && h !== c && h.type === 'monster')
              ? { src: 'hand', idx: i, name: h.name } : null)
            .filter(Boolean);
          const combo = findFusionCombo([...fieldPool, ...handPool]);
          if (combo) {
            const usesField = combo.materials.some(m => m.src === 'field');
            if (usesField || myCount < 5) return true;
          }
        }
        return false;
      }

      if (c.subType === 'field' && !gameState.fieldSpell) return true;
      return false;
    });

    if (spellIdx !== -1) {
      activateSpell(owner, spellIdx);
      return scheduleAI();
    }

    const trapIdx = side.hand.findIndex(c => c && c.type === 'trap');
    if (trapIdx !== -1 && side.st.some(s => s == null)) {
      setSpellOrTrap(owner, trapIdx);
      return scheduleAI();
    }

    if (side.hand.length > 6 && side.st.some(s => s == null)) {
      const extraSpell = side.hand.findIndex(
        c => c && c.type === 'spell' && c.subType !== 'field'
      );
      if (extraSpell !== -1) {
        setSpellOrTrap(owner, extraSpell);
        return scheduleAI();
      }
    }

    if (!gameState.normalSummonUsed) {
      const mons = side.hand
        .map((c, idx) => ({ c, idx }))
        .filter(x => x.c && x.c.type === 'monster')
        .sort((a, b) => b.c.atk - a.c.atk);

      for (const item of mons) {
        const req = getTributeCount(item.c.level);
        const occ = side.monsters
          .map((m, i) => m ? { i, atk: m.atk } : null)
          .filter(Boolean)
          .sort((a, b) => a.atk - b.atk)
          .map(x => x.i);

        const emptySlots = side.monsters.filter(m => !m).length;
        if (occ.length >= req && (emptySlots + req) >= 1) {
          const inDef = item.c.def > item.c.atk && item.c.atk < 1000;
          summonMonster(owner, item.idx, inDef ? 'DEF' : 'ATK', inDef, occ.slice(0, req));
          return scheduleAI();
        }
      }
    }

    /* Turno 1 sem Battle Phase vale apenas para o primeiro jogador ('player') */
    if (gameState.turn === 1 && owner === 'player') {
      logMsg('Turno 1: sem Battle Phase. Encerrando turno.');
      endTurn();
      return;
    }

    if (phase === 'MAIN 2') {
      endTurn();
      return;
    }

    gameState.phaseIndex = PHASES.indexOf('BATTLE');
    renderAll();
    return scheduleAI();
  }

  if (phase === 'BATTLE') {
    const atkIdx = side.monsters.findIndex(
      m => m && !m.faceDown && m.pos === 'ATK' && !m.hasAttacked
    );

    if (atkIdx !== -1) {
      const targetIdx = oppSide.monsters.findIndex(m => m != null);
      const defOwner = targetIdx !== -1 ? (owner === 'player' ? 'opp' : 'player') : null;
      const defSlot = targetIdx !== -1 ? targetIdx : null;
      resolveAttack(owner, atkIdx, defOwner, defSlot);
      return scheduleAI();
    }

    const main2Idx = PHASES.indexOf('MAIN 2');
    if (main2Idx !== -1 && gameState.phaseIndex !== main2Idx) {
      gameState.phaseIndex = main2Idx;
      renderAll();
      return scheduleAI();
    }
  }

  endTurn();
}