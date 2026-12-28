/* ============================================================
   VFX PACK — Efeitos Cinematográficos Completos (1999 Arena)
   ============================================================ */

const SVG_NS = 'http://www.w3.org/2000/svg';
const _renderedCardUids = new Set();
let _lastPhaseShown = null;
let _hoverTargetEl = null;
let _execArrowTimer = null;
let _activeExecFromEl = null;
let _activeExecToEl = null;

function _resetVFXState() {
  _renderedCardUids.clear();
  _lastPhaseShown = null;
  vfxClearAttackPreview();
  _clearAttackExec();

  const container = document.getElementById('game-container');
  if (!container) return;
  container.querySelectorAll(
    '.vfx-fx-anchor, .vfx-energy-orb, .vfx-arena-wave, .vfx-turn-banner, .vfx-duel-banner, .vfx-finish-overlay, .phase-banner'
  ).forEach(el => el.remove());
}

function _triggerScreenShake(heavy = false) {
  const container = document.getElementById('game-container');
  if (!container) return;
  const cls = heavy ? 'vfx-shake-heavy' : 'vfx-shake';
  container.classList.remove('vfx-shake', 'vfx-shake-heavy');
  void container.offsetWidth;
  container.classList.add(cls);
  setTimeout(() => container.classList.remove(cls), heavy ? 520 : 340);
}

function _getSlotElement(owner, slotIdx, zoneType = 'monster') {
  if (zoneType === 'arena') {
    return document.querySelector('.arena-3d-board') || document.getElementById('game-container');
  }
  if (slotIdx === null || slotIdx === undefined) {
    if (zoneType === 'st') {
      return document.getElementById((owner === 'player' ? 'player-' : 'opp-') + 'st-field');
    }
    return document.getElementById(owner + '-info-bar');
  }
  const prefix = owner === 'player' ? 'player-' : 'opp-';
  const fieldId = zoneType === 'st' ? prefix + 'st-field' : prefix + 'monster-field';
  const field = document.getElementById(fieldId);
  if (!field) return null;
  const slots = field.querySelectorAll('.slot');
  return slots[slotIdx] || field;
}

function _getCenterRelative(el, container) {
  const cRect = container.getBoundingClientRect();
  const eRect = el.getBoundingClientRect();
  return {
    x: (eRect.left - cRect.left) + (eRect.width / 2),
    y: (eRect.top - cRect.top) + (eRect.height / 2)
  };
}

function _spawnFieldEffect(owner, slotIdx, zoneType, htmlContent, duration = 900) {
  const container = document.getElementById('game-container');
  if (!container) return;

  const targetEl = _getSlotElement(owner, slotIdx, zoneType) || container;
  const pos = _getCenterRelative(targetEl, container);

  const fx = document.createElement('div');
  fx.className = 'vfx-fx-anchor';
  fx.style.left = pos.x + 'px';
  fx.style.top = pos.y + 'px';
  fx.innerHTML = htmlContent;

  container.appendChild(fx);
  setTimeout(() => {
    if (fx.parentNode) fx.remove();
  }, duration);
}

function _spawnEnergyOrb(fromEl, toEl, color = '#fde047', iconChar = '✦', duration = 520) {
  const container = document.getElementById('game-container');
  if (!container || !fromEl || !toEl) return;

  const p1 = _getCenterRelative(fromEl, container);
  const p2 = _getCenterRelative(toEl, container);

  const orb = document.createElement('div');
  orb.className = 'vfx-energy-orb';
  orb.style.left = p1.x + 'px';
  orb.style.top = p1.y + 'px';
  orb.style.setProperty('--tx', (p2.x - p1.x) + 'px');
  orb.style.setProperty('--ty', (p2.y - p1.y) + 'px');
  orb.style.setProperty('--orb-color', color);
  orb.style.setProperty('--orb-dur', duration + 'ms');
  orb.textContent = iconChar;

  container.appendChild(orb);
  setTimeout(() => {
    if (orb.parentNode) orb.remove();
  }, duration + 80);
}

