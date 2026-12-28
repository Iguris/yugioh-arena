/* ============================================================
   CARD FRAMES — ícones de atributo SVG + estrutura de card
   ============================================================ */

const ATTR_ICONS = {
  DARK:  '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#4c1d95" stroke="#7c3aed" stroke-width="1.5"/><path d="M9 9a5 5 0 0 0 6 6" stroke="#c4b5fd" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>',
  LIGHT: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6" fill="#fbbf24" stroke="#f59e0b" stroke-width="1.5"/><g stroke="#fbbf24" stroke-width="2" stroke-linecap="round"><line x1="12" y1="2" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22"/><line x1="2" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22" y2="12"/><line x1="5" y1="5" x2="6.5" y2="6.5"/><line x1="17.5" y1="17.5" x2="19" y2="19"/><line x1="19" y1="5" x2="17.5" y2="6.5"/><line x1="6.5" y1="17.5" x2="5" y2="19"/></g></svg>',
  EARTH: '<svg viewBox="0 0 24 24"><path d="M12 3L3 21h18z" fill="#78350f" stroke="#a16207" stroke-width="1.5"/><path d="M12 9l-4 7h8z" fill="#b45309"/></svg>',
  WIND:  '<svg viewBox="0 0 24 24" fill="none" stroke="#22d3ee" stroke-width="2" stroke-linecap="round"><path d="M3 9h10a3 3 0 1 0-3-3"/><path d="M3 15h14a3 3 0 1 1-3 3"/><path d="M3 12h8a2 2 0 1 0-2-2"/></svg>',
  FIRE:  '<svg viewBox="0 0 24 24"><path d="M12 2c0 4-4 5-4 10a4 4 0 0 0 8 0c0-2-1-3-1-5-1 2-2 3-3 3z" fill="#ef4444" stroke="#f59e0b" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  WATER: '<svg viewBox="0 0 24 24"><path d="M12 2c4 6 7 9 7 13a7 7 0 1 1-14 0c0-4 3-7 7-13z" fill="#3b82f6" stroke="#60a5fa" stroke-width="1.5"/></svg>'
};

function getAttrIconSVG(attr) {
  const key = String(attr || '').toUpperCase();
  return ATTR_ICONS[key] || ATTR_ICONS.DARK;
}

function escapeHTML(str) {
  return String(str).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[ch]);
}

/* ============================================================
   HELPERS INTERNOS — usados pelas três funções construtoras
   ============================================================ */

// true para cartas de fusão (monstro ou feitiço de fusão)
function isFusionSubType(card) {
  return !!card && (card.subType === 'fusion' || card.subType === 'fusion_spell');
}

// Rótulo de estrelas/tipo (ex: "★★★★", "FUSÃO", "MAGIA", "ARMADILHA")
function getStarsLabel(card) {
  if (!card) return '';
  if (card.type === 'monster' && card.level) {
    const count = Math.max(0, Math.min(Number(card.level) || 0, 12));
    return '★'.repeat(count);
  }
  if (isFusionSubType(card)) return 'FUSÃO';
  if (card.type === 'spell') return 'MAGIA';
  if (card.type === 'trap') return 'ARMADILHA';
  return '';
}

// Texto de stats (ex: "3000/2500", "FUSÃO", "MAGIA")
function getStatsText(card) {
  if (!card) return '';
  if (card.type === 'monster') {
    const atk = card.atk != null ? card.atk : '?';
    const def = card.def != null ? card.def : '?';
    return atk + '/' + def;
  }
  if (isFusionSubType(card)) return 'FUSÃO';
  return String(card.type || '').toUpperCase();
}

// Nome com fallback seguro
function getCardName(card) {
  const raw = card && card.name != null ? card.name : '???';
  return escapeHTML(raw);
}

/* ============================================================
   RARIDADE — holografia em cartas icônicas
   ============================================================ */
function isRareCard(card) {
  if (!card) return false;
  if (isFusionSubType(card)) return true;
  if (card.type === 'monster' && (card.level || 0) >= 7) return true;
  const iconic = [
    'Dragão Branco de Olhos Azuis',
    'Mago Negro',
    'Dragão Negro de Olhos Vermelhos',
    'Gaia, o Cavaleiro Feroz',
    'Caveira Invocada'
  ];
  return iconic.includes(card.name);
}

/* ============================================================
   CARD HTML — hand card (pequeno, na mão)
   ============================================================ */
function getHandCardHTML(card) {
  if (!card) return '';

  const attr = card.type === 'monster' && card.attr
    ? '<div class="card-attr">' + getAttrIconSVG(card.attr) + '</div>'
    : '';

  const starsLabel = getStarsLabel(card);
  const stars = starsLabel
    ? '<div class="card-stars">' + starsLabel + '</div>'
    : '';

  const art = '<div class="card-art">' + (card.icon || '𓂀') + '</div>';
  const stats = '<div class="card-stats">' + escapeHTML(getStatsText(card)) + '</div>';
  const holo = isRareCard(card) ? '<div class="card-holo"></div>' : '';

  return '' +
    '<div class="card-header">' +
      '<div class="card-name">' + getCardName(card) + '</div>' +
      attr +
    '</div>' +
    stars +
    art +
    stats +
    holo;
}

/* ============================================================
   SLOT HTML — monstro no campo
   ============================================================ */
function getSlotCardHTML(monster, atk, def, pos, isFaceDown) {
  if (!monster) return '';

  const safePos = escapeHTML(pos || '');

  if (isFaceDown) {
    return '<div class="slot-back">𓂀</div>' +
           '<div class="monster-pos">' + safePos + '</div>';
  }

  const attr = monster.attr
    ? '<div class="card-attr">' + getAttrIconSVG(monster.attr) + '</div>'
    : '';

  const holo = isRareCard(monster) ? '<div class="card-holo"></div>' : '';
  const atkVal = atk != null ? atk : '?';
  const defVal = def != null ? def : '?';

  return '' +
    attr +
    '<div class="slot-art">' + (monster.icon || '𓂀') + '</div>' +
    '<div class="monster-name">' + getCardName(monster) + '</div>' +
    '<div class="monster-pos">' + safePos + '</div>' +
    '<div class="monster-stats">' + escapeHTML(atkVal + '/' + defVal) + '</div>' +
    holo;
}

/* ============================================================
   PREVIEW HTML — modal de carta (grande)
   ============================================================ */
function getPreviewCardHTML(card) {
  if (!card) return '';

  const attr = card.attr
    ? '<span class="preview-attr">' + getAttrIconSVG(card.attr) + '</span>'
    : '';

  const starsText = getStarsLabel(card);
  const statsText = getStatsText(card);
  const holo = isRareCard(card) ? '<div class="card-holo"></div>' : '';

  const desc = card.description
    ? '<div class="preview-desc">' + escapeHTML(card.description) + '</div>'
    : '';

  return '' +
    '<div class="preview-header">' +
      '<div class="preview-name">' + getCardName(card) + '</div>' +
      attr +
    '</div>' +
    '<div class="preview-stars">' + starsText + '</div>' +
    '<div class="preview-art">' + (card.icon || '𓂀') + '</div>' +
    '<div class="preview-stats">' + escapeHTML(statsText) + '</div>' +
    desc +
    holo;
}