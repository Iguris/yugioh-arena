/* ============================================================
   AUDIO ENGINE — SFX & BGM Egípcia com Controles Separados
   ============================================================ */

let _audioCtx = null;
let _sfxMuted = false;
let _bgmMuted = false;
let _bgmTimer = null;
let _bgmStep = 0;

function _getAudioCtx(ignoreSfxMute = false) {
  if (!ignoreSfxMute && _sfxMuted) return null;
  if (!_audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    _audioCtx = new AudioCtx();
  }
  if (_audioCtx.state === 'suspended') {
    _audioCtx.resume().catch(() => {});
  }
  return _audioCtx;
}

function _createNoiseBuffer(ctx, duration = 0.5) {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function playSound(type) {
  const ctx = _getAudioCtx(false);
  if (!ctx) return;

  const now = ctx.currentTime;

  switch (type) {
    /* 1. INVOCAÇÃO NORMAL / ESPECIAL */
    case 'summon': {
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(440, now + 0.28);

      sub.type = 'sine';
      sub.frequency.setValueAtTime(80, now);
      sub.frequency.exponentialRampToValueAtTime(38, now + 0.45);

      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.28, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

      osc.connect(gain);
      sub.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      sub.start(now);
      osc.stop(now + 0.52);
      sub.stop(now + 0.52);
      break;
    }

    /* 2. INVOCAÇÃO-FUSÃO */
    case 'fusion': {
      const freqs = [220, 277.18, 329.63, 440, 554.37, 659.25];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + idx * 0.055;

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f * 0.7, start);
        osc.frequency.exponentialRampToValueAtTime(f * 1.5, start + 0.45);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.14, start + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.65);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.68);
      });

      const boom = ctx.createOscillator();
      const boomGain = ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(130, now + 0.32);
      boom.frequency.exponentialRampToValueAtTime(32, now + 0.95);
      boomGain.gain.setValueAtTime(0.38, now + 0.32);
      boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.98);
      boom.connect(boomGain);
      boomGain.connect(ctx.destination);
      boom.start(now + 0.32);
      boom.stop(now + 1.0);
      break;
    }

    /* 3. ATAQUE / SLASH DE ENERGIA */
    case 'attack': {
      const noise = ctx.createBufferSource();
      noise.buffer = _createNoiseBuffer(ctx, 0.42);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1800, now);
      filter.frequency.exponentialRampToValueAtTime(240, now + 0.38);
      filter.Q.value = 2.5;

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.35, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);

      const slash = ctx.createOscillator();
      const sGain = ctx.createGain();
      slash.type = 'sawtooth';
      slash.frequency.setValueAtTime(920, now);
      slash.frequency.exponentialRampToValueAtTime(140, now + 0.25);
      sGain.gain.setValueAtTime(0.22, now);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      slash.connect(sGain);
      sGain.connect(ctx.destination);
      slash.start(now);
      slash.stop(now + 0.27);
      break;
    }

    /* 4. DEFESA / BLOQUEIO DE ESCUDO */
    case 'defense': {
      [520, 780, 1180].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.85, now + 0.35);

        gain.gain.setValueAtTime(0.2 / (i + 1), now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.4);
      });
      break;
    }

    /* 5. EFEITO DE MAGIA */
    case 'spell': {
      const notes = [440, 554.37, 659.25, 880, 1108.73];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + i * 0.05;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);

        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.16, t + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.5);
      });
      break;
    }

    /* 6. EFEITO DE ARMADILHA */
    case 'trap': {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(190, now);
      osc1.frequency.linearRampToValueAtTime(620, now + 0.14);
      osc1.frequency.exponentialRampToValueAtTime(110, now + 0.5);

      osc2.type = 'square';
      osc2.frequency.setValueAtTime(285, now);
      osc2.frequency.linearRampToValueAtTime(930, now + 0.14);
      osc2.frequency.exponentialRampToValueAtTime(165, now + 0.5);

      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.54);
      osc2.stop(now + 0.54);
      break;
    }

    /* 7. DESTRUIÇÃO / DANO NOS PONTOS DE VIDA */
    case 'destroy':
    case 'damage': {
      const noise = ctx.createBufferSource();
      noise.buffer = _createNoiseBuffer(ctx, 0.55);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(650, now);
      filter.frequency.exponentialRampToValueAtTime(75, now + 0.5);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.4, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);

      const sub = ctx.createOscillator();
      const sGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(120, now);
      sub.frequency.exponentialRampToValueAtTime(28, now + 0.55);
      sGain.gain.setValueAtTime(0.42, now);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      sub.connect(sGain);
      sGain.connect(ctx.destination);
      sub.start(now);
      sub.stop(now + 0.6);
      break;
    }

    /* 8. CONTADOR DE LP */
    case 'lp_tick': {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(980, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.04);
      break;
    }

    /* 9. VITÓRIA */
    case 'win': {
      const fanfare = [392, 523.25, 659.25, 783.99, 1046.5];
      fanfare.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + i * 0.11;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.22, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.58);
      });
      break;
    }

    /* 10. DERROTA */
    case 'lose': {
      const notes = [329.63, 293.66, 261.63, 196.0];
      notes.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + i * 0.18;
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.14, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.48);
      });
      break;
    }

    /* 11. COMPRA / SETAR CARTA */
    case 'draw':
    default: {
      const noise = ctx.createBufferSource();
      noise.buffer = _createNoiseBuffer(ctx, 0.14);

      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 1400;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
      break;
    }
  }
}

