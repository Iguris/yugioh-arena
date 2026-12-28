function scheduleAI() {
  if (gameState.winner || !isAITurn()) return;
  clearTimeout(gameState.aiTimer);
  gameState.aiTimer = setTimeout(runAIStep, gameState.speed);
}

function _aiShouldActivateSpell(c, owner, side, oppSide, excludeHandIdx) {
  if (!c || c.type !== 'spell') return false;
  const myCount = side.monsters.filter(Boolean).length;
  const oppCount = oppSide.monsters.filter(Boolean).length;
  const oppFaceUp = oppSide.monsters.filter(m => m && !m.faceDown).length;

  if (c.effect === 'draw_2' && side.deck.length >= 2) return true;
  if (c.effect === 'heal_1000' && side.lp <= 2800) return true;
  if (c.effect === 'destroy_opp_monsters' && oppCount >= 1) return true;
  if (c.effect === 'destroy_lowest' && oppFaceUp >= 1) return true;
  if (c.effect === 'destroy_all' && oppCount >= 2 && myCount === 0) return true;

  if (c.effect === 'fusion_summon' && typeof getValidFusions === 'function') {
    const valid = getValidFusions(owner, excludeHandIdx);
    if (valid.length > 0) {
      if (gameState.aiDifficulty !== 'hard') return true;
      const combo = valid[0];
      const maxFieldAtk = combo.materials
        .filter(m => m.src === 'field')
        .reduce((max, m) => Math.max(max, side.monsters[m.idx]?.atk || 0), 0);
      return combo.result.atk >= maxFieldAtk;
    }
    return false;
  }

  if (c.subType === 'field' && !gameState.fieldSpell) return true;
  return false;
}

function _aiGetBestOppAtk(oppSide, oppOwner) {
  let maxAtk = 0;
  oppSide.monsters.forEach(m => {
    if (m && !m.faceDown) {
      const st = getEffectiveStats(m, oppOwner);
      if (st.atk > maxAtk) maxAtk = st.atk;
    }
  });
  return maxAtk;
}

function _aiPickBestAttackTarget(owner, atkSlot) {
  const oppOwner = owner === 'player' ? 'opp' : 'player';
  const side = gameState[owner];
  const oppSide = gameState[oppOwner];
  const attacker = side.monsters[atkSlot];
  if (!attacker) return null;

  const oppCount = oppSide.monsters.filter(Boolean).length;
  if (oppCount === 0) {
    return { defOwner: null, defSlot: null, score: 9999 };
  }

  if (gameState.aiDifficulty !== 'hard') {
    const firstIdx = oppSide.monsters.findIndex(m => m != null);
    return { defOwner: oppOwner, defSlot: firstIdx, score: 10 };
  }

  const myAtk = getEffectiveStats(attacker, owner).atk;
  let best = null;

  oppSide.monsters.forEach((defM, j) => {
    if (!defM) return;
    let score = -999;

    if (defM.faceDown) {
      score = myAtk >= 1400 ? 45 : -10;
    } else {
      const defSt = getEffectiveStats(defM, oppOwner);
      if (defM.pos === 'ATK') {
        if (myAtk > defSt.atk) {
          score = 100 + (myAtk - defSt.atk) + defSt.atk * 0.05;
        } else if (myAtk === defSt.atk && defSt.atk >= 1800) {
          score = 20;
        }
      } else {
        if (myAtk > defSt.def) {
          score = 80 + defSt.def * 0.05;
        }
      }
    }

    if (score > 0 && (!best || score > best.score)) {
      best = { defOwner: oppOwner, defSlot: j, score };
    }
  });

  return best;
}

