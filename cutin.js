/* ============================================================
   CUT-IN — Estilo Carta Completa em Destaque (Revisado)
   ============================================================ */

let _currentCutIn = null;
const _cutInQueue = [];
let _isCutInRunning = false;
let _cutInQueueTimer = null;
let _cutInExitTimer = null;

function _safeEscapeHTML(str) {
  if (typeof escapeHTML === 'function') {
    return escapeHTML(str);
  }
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getCutInDuration(owner) {
  const hasState = (typeof gameState !== 'undefined' && gameState !== null);
  const isAI = hasState && (gameState.mode === 'AIVAI' || owner === 'opp');
  const base = isAI ? 1150 : 2300;

  if (isAI && hasState && typeof gameState.speed === 'number' && gameState.speed > 0) {
    const factor = Math.max(0.28, Math.min(1, gameState.speed / 1000));
    return Math.round(base * factor);
  }
  return base;
}

function isCutInBusy() {
  return _isCutInRunning || _cutInQueue.length > 0 || Boolean(_currentCutIn);
}

function playCutIn(card, options = {}) {
  if (!card) return;
  if (typeof gameState === 'undefined' || !gameState || gameState.winner) return;

  _cutInQueue.push({ card, options: { ...options } });
  if (!_isCutInRunning) {
    _processNextCutIn();
  }
}

function skipCurrentCutIn() {
  if (!_currentCutIn && !_isCutInRunning) return;
  clearTimeout(_cutInQueueTimer);
  clearTimeout(_cutInExitTimer);

  if (_currentCutIn) {
    const old = _currentCutIn;
    old.classList.add('cutin-exit');
    _currentCutIn = null;
    setTimeout(() => {
      if (old.parentNode) old.remove();
    }, 220);
  }

  _cutInQueueTimer = setTimeout(() => {
    _processNextCutIn();
  }, 100);
}

function _processNextCutIn() {
  if (typeof gameState === 'undefined' || !gameState || gameState.winner) {
    _cutInQueue.length = 0;
    _isCutInRunning = false;
    return;
  }

  if (_cutInQueue.length === 0) {
    _isCutInRunning = false;
    return;
  }

  _isCutInRunning = true;
  const { card, options } = _cutInQueue.shift();
  const owner = options.owner || gameState.turnOwner || 'player';
  const duration = getCutInDuration(owner);

  _renderCutInNow(card, { ...options, owner }, duration);

  clearTimeout(_cutInQueueTimer);
  _cutInQueueTimer = setTimeout(() => {
    _processNextCutIn();
  }, duration + 80);
}

function _getCutInOwnerName(owner) {
  if (typeof gameState === 'undefined' || !gameState) return '';
  const key = owner === 'player' ? gameState.playerDeckKey : gameState.oppDeckKey;
  return key || (owner === 'player' ? 'DUELISTA' : 'OPONENTE');
}

function _renderCutInNow(card, options, duration) {
  const container = document.getElementById('game-container');
  if (!container) {
    _isCutInRunning = false;
    return;
  }

  /* Limpa qualquer overlay residual anterior antes de renderizar o novo */
  if (_currentCutIn) {
    const old = _currentCutIn;
    old.classList.add('cutin-exit');
    _currentCutIn = null;
    setTimeout(() => {
      if (old.parentNode) old.remove();
    }, 280);
  }

  const kind = options.kind || 'summon';
  const owner = options.owner || (typeof gameState !== 'undefined' && gameState ? gameState.turnOwner : 'player');
  const isHiddenSet = (kind === 'set');
  const isRare = !isHiddenSet && (typeof isRareCard === 'function' ? Boolean(isRareCard(card)) : false);
  const isAI = (typeof gameState !== 'undefined' && gameState && gameState.mode === 'AIVAI') || (owner === 'opp');

  /* Cor do tema e classe da moldura */
  let themeColor = '#f59e0b';
  let frameClass = 'normal';

  if (isHiddenSet) {
    themeColor = '#ffd700';
    frameClass = 'facedown';
  } else if (card.type === 'spell') {
    themeColor = '#10b981';
    frameClass = 'spell';
  } else if (card.type === 'trap') {
    themeColor = '#ec4899';
    frameClass = 'trap';
  } else if (card.subType === 'fusion') {
    themeColor = '#a855f7';
    frameClass = 'fusion';
  } else if (card.subType === 'effect') {
    themeColor = '#f97316';
    frameClass = 'effect';
  }

  /* Pílula superior de ação */
  let badgeText = 'INVOCAÇÃO!';
  if (kind === 'fusion') badgeText = 'INVOCAÇÃO-FUSÃO!';
  else if (kind === 'spell') badgeText = 'MAGIA ATIVADA!';
  else if (kind === 'trap') badgeText = 'ARMADILHA ATIVADA!';
  else if (kind === 'flip') badgeText = 'CARTA REVELADA!';
  else if (kind === 'set') badgeText = 'CARTA BAIXADA!';

  /* Subtítulo inferior */
  let subInfo = '';
  if (isHiddenSet) {
    subInfo = 'Carta Baixada';
  } else if (card.type === 'monster') {
    const attrMap = {
      DARK: 'TREVAS',
      LIGHT: 'LUZ',
      EARTH: 'TERRA',
      WIND: 'VENTO',
      FIRE: 'FOGO',
      WATER: 'ÁGUA'
    };
    const attrPt = attrMap[card.attr] || card.attr || 'MONSTRO';
    const subPt = card.subType === 'fusion'
      ? 'Fusão'
      : (card.subType === 'effect' ? 'Efeito' : 'Normal');
    const lvl = Math.max(1, Number(card.level) || 1);
    subInfo = `${attrPt} • ${subPt} • Nível ${lvl}`;
  } else if (card.type === 'spell') {
    const spellMap = {
      field: 'Magia de Campo',
      equip: 'Magia de Equipamento',
      continuous: 'Magia Contínua',
      quick: 'Magia Rápida'
    };
    subInfo = spellMap[card.subType] || 'Magia Normal';
  } else if (card.type === 'trap') {
    const trapMap = {
      continuous: 'Armadilha Contínua',
      counter: 'Armadilha de Resposta'
    };
    subInfo = trapMap[card.subType] || 'Armadilha Normal';
  }

  const safeName = isHiddenSet
    ? 'Carta Oculta'
    : _safeEscapeHTML(card.name || 'Carta Desconhecida');

  const safeDesc = isHiddenSet
    ? 'Carta posicionada virada para baixo no campo.'
    : _safeEscapeHTML(card.desc || card.description || '');

  const ownerLabel = _safeEscapeHTML(_getCutInOwnerName(owner));
  const attrSVG = (!isHiddenSet && card.attr && typeof getAttrIconSVG === 'function')
    ? getAttrIconSVG(card.attr)
    : '';

  /* Conteúdo interno da carta completa */
  let fullCardInnerHTML = '';
  if (isHiddenSet) {
    fullCardInnerHTML = `
      <div class="cutin-card-back">
        <div class="cutin-back-oval">
          <span>𓂀</span>
        </div>
      </div>
    `;
  } else {
    const starCount = Math.max(1, Math.min(Number(card.level) || 1, 12));
    const starsOrTag = card.type === 'monster'
      ? `<div class="cutin-full-stars">${'★'.repeat(starCount)}</div>`
      : `<div class="cutin-full-tag">${card.type === 'spell' ? '[MAGIA]' : '[ARMADILHA]'}</div>`;

    const atkVal = Number.isFinite(Number(card.atk)) ? card.atk : 0;
    const defVal = Number.isFinite(Number(card.def)) ? card.def : 0;

    const footerHTML = card.type === 'monster'
      ? `<div class="cutin-full-footer">ATK ${atkVal} / DEF ${defVal}</div>`
      : `<div class="cutin-full-footer">${card.subType === 'field' ? 'CAMPO' : 'EFEITO'}</div>`;

    fullCardInnerHTML = `
      <div class="cutin-full-header">
        <span class="cutin-full-cardname">${safeName}</span>
        ${attrSVG ? `<span class="cutin-full-attr">${attrSVG}</span>` : ''}
      </div>
      ${starsOrTag}
      <div class="cutin-full-art">
        <span class="cutin-full-icon">${card.icon || '𓂀'}</span>
      </div>
      <div class="cutin-full-lore">${safeDesc}</div>
      ${footerHTML}
      ${isRare ? '<div class="card-holo"></div>' : ''}
      <div class="cutin-glint"></div>
    `;
  }

  /* Pílula de stats na base */
  const atkPill = Number.isFinite(Number(card.atk)) ? card.atk : 0;
  const defPill = Number.isFinite(Number(card.def)) ? card.def : 0;
  const bottomPillHTML = (!isHiddenSet && card.type === 'monster')
    ? `<div class="cutin-bottom-pill">ATK ${atkPill} / DEF ${defPill}</div>`
    : '';

  const cutin = document.createElement('div');
  cutin.className = 'cutin-overlay'
    + (isRare ? ' cutin-rare' : '')
    + (isAI ? ' cutin-fast' : '');
  cutin.style.setProperty('--cutin-color', themeColor);
  cutin.onclick = skipCurrentCutIn;

  cutin.innerHTML = `
    <div class="cutin-backdrop"></div>
    <div class="cutin-rays"></div>
    <div class="cutin-flash"></div>
    <div class="cutin-stage">
      <div class="cutin-top-badge">${badgeText}</div>
      <div class="cutin-full-card ${frameClass}">
        ${fullCardInnerHTML}
      </div>
      <div class="cutin-owner-tag">${ownerLabel}</div>
      <div class="cutin-title-main">${safeName}</div>
      <div class="cutin-sub-info">${subInfo}</div>
      ${bottomPillHTML}
    </div>
  `;

  container.appendChild(cutin);
  _currentCutIn = cutin;

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (_currentCutIn === cutin) {
        cutin.classList.add('cutin-enter');
      }
    });
  });

  if (typeof playSound === 'function') {
    try {
      if (kind === 'fusion') playSound('fusion');
      else if (kind === 'spell') playSound('spell');
      else if (kind === 'trap') playSound('trap');
      else if (kind === 'set') playSound('draw');
      else playSound('summon');
    } catch (e) {}
  }

  clearTimeout(_cutInExitTimer);
  const exitAt = Math.max(260, duration - 340);
  _cutInExitTimer = setTimeout(() => {
    if (_currentCutIn !== cutin) return;
    cutin.classList.add('cutin-exit');
    setTimeout(() => {
      if (cutin.parentNode) cutin.remove();
      if (_currentCutIn === cutin) _currentCutIn = null;
    }, 340);
  }, exitAt);
}

function killCutIn() {
  _cutInQueue.length = 0;
  _isCutInRunning = false;
  clearTimeout(_cutInQueueTimer);
  clearTimeout(_cutInExitTimer);

  const leftovers = document.querySelectorAll('.cutin-overlay');
  leftovers.forEach((el) => {
    el.classList.add('cutin-exit');
    setTimeout(() => {
      if (el.parentNode) el.remove();
    }, 340);
  });
  _currentCutIn = null;
}

window.playCutIn = playCutIn;
window.killCutIn = killCutIn;
window.isCutInBusy = isCutInBusy;
window.skipCurrentCutIn = skipCurrentCutIn;
