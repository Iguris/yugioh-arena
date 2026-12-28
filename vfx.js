/* ============================================================
   VFX PACK — feedback visual (não toca na lógica do jogo)
   ============================================================ */

// chave composta: `${elId}|${uid}` — evita colisão entre os dois lados
const _renderedCardUids = new Set();
let _lastPhaseShown = null;

function _resetVFXState() {
  _renderedCardUids.clear();
  _lastPhaseShown = null;
}

/* --- Números de dano flutuantes --- */
function vfxDamageNumber(owner, amount) {
  if (!owner || !amount) return;           // fix 7: null/undefined/NaN/0 saem
  const bar = document.getElementById(owner + '-info-bar');
  if (!bar) return;
  if (bar.style.position !== 'relative') bar.style.position = 'relative';

  const el = document.createElement('div');
  el.className = 'float-dmg ' + (amount < 0 ? 'dmg' : 'heal');
  el.textContent = (amount > 0 ? '+' : '') + amount;
  bar.appendChild(el);
  setTimeout(() => el.remove(), 950);
}

/* --- Flash vermelho no container ao tomar dano --- */
function vfxDamageFlash() {
  const container = document.getElementById('game-container');
  if (!container) return;
  container.classList.remove('damage-flash');
  void container.offsetWidth; // força reflow p/ reiniciar a animação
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

  // fix 1: duplo rAF garante que o estado inicial seja pintado antes do "show"
  requestAnimationFrame(() => {
    requestAnimationFrame(() => banner.classList.add('show'));
  });

  setTimeout(() => {
    banner.classList.remove('show');
    setTimeout(() => banner.remove(), 400);
  }, 850);
}

/* --- Animação de entrada para cartas recém-invocadas --- */
function vfxAnimateNewCards(elId, side) {
  const el = document.getElementById(elId);
  // fix 4: valida o argumento antes de tocar em side.monsters
  if (!el || !side || !Array.isArray(side.monsters)) return;

  const monsters = side.monsters;
  const prefix = elId + '|';

  // fix 2 e 3: limpa UIDs órfãos apenas DESTE lado (cartas que saíram do tabuleiro)
  const currentUids = new Set();
  for (const m of monsters) {
    if (m && m.uid != null) currentUids.add(prefix + m.uid);
  }
  for (const key of Array.from(_renderedCardUids)) {
    if (key.startsWith(prefix) && !currentUids.has(key)) {
      _renderedCardUids.delete(key);
    }
  }

  // fix 5: indexa sobre TODOS os .slot (não sobre el.children)
  const allSlots  = el.querySelectorAll('.slot');
  const occupied  = el.querySelectorAll('.slot.occupied');

  occupied.forEach(slot => {
    const idx = Array.prototype.indexOf.call(allSlots, slot);
    const m = monsters[idx];
    if (!m || m.uid == null) return;

    const key = prefix + m.uid;
    if (_renderedCardUids.has(key)) return;

    // fix 6: reflow para garantir que a animação reinicie
    slot.classList.remove('card-enter');
    void slot.offsetWidth;
    slot.classList.add('card-enter');
    _renderedCardUids.add(key);
  });
}