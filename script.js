/* =========================================================
   a little book for sami · 2026 → 2027
   local mp3 backsound toggle (sfx stays always active)
   ========================================================= */

(() => {
  'use strict';

  const scenes = {
    start: document.getElementById('scene-start'),
    one: document.getElementById('scene-one'),
    two: document.getElementById('scene-two'),
    three: document.getElementById('scene-three')
  };

  const bgMusic = document.getElementById('bg-music');
  const btnBegin = document.getElementById('btn-begin');
  const btnSkip = document.getElementById('btn-skip');
  const btnMute = document.getElementById('btn-mute');
  const muteIcon = document.getElementById('mute-icon');
  const btnFlipBack = document.getElementById('btn-flip-back');

  const starsLayer = document.getElementById('stars-layer');
  const fireworksCanvas = document.getElementById('fireworks-canvas');
  const ctx = fireworksCanvas.getContext('2d');

  const horizonStage = document.getElementById('horizon-stage');
  const countdownEl = document.getElementById('countdown-display');
  const yearEl = document.getElementById('year-display');

  const postofficeHeader = document.getElementById('postoffice-header');
  const postboxWrapper = document.getElementById('postbox-wrapper');
  const extractCard = document.getElementById('extract-card');

  const postcardCard = document.getElementById('postcard-card');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timers = [];
  let fireworksActive = false;
  let particles = [];
  let animationFrameId = null;

  function schedule(fn, delay) {
    const id = window.setTimeout(fn, delay);
    timers.push(id);
    return id;
  }

  function clearAllTimers() {
    while (timers.length) {
      window.clearTimeout(timers.pop());
    }
  }

  function showScene(targetKey) {
    Object.keys(scenes).forEach((key) => {
      scenes[key].classList.toggle('active', key === targetKey);
    });
  }

  /* =========================================================
     AUDIO ENGINE: Separate Backsound (lagu.mp3) & Web Audio SFX
     Mute button ONLY toggles bgMusic — SFX always plays!
     ========================================================= */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.bgmOn = false;
      if (bgMusic) {
        bgMusic.volume = 0.35;
      }
    }

    initSFX() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 1;
      this.masterGain.connect(this.ctx.destination);
    }

    startBacksound() {
      if (!bgMusic) return;
      bgMusic.play().then(() => {
        this.bgmOn = true;
        muteIcon.textContent = '♪ on';
      }).catch(() => {
        this.bgmOn = false;
        muteIcon.textContent = '♪ off';
      });
    }

    toggleBacksound() {
      this.initSFX();
      if (!bgMusic) return;

      if (this.bgmOn && !bgMusic.paused) {
        bgMusic.pause();
        this.bgmOn = false;
        muteIcon.textContent = '♪ off';
      } else {
        bgMusic.play().then(() => {
          this.bgmOn = true;
          muteIcon.textContent = '♪ on';
        }).catch(() => {
          this.bgmOn = false;
          muteIcon.textContent = '♪ off';
        });
      }
    }

    playTick() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.06);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.09);
    }

    playChime() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const t = now + i * 0.09;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.045, t + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 1.9);
      });
    }

    playPostboxAppear() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;

      const slideOsc = this.ctx.createOscillator();
      const slideGain = this.ctx.createGain();
      slideOsc.type = 'sine';
      slideOsc.frequency.setValueAtTime(160, now);
      slideOsc.frequency.exponentialRampToValueAtTime(340, now + 0.22);
      slideGain.gain.setValueAtTime(0.001, now);
      slideGain.gain.linearRampToValueAtTime(0.08, now + 0.05);
      slideGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      slideOsc.connect(slideGain);
      slideGain.connect(this.masterGain);
      slideOsc.start(now);
      slideOsc.stop(now + 0.3);

      const popOsc = this.ctx.createOscillator();
      const popGain = this.ctx.createGain();
      popOsc.type = 'triangle';
      popOsc.frequency.setValueAtTime(280, now + 0.14);
      popOsc.frequency.exponentialRampToValueAtTime(110, now + 0.26);
      popGain.gain.setValueAtTime(0.09, now + 0.14);
      popGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      popOsc.connect(popGain);
      popGain.connect(this.masterGain);
      popOsc.start(now + 0.14);
      popOsc.stop(now + 0.3);

      const bellOsc = this.ctx.createOscillator();
      const bellGain = this.ctx.createGain();
      bellOsc.type = 'sine';
      bellOsc.frequency.value = 659.25;
      bellGain.gain.setValueAtTime(0.0001, now + 0.18);
      bellGain.gain.linearRampToValueAtTime(0.04, now + 0.22);
      bellGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
      bellOsc.connect(bellGain);
      bellGain.connect(this.masterGain);
      bellOsc.start(now + 0.18);
      bellOsc.stop(now + 1.15);
    }

    playFirework() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const duration = 0.95;
      const bufferSize = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);

      for (let i = 0; i < bufferSize; i += 1) {
        const t = i / bufferSize;
        const env = Math.pow(1 - t, 2.4);
        data[i] = (Math.random() * 2 - 1) * env;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1100, now);
      filter.frequency.exponentialRampToValueAtTime(220, now + duration);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      noise.start(now);
    }

    playPaper(duration = 0.25) {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const bufferSize = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1400;
      filter.Q.value = 0.8;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      noise.start(now);
    }
  }

  const audio = new SoundEngine();

  /* =========================================================
     STARS & 8 COLORFUL PIXEL FIREWORKS
     ========================================================= */
  function createStars() {
    starsLayer.innerHTML = '';
    const count = 42;
    for (let i = 0; i < count; i += 1) {
      const star = document.createElement('div');
      star.className = 'star';
      star.style.left = `${Math.random() * 100}%`;
      star.style.top = `${Math.random() * 90}%`;
      star.style.animationDelay = `${Math.random() * 3.5}s`;
      starsLayer.appendChild(star);
    }
  }

  function resizeCanvas() {
    fireworksCanvas.width = window.innerWidth;
    fireworksCanvas.height = Math.floor(window.innerHeight * 0.78);
  }

  function spawnPixelBurst(x, y, palette, size = 3, count = 34) {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.16;
      const speed = 1.6 + Math.random() * 2.5;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        decay: 0.011 + Math.random() * 0.007,
        color: palette[i % palette.length],
        size
      });
    }
    for (let j = 0; j < 14; j += 1) {
      const angle = (Math.PI * 2 * j) / 14;
      const speed = 0.6 + Math.random() * 1.0;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        decay: 0.013 + Math.random() * 0.007,
        color: '#FFF6E0',
        size: Math.max(2, size - 1)
      });
    }
    audio.playFirework();
  }

  function renderFireworks() {
    ctx.clearRect(0, 0, fireworksCanvas.width, fireworksCanvas.height);

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.025;
      p.vx *= 0.992;
      p.alpha -= p.decay;

      if (p.alpha <= 0) {
        particles.splice(i, 1);
      } else {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x / 3) * 3, Math.round(p.y / 3) * 3, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;

    if (fireworksActive || particles.length > 0) {
      animationFrameId = window.requestAnimationFrame(renderFireworks);
    } else {
      animationFrameId = null;
    }
  }

  function triggerFireworksSequence() {
    if (prefersReducedMotion) return;
    fireworksActive = true;
    const w = fireworksCanvas.width;
    const h = fireworksCanvas.height;

    const palettes = [
      ['#FFD166', '#D8BE91', '#F1E8D9', '#FF9F68'],
      ['#FF8FA3', '#FFD6E0', '#F1E8D9', '#FFB3C1'],
      ['#8ECAE6', '#CAF0F8', '#D8BE91', '#F1E8D9'],
      ['#CDB4DB', '#FFC8DD', '#FFAFCC', '#F1E8D9'],
      ['#A8DADC', '#F1FAEE', '#FFD166', '#B99A60'],
      ['#FF9F1C', '#FFBF69', '#F1E8D9', '#D8BE91'],
      ['#F4A261', '#E76F51', '#FFD166', '#F1E8D9'],
      ['#D8BE91', '#B99A60', '#F1E8D9', '#FFE8A3']
    ];

    const BURST_INTERVAL = 550;

    const bursts = [
      { t: BURST_INTERVAL * 0, x: w * 0.22, y: h * 0.28, s: 4, c: 38, p: palettes[0] },
      { t: BURST_INTERVAL * 1, x: w * 0.78, y: h * 0.24, s: 4, c: 40, p: palettes[1] },
      { t: BURST_INTERVAL * 2, x: w * 0.50, y: h * 0.18, s: 4, c: 44, p: palettes[2] },
      { t: BURST_INTERVAL * 3, x: w * 0.30, y: h * 0.38, s: 3, c: 34, p: palettes[3] },
      { t: BURST_INTERVAL * 4, x: w * 0.70, y: h * 0.34, s: 4, c: 38, p: palettes[4] },
      { t: BURST_INTERVAL * 5, x: w * 0.20, y: h * 0.22, s: 3, c: 34, p: palettes[5] },
      { t: BURST_INTERVAL * 6, x: w * 0.80, y: h * 0.28, s: 4, c: 38, p: palettes[6] },
      { t: BURST_INTERVAL * 7, x: w * 0.50, y: h * 0.26, s: 4, c: 46, p: palettes[7] }
    ];

    bursts.forEach((b) => {
      schedule(() => spawnPixelBurst(b.x, b.y, b.p, b.s, b.c), b.t);
    });

    if (!animationFrameId) renderFireworks();

    schedule(() => {
      fireworksActive = false;
    }, BURST_INTERVAL * 8 + 1000);
  }

  /* =========================================================
     TIMELINE: SCENE 1 -> DIRECT SCENE 2 (POSTBOX) -> SCENE 3
     ========================================================= */
  function startSceneOne() {
    clearAllTimers();
    showScene('one');
    resizeCanvas();

    horizonStage.classList.remove('visible');
    countdownEl.classList.remove('show');
    countdownEl.textContent = '';
    yearEl.classList.remove('show');
    particles = [];

    schedule(() => {
      horizonStage.classList.add('visible');
    }, 350);

    const showCount = (num, delay) => {
      schedule(() => {
        countdownEl.classList.remove('show');
        void countdownEl.offsetWidth;
        countdownEl.textContent = String(num);
        countdownEl.classList.add('show');
        audio.playTick();
      }, delay);
    };
    showCount(3, 2000);
    showCount(2, 3000);
    showCount(1, 4000);

    schedule(() => {
      yearEl.classList.add('show');
      audio.playChime();
    }, 5000);

    schedule(() => {
      triggerFireworksSequence();
    }, 6800);

    schedule(() => {
      startSceneTwo();
    }, 12200);
  }

  function startSceneTwo() {
    clearAllTimers();
    fireworksActive = false;

    showScene('two');
    postofficeHeader.classList.remove('visible');
    postboxWrapper.classList.remove('enter', 'fade-back');
    extractCard.classList.remove('peek', 'extract', 'drop', 'focus');

    schedule(() => {
      postofficeHeader.classList.add('visible');
      postboxWrapper.classList.add('enter');
      audio.playPostboxAppear();
    }, 200);

    schedule(() => {
      extractCard.classList.add('peek');
      audio.playPaper(0.2);
    }, 1600);

    schedule(() => {
      extractCard.classList.remove('peek');
      extractCard.classList.add('extract');
      audio.playPaper(0.32);
    }, 2600);

    schedule(() => {
      extractCard.classList.remove('extract');
      extractCard.classList.add('drop');
      audio.playPaper(0.18);
    }, 4100);

    schedule(() => {
      extractCard.classList.remove('drop');
      extractCard.classList.add('focus');
      postboxWrapper.classList.add('fade-back');
      audio.playChime();
    }, 5100);

    schedule(() => {
      startSceneThree();
    }, 6000);
  }

  function startSceneThree() {
    clearAllTimers();
    fireworksActive = false;
    showScene('three');
    postcardCard.classList.remove('flipped');
    postcardCard.setAttribute('aria-pressed', 'false');
  }

  function flipPostcard(toBack) {
    if (toBack && !postcardCard.classList.contains('flipped')) {
      postcardCard.classList.add('flipped');
      postcardCard.setAttribute('aria-pressed', 'true');
      audio.playPaper(0.38);
    } else if (!toBack && postcardCard.classList.contains('flipped')) {
      postcardCard.classList.remove('flipped');
      postcardCard.setAttribute('aria-pressed', 'false');
      audio.playPaper(0.3);
    }
  }

  /* =========================================================
     EVENT LISTENERS
     ========================================================= */
  btnBegin.addEventListener('click', () => {
    audio.initSFX();
    audio.startBacksound();
    startSceneOne();
  });

  btnMute.addEventListener('click', () => {
    audio.toggleBacksound();
  });

  btnSkip.addEventListener('click', () => {
    audio.initSFX();
    if (!audio.bgmOn) audio.startBacksound();
    startSceneThree();
  });

  postcardCard.addEventListener('click', (e) => {
    if (e.target.closest('#btn-flip-back') || e.target.closest('#letter-scroll')) return;
    if (!postcardCard.classList.contains('flipped')) {
      flipPostcard(true);
    }
  });

  postcardCard.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      flipPostcard(!postcardCard.classList.contains('flipped'));
    }
  });

  btnFlipBack.addEventListener('click', (e) => {
    e.stopPropagation();
    flipPostcard(false);
  });

  window.addEventListener('resize', resizeCanvas);

  createStars();
  resizeCanvas();
})();