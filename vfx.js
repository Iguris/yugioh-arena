/* ============================================================
   VFX PACK — feedback visual, setas de ataque e indicadores (Revisado)
   ============================================================ */

const SVG_NS = 'http://w3.org';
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
}

/* --- Números de dano flutuantes --- */
function vfxDamageNumber(owner, amount) {
  const num = Number(amount);
  if (!owner || !num) return;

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

function _getSlotElement(owner, slotIdx) {
  if (slotIdx === null || slotIdx === undefined) {
    return document.getElementById(owner + '-info-bar');
  }
  const fieldId = owner === 'player' ? 'player-monster-field' : 'opp-monster-field';
  const field = document.getElementById(fieldId);
  if (!field) return null;
  const slots = field.querySelectorAll('.slot');
  return slots[slotIdx] || null;
}

function _getCenterRelative(el, container) {
  const cRect = container.getBoundingClientRect();
  const eRect = el.getBoundingClientRect();
  return {
    x: (eRect.left - cRect.left) + (eRect.width / 2),
    y: (eRect.top - cRect.top) + (eRect.height / 2)
  };
}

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

  const fromEl = _getSlotElement(atkOwner, atkSlot);
  const toEl = _getSlotElement(defOwner, defSlot);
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

  const fromEl = _getSlotElement(atkOwner, atkSlot);
  const toEl = _getSlotElement(defOwner, defSlot);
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
window.vfxDamageNumber = vfxDamageNumber;
window.vfxDamageFlash = vfxDamageFlash;
window.vfxPhaseBanner = vfxPhaseBanner;
window.vfxAnimateNewCards = vfxAnimateNewCards;
window.vfxAttackArrow = vfxAttackArrow;
window.vfxPreviewAttack = vfxPreviewAttack;
window.vfxClearAttackPreview = vfxClearAttackPreview;