/* --- 0. INÍCIO DE DUELO & BANNER DE TURNO --- */
function vfxDuelStart() {
  const container = document.getElementById('game-container');
  if (!container) return;

  const banner = document.createElement('div');
  banner.className = 'vfx-duel-banner';
  banner.innerHTML = `
    <div class="vfx-duel-ring"></div>
    <div class="vfx-duel-sub">REGRAS OFICIAIS 1999</div>
    <div class="vfx-duel-title">HORA DO DUELO!</div>
  `;
  container.appendChild(banner);
  requestAnimationFrame(() => requestAnimationFrame(() => banner.classList.add('show')));
  setTimeout(() => {
    banner.classList.remove('show');
    setTimeout(() => { if (banner.parentNode) banner.remove(); }, 380);
  }, 1150);
}

function vfxTurnBanner(owner, turnNum) {
  const container = document.getElementById('game-container');
  if (!container) return;

  container.querySelectorAll('.vfx-turn-banner').forEach(el => el.remove());

  const isPlayer = owner === 'player';
  const label = typeof getSideLabel === 'function'
    ? getSideLabel(owner).toUpperCase()
    : (isPlayer ? 'SEU TURNO' : 'OPONENTE');

  const banner = document.createElement('div');
  banner.className = 'vfx-turn-banner ' + (isPlayer ? 'self' : 'opp');
  banner.innerHTML = `
    <span class="vfx-tb-turn">TURNO ${turnNum}</span>
    <span class="vfx-tb-owner">${label}</span>
  `;
  container.appendChild(banner);
  requestAnimationFrame(() => requestAnimationFrame(() => banner.classList.add('show')));
  setTimeout(() => {
    banner.classList.remove('show');
    setTimeout(() => { if (banner.parentNode) banner.remove(); }, 340);
  }, 920);
}

/* --- 0B. COMPRA & DESCARTE DE CARTA --- */
function vfxCinematicDraw(owner) {
  const deckEl = document.getElementById(owner + '-deck-count');
  const targetEl = owner === 'player'
    ? document.getElementById('player-hand')
    : document.getElementById('opp-hand-count');

  _spawnEnergyOrb(deckEl, targetEl, owner === 'player' ? '#00f3ff' : '#ff007f', '𓂀', 460);
}

function vfxCinematicDiscard(owner) {
  const fromEl = owner === 'player'
    ? document.getElementById('player-hand')
    : document.getElementById('opp-hand-count');
  const gyEl = document.getElementById(owner + '-gy-count');

  _spawnEnergyOrb(fromEl, gyEl, '#a855f7', '💀', 520);
}

/* --- 1. INVOCAÇÃO / TRIBUTO / SETAR --- */
function vfxCinematicSummon(owner, slotIdx, isRare = false, tributeSlots = []) {
  const targetSlot = _getSlotElement(owner, slotIdx, 'monster');

  if (Array.isArray(tributeSlots) && tributeSlots.length > 0) {
    tributeSlots.forEach(tIdx => {
      const fromSlot = _getSlotElement(owner, tIdx, 'monster');
      _spawnFieldEffect(
        owner,
        tIdx,
        'monster',
        `<div class="vfx-tribute-flame"><div class="vfx-tribute-core"></div></div>`,
        720
      );
      _spawnEnergyOrb(fromSlot, targetSlot, '#ffae00', '🔥', 480);
    });
  }

  const delay = tributeSlots.length > 0 ? 220 : 0;
  setTimeout(() => {
    _spawnFieldEffect(
      owner,
      slotIdx,
      'monster',
      `<div class="vfx-summon-pillar ${isRare ? 'rare' : ''}">
         <div class="vfx-pillar-beam"></div>
         <div class="vfx-pillar-ring"></div>
       </div>`,
      950
    );
    if (isRare) _triggerScreenShake(false);
  }, delay);
}

function vfxCinematicSetST(owner, slotIdx) {
  _spawnFieldEffect(
    owner,
    slotIdx,
    'st',
    `<div class="vfx-set-lock">
       <div class="vfx-set-diamond"></div>
       <div class="vfx-set-tag">SET</div>
     </div>`,
    780
  );
}

