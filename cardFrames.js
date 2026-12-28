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
  return ATTR_ICONS[attr] || ATTR_ICONS.DARK;
}

function escapeHTML(str) {
  return String(str).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[ch]);
}

/* ============================================================
   RARIDADE — holografia em cartas icônicas
   ============================================================ */
function isRareCard(card) {
  if (!card) return false;
  if (card.subType === 'fusion' || card.subType === 'fusion_spell') return true;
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
  const attr = card.type === 'monster' && card.attr
    ? '<div class="card-attr">' + getAttrIconSVG(card.attr) + '</div>'
    : '';

  let stars = '';
  if (card.type === 'monster' && card.level) {
    const count = Math.min(card.level, 12);
    stars = '<div class="card-stars">' + '★'.repeat(count) + '</div>';
  } else if (card.subType === 'fusion_spell') {
    stars = '<div class="card-stars">FUSÃO</div>';
  } else if (card.type === 'spell') {
    stars = '<div class="card-stars">MAGIA</div>';
  } else if (card.type === 'trap') {
    stars = '<div class="card-stars">ARMADILHA</div>';
  }

  const art = '<div class="card-art">' + (card.icon || '𓂀') + '</div>';

  const statsText = card.type === 'monster'
    ? (card.atk + '/' + card.def)
    : (card.subType === 'fusion_spell' ? 'FUSÃO' : String(card.type || '').toUpperCase());
  const stats = '<div class="card-stats">' + statsText + '</div>';

  const holo = isRareCard(card) ? '<div class="card-holo"></div>' : '';

  return '' +
    '<div class="card-header">' +
      '<div class="card-name">' + escapeHTML(card.name) + '</div>' +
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
  if (isFaceDown) {
    return '<div class="slot-back">𓂀</div>' +
           '<div class="monster-pos">' + pos + '</div>';
  }

  const attr = monster.attr
    ? '<div class="card-attr">' + getAttrIconSVG(monster.attr) + '</div>'
    : '';

  const holo = isRareCard(monster) ? '<div class="card-holo"></div>' : '';

  return '' +
    attr +
    '<div class="slot-art">' + (monster.icon || '𓂀') + '</div>' +
    '<div class="monster-name">' + escapeHTML(monster.name) + '</div>' +
    '<div class="monster-pos">' + pos + '</div>' +
    '<div class="monster-stats">' + atk + '/' + def + '</div>' +
    holo;
}

/* ============================================================
   PREVIEW HTML — modal de carta (grande)
   ============================================================ */
function getPreviewCardHTML(card) {
  const attr = card.attr
    ? '<span class="preview-attr">' + getAttrIconSVG(card.attr) + '</span>'
    : '';

  let starsText;
  if (card.type === 'monster') {
    starsText = '★'.repeat(Math.min(card.level || 0, 12));
  } else if (card.subType === 'fusion_spell') {
    starsText = 'FUSÃO';
  } else if (card.type === 'spell') {
    starsText = 'MAGIA';
  } else if (card.type === 'trap') {
    starsText = 'ARMADILHA';
  } else {
    starsText = '';
  }

  const statsText = card.type === 'monster'
    ? (card.atk + '/' + card.def)
    : (card.subType === 'fusion_spell'
        ? 'FUSÃO'
        : String(card.type || '').toUpperCase());

  const holo = isRareCard(card) ? '<div class="card-holo"></div>' : '';

  const desc = card.description
    ? '<div class="preview-desc">' + escapeHTML(card.description) + '</div>'
    : '';

  return '' +
    '<div class="preview-header">' +
      '<div class="preview-name">' + escapeHTML(card.name) + '</div>' +
      attr +
    '</div>' +
    '<div class="preview-stars">' + starsText + '</div>' +
    '<div class="preview-art">' + (card.icon || '𓂀') + '</div>' +
    '<div class="preview-stats">' + statsText + '</div>' +
    desc +
    holo;
}