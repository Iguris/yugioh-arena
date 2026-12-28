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

  // FIX #8: guarda defensiva contra turnOwner inválido
  if (!side || !oppSide) return;

  const phase = PHASES[gameState.phaseIndex];

  if (phase === 'MAIN 1' || phase === 'MAIN 2') {
    const myCount = side.monsters.filter(Boolean).length;
    const oppCount = oppSide.monsters.filter(Boolean).length;
    const oppFaceUp = oppSide.monsters.filter(m => m && !m.faceDown).length;

    const spellIdx = side.hand.findIndex(c => {
      // FIX #5: guarda contra c null/undefined
      if (!c || c.type !== 'spell') return false;

      if (c.effect === 'draw_2' && side.deck.length >= 2) return true;
      if (c.effect === 'heal_1000' && side.lp <= 2800) return true;
      if (c.effect === 'destroy_opp_monsters' && oppCount >= 1) return true;
      if (c.effect === 'destroy_lowest' && oppFaceUp >= 1) return true;
      if (c.effect === 'destroy_all' && oppCount >= 2 && myCount === 0) return true;

      if (c.effect === 'fusion_summon') {
        // FIX #3: contar monstros no campo + na mão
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
          if (findFusionCombo([...fieldPool, ...handPool])) return true;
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

    // FIX #2: == null cobre null e undefined
    const trapIdx = side.hand.findIndex(c => c && c.type === 'trap');
    if (trapIdx !== -1 && side.st.some(s => s == null)) {
      setSpellOrTrap(owner, trapIdx);
      return scheduleAI();
    }

    if (side.hand.length > 6 && side.st.some(s => s == null)) {
      // FIX #7: field spell NÃO pode ser setada face-down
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

        // FIX #2: !m cobre null e undefined
        const emptySlots = side.monsters.filter(m => !m).length;
        if (occ.length >= req && (emptySlots + req) >= 1) {
          const inDef = item.c.def > item.c.atk && item.c.atk < 1000;
          summonMonster(owner, item.idx, inDef ? 'DEF' : 'ATK', inDef, occ.slice(0, req));
          return scheduleAI();
        }
      }
    }

    /* ============================================================
       REGRA 1999: primeiro jogador não pode entrar em BATTLE
       no turno 1 — vale para qualquer lado ('player' ou 'opp').
       ============================================================ */
    // FIX #1: não exigir turnOwner === 'player'
    if (gameState.turn === 1) {
      logMsg('Turno 1: sem Battle Phase. Encerrando turno.');
      endTurn();
      return;
    }

    // FIX #4: MAIN 2 vem DEPOIS de BATTLE — encerra o turno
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
      // FIX #2: != null cobre null e undefined
      const targetIdx = oppSide.monsters.findIndex(m => m != null);
      const defOwner = targetIdx !== -1 ? (owner === 'player' ? 'opp' : 'player') : null;
      const defSlot = targetIdx !== -1 ? targetIdx : null;
      resolveAttack(owner, atkIdx, defOwner, defSlot);
      return scheduleAI();
    }

    // FIX #6: transição para MAIN 2 (antes ia direto para endTurn(),
    //         deixando o branch MAIN 2 como código morto)
    const main2Idx = PHASES.indexOf('MAIN 2');
    if (main2Idx !== -1 && gameState.phaseIndex !== main2Idx) {
      gameState.phaseIndex = main2Idx;
      renderAll();
      return scheduleAI();
    }
  }

  endTurn();
}