/* --- 2. POSIÇÃO (ATK / DEF) & FLIP --- */
function vfxCinematicPosition(owner, slotIdx, newPos) {
  if (newPos === 'DEF') {
    vfxCinematicDefense(owner, slotIdx, 'DEFESA!');
    return;
  }
  if (typeof playSound === 'function') playSound('summon');
  _spawnFieldEffect(
    owner,
    slotIdx,
    'monster',
    `<div class="vfx-atk-stance">
       <div class="vfx-atk-aura"></div>
       <div class="vfx-action-tag atk">ATAQUE!</div>
     </div>`,
    850
  );
}

function vfxCinematicDefense(owner, slotIdx, labelText = 'DEFESA!') {
  if (typeof playSound === 'function') playSound('defense');

  _spawnFieldEffect(
    owner,
    slotIdx,
    'monster',
    `<div class="vfx-shield-dome">
       <div class="vfx-shield-hex"></div>
       <div class="vfx-shield-ripple"></div>
       <div class="vfx-action-tag shield">${labelText}</div>
     </div>`,
    950
  );
}

function vfxCinematicFlip(owner, slotIdx, cardName = '') {
  _spawnFieldEffect(
    owner,
    slotIdx,
    'monster',
    `<div class="vfx-flip-burst">
       <div class="vfx-flip-ring"></div>
       <div class="vfx-action-tag flip">FLIP!</div>
     </div>`,
    900
  );

  if (cardName === 'Mago do Tempo') {
    _spawnFieldEffect(
      owner,
      slotIdx,
      'arena',
      `<div class="vfx-time-wizard">⏰</div>`,
      1100
    );
  }
}

/* --- 3. ATAQUE CINEMATOGRÁFICO (Raio + Corte + Tremor) --- */
function vfxCinematicAttack(atkOwner, atkSlot, defOwner, defSlot, labelText = '', intercepted = false) {
  if (typeof playSound === 'function') playSound('attack');

  vfxAttackArrow(atkOwner, atkSlot, defOwner, defSlot, labelText);

  if (intercepted) {
    setTimeout(() => {
      _spawnFieldEffect(
        atkOwner,
        atkSlot,
        'monster',
        `<div class="vfx-action-tag shield">NEGADO!</div>`,
        750
      );
    }, 160);
    return;
  }

  setTimeout(() => {
    _spawnFieldEffect(
      defOwner,
      defSlot,
      'monster',
      `<div class="vfx-slash-burst ${defSlot === null || defSlot === undefined ? 'direct' : ''}">
         <div class="vfx-slash-line s1"></div>
         <div class="vfx-slash-line s2"></div>
         <div class="vfx-impact-ring"></div>
       </div>`,
      750
    );
    _triggerScreenShake(defSlot === null || defSlot === undefined);
  }, 160);
}

/* --- 4. EFEITO DE MAGIA CINEMATOGRÁFICO --- */
function vfxCinematicSpell(owner, slotIdx, effectType = 'normal', targets = []) {
  if (typeof playSound === 'function') playSound('spell');

  const isGlobal = slotIdx === null || slotIdx === undefined;
  _spawnFieldEffect(
    owner,
    slotIdx,
    isGlobal ? 'arena' : 'st',
    `<div class="vfx-magic-circle">
       <div class="vfx-magic-ring outer"></div>
       <div class="vfx-magic-ring inner"></div>
       <div class="vfx-magic-star">✦</div>
     </div>`,
    1100
  );

  if (effectType === 'destroy_opp_monsters' && Array.isArray(targets)) {
    // Raigeki: raios nos monstros atingidos
    targets.forEach((t, idx) => {
      setTimeout(() => {
        _spawnFieldEffect(
          t.owner,
          t.slot,
          'monster',
          `<div class="vfx-lightning-bolt">⚡</div>`,
          750
        );
      }, idx * 80);
    });
    _triggerScreenShake(true);
  } else if (effectType === 'destroy_all') {
    // Buraco Negro: singularidade no centro do campo
    _spawnFieldEffect(
      owner,
      null,
      'arena',
      `<div class="vfx-black-hole">
         <div class="vfx-bh-ring"></div>
         <div class="vfx-bh-core"></div>
       </div>`,
      1150
    );
    _triggerScreenShake(true);
  } else if (effectType === 'destroy_lowest' && targets.length > 0) {
    // Fissura
    targets.forEach(t => {
      _spawnFieldEffect(
        t.owner,
        t.slot,
        'monster',
        `<div class="vfx-fissure-crack"></div>`,
        850
      );
    });
    _triggerScreenShake(false);
  } else if (effectType === 'heal_1000') {
    _spawnFieldEffect(
      owner,
      null,
      'monster',
      `<div class="vfx-heal-halo">✨ +1000 LP ✨</div>`,
      950
    );
  } else if (effectType && effectType.startsWith('field_')) {
    const container = document.getElementById('game-container');
    if (container) {
      const wave = document.createElement('div');
      wave.className = 'vfx-arena-wave ' + effectType;
      container.appendChild(wave);
      setTimeout(() => { if (wave.parentNode) wave.remove(); }, 1050);
    }
    _triggerScreenShake(false);
  }
}

