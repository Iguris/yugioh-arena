let audioCtx = null;
let isMuted = false;

function ensureAudio() {
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext) audioCtx = new AudioContext();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function toggleMute() {
  isMuted = !isMuted;
  const btn = document.getElementById('mute-btn');
  if (btn) {
    btn.textContent = isMuted ? '🔇' : '🔊';
    btn.classList.toggle('muted', isMuted);
  }
  if (!isMuted) playTone(520, 'sine', 0.08, 0.12);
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