function runAIStep() {
  if (gameState.winner || !isAITurn()) return;

  if (typeof isCutInBusy === 'function' && isCutInBusy()) {
    clearTimeout(gameState.aiTimer);
    gameState.aiTimer = setTimeout(runAIStep, Math.min(280, gameState.speed));
    return;
  }

  const owner = gameState.turnOwner;
  const oppOwner = owner === 'player' ? 'opp' : 'player';
  const side = gameState[owner];
  const oppSide = gameState[oppOwner];

  if (!side || !oppSide) return;

  const phase = PHASES[gameState.phaseIndex];
  const isHard = gameState.aiDifficulty === 'hard';

  if (phase === 'MAIN 1' || phase === 'MAIN 2') {
    const spellIdx = side.hand.findIndex((c, idx) => _aiShouldActivateSpell(c, owner, side, oppSide, idx));
    if (spellIdx !== -1) {
      activateSpellCard(owner, 'hand', spellIdx);
      return scheduleAI();
    }

    if (isHard) {
      const stSpellIdx = side.st.findIndex(c => _aiShouldActivateSpell(c, owner, side, oppSide, -1));
      if (stSpellIdx !== -1) {
        activateSetSpell(owner, stSpellIdx);
        return scheduleAI();
      }
    }

    const trapIdx = side.hand.findIndex(c => c && c.type === 'trap');
    if (trapIdx !== -1 && side.st.some(s => s == null)) {
      setSpellOrTrap(owner, trapIdx);
      return scheduleAI();
    }

    if (side.hand.length > 6 && side.st.some(s => s == null)) {
      const extraSpell = side.hand.findIndex(c => c && c.type === 'spell' && c.subType !== 'field');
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

      const bestOppAtk = _aiGetBestOppAtk(oppSide, oppOwner);

      for (const item of mons) {
        const req = getTributeCount(item.c.level);
        const occ = side.monsters
          .map((m, i) => m ? { i, atk: getEffectiveStats(m, owner).atk } : null)
          .filter(Boolean)
          .sort((a, b) => a.atk - b.atk);

        if (isHard && req > 0 && occ.length >= req) {
          const maxSacrificeAtk = occ.slice(0, req).reduce((mx, x) => Math.max(mx, x.atk), 0);
          if (item.c.atk <= maxSacrificeAtk) continue;
        }

        const emptySlots = side.monsters.filter(m => !m).length;
        if (occ.length >= req && (emptySlots + req) >= 1) {
          const inDef = isHard
            ? (item.c.def > item.c.atk && (item.c.atk < bestOppAtk || item.c.atk < 1100))
            : (item.c.def > item.c.atk && item.c.atk < 1000);
          summonMonster(owner, item.idx, inDef ? 'DEF' : 'ATK', inDef, occ.slice(0, req).map(x => x.i));
          return scheduleAI();
        }
      }
    }

    if (isHard) {
      const oppCount = oppSide.monsters.filter(Boolean).length;
      const bestOppAtk = _aiGetBestOppAtk(oppSide, oppOwner);

      const flipIdx = side.monsters.findIndex(m => {
        if (!m || !m.faceDown || m.canChangePos) return false;
        if ((m.effect === 'time_wizard' || m.name === 'Mago do Tempo') && oppCount > 0) return true;
        const st = getEffectiveStats(m, owner);
        return phase === 'MAIN 1' && !(gameState.turn === 1 && owner === 'player') && st.atk > bestOppAtk && st.atk >= 1200;
      });
      if (flipIdx !== -1) {
        flipSummonMonster(owner, flipIdx);
        return scheduleAI();
      }

      if (phase === 'MAIN 1' && !(gameState.turn === 1 && owner === 'player')) {
        const toAtkIdx = side.monsters.findIndex(m => {
          if (!m || m.faceDown || m.canChangePos || m.pos !== 'DEF') return false;
          const st = getEffectiveStats(m, owner);
          return st.atk >= st.def && st.atk > bestOppAtk && st.atk >= 1200;
        });
        if (toAtkIdx !== -1) {
          changeMonsterPosition(owner, toAtkIdx);
          return scheduleAI();
        }
      }

      if (phase === 'MAIN 2') {
        const toDefIdx = side.monsters.findIndex(m => {
          if (!m || m.faceDown || m.canChangePos || m.pos !== 'ATK') return false;
          const st = getEffectiveStats(m, owner);
          return st.def > st.atk && bestOppAtk > st.atk;
        });
        if (toDefIdx !== -1) {
          changeMonsterPosition(owner, toDefIdx);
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
    for (let i = 0; i < side.monsters.length; i++) {
      const m = side.monsters[i];
      if (!m || m.faceDown || m.pos !== 'ATK' || m.hasAttacked) continue;

      const target = _aiPickBestAttackTarget(owner, i);
      if (target) {
        resolveAttack(owner, i, target.defOwner, target.defSlot);
        return scheduleAI();
      }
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