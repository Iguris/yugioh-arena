let audioCtx = null;
let isMuted = false;
let bgmTimer = null;
let bgmStep = 0;
let isBgmPlaying = false;

// Escala Egípcia (Hijaz em Ré: D, Eb, F#, G, A, Bb, C, D)
const EGYPT_MELODY = [
  { f: 293.66, d: 0.45 }, // D4
  { f: 311.13, d: 0.22 }, // Eb4
  { f: 369.99, d: 0.45 }, // F#4
  { f: 392.00, d: 0.22 }, // G4
  { f: 440.00, d: 0.45 }, // A4
  { f: 466.16, d: 0.22 }, // Bb4
  { f: 440.00, d: 0.22 }, // A4
  { f: 392.00, d: 0.22 }, // G4
  { f: 369.99, d: 0.45 }, // F#4
  { f: 311.13, d: 0.22 }, // Eb4
  { f: 293.66, d: 0.65 }, // D4
  { f: 0,      d: 0.22 }, // Pausa
  { f: 440.00, d: 0.35 }, // A4
  { f: 466.16, d: 0.22 }, // Bb4
  { f: 587.33, d: 0.45 }, // D5
  { f: 466.16, d: 0.22 }, // Bb4
  { f: 440.00, d: 0.35 }, // A4
  { f: 369.99, d: 0.35 }, // F#4
  { f: 392.00, d: 0.22 }, // G4
  { f: 311.13, d: 0.35 }, // Eb4
  { f: 293.66, d: 0.70 }, // D4
  { f: 0,      d: 0.25 }  // Pausa
];

function ensureAudio() {
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext) audioCtx = new AudioContext();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playBgmNote(freq, duration) {
  if (isMuted || !isBgmPlaying) return;
  ensureAudio();
  if (!audioCtx) return;

  const now = audioCtx.currentTime;

  // 1. Melodia Egípcia (timbre estilo Ney / Sopro do Deserto)
  if (freq > 0) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.95);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  // 2. Bordão Grave Egípcio (Ré2 = 73.42 Hz a cada 4 passos)
  if (bgmStep % 4 === 0) {
    const drone = audioCtx.createOscillator();
    const droneGain = audioCtx.createGain();
    drone.type = 'sine';
    drone.frequency.setValueAtTime(73.42, now);

    droneGain.gain.setValueAtTime(0.04, now);
    droneGain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);

    drone.connect(droneGain);
    droneGain.connect(audioCtx.destination);
    drone.start(now);
    drone.stop(now + 1.0);
  }

  // 3. Percussão Tribal Suave (Darbuka grave/aguda)
  const drum = audioCtx.createOscillator();
  const drumGain = audioCtx.createGain();
  const isAccent = bgmStep % 2 === 0;
  drum.type = 'sine';
  drum.frequency.setValueAtTime(isAccent ? 110 : 165, now);
  drum.frequency.exponentialRampToValueAtTime(42, now + 0.09);

  drumGain.gain.setValueAtTime(isAccent ? 0.045 : 0.025, now);
  drumGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

  drum.connect(drumGain);
  drumGain.connect(audioCtx.destination);
  drum.start(now);
  drum.stop(now + 0.11);
}

function scheduleNextBgmStep() {
  if (!isBgmPlaying) return;
  const note = EGYPT_MELODY[bgmStep % EGYPT_MELODY.length];
  playBgmNote(note.f, note.d);
  bgmStep++;
  bgmTimer = setTimeout(scheduleNextBgmStep, note.d * 1000);
}

function startEgyptianBGM() {
  ensureAudio();
  if (isBgmPlaying) return;
  isBgmPlaying = true;
  bgmStep = 0;
  scheduleNextBgmStep();
}

function stopEgyptianBGM() {
  isBgmPlaying = false;
  clearTimeout(bgmTimer);
}

function toggleMute() {
  isMuted = !isMuted;
  const btn = document.getElementById('mute-btn');
  if (btn) {
    btn.textContent = isMuted ? '🔇' : '🔊';
    btn.classList.toggle('muted', isMuted);
  }
  if (!isMuted) {
    ensureAudio();
    playTone(520, 'sine', 0.08, 0.12);
    if (!isBgmPlaying && document.getElementById('main-menu')?.style.display === 'none') {
      startEgyptianBGM();
    }
  }
}

function playTone(freq, type = 'sine', duration = 0.15, vol = 0.15, delay = 0) {
  if (isMuted) return;
  ensureAudio();
  if (!audioCtx) return;

  const now = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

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
  }
}
