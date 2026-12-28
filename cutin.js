/* ============================================================
   CUT-IN — animação estilo Master Duel (2.5s jogador / 1s IA)
   ============================================================ */

let _currentCutIn = null;

function getCutInDuration(owner) {
  const isAI = (typeof gameState !== 'undefined' && gameState &&
                (gameState.mode === 'AIVAI' || owner === 'opp'));
  return isAI ? 1000 : 2500;
}

function playCutIn(card, options = {}) {
  if (!card) return;
  if (typeof gameState === 'undefined' || !gameState) return;
  if (gameState.winner) return;

  const container = document.getElementById('game-container');
  if (!container) return;

  /* Mata o anterior (crossfade rápido) */
  if (_currentCutIn) {
    const old = _currentCutIn;
    old.classList.add('cutin-exit');
    _currentCutIn = null;
    setTimeout(() => { if (old.parentNode) old.remove(); }, 380);
  }

  const kind = options.kind || 'summon';
  const owner = options.owner || gameState.turnOwner;
  const isRare = (typeof isRareCard === 'function') ? isRareCard(card) : false;
  const isAI = (gameState.mode === 'AIVAI') || (owner === 'opp');
  const duration = getCutInDuration(owner);

  /* Cor do tema por tipo de carta */
  let themeColor = 'var(--arena-accent)';
  if (card.type === 'spell') themeColor = '#00ff88';
  else if (card.type === 'trap') themeColor = '#ff007f';
  else if (card.subType === 'fusion') themeColor = '#b537f2';
  else if (card.subType === 'effect') themeColor = '#ffae00';

  /* Subtítulo */
  let subtitle = '';
  if (card.type === 'monster') {
    if (card.subType === 'fusion') subtitle = '★ FUSÃO ★';
    else if (card.subType === 'effect') subtitle = '★ EFEITO ★';
    else subtitle = '★'.repeat(Math.min(card.level || 0, 12));
  } else if (card.type === 'spell') {
    subtitle = '✦ MAGIA ✦';
  } else if (card.type === 'trap') {
    subtitle = '✦ ARMADILHA ✦';
  }

  /* Rótulo de tipo de ação */
  let kindLabel = '';
  if (kind === 'summon') kindLabel = 'INVOCAÇÃO';
  else if (kind === 'fusion') kindLabel = 'INVOCAÇÃO-FUSÃO';
  else if (kind === 'spell') kindLabel = 'MAGIA ATIVADA';
  else if (kind === 'trap') kindLabel = 'ARMADILHA ATIVADA';
  else if (kind === 'flip') kindLabel = 'FLIP SUMMON';

  /* Stats */
  const showStats = card.type === 'monster';
  const statsText = showStats ? ('ATK ' + card.atk + '  •  DEF ' + card.def) : '';

  /* Nome seguro */
  const safeName = (typeof escapeHTML === 'function')
    ? escapeHTML(card.name)
    : String(card.name).replace(/</g, '&lt;');

  const artContent = card.icon || '𓂀';

  const cutin = document.createElement('div');
  cutin.className = 'cutin-overlay'
    + (isRare ? ' cutin-rare' : '')
    + (isAI ? ' cutin-fast' : '');
  cutin.style.setProperty('--cutin-color', themeColor);

  cutin.innerHTML = ''
    + '<div class="cutin-bar cutin-bar-top"></div>'
    + '<div class="cutin-bar cutin-bar-bottom"></div>'
    + '<div class="cutin-flash"></div>'
    + '<div class="cutin-content">'
      + '<div class="cutin-card-wrap">'
        + (isRare ? '<div class="cutin-shockwave"></div><div class="cutin-shockwave cutin-shockwave-2"></div>' : '')
        + '<div class="cutin-card">'
          + '<div class="cutin-art">' + artContent + '</div>'
          + '<div class="cutin-glint"></div>'
        + '</div>'
      + '</div>'
      + '<div class="cutin-kind">' + kindLabel + '</div>'
      + '<div class="cutin-name">' + safeName + '</div>'
      + '<div class="cutin-subtitle">' + subtitle + '</div>'
      + (showStats ? '<div class="cutin-stats">' + statsText + '</div>' : '')
    + '</div>';

  container.appendChild(cutin);
  _currentCutIn = cutin;

  /* Força reflow antes de adicionar .cutin-enter (para transitions dispararem) */
  requestAnimationFrame(() => {
    requestAnimationFrame(() => cutin.classList.add('cutin-enter'));
  });

  /* Som */
  if (typeof playSound === 'function') {
    try {
      if (kind === 'fusion') playSound('fusion');
      else if (kind === 'spell') playSound('spell');
      else if (kind === 'trap') playSound('trap');
      else playSound('summon');
    } catch (e) {}
  }

  /* Agenda saída */
  const exitAt = Math.max(300, duration - 400);
  setTimeout(() => {
    if (_currentCutIn !== cutin) return;
    cutin.classList.add('cutin-exit');
    setTimeout(() => {
      if (cutin.parentNode) cutin.remove();
      if (_currentCutIn === cutin) _currentCutIn = null;
    }, 400);
  }, exitAt);
}

function killCutIn() {
  if (!_currentCutIn) return;
  const old = _currentCutIn;
  old.classList.add('cutin-exit');
  _currentCutIn = null;
  setTimeout(() => { if (old.parentNode) old.remove(); }, 400);
}

window.playCutIn = playCutIn;
window.killCutIn = killCutIn;