/* --- 5. EFEITO DE ARMADILHA CINEMATOGRÁFICO --- */
function vfxCinematicTrap(owner, slotIdx, effectType = 'normal', extra = {}) {
  if (typeof playSound === 'function') playSound('trap');

  _spawnFieldEffect(
    owner,
    slotIdx,
    'st',
    `<div class="vfx-trap-snap">
       <div class="vfx-trap-pulse"></div>
       <div class="vfx-trap-cross c1"></div>
       <div class="vfx-trap-cross c2"></div>
     </div>`,
    1050
  );

  if (effectType === 'mirror_force') {
    _spawnFieldEffect(
      owner,
      null,
      'arena',
      `<div class="vfx-mirror-barrier"></div>`,
      950
    );
  } else if (effectType === 'magic_cylinder' && extra.atkOwner) {
    const trapEl = _getSlotElement(owner, slotIdx, 'st');
    const atkLpEl = document.getElementById(extra.atkOwner + '-info-bar');
    _spawnEnergyOrb(trapEl, atkLpEl, '#ff007f', '🛢️', 550);
  } else if (effectType === 'trap_hole' && extra.targetOwner && extra.targetSlot != null) {
    _spawnFieldEffect(
      extra.targetOwner,
      extra.targetSlot,
      'monster',
      `<div class="vfx-black-hole small"><div class="vfx-bh-core"></div></div>`,
      850
    );
  }

  _triggerScreenShake(false);
}

/* --- 6. EFEITO DE FUSÃO CINEMATOGRÁFICO --- */
function vfxCinematicFusion(owner, slotIdx, materialSources = []) {
  if (typeof playSound === 'function') playSound('fusion');

  const targetEl = _getSlotElement(owner, slotIdx, 'monster');
  const handEl = owner === 'player'
    ? document.getElementById('player-hand')
    : document.getElementById('opp-hand-count');

  if (Array.isArray(materialSources)) {
    materialSources.forEach(mat => {
      const fromEl = mat.src === 'field'
        ? _getSlotElement(owner, mat.idx, 'monster')
        : handEl;
      _spawnEnergyOrb(fromEl, targetEl, '#c084fc', '🌀', 560);
    });
  }

  setTimeout(() => {
    _spawnFieldEffect(
      owner,
      slotIdx,
      'monster',
      `<div class="vfx-fusion-vortex">
         <div class="vfx-fusion-spiral"></div>
         <div class="vfx-fusion-core"></div>
         <div class="vfx-fusion-flare"></div>
       </div>`,
      1300
    );
    _triggerScreenShake(true);
  }, materialSources.length > 0 ? 180 : 0);
}