/* Trilha de fundo em escala Hijaz com pulso de baixo */
function startEgyptianBGM() {
  stopEgyptianBGM();
  if (_bgmMuted) return;

  const scale = [146.83, 155.56, 185.0, 196.0, 220.0, 233.08, 277.18, 293.66];
  const pattern = [0, 3, 2, 1, 0, 4, 3, 2, 1, 2, 3, 5, 4, 2, 1, 0];

  _bgmTimer = setInterval(() => {
    if (_bgmMuted) return;
    const ctx = _getAudioCtx(true);
    if (!ctx) return;

    const now = ctx.currentTime;
    const step = _bgmStep % pattern.length;
    const freq = scale[pattern[step]];
    _bgmStep++;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.032, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.44);

    if (step % 4 === 0) {
      const bass = ctx.createOscillator();
      const bGain = ctx.createGain();
      bass.type = 'sine';
      bass.frequency.setValueAtTime(73.42, now);
      bGain.gain.setValueAtTime(0.001, now);
      bGain.gain.linearRampToValueAtTime(0.045, now + 0.05);
      bGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.7);
      bass.connect(bGain);
      bGain.connect(ctx.destination);
      bass.start(now);
      bass.stop(now + 0.72);
    }
  }, 460);
}

function stopEgyptianBGM() {
  if (_bgmTimer) {
    clearInterval(_bgmTimer);
    _bgmTimer = null;
  }
}

function toggleMuteSound() {
  _sfxMuted = !_sfxMuted;
  const btn = document.getElementById('mute-btn');
  if (btn) {
    btn.classList.toggle('muted', _sfxMuted);
    btn.textContent = _sfxMuted ? '🔇' : '🔊';
  }
  return _sfxMuted;
}

function toggleMuteBGM() {
  _bgmMuted = !_bgmMuted;
  const btn = document.getElementById('mute-bgm-btn');
  if (btn) {
    btn.classList.toggle('muted', _bgmMuted);
    btn.textContent = _bgmMuted ? '🚫' : '🎵';
  }
  if (_bgmMuted) {
    stopEgyptianBGM();
  } else {
    const menu = document.getElementById('main-menu');
    if (menu && menu.style.display === 'none') startEgyptianBGM();
  }
  return _bgmMuted;
}

window.playSound = playSound;
window.startEgyptianBGM = startEgyptianBGM;
window.stopEgyptianBGM = stopEgyptianBGM;
window.toggleMuteSound = toggleMuteSound;
window.toggleMuteBGM = toggleMuteBGM;
window.toggleMute = toggleMuteSound;