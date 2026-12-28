let audioCtx = null;
let audioUnlocked = false;   // true após o primeiro gesto real do usuário
let isMuted = false;
let bgmTimer = null;
let bgmStep = 0;
let isBgmPlaying = false;
let unlockListenersActive = false;   // evita registrar listeners duplicados

const EGYPT_MELODY = [
  { f: 293.66, d: 0.45 },
  { f: 311.13, d: 0.22 },
  { f: 369.99, d: 0.45 },
  { f: 392.00, d: 0.22 },
  { f: 440.00, d: 0.45 },
  { f: 466.16, d: 0.22 },
  { f: 440.00, d: 0.22 },
  { f: 392.00, d: 0.22 },
  { f: 369.99, d: 0.45 },
  { f: 311.13, d: 0.22 },
  { f: 293.66, d: 0.65 },
  { f: 0,      d: 0.22 },
  { f: 440.00, d: 0.35 },
  { f: 466.16, d: 0.22 },
  { f: 587.33, d: 0.45 },
  { f: 466.16, d: 0.22 },
  { f: 440.00, d: 0.35 },
  { f: 369.99, d: 0.35 },
  { f: 392.00, d: 0.22 },
  { f: 311.13, d: 0.35 },
  { f: 293.66, d: 0.70 },
  { f: 0,      d: 0.25 }
];

/* ============================================================
   AUTOPLAY: navegadores exigem gesto do usuário para destravar
   o AudioContext. Registramos listeners para o primeiro
   click/tecla/touch — assim que o usuário interagir, o contexto
   fica permanentemente "running" e o áudio é liberado.

   Quando UM dos três dispara, removemos explicitamente os
   outros dois (em vez de { once: true } que só remove o próprio).
   Assim evitamos disparos redundantes e podemos re-registrar
   todos em caso de restauração via bfcache (ver pageshow).
   ============================================================ */
function unlockAudioOnGesture() {
  if (unlockListenersActive) return;
  unlockListenersActive = true;

  const unlock = () => {
    audioUnlocked = true;
    unlockListenersActive = false;
    document.removeEventListener('pointerdown', unlock);
    document.removeEventListener('keydown',     unlock);
    document.removeEventListener('touchstart',  unlock);
    ensureAudio();
  };

  document.addEventListener('pointerdown', unlock);
  document.addEventListener('keydown',     unlock);
  document.addEventListener('touchstart',  unlock);
}
unlockAudioOnGesture();

/* ============================================================
   ensureAudio: cria o AudioContext (se necessário) e tenta
   resumir. Retorna true somente após o primeiro gesto do
   usuário — evita agendar notas enquanto o contexto está
   suspenso no carregamento (o que causaria um "burst" de
   oscillators ao retomar).
   ============================================================ */
function ensureAudio() {
  // Contexto fechado (após close(), restauração de bfcache em que o
  // navegador fechou o contexto, etc.): descarta e exige novo gesto.
  // Sem isso, createOscillator() lançaria InvalidStateError.
  if (audioCtx && audioCtx.state === 'closed') {
    audioCtx = null;
    audioUnlocked = false;
  }

  if (!audioCtx) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return false;
    try {
      audioCtx = new Ctor();
    } catch (e) {
      console.warn('[audio] Não foi possível criar AudioContext:', e);
      return false;
    }
  }

  if (audioCtx.state === 'suspended') {
    // resume() é Promise — não await para não travar o caller.
    audioCtx.resume().catch(() => {});
  }

  return audioUnlocked;
}

function playBgmNote(freq, duration) {
  if (isMuted || !isBgmPlaying) return;
  if (!ensureAudio()) return;

  const now = audioCtx.currentTime;

  /* --- NOTA MELÓDICA --- */
  if (freq > 0) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.95);

    osc.connect(gain).connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  /* --- DRONE A CADA 4 NOTAS --- */
  if (bgmStep % 4 === 0) {
    const drone = audioCtx.createOscillator();
    const droneGain = audioCtx.createGain();
    drone.type = 'sine';
    drone.frequency.setValueAtTime(73.42, now);

    droneGain.gain.setValueAtTime(0.04, now);
    droneGain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);

    drone.connect(droneGain).connect(audioCtx.destination);
    drone.start(now);
    drone.stop(now + 1.0);
  }

  /* --- PERCUSSÃO (alternada) --- */
  const drum = audioCtx.createOscillator();
  const drumGain = audioCtx.createGain();
  const isAccent = bgmStep % 2 === 0;
  drum.type = 'sine';
  drum.frequency.setValueAtTime(isAccent ? 110 : 165, now);
  drum.frequency.exponentialRampToValueAtTime(42, now + 0.09);

  drumGain.gain.setValueAtTime(isAccent ? 0.045 : 0.025, now);
  drumGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

  drum.connect(drumGain).connect(audioCtx.destination);
  drum.start(now);
  drum.stop(now + 0.11);
}