/* --- 7. DESTRUIÇÃO DE CARTA --- */
function vfxCinematicDestroy(owner, slotIdx, zoneType = 'monster') {
  if (typeof playSound === 'function') playSound('destroy');

  _spawnFieldEffect(
    owner,
    slotIdx,
    zoneType,
    `<div class="vfx-destroy-blast">
       <div class="vfx-blast-wave"></div>
       <div class="vfx-shard sh1"></div>
       <div class="vfx-shard sh2"></div>
       <div class="vfx-shard sh3"></div>
       <div class="vfx-shard sh4"></div>
       <div class="vfx-shard sh5"></div>
       <div class="vfx-shard sh6"></div>
     </div>`,
    850
  );
  _triggerScreenShake(true);
}

/* --- 8. VITÓRIA / DERROTA --- */
function vfxDuelFinish(won) {
  const container = document.getElementById('game-container');
  if (!container) return;

  const ov = document.createElement('div');
  ov.className = 'vfx-finish-overlay ' + (won ? 'win' : 'lose');
  ov.innerHTML = `<div class="vfx-finish-burst"></div>`;
  container.appendChild(ov);
  setTimeout(() => {
    if (ov.parentNode) ov.remove();
  }, 1600);
}

/* --- Números de dano flutuantes --- */
function vfxDamageNumber(owner, amount) {
  const num = Number(amount);
  if (!owner || !num) return;

  if (num < 0 && typeof playSound === 'function') {
    playSound('damage');
  }

  const bar = document.getElementById(owner + '-info-bar');
  if (!bar) return;
  if (getComputedStyle(bar).position === 'static') {
    bar.style.position = 'relative';
  }

  const el = document.createElement('div');
  el.className = 'float-dmg ' + (num < 0 ? 'dmg' : 'heal');
  el.textContent = (num > 0 ? '+' : '') + num;
  bar.appendChild(el);
  setTimeout(() => {
    if (el.parentNode) el.remove();
  }, 950);
}

/* --- Flash vermelho no container ao tomar dano --- */
function vfxDamageFlash() {
  const container = document.getElementById('game-container');
  if (!container) return;
  container.classList.remove('damage-flash');
  void container.offsetWidth;
  container.classList.add('damage-flash');
  setTimeout(() => container.classList.remove('damage-flash'), 450);
}

/* --- Banner de fase --- */
function vfxPhaseBanner(phaseName, phaseIndex) {
  if (_lastPhaseShown === phaseIndex) return;
  _lastPhaseShown = phaseIndex;

  if (!phaseName || phaseName === 'DRAW') return;

  const container = document.getElementById('game-container');
  if (!container) return;

  const isBattle = phaseName === 'BATTLE';
  const label = isBattle ? '⚔ BATTLE ⚔' : phaseName;

  const banner = document.createElement('div');
  banner.className = 'phase-banner' + (isBattle ? ' battle' : '');
  banner.textContent = label;
  container.appendChild(banner);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => banner.classList.add('show'));
  });

  setTimeout(() => {
    banner.classList.remove('show');
    setTimeout(() => {
      if (banner.parentNode) banner.remove();
    }, 400);
  }, 850);
}

/* --- Animação de entrada para cartas recém-invocadas --- */
function vfxAnimateNewCards(elId, side) {
  const el = document.getElementById(elId);
  if (!el || !side || !Array.isArray(side.monsters)) return;

  const monsters = side.monsters;
  const prefix = elId + '|';

  const currentUids = new Set();
  for (const m of monsters) {
    if (m && m.uid != null) currentUids.add(prefix + m.uid);
  }
  for (const key of Array.from(_renderedCardUids)) {
    if (key.startsWith(prefix) && !currentUids.has(key)) {
      _renderedCardUids.delete(key);
    }
  }

  const allSlots = el.querySelectorAll('.slot');
  const occupied = el.querySelectorAll('.slot.occupied');

  occupied.forEach((slot) => {
    const idx = Array.prototype.indexOf.call(allSlots, slot);
    const m = monsters[idx];
    if (!m || m.uid == null) return;

    const key = prefix + m.uid;
    if (_renderedCardUids.has(key)) return;

    slot.classList.remove('card-enter');
    void slot.offsetWidth;
    slot.classList.add('card-enter');
    _renderedCardUids.add(key);
  });
}

