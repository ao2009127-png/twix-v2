/* ==========================================================================
   TWIX Gaming Lounge — Visual, Animation & Gaming SFX Engine (twix-fx.js)
   Zero-invasive React enhancer + Pure Web Audio Harmonic Synthesizer.
   ========================================================================== */
(function () {
  'use strict';
  if (window.__twixFxInitialized) return;
  window.__twixFxInitialized = true;

  var reducePref = false;
  try {
    reducePref = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {}

  function isReduced() {
    return reducePref || document.documentElement.classList.contains('twix-reduce-motion');
  }

  function isAdminView() {
    var h2 = document.querySelector('#root h2');
    return !!(h2 && h2.textContent && h2.textContent.indexOf('لوحة تحكم') !== -1);
  }

  function syncThemeBackground() {
    try {
      var wrap = document.querySelector('#root > div.min-h-screen');
      var bg = '#080808';
      if (wrap) {
        if (wrap.className.indexOf('060c18') !== -1) bg = '#060c18';
        else if (wrap.className.indexOf('bg-black') !== -1) bg = '#000000';
      }
      document.documentElement.style.backgroundColor = bg;
    } catch (e) {}
  }

  /* ========================================================================
     AUDIO ENGINE: TwixSFX (Web Audio API PS5/Cyber-Gold Sound Synthesizer)
     ======================================================================== */
  var audioCtx = null;
  var masterGain = null;
  var lastUiSoundMs = 0;
  var lastHoverMs = 0;
  var comboCount = 0;
  var comboResetTimer = 0;
  var wheelTickTimers = [];

  function isSoundMuted() {
    try {
      if (localStorage.getItem('twix_mute_sound') === '1') return true;
      var raw = localStorage.getItem('twix_cust_settings');
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.soundEnabled === false) return true;
      }
    } catch (e) {}
    return false;
  }

  function isMicOrCallBusy() {
    try {
      // Suppress decorative UI clicks while recording voice note or in active video/voice call
      if (document.querySelector('#root .bg-rose-950\\/90, #root .border-emerald-500\\/60 video')) return true;
    } catch (e) {}
    return false;
  }

  function ensureAudio() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) {
        audioCtx = new AC();
        var comp = audioCtx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 18;
        comp.ratio.value = 6;
        comp.attack.value = 0.003;
        comp.release.value = 0.15;
        masterGain = audioCtx.createGain();
        masterGain.gain.value = 0.7;
        masterGain.connect(comp);
        comp.connect(audioCtx.destination);
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(function () {});
      }
      return audioCtx;
    } catch (e) {
      return null;
    }
  }

  function tone(opts) {
    var ctx = ensureAudio();
    if (!ctx || !masterGain) return;
    try {
      var now = ctx.currentTime + (opts.delay || 0);
      var dur = Math.max(0.025, opts.dur || 0.08);
      var f1 = Math.max(40, opts.freq || 600);
      var f2 = opts.endFreq ? Math.max(40, opts.endFreq) : 0;
      var peak = Math.max(0.005, Math.min(0.45, opts.gain || 0.12));

      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      var filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(opts.filterHz || 3800, now);

      osc.type = opts.type || 'sine';
      osc.frequency.setValueAtTime(f1, now);
      if (f2) osc.frequency.exponentialRampToValueAtTime(f2, now + dur);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + Math.min(0.012, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(filt);
      filt.connect(g);
      g.connect(masterGain);

      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (e) {}
  }

  function clearWheelTicks() {
    for (var i = 0; i < wheelTickTimers.length; i++) clearTimeout(wheelTickTimers[i]);
    wheelTickTimers = [];
  }

  function playWheelSequence() {
    clearWheelTicks();
    if (isSoundMuted()) return;
    ensureAudio();
    // 26 ticks over 2450ms matching cubic-bezier(0.17, 0.67, 0.12, 0.99) deceleration
    var totalTicks = 26;
    var totalMs = 2420;
    for (var i = 0; i < totalTicks; i++) {
      (function (idx) {
        var progress = idx / (totalTicks - 1);
        var delayMs = Math.round(Math.pow(progress, 2.05) * totalMs);
        var tid = setTimeout(function () {
          if (isSoundMuted()) return;
          var pitch = 1380 - idx * 14;
          tone({ freq: pitch, endFreq: 430, type: 'triangle', gain: 0.12, dur: 0.028, filterHz: 3200 });
        }, delayMs);
        wheelTickTimers.push(tid);
      })(i);
    }
  }

  function playSfx(kind, force) {
    var urgent = kind === 'alarm' || kind === 'admin_new';
    if (!force && !urgent && (isSoundMuted() || isMicOrCallBusy())) return false;

    if (kind === 'click') {
      if (Date.now() - lastUiSoundMs < 240) return true;
      kind = 'tap';
    }

    switch (kind) {
      case 'tap':
        tone({ freq: 860, endFreq: 520, type: 'sine', gain: 0.12, dur: 0.042 });
        tone({ freq: 1450, endFreq: 900, type: 'triangle', gain: 0.04, dur: 0.025, filterHz: 3000 });
        return true;

      case 'nav':
        tone({ freq: 587.33, type: 'sine', gain: 0.08, dur: 0.085 });
        tone({ freq: 880, type: 'sine', gain: 0.08, dur: 0.14, delay: 0.035 });
        return true;

      case 'plus':
        clearTimeout(comboResetTimer);
        var mult = Math.pow(1.059463, Math.min(comboCount, 7));
        comboCount = Math.min(comboCount + 1, 7);
        comboResetTimer = setTimeout(function () { comboCount = 0; }, 1100);
        tone({ freq: 523.25 * mult, type: 'sine', gain: 0.13, dur: 0.07 });
        tone({ freq: 783.99 * mult, type: 'sine', gain: 0.11, dur: 0.11, delay: 0.035 });
        return true;

      case 'minus':
        comboCount = Math.max(0, comboCount - 1);
        tone({ freq: 523.25, type: 'sine', gain: 0.11, dur: 0.065 });
        tone({ freq: 392, type: 'sine', gain: 0.1, dur: 0.1, delay: 0.035 });
        return true;

      case 'toggle':
      case 'react':
        tone({ freq: 470, endFreq: 940, type: 'sine', gain: 0.12, dur: 0.072 });
        return true;

      case 'slot':
      case 'pay':
        tone({ freq: 659.25, type: 'triangle', gain: 0.1, dur: 0.08, filterHz: 2800 });
        tone({ freq: 987.77, type: 'sine', gain: 0.1, dur: 0.14, delay: 0.04 });
        return true;

      case 'book':
        tone({ freq: 587.33, type: 'sine', gain: 0.11, dur: 0.08 });
        tone({ freq: 739.99, type: 'sine', gain: 0.11, dur: 0.09, delay: 0.05 });
        tone({ freq: 880, type: 'sine', gain: 0.12, dur: 0.14, delay: 0.1 });
        tone({ freq: 1174.66, type: 'triangle', gain: 0.1, dur: 0.22, delay: 0.15, filterHz: 4200 });
        return true;

      case 'hover':
        if (Date.now() - lastHoverMs < 110) return true;
        lastHoverMs = Date.now();
        tone({ freq: 1180, endFreq: 1340, type: 'sine', gain: 0.028, dur: 0.026 });
        return true;

      case 'qr':
        tone({ freq: 760, endFreq: 1520, type: 'sine', gain: 0.085, dur: 0.12 });
        tone({ freq: 1520, endFreq: 1140, type: 'sine', gain: 0.07, dur: 0.11, delay: 0.09 });
        return true;

      case 'msgSend':
        tone({ freq: 480, endFreq: 890, type: 'sine', gain: 0.1, dur: 0.075 });
        return true;

      case 'msgIn':
        tone({ freq: 880, type: 'sine', gain: 0.075, dur: 0.1 });
        tone({ freq: 1318.51, type: 'sine', gain: 0.085, dur: 0.17, delay: 0.055 });
        return true;

      case 'bell':
        tone({ freq: 1318.51, type: 'sine', gain: 0.095, dur: 0.16 });
        tone({ freq: 987.77, type: 'sine', gain: 0.085, dur: 0.22, delay: 0.07 });
        return true;

      case 'modalOpen':
        tone({ freq: 370, endFreq: 610, type: 'sine', gain: 0.055, dur: 0.1 });
        return true;

      case 'wheelLose':
        tone({ freq: 392, endFreq: 369, type: 'triangle', gain: 0.11, dur: 0.16, filterHz: 2200 });
        tone({ freq: 349.23, endFreq: 311.13, type: 'triangle', gain: 0.1, dur: 0.24, delay: 0.16, filterHz: 2000 });
        return true;

      case 'cash':
      case 'win':
        // PlayStation Trophy / Gold Coins Arpeggio
        tone({ freq: 261.63, type: 'triangle', gain: 0.08, dur: 0.36, filterHz: 2000 });
        tone({ freq: 523.25, type: 'sine', gain: 0.14, dur: 0.12 });
        tone({ freq: 659.25, type: 'sine', gain: 0.14, dur: 0.12, delay: 0.065 });
        tone({ freq: 783.99, type: 'sine', gain: 0.14, dur: 0.14, delay: 0.13 });
        tone({ freq: 987.77, type: 'sine', gain: 0.12, dur: 0.16, delay: 0.195 });
        tone({ freq: 1046.5, type: 'triangle', gain: 0.14, dur: 0.36, delay: 0.26, filterHz: 4600 });
        return true;

      case 'countdown':
        tone({ freq: 880, endFreq: 440, type: 'sine', gain: 0.18, dur: 0.28 });
        return true;

      case 'alert':
        tone({ freq: 340, endFreq: 280, type: 'triangle', gain: 0.16, dur: 0.11, filterHz: 2200 });
        tone({ freq: 275, endFreq: 210, type: 'triangle', gain: 0.15, dur: 0.19, delay: 0.11, filterHz: 2000 });
        return true;

      case 'admin_new':
        [880, 1174.66, 1567.98].forEach(function (f, i) {
          tone({ freq: f, type: 'triangle', gain: 0.22, dur: 0.17, delay: i * 0.17, filterHz: 4200 });
        });
        return true;

      case 'alarm':
        [1046.5, 1318.51, 1046.5, 1318.51].forEach(function (f, i) {
          tone({ freq: f, type: 'triangle', gain: 0.22, dur: 0.17, delay: i * 0.17, filterHz: 4200 });
        });
        return true;

      default:
        return false;
    }
  }

  /* ------------------------------------------------------------------------
     1. External Overlay Layers (mounted directly on <body>, outside #root)
     ------------------------------------------------------------------------ */
  var bgCanvas = document.createElement('canvas');
  bgCanvas.id = 'twix-bg-canvas';
  bgCanvas.setAttribute('aria-hidden', 'true');

  var spotlight = document.createElement('div');
  spotlight.id = 'twix-spotlight';
  spotlight.setAttribute('aria-hidden', 'true');

  var scrollBar = document.createElement('div');
  scrollBar.id = 'twix-scroll-progress';
  scrollBar.setAttribute('aria-hidden', 'true');

  var confettiCanvas = document.createElement('canvas');
  confettiCanvas.id = 'twix-confetti-canvas';
  confettiCanvas.setAttribute('aria-hidden', 'true');

  var rippleLayer = document.createElement('div');
  rippleLayer.id = 'twix-ripple-layer';
  rippleLayer.setAttribute('aria-hidden', 'true');

  function mountBodyLayers() {
    if (!document.body) return;
    if (!bgCanvas.parentNode) document.body.appendChild(bgCanvas);
    if (!spotlight.parentNode) document.body.appendChild(spotlight);
    if (!scrollBar.parentNode) document.body.appendChild(scrollBar);
    if (!confettiCanvas.parentNode) document.body.appendChild(confettiCanvas);
    if (!rippleLayer.parentNode) document.body.appendChild(rippleLayer);
  }

  /* ------------------------------------------------------------------------
     2. Ambient Cyber-Gold Particles + Floating PlayStation Symbols
     ------------------------------------------------------------------------ */
  var bgCtx = bgCanvas.getContext('2d');
  var bgParticles = [];
  var bgRaf = 0;
  var SHAPES = ['tri', 'cir', 'cross', 'sq', 'dot', 'dot', 'dot'];

  function resizeCanvases() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = window.innerWidth || 360;
    var h = window.innerHeight || 640;
    [bgCanvas, confettiCanvas].forEach(function (cv) {
      cv.width = Math.floor(w * dpr);
      cv.height = Math.floor(h * dpr);
      cv.style.width = w + 'px';
      cv.style.height = h + 'px';
      var ctx = cv.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    });
  }

  function initBgParticles() {
    bgParticles = [];
    var w = window.innerWidth || 360;
    var h = window.innerHeight || 640;
    var count = w < 768 ? 22 : 38;
    for (var i = 0; i < count; i++) {
      var kind = SHAPES[i % SHAPES.length];
      var isGold = i % 3 !== 0;
      bgParticles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.24,
        vy: -0.14 - Math.random() * 0.34,
        r: kind === 'dot' ? 1.2 + Math.random() * 1.9 : 4.5 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.008,
        alpha: kind === 'dot' ? 0.16 + Math.random() * 0.28 : 0.09 + Math.random() * 0.1,
        color: isGold ? '251,191,36' : '34,211,238',
        kind: kind
      });
    }
  }

  function drawShape(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.strokeStyle = 'rgba(' + p.color + ',' + p.alpha + ')';
    ctx.fillStyle = 'rgba(' + p.color + ',' + p.alpha + ')';
    ctx.lineWidth = 1.25;

    if (p.kind === 'dot') {
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'cir') {
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'sq') {
      ctx.strokeRect(-p.r, -p.r, p.r * 2, p.r * 2);
    } else if (p.kind === 'tri') {
      ctx.beginPath();
      ctx.moveTo(0, -p.r * 1.15);
      ctx.lineTo(p.r, p.r * 0.85);
      ctx.lineTo(-p.r, p.r * 0.85);
      ctx.closePath();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-p.r * 0.85, -p.r * 0.85);
      ctx.lineTo(p.r * 0.85, p.r * 0.85);
      ctx.moveTo(p.r * 0.85, -p.r * 0.85);
      ctx.lineTo(-p.r * 0.85, p.r * 0.85);
      ctx.stroke();
    }
    ctx.restore();
  }

  function stepBg() {
    bgRaf = 0;
    if (!bgCtx || document.hidden || isReduced()) return;
    var w = window.innerWidth || 360;
    var h = window.innerHeight || 640;
    bgCtx.clearRect(0, 0, w, h);

    if (!isAdminView()) {
      for (var i = 0; i < bgParticles.length; i++) {
        var p = bgParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        if (p.y < -24) { p.y = h + 20; p.x = Math.random() * w; }
        if (p.x < -24) p.x = w + 20;
        if (p.x > w + 24) p.x = -20;
        drawShape(bgCtx, p);
      }
    }
    bgRaf = requestAnimationFrame(stepBg);
  }

  function startBgLoop() {
    if (!bgRaf && !document.hidden && !isReduced()) {
      bgRaf = requestAnimationFrame(stepBg);
    }
  }

  /* ------------------------------------------------------------------------
     3. Celebratory Confetti Engine
     ------------------------------------------------------------------------ */
  var confCtx = confettiCanvas.getContext('2d');
  var confPieces = [];
  var confRaf = 0;
  var lastCelebrateAt = 0;
  var CONF_COLORS = ['#fbbf24', '#f59e0b', '#fde047', '#22d3ee', '#34d399', '#f472b6', '#ffffff'];

  function celebrate(originX, originY) {
    if (isReduced() || isAdminView() || !confCtx) return;
    var now = Date.now();
    if (now - lastCelebrateAt < 850) return;
    lastCelebrateAt = now;

    var w = window.innerWidth || 360;
    var h = window.innerHeight || 640;
    var ox = typeof originX === 'number' ? originX : w * 0.5;
    var oy = typeof originY === 'number' ? originY : h * 0.28;

    for (var i = 0; i < 64; i++) {
      var angle = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 1.45;
      var speed = 4 + Math.random() * 9.5;
      confPieces.push({
        x: ox + (Math.random() - 0.5) * 40,
        y: oy + (Math.random() - 0.5) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2,
        w: 5 + Math.random() * 6,
        h: 3 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.28,
        color: CONF_COLORS[i % CONF_COLORS.length],
        life: 1
      });
    }
    if (!confRaf) confRaf = requestAnimationFrame(stepConfetti);
  }

  function stepConfetti() {
    confRaf = 0;
    if (!confCtx || isReduced()) { confPieces = []; return; }
    var w = window.innerWidth || 360;
    var h = window.innerHeight || 640;
    confCtx.clearRect(0, 0, w, h);

    var alive = [];
    for (var i = 0; i < confPieces.length; i++) {
      var c = confPieces[i];
      c.x += c.vx;
      c.y += c.vy;
      c.vy += 0.26;
      c.vx *= 0.985;
      c.rot += c.vRot;
      c.life -= 0.011;
      if (c.life > 0 && c.y < h + 30) {
        alive.push(c);
        confCtx.save();
        confCtx.globalAlpha = Math.max(0, Math.min(1, c.life));
        confCtx.translate(c.x, c.y);
        confCtx.rotate(c.rot);
        confCtx.fillStyle = c.color;
        confCtx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
        confCtx.restore();
      }
    }
    confPieces = alive;
    if (confPieces.length > 0) confRaf = requestAnimationFrame(stepConfetti);
  }

  /* ------------------------------------------------------------------------
     4. Tactile Wave + Context-Aware Sound Triggering on Every Interaction
     ------------------------------------------------------------------------ */
  document.addEventListener('pointerdown', function (e) {
    ensureAudio();
    if (isReduced()) return;
    var target = e.target && e.target.closest ? e.target.closest('button, a, [role="button"], summary') : null;
    if (!target || target.disabled) return;
    mountBodyLayers();
    var wave = document.createElement('span');
    wave.className = 'twix-click-wave';
    wave.style.left = e.clientX + 'px';
    wave.style.top = e.clientY + 'px';
    rippleLayer.appendChild(wave);
    var kill = function () { if (wave.parentNode) wave.parentNode.removeChild(wave); };
    wave.addEventListener('animationend', kill, { once: true });
    setTimeout(kill, 650);
  }, { passive: true });

  // Capture-phase click runs BEFORE React onClick, preventing duplicate sounds & giving semantic SFX
  document.addEventListener('click', function (e) {
    ensureAudio();
    var el = e.target && e.target.closest ? e.target.closest('button, a, [role="button"], summary, input[type="checkbox"]') : null;
    if (!el || el.disabled) return;
    if (isMicOrCallBusy()) return;

    var txt = (el.textContent || '').trim();
    var cls = el.className || '';
    var admin = isAdminView();

    // Sound Toggle button in Settings: if turning ON from muted state, play preview chime after React updates
    if (txt.indexOf('الصوت: مكتوم') !== -1 || txt.indexOf('Sound: Muted') !== -1) {
      setTimeout(function () { playSfx('win', true); }, 60);
      return;
    }

    if (isSoundMuted()) return;
    lastUiSoundMs = Date.now();

    if (el.tagName === 'INPUT' && el.type === 'checkbox') {
      playSfx('toggle');
    } else if (el.closest('header nav') || el.classList.contains('twix-nav-pill')) {
      playSfx('nav');
    } else if (txt === '+' && el.parentElement && el.parentElement.querySelector('span.font-mono')) {
      playSfx('plus');
    } else if (txt === '-' && el.parentElement && el.parentElement.querySelector('span.font-mono')) {
      playSfx('minus');
    } else if (txt.indexOf('🔔') !== -1 && el.closest('header')) {
      playSfx('bell');
    } else if (cls.indexOf('twix-slot-pill') !== -1 || cls.indexOf('twix-pay-option') !== -1) {
      playSfx('slot');
    } else if (txt.indexOf('المتابعة للدفع') !== -1 || txt.indexOf('Continue to Payment') !== -1 || txt.indexOf('دفع الحفلة') !== -1 || txt.indexOf('Pay Full Party') !== -1) {
      playSfx('book');
    } else if (/^(❤️|🔥|😂|👍|👏|🎮)/.test(txt) && txt.length <= 8) {
      playSfx('react');
    } else if ((txt === 'إرسال' || txt === 'Send' || txt === 'Go') && el.closest('form')) {
      playSfx('msgSend');
    } else if (cls.indexOf('twix-cta-pulse') !== -1 || txt.indexOf('احجز') !== -1 || txt.indexOf('Book') !== -1) {
      playSfx('nav');
    } else if (txt.indexOf('QR') !== -1 || txt.indexOf('🎟️') !== -1) {
      playSfx('qr');
    } else if (!admin && (txt.indexOf('دَوّر') !== -1 || txt.indexOf('SPIN') !== -1)) {
      playSfx('toggle');
    } else {
      playSfx('tap');
    }
  }, true);

  // Subtle PS5-style hover tick on desktop mouse over interactive cards/nav
  document.addEventListener('pointerover', function (e) {
    if (e.pointerType !== 'mouse' || isAdminView() || isSoundMuted() || isMicOrCallBusy()) return;
    var card = e.target && e.target.closest ? e.target.closest('.twix-tilt, .twix-nav-pill, .twix-slot-pill, .twix-svc-btn, .twix-ai-fab') : null;
    if (!card || card === e.relatedTarget || (e.relatedTarget && card.contains(e.relatedTarget))) return;
    playSfx('hover');
  }, { passive: true });

  document.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse' || isReduced()) return;
    spotlight.style.setProperty('--twix-sx', e.clientX + 'px');
    spotlight.style.setProperty('--twix-sy', e.clientY + 'px');
  }, { passive: true });

  function updateScrollBar() {
    var doc = document.documentElement;
    var max = Math.max(1, doc.scrollHeight - window.innerHeight);
    var ratio = doc.scrollHeight <= window.innerHeight + 20 ? 0 : Math.min(1, Math.max(0, window.scrollY / max));
    scrollBar.style.setProperty('--twix-scroll', ratio.toFixed(3));
  }
  window.addEventListener('scroll', updateScrollBar, { passive: true });

  /* ------------------------------------------------------------------------
     5. 3D Holographic Card Tilt Binder
     ------------------------------------------------------------------------ */
  function bindTilt(el) {
    if (!el || el.dataset.twixTiltBound) return;
    el.dataset.twixTiltBound = '1';
    el.classList.add('twix-tilt');
    el.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || isReduced()) return;
      var r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty('--twix-ry', (px * 8).toFixed(2) + 'deg');
      el.style.setProperty('--twix-rx', (-py * 8).toFixed(2) + 'deg');
    }, { passive: true });
    el.addEventListener('pointerleave', function () {
      el.style.setProperty('--twix-rx', '0deg');
      el.style.setProperty('--twix-ry', '0deg');
    }, { passive: true });
  }

 /* ------------------------------------------------------------------------
     6. Smart Semantic Auto-Enhancer for Every Corner of TWIX
     ------------------------------------------------------------------------ */
  function staggerOnce(el, idx) {
    if (!el || el.dataset.twixStagger) return;
    el.dataset.twixStagger = '1';
    el.style.setProperty('--twix-d', Math.min(idx, 8) * 48 + 'ms');
    el.classList.add('twix-stagger');
  }

  var wheelWasSpinning = false;

  function enhanceApp() {
    mountBodyLayers();
    syncThemeBackground();
    updateScrollBar();

    var root = document.getElementById('root');
    if (!root) return;
    var adminMode = isAdminView();

    // --- Header & Navigation ---
    var header = root.querySelector('header');
    if (header) {
      var brand = header.querySelector('.cursor-pointer.select-none');
      if (brand) brand.classList.add('twix-brand-logo');

      var navBtns = header.querySelectorAll('nav button');
      navBtns.forEach(function (b) {
        b.classList.add('twix-nav-pill');
        if (b.classList.contains('bg-amber-500')) b.classList.add('twix-nav-active');
        else b.classList.remove('twix-nav-active');
      });

      var actionBtns = header.querySelectorAll('div.relative > button');
      actionBtns.forEach(function (b) {
        var txt = b.textContent || '';
        if (txt.indexOf('🔔') !== -1) {
          if (b.querySelector('.bg-rose-600')) b.classList.add('twix-bell-alert');
          else b.classList.remove('twix-bell-alert');
        }
        if (txt.indexOf('💳') !== -1) b.classList.add('twix-sheen');
        if (b.classList.contains('bg-amber-500') && (txt.indexOf('احجز') !== -1 || txt.indexOf('Book') !== -1)) {
          b.classList.add('twix-cta-pulse');
        }
      });

      var drawer = header.querySelector('div.xl\\:hidden.bg-neutral-900');
      if (drawer) {
        drawer.classList.add('twix-drawer-in');
        drawer.querySelectorAll('button').forEach(function (btn, idx) {
          if (!btn.dataset.twixDrawerStag) {
            btn.dataset.twixDrawerStag = '1';
            btn.style.setProperty('--twix-d', Math.min(idx, 12) * 24 + 'ms');
          }
        });
      }
    }

    // --- Main Page Elements ---
    var main = root.querySelector('main');
    if (main) {
      var isTv = (main.textContent || '').indexOf('شاشة الصالة المباشرة') !== -1 || (main.textContent || '').indexOf('Live Lounge Screen') !== -1;

      if (!adminMode) {
        var topCards = main.querySelectorAll(':scope > div > div, :scope > div > form, :scope > div > details, .grid > div');
        var stagIdx = 0;
        topCards.forEach(function (el) {
          if (el.classList.contains('rounded-3xl') || el.classList.contains('rounded-2xl')) {
            if (!el.closest('.overflow-y-auto')) staggerOnce(el, stagIdx++);
          }
        });
      }

      // Hero Banner
      var hero = main.querySelector('.bg-gradient-to-b.from-neutral-900.to-neutral-950.rounded-3xl');
      if (hero) {
        hero.classList.add('twix-hero');
        var heroSpan = hero.querySelector('h1 span.text-amber-400');
        if (heroSpan) heroSpan.classList.add('twix-gold-text');
        var heroCta = hero.querySelector('button.bg-amber-500');
        if (heroCta) heroCta.classList.add('twix-cta-pulse');
      }

      // Capacity Banner, Offers, Happy Hour, Boss, Pricing
      main.querySelectorAll('.rounded-3xl').forEach(function (box) {
        var t = box.textContent || '';
        if (t.indexOf('أجهزة مشغولة') !== -1 || (t.indexOf('Busy') !== -1 && box.querySelector('span.text-2xl'))) {
          box.classList.add('twix-capacity-banner');
          var icon = box.querySelector('span.text-2xl');
          if (icon) icon.classList.add('twix-status-beacon');
        }
        if (t.indexOf('عروض الصالة الحصرية الآن') !== -1 || t.indexOf('Exclusive Lounge Offers Now') !== -1) {
          box.classList.add('twix-offers-box');
          box.querySelectorAll('.rounded-2xl').forEach(function (oc) {
            oc.classList.add('twix-offer-card', 'twix-sheen');
            bindTilt(oc);
          });
        }
        if (t.indexOf('Happy Hour') !== -1 && box.classList.contains('from-emerald-500\\/20')) {
          box.classList.add('twix-happy-hour');
        }
        if (t.indexOf('زعيم الصالة الحالي') !== -1 || t.indexOf('Current Lounge Boss') !== -1) {
          box.classList.add('twix-boss-card');
          bindTilt(box);
          var crown = box.querySelector('.w-14.h-14');
          if (crown) crown.classList.add('twix-crown-float');
        }
        if (!adminMode && (t.indexOf('PlayStation 5 VIP') !== -1 || t.indexOf('PlayStation 4 Pro') !== -1) && box.classList.contains('border-neutral-800')) {
          box.querySelectorAll('.rounded-2xl').forEach(function (pc) {
            if ((pc.textContent || '').indexOf('PlayStation') !== -1) bindTilt(pc);
          });
        }
      });

      // Top 3 Podium
      main.querySelectorAll('.grid.md\\:grid-cols-3 > .rounded-3xl').forEach(function (pod) {
        if (pod.classList.contains('border-amber-500')) {
          pod.classList.add('twix-podium-1');
          bindTilt(pod);
          var cr = pod.querySelector('span.text-4xl');
          if (cr) cr.classList.add('twix-crown-float');
        } else if (pod.classList.contains('border-slate-400\\/40')) {
          pod.classList.add('twix-podium-2');
          bindTilt(pod);
        } else if (pod.classList.contains('border-amber-700\\/40')) {
          pod.classList.add('twix-podium-3');
          bindTilt(pod);
        }
      });

      // Hall of Fame & Monthly Packs & Bundles
      if (!adminMode) {
        main.querySelectorAll('.rounded-3xl').forEach(function (card) {
          if (card.querySelector('form, input, textarea, select')) return;
          var cls = card.className || '';
          var ct = card.textContent || '';
          if ((cls.indexOf('border-purple-500/40') !== -1 && (ct.indexOf('شراء الباقة') !== -1 || ct.indexOf('Buy Pack') !== -1)) ||
              (cls.indexOf('flex-col justify-between') !== -1 && (ct.indexOf('احجز الباقة') !== -1 || ct.indexOf('Book Bundle') !== -1)) ||
              (card.querySelector('span.text-3xl') && ct.indexOf('🏆') !== -1)) {
            card.classList.add('twix-sheen');
            bindTilt(card);
          }
        });
      }

      // VIP Card Preview Box
      main.querySelectorAll('.grid.sm\\:grid-cols-2 .space-y-1.text-center').forEach(function (vc) {
        if (vc.querySelector('img.cursor-zoom-in')) {
          vc.classList.add('twix-vip-card', 'twix-sheen');
          bindTilt(vc);
        }
      });

      // Lucky Wheel Arcade Rim + Spin Sound Sequence + Outcome Sound
      var wheelEl = main.querySelector('.w-64.h-64.relative');
      if (wheelEl && (wheelEl.textContent || '').indexOf('▼') !== -1) {
        wheelEl.classList.add('twix-wheel-stage');
        var ptr = wheelEl.querySelector('div.-top-4');
        if (ptr) ptr.classList.add('twix-wheel-pointer');
        var btn = wheelEl.querySelector('button');
        if (btn) {
          btn.classList.add('twix-wheel-center');
          var spinningNow = !!btn.disabled;
          if (spinningNow) {
            wheelEl.classList.add('twix-wheel-spinning');
            if (!wheelWasSpinning) {
              wheelWasSpinning = true;
              playWheelSequence();
            }
          } else {
            wheelEl.classList.remove('twix-wheel-spinning');
            wheelWasSpinning = false;
          }
        }
        var outcomeH3 = main.querySelector('.p-4.rounded-3xl.border.bg-neutral-900.border-amber-500\\/40 h3');
        if (outcomeH3 && !outcomeH3.dataset.twixWheelRes) {
          outcomeH3.dataset.twixWheelRes = '1';
          var outTxt = outcomeH3.textContent || '';
          if (outTxt.indexOf('حظ أوفر') !== -1 || outTxt.indexOf('Better luck') !== -1) {
            playSfx('wheelLose');
          }
        }
      } else {
        wheelWasSpinning = false;
        clearWheelTicks();
      }

      // VS badges
      main.querySelectorAll('span').forEach(function (sp) {
        if ((sp.textContent || '').trim() === 'VS') sp.classList.add('twix-vs-pulse');
      });

      // Progress Bars
      main.querySelectorAll('.rounded-full > div.bg-gradient-to-r, .rounded > div.bg-amber-500').forEach(function (bar) {
        bar.classList.add('twix-bar-fill');
      });

      // Ready Achievements
      main.querySelectorAll('.bg-amber-500\\/15.border-amber-500').forEach(function (ach) {
        if ((ach.textContent || '').indexOf('استلام') !== -1 || (ach.textContent || '').indexOf('Claim') !== -1) {
          ach.classList.add('twix-achieve-ready');
        }
      });

      // Booking Slots, Payment Options, InLounge Buttons
      main.querySelectorAll('button.rounded-xl.font-mono.border').forEach(function (sl) {
        sl.classList.add('twix-slot-pill');
        if (sl.classList.contains('ring-2')) sl.classList.add('twix-slot-active');
        else sl.classList.remove('twix-slot-active');
      });
      main.querySelectorAll('button.rounded-2xl.border.text-right').forEach(function (po) {
        po.classList.add('twix-pay-option');
      });
      main.querySelectorAll('.grid.grid-cols-2 > button.rounded-2xl').forEach(function (sb) {
        sb.classList.add('twix-svc-btn');
      });

    // QR Ticket Scanner Sound (when newly rendered)
      main.querySelectorAll('.twix-qr-scanner').forEach(function (qr) {
        if (!qr.dataset.twixQrSfx) {
          qr.dataset.twixQrSfx = '1';
          if (!adminMode) playSfx('qr');
        }
      });

      // Hover Chips
      main.querySelectorAll('span.rounded-xl.text-\\[10px\\], span.rounded-lg.text-\\[10px\\]').forEach(function (ch) {
        if (!adminMode) ch.classList.add('twix-chip-hover');
      });

      // Snack Quantity Pop Detection
      main.querySelectorAll('div.rounded-xl > span.font-mono.font-bold, div.rounded-lg > span.font-mono.font-bold').forEach(function (qSpan) {
        var cur = (qSpan.textContent || '').trim();
        var prev = qSpan.dataset.twixQty;
        if (prev !== undefined && prev !== cur && /^\d+$/.test(cur)) {
          qSpan.classList.remove('twix-qty-pop');
          void qSpan.offsetWidth;
          qSpan.classList.add('twix-qty-pop');
        }
        qSpan.dataset.twixQty = cur;
      });

      // Stories, Chat Messages (with incoming sound!), Call Glow, Memories
      main.querySelectorAll('.bg-gradient-to-tr.from-amber-500.via-pink-500').forEach(function (st) {
        st.classList.add('twix-story-ring');
      });

      main.querySelectorAll('.overflow-y-auto').forEach(function (chatBox) {
        var isInitialized = chatBox.dataset.twixChatInit === '1';
        var msgs = chatBox.querySelectorAll(':scope > div.rounded-2xl');
        msgs.forEach(function (msg) {
          if (!msg.dataset.twixMsg) {
            msg.dataset.twixMsg = '1';
            if (!adminMode) msg.classList.add('twix-msg-in');
            if (isInitialized && !adminMode) {
              var mine = msg.classList.contains('bg-amber-500') || msg.classList.contains('bg-cyan-500');
              if (!mine) playSfx('msgIn');
            }
          }
        });
        chatBox.dataset.twixChatInit = '1';
      });

      main.querySelectorAll('.relative.bg-black.rounded-2xl.border-rose-500').forEach(function (spk) {
        spk.classList.add('twix-speaker-glow');
      });
      main.querySelectorAll('.rounded-3xl.overflow-hidden').forEach(function (mem) {
        if (mem.querySelector('img.h-52')) mem.classList.add('twix-memory-card');
      });

      // TV Display Mode
      if (isTv) {
        var tvH = main.querySelector('.border-2.border-amber-500\\/50.rounded-3xl');
        if (tvH) tvH.classList.add('twix-tv-header');
        var tvF = main.querySelector('.from-amber-500\\/20.via-purple-600\\/20');
        if (tvF) tvF.classList.add('twix-tv-feed');
        main.querySelectorAll('.grid.lg\\:grid-cols-4 > div').forEach(function (tc) {
          tc.classList.add('twix-tv-card');
          var ic = tc.querySelector('span.text-lg');
          if (ic) ic.classList.add('twix-status-beacon');
        });
      }
    }

    // --- Floating AI Assistant Widget ---
    var aiWrap = root.querySelector('div.fixed.z-40');
    if (aiWrap) {
      var aiPanel = aiWrap.querySelector('div.bg-neutral-900.rounded-3xl');
      if (aiPanel) {
        if (!aiPanel.dataset.twixPop) {
          aiPanel.dataset.twixPop = '1';
          aiPanel.classList.add('twix-ai-panel');
          playSfx('modalOpen');
        }
        var aiScroll = aiPanel.querySelector('.overflow-y-auto');
        if (aiScroll) {
          var aiReady = aiScroll.dataset.twixAiInit === '1';
          aiScroll.querySelectorAll(':scope > div').forEach(function (m) {
            if (!m.dataset.twixAiMsg) {
              m.dataset.twixAiMsg = '1';
              if (aiReady && m.classList.contains('bg-neutral-900') && (m.textContent || '').indexOf('جاري الرد') === -1 && (m.textContent || '').indexOf('Thinking') === -1) {
                playSfx('msgIn');
              }
            }
          });
          aiScroll.dataset.twixAiInit = '1';
        }
      } else {
        aiWrap.querySelectorAll('button.bg-amber-500').forEach(function (fab) {
          fab.classList.add('twix-ai-fab', 'twix-sheen');
        });
      }
    }

    // --- Modals & Toasts ---
    root.querySelectorAll('div.fixed.inset-0').forEach(function (modal) {
      if (!modal.dataset.twixModal) {
        modal.dataset.twixModal = '1';
        modal.classList.add('twix-modal-backdrop');
        var inner = modal.firstElementChild;
        if (inner && inner.tagName !== 'BUTTON') inner.classList.add('twix-modal-pop');
        if (!adminMode) {
          if (modal.querySelector('.twix-qr-scanner')) playSfx('qr');
          else playSfx('modalOpen');
        }
      }
    });

    root.querySelectorAll('div.fixed.top-4 > div').forEach(function (tEl) {
      if (!tEl.dataset.twixToast) {
        tEl.dataset.twixToast = '1';
        tEl.classList.add('twix-toast-in');
        var txt = tEl.textContent || '';
        if (!adminMode && !tEl.classList.contains('text-rose-200') &&
          /🎉|مبروك|تم إرسال الحجز|تم إرسال الطلب|Sent to Manager|Request sent|تم تسجيل توقعك|Review posted|Challenge posted|Shared!|Won!|Claimed|تم دفع نصك|Paid & booking|تم الإهداء|Gifted to|طلب الكارت/i.test(txt)) {
          celebrate();
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     7. Boot & Observers
     ------------------------------------------------------------------------ */
  var scheduled = false;
  function scheduleEnhance() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(function () {
      scheduled = false;
      enhanceApp();
    });
  }

  function boot() {
    mountBodyLayers();
    resizeCanvases();
    initBgParticles();
    startBgLoop();
    enhanceApp();

    var root = document.getElementById('root');
    if (root && window.MutationObserver) {
      new MutationObserver(scheduleEnhance).observe(root, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'disabled']
      });
    }

    if (window.MutationObserver) {
      new MutationObserver(function () {
        if (isReduced()) {
          if (bgCtx) bgCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
          if (confCtx) confCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        } else {
          startBgLoop();
        }
      }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    }
  }

  window.addEventListener('resize', function () {
    resizeCanvases();
    initBgParticles();
  }, { passive: true });

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) startBgLoop();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.TwixSFX = {
    play: playSfx,
    playWheelSequence: playWheelSequence,
    unlock: ensureAudio
  };

 window.TwixFX = {
    celebrate: celebrate,
    refresh: scheduleEnhance
  };
})();