function scheduleNextBgmStep() {
  if (!isBgmPlaying) return;
  const note = EGYPT_MELODY[bgmStep % EGYPT_MELODY.length];

  // Se o usuário mutou, NÃO criamos oscillators (playBgmNote já
  // retorna cedo). Mesmo assim avançamos bgmStep para preservar
  // o compasso — ao desmutar, a melodia continua de onde "estaria".
  playBgmNote(note.f, note.d);
  bgmStep++;

  bgmTimer = setTimeout(scheduleNextBgmStep, note.d * 1000);
}

function startEgyptianBGM() {
  if (isBgmPlaying) return;
  ensureAudio(); // tenta destravar (pode falhar antes do 1º gesto)
  isBgmPlaying = true;
  bgmStep = 0;
  scheduleNextBgmStep();
}

function stopEgyptianBGM() {
  isBgmPlaying = false;
  if (bgmTimer !== null) {
    clearTimeout(bgmTimer);
    bgmTimer = null;
  }
}

function toggleMute() {
  isMuted = !isMuted;
  const btn = document.getElementById('mute-btn');
  if (btn) {
    btn.textContent = isMuted ? '🔇' : '🔊';
    btn.classList.toggle('muted', isMuted);
    btn.setAttribute('aria-pressed', String(isMuted));
  }

  if (!isMuted) {
    ensureAudio();
    playTone(520, 'sine', 0.08, 0.12);

    // Só reinicia BGM se: (a) não está tocando, (b) o menu está
    // realmente escondido. Usamos getComputedStyle + offsetParent
    // para detectar ocultação via CSS OU via style.display inline.
    const menuEl = document.getElementById('main-menu');
    const menuHidden = menuEl
      ? (menuEl.offsetParent === null || getComputedStyle(menuEl).display === 'none')
      : false;
    if (!isBgmPlaying && menuHidden) {
      startEgyptianBGM();
    }
  }
}

function playTone(freq, type = 'sine', duration = 0.15, vol = 0.15, delay = 0) {
  if (isMuted) return;
  if (!ensureAudio()) return;

  // Ramp exponencial exige valor inicial > 0 — sem esta guarda,
  // playTone com vol=0 ou duration<=0 lançaria InvalidStateError.
  if (!(duration > 0) || !(vol > 0) || !Number.isFinite(freq)) return;

  const now = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain).connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + duration);
}

function playSound(event) {
  if (isMuted) return;
  switch (event) {
    case 'draw':
      playTone(620, 'triangle', 0.06, 0.1);
      playTone(840, 'triangle', 0.07, 0.1, 0.04);
      break;
    case 'summon':
      playTone(220, 'sawtooth', 0.18, 0.14);
      playTone(330, 'sawtooth', 0.22, 0.14, 0.06);
      playTone(440, 'triangle', 0.28, 0.16, 0.12);
      break;
    case 'fusion':
      [260, 330, 392, 523, 660].forEach((f, idx) => {
        playTone(f, 'sawtooth', 0.25, 0.13, idx * 0.07);
      });
      break;
    case 'spell':
      playTone(480, 'sine', 0.16, 0.14);
      playTone(720, 'sine', 0.22, 0.14, 0.08);
      playTone(960, 'triangle', 0.3, 0.12, 0.16);
      break;
    case 'trap':
      playTone(880, 'square', 0.1, 0.16);
      playTone(440, 'square', 0.12, 0.16, 0.09);
      playTone(980, 'square', 0.2, 0.16, 0.18);
      break;
    case 'attack':
      playTone(180, 'sawtooth', 0.12, 0.18);
      playTone(110, 'square', 0.2, 0.2, 0.06);
      break;
    case 'destroy':
      playTone(130, 'sawtooth', 0.25, 0.22);
      playTone(75, 'square', 0.32, 0.24, 0.05);
      break;
    case 'lp_tick':
      playTone(1150, 'square', 0.035, 0.07);
      break;
    case 'win':
      [523, 659, 784, 1046].forEach((f, i) => playTone(f, 'triangle', 0.25, 0.16, i * 0.11));
      break;
    case 'lose':
      [392, 349, 311, 261].forEach((f, i) => playTone(f, 'sawtooth', 0.28, 0.15, i * 0.14));
      break;
    default:
      // Não é bug fatal: apenas evita silêncio opaco.
      console.debug('[audio] playSound desconhecido:', event);
  }
}

/* ============================================================
   CLEANUP — pagehide é mais confiável que beforeunload
   (especialmente em mobile/Safari). Respeitamos o flag
   `persisted` para NÃO fechar o AudioContext durante o
   armazenamento em bfcache; se a página voltar do bfcache,
   o `pageshow` re-registra os listeners de unlock (que foram
   consumidos) e o `ensureAudio` lida com um eventual contexto
   fechado pelo navegador.
   ============================================================ */
window.addEventListener('pagehide', (event) => {
  stopEgyptianBGM();
  if (!event.persisted) {
    if (audioCtx && audioCtx.state !== 'closed') {
      audioCtx.close().catch(() => {});
    }
    audioCtx = null;
    audioUnlocked = false;
  }
});

window.addEventListener('pageshow', (event) => {
  if (event.persisted) {
    // Restaurado do bfcache: garante que existem listeners
    // para destravar o áudio no próximo gesto do usuário.
    unlockAudioOnGesture();
  }
});