/* ============================================================
   SETAS E INDICADORES DE ATAQUE (Battle Phase)
   ============================================================ */

function _ensureAttackSVG(container, id) {
  let svg = document.getElementById(id);
  if (!svg) {
    svg = document.createElementNS(SVG_NS, 'svg');
    svg.id = id;
    svg.setAttribute('class', 'attack-arrow-layer');
    container.appendChild(svg);
  }
  const rect = container.getBoundingClientRect();
  const w = rect.width || container.offsetWidth || 360;
  const h = rect.height || container.offsetHeight || 640;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  return svg;
}

function _drawArrowGraphic(svg, container, p1, p2, labelText, isPreview = false) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const angle = Math.atan2(dy, dx);
  const dist = Math.hypot(dx, dy);

  const stopRadius = 24;
  const endX = dist > stopRadius ? p2.x - Math.cos(angle) * stopRadius : p2.x;
  const endY = dist > stopRadius ? p2.y - Math.sin(angle) * stopRadius : p2.y;

  const gradId = isPreview ? 'atkGradPreview' : 'atkGradExec';
  const filterId = isPreview ? 'atkGlowPreview' : 'atkGlowExec';

  svg.innerHTML =
    '<defs>' +
      `<linearGradient id="${gradId}" x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" gradientUnits="userSpaceOnUse">` +
        '<stop offset="0%" stop-color="#f59e0b" stop-opacity="0.65" />' +
        '<stop offset="55%" stop-color="#fde047" stop-opacity="0.98" />' +
        '<stop offset="100%" stop-color="#ffffff" stop-opacity="1" />' +
      '</linearGradient>' +
      `<filter id="${filterId}" x="-30%" y="-30%" width="160%" height="160%">` +
        '<feGaussianBlur stdDeviation="3" result="blur" />' +
        '<feMerge>' +
          '<feMergeNode in="blur" />' +
          '<feMergeNode in="SourceGraphic" />' +
        '</feMerge>' +
      '</filter>' +
    '</defs>' +
    `<circle cx="${p1.x}" cy="${p1.y}" r="14" class="atk-origin-ring" />` +
    `<line x1="${p1.x}" y1="${p1.y}" x2="${endX}" y2="${endY}" ` +
          `stroke="url(#${gradId})" stroke-width="${isPreview ? 3.5 : 4.5}" ` +
          'stroke-linecap="round" ' +
          (isPreview ? 'stroke-dasharray="8 6" ' : '') +
          `class="atk-beam ${isPreview ? 'preview' : 'exec'}" ` +
          `filter="url(#${filterId})" />` +
    '<polygon points="0,-9 18,0 0,9 4,0" ' +
             'fill="#fde047" stroke="#92400e" stroke-width="1" ' +
             `transform="translate(${endX}, ${endY}) rotate(${angle * 180 / Math.PI})" ` +
             `filter="url(#${filterId})" />` +
    `<circle cx="${p2.x}" cy="${p2.y}" r="24" class="atk-reticle-outer" filter="url(#${filterId})" />` +
    `<circle cx="${p2.x}" cy="${p2.y}" r="15" class="atk-reticle-inner" />`;

  const pillClass = isPreview ? 'atk-pill-preview' : 'atk-pill-exec';
  let pill = container.querySelector('.' + pillClass);

  if (labelText) {
    if (!pill) {
      pill = document.createElement('div');
      pill.className = 'atk-label-pill ' + pillClass;
      container.appendChild(pill);
    }
    pill.textContent = labelText;
    pill.style.left = ((p1.x + p2.x) / 2) + 'px';
    pill.style.top = ((p1.y + p2.y) / 2) + 'px';
  } else if (pill) {
    pill.remove();
  }
}

function _clearAttackExec() {
  clearTimeout(_execArrowTimer);
  _execArrowTimer = null;

  if (_activeExecFromEl) {
    _activeExecFromEl.classList.remove('slot-attacking');
    _activeExecFromEl = null;
  }
  if (_activeExecToEl) {
    _activeExecToEl.classList.remove('slot-targeted');
    _activeExecToEl = null;
  }

  const svg = document.getElementById('attack-exec-svg');
  if (svg && svg.parentNode) svg.remove();

  const pill = document.querySelector('.atk-pill-exec');
  if (pill && pill.parentNode) pill.remove();
}

function vfxAttackArrow(atkOwner, atkSlot, defOwner, defSlot, labelText = '') {
  const container = document.getElementById('game-container');
  if (!container) return;

  const fromEl = _getSlotElement(atkOwner, atkSlot, 'monster');
  const toEl = _getSlotElement(defOwner, defSlot, 'monster');
  if (!fromEl || !toEl) return;

  vfxClearAttackPreview();
  _clearAttackExec();

  _activeExecFromEl = fromEl;
  _activeExecToEl = toEl;
  fromEl.classList.add('slot-attacking');
  toEl.classList.add('slot-targeted');

  const p1 = _getCenterRelative(fromEl, container);
  const p2 = _getCenterRelative(toEl, container);
  const svg = _ensureAttackSVG(container, 'attack-exec-svg');

  _drawArrowGraphic(svg, container, p1, p2, labelText, false);

  const duration = (typeof gameState !== 'undefined' && gameState && typeof gameState.speed === 'number')
    ? Math.max(420, Math.min(850, gameState.speed * 0.75))
    : 700;

  _execArrowTimer = setTimeout(() => {
    _clearAttackExec();
  }, duration);
}

function vfxPreviewAttack(atkOwner, atkSlot, defOwner, defSlot, labelText = '') {
  const container = document.getElementById('game-container');
  if (!container) return;

  const fromEl = _getSlotElement(atkOwner, atkSlot, 'monster');
  const toEl = _getSlotElement(defOwner, defSlot, 'monster');
  if (!fromEl || !toEl) return;

  if (_hoverTargetEl && _hoverTargetEl !== toEl) {
    _hoverTargetEl.classList.remove('slot-hover-target');
  }
  _hoverTargetEl = toEl;
  toEl.classList.add('slot-hover-target');

  const p1 = _getCenterRelative(fromEl, container);
  const p2 = _getCenterRelative(toEl, container);
  const svg = _ensureAttackSVG(container, 'attack-preview-svg');

  _drawArrowGraphic(svg, container, p1, p2, labelText, true);
}

function vfxClearAttackPreview() {
  if (_hoverTargetEl) {
    _hoverTargetEl.classList.remove('slot-hover-target');
    _hoverTargetEl = null;
  }
  const svg = document.getElementById('attack-preview-svg');
  if (svg && svg.parentNode) svg.remove();

  const pill = document.querySelector('.atk-pill-preview');
  if (pill && pill.parentNode) pill.remove();
}

window._resetVFXState = _resetVFXState;
window.vfxDuelStart = vfxDuelStart;
window.vfxTurnBanner = vfxTurnBanner;
window.vfxCinematicDraw = vfxCinematicDraw;
window.vfxCinematicDiscard = vfxCinematicDiscard;
window.vfxCinematicSummon = vfxCinematicSummon;
window.vfxCinematicSetST = vfxCinematicSetST;
window.vfxCinematicPosition = vfxCinematicPosition;
window.vfxCinematicFlip = vfxCinematicFlip;
window.vfxCinematicAttack = vfxCinematicAttack;
window.vfxCinematicDefense = vfxCinematicDefense;
window.vfxCinematicSpell = vfxCinematicSpell;
window.vfxCinematicTrap = vfxCinematicTrap;
window.vfxCinematicFusion = vfxCinematicFusion;
window.vfxCinematicDestroy = vfxCinematicDestroy;
window.vfxDuelFinish = vfxDuelFinish;
window.vfxDamageNumber = vfxDamageNumber;
window.vfxDamageFlash = vfxDamageFlash;
window.vfxPhaseBanner = vfxPhaseBanner;
window.vfxAnimateNewCards = vfxAnimateNewCards;
window.vfxAttackArrow = vfxAttackArrow;
window.vfxPreviewAttack = vfxPreviewAttack;
window.vfxClearAttackPreview = vfxClearAttackPreview;