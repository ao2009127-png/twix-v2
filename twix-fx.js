// TWIX Gaming Lounge — Visual, Modal-Centering & Gaming SFX Engine (twix-fx.js Part 1/8)
(function () {
'use strict';
if (window.__twixFxInitialized) return;
window.__twixFxInitialized = true;
var reducePref = false;
try { reducePref = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
function isReduced() { return reducePref || document.documentElement.classList.contains('twix-reduce-motion'); }
function isAdminView() {
if (window.location.pathname.indexOf('admin') !== -1) return true;
var h = document.querySelector('#root h1, #root h2');
return !!(h && h.textContent && h.textContent.indexOf('لوحة تحكم') !== -1);
}
function syncThemeBackground() {
try {
var wrap = document.querySelector('#root > div.min-h-screen'), bg = '#080808';
if (wrap) { if (wrap.className.indexOf('060c18') !== -1) bg = '#060c18'; else if (wrap.className.indexOf('bg-black') !== -1) bg = '#000000'; }
document.documentElement.style.backgroundColor = bg;
} catch (e) {}
}
function releaseModalAncestors(modal) {
try {
modal.style.position = 'fixed'; modal.style.inset = '0px';
var p = modal.parentElement;
while (p && p !== document.body && p !== document.documentElement) {
p.classList.remove('twix-stagger', 'twix-tilt', 'twix-page-enter', 'twix-modal-pop', 'twix-sheen');
if (p.style && p.style.transform) p.style.transform = '';
p = p.parentElement;
}
} catch (e) {}
}
var audioCtx = null, masterGain = null, lastUiSoundMs = 0, lastHoverMs = 0, comboCount = 0, comboResetTimer = 0, wheelTickTimers = [];
function isSoundMuted() {
try {
if (localStorage.getItem('twix_mute_sound') === '1') return true;
var raw = localStorage.getItem('twix_cust_settings');
if (raw) { var parsed = JSON.parse(raw); if (parsed && parsed.soundEnabled === false) return true; }
} catch (e) {}
return false;
}
function isMicOrCallBusy() {
return !!(window.__twixCallBusy || document.querySelector('[data-twix-call-active]'));
}
document.addEventListener('play', function (e) {
if (e.target && e.target.tagName === 'AUDIO') {
document.querySelectorAll('audio').forEach(function (a) { if (a !== e.target && !a.paused) { try { a.pause(); } catch (err) {} } });
}
}, true);
// TWIX Gaming Lounge — twix-fx.js (Part 2/8: Audio Context, Tone & Wheel Ticks)
function ensureAudio() {
try {
var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
if (!audioCtx) {
audioCtx = new AC(); var comp = audioCtx.createDynamicsCompressor();
comp.threshold.value = -14; comp.knee.value = 18; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.15;
masterGain = audioCtx.createGain(); masterGain.gain.value = 0.7; masterGain.connect(comp); comp.connect(audioCtx.destination);
}
if (audioCtx.state === 'suspended') audioCtx.resume().catch(function () {});
return audioCtx;
} catch (e) { return null; }
}
function tone(opts) {
var ctx = ensureAudio(); if (!ctx || !masterGain) return;
try {
var now = ctx.currentTime + (opts.delay || 0), dur = Math.max(0.025, opts.dur || 0.08);
var f1 = Math.max(40, opts.freq || 600), f2 = opts.endFreq ? Math.max(40, opts.endFreq) : 0;
var peak = Math.max(0.005, Math.min(0.45, opts.gain || 0.12));
var osc = ctx.createOscillator(), g = ctx.createGain(), filt = ctx.createBiquadFilter();
filt.type = 'lowpass'; filt.frequency.setValueAtTime(opts.filterHz || 3800, now);
osc.type = opts.type || 'sine'; osc.frequency.setValueAtTime(f1, now);
if (f2) osc.frequency.exponentialRampToValueAtTime(f2, now + dur);
g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(peak, now + Math.min(0.012, dur * 0.25));
g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
osc.connect(filt); filt.connect(g); g.connect(masterGain); osc.start(now); osc.stop(now + dur + 0.02);
} catch (e) {}
}
function clearWheelTicks() {
for (var i = 0; i < wheelTickTimers.length; i++) clearTimeout(wheelTickTimers[i]);
wheelTickTimers = [];
}
function playWheelSequence() {
clearWheelTicks(); if (isSoundMuted()) return;
ensureAudio();
var totalTicks = 26, totalMs = 2420;
for (var i = 0; i < totalTicks; i++) {
(function (idx) {
var progress = idx / (totalTicks - 1), delayMs = Math.round(Math.pow(progress, 2.05) * totalMs);
var tid = setTimeout(function () { if (!isSoundMuted()) tone({ freq: 1380 - idx * 14, endFreq: 430, type: 'triangle', gain: 0.12, dur: 0.028, filterHz: 3200 }); }, delayMs);
wheelTickTimers.push(tid);
})(i);
}
}
// TWIX Gaming Lounge — twix-fx.js (Part 3/8: Gaming SFX & Global Overlay Layers)
function playSfx(kind, force) {
var urgent = kind === 'alarm' || kind === 'admin_new';
if (!force && !urgent && (isSoundMuted() || isMicOrCallBusy())) return false;
if (kind === 'click') { if (Date.now() - lastUiSoundMs < 240) return true; kind = 'tap'; }
if (kind === 'tap') { tone({ freq:860, endFreq:520, gain:0.12, dur:0.042 }); tone({ freq:1450, endFreq:900, type:'triangle', gain:0.04, dur:0.025, filterHz:3000 }); return true; }
if (kind === 'nav') { tone({ freq:587.33, gain:0.08, dur:0.085 }); tone({ freq:880, gain:0.08, dur:0.14, delay:0.035 }); return true; }
if (kind === 'plus') { clearTimeout(comboResetTimer); var m = Math.pow(1.059463, Math.min(comboCount, 7)); comboCount = Math.min(comboCount + 1, 7); comboResetTimer = setTimeout(function () { comboCount = 0; }, 1100); tone({ freq:523.25 * m, gain:0.13, dur:0.07 }); tone({ freq:783.99 * m, gain:0.11, dur:0.11, delay:0.035 }); return true; }
if (kind === 'minus') { comboCount = Math.max(0, comboCount - 1); tone({ freq:523.25, gain:0.11, dur:0.065 }); tone({ freq:392, gain:0.1, dur:0.1, delay:0.035 }); return true; }
if (kind === 'toggle' || kind === 'react') { tone({ freq:470, endFreq:940, gain:0.12, dur:0.072 }); return true; }
if (kind === 'slot' || kind === 'pay') { tone({ freq:659.25, type:'triangle', gain:0.1, dur:0.08, filterHz:2800 }); tone({ freq:987.77, gain:0.1, dur:0.14, delay:0.04 }); return true; }
if (kind === 'book') { tone({ freq:587.33, gain:0.11, dur:0.08 }); tone({ freq:739.99, gain:0.11, dur:0.09, delay:0.05 }); tone({ freq:880, gain:0.12, dur:0.14, delay:0.1 }); tone({ freq:1174.66, type:'triangle', gain:0.1, dur:0.22, delay:0.15, filterHz:4200 }); return true; }
if (kind === 'hover') { if (Date.now() - lastHoverMs < 110) return true; lastHoverMs = Date.now(); tone({ freq:1180, endFreq:1340, gain:0.028, dur:0.026 }); return true; }
if (kind === 'qr') { tone({ freq:760, endFreq:1520, gain:0.085, dur:0.12 }); tone({ freq:1520, endFreq:1140, gain:0.07, dur:0.11, delay:0.09 }); return true; }
if (kind === 'msgSend') { tone({ freq:480, endFreq:890, gain:0.1, dur:0.075 }); return true; }
if (kind === 'msgIn') { tone({ freq:880, gain:0.075, dur:0.1 }); tone({ freq:1318.51, gain:0.085, dur:0.17, delay:0.055 }); return true; }
if (kind === 'bell') { tone({ freq:1318.51, gain:0.095, dur:0.16 }); tone({ freq:987.77, gain:0.085, dur:0.22, delay:0.07 }); return true; }
if (kind === 'modalOpen') { tone({ freq:370, endFreq:610, gain:0.055, dur:0.1 }); return true; }
if (kind === 'wheelLose') { tone({ freq:392, endFreq:369, type:'triangle', gain:0.11, dur:0.16, filterHz:2200 }); tone({ freq:349.23, endFreq:311.13, type:'triangle', gain:0.1, dur:0.24, delay:0.16, filterHz:2000 }); return true; }
if (kind === 'cash' || kind === 'win') { tone({ freq:261.63, type:'triangle', gain:0.08, dur:0.36, filterHz:2000 }); tone({ freq:523.25, gain:0.14, dur:0.12 }); tone({ freq:659.25, gain:0.14, dur:0.12, delay:0.065 }); tone({ freq:783.99, gain:0.14, dur:0.14, delay:0.13 }); tone({ freq:987.77, gain:0.12, dur:0.16, delay:0.195 }); tone({ freq:1046.5, type:'triangle', gain:0.14, dur:0.36, delay:0.26, filterHz:4600 }); return true; }
if (kind === 'countdown') { tone({ freq:880, endFreq:440, gain:0.18, dur:0.28 }); return true; }
if (kind === 'alert') { tone({ freq:340, endFreq:280, type:'triangle', gain:0.16, dur:0.11, filterHz:2200 }); tone({ freq:275, endFreq:210, type:'triangle', gain:0.15, dur:0.19, delay:0.11, filterHz:2000 }); return true; }
if (kind === 'admin_new') { [880, 1174.66, 1567.98].forEach(function (f, i) { tone({ freq:f, type:'triangle', gain:0.22, dur:0.17, delay:i * 0.17, filterHz:4200 }); }); return true; }
if (kind === 'alarm') { [1046.5, 1318.51, 1046.5, 1318.51].forEach(function (f, i) { tone({ freq:f, type:'triangle', gain:0.22, dur:0.17, delay:i * 0.17, filterHz:4200 }); }); return true; }
return false;
}
var bgCanvas = document.createElement('canvas'); bgCanvas.id = 'twix-bg-canvas'; bgCanvas.setAttribute('aria-hidden', 'true');
var spotlight = document.createElement('div'); spotlight.id = 'twix-spotlight'; spotlight.setAttribute('aria-hidden', 'true');
var scrollBar = document.createElement('div'); scrollBar.id = 'twix-scroll-progress'; scrollBar.setAttribute('aria-hidden', 'true');
var confettiCanvas = document.createElement('canvas'); confettiCanvas.id = 'twix-confetti-canvas'; confettiCanvas.setAttribute('aria-hidden', 'true');
var rippleLayer = document.createElement('div'); rippleLayer.id = 'twix-ripple-layer'; rippleLayer.setAttribute('aria-hidden', 'true');
function mountBodyLayers() {
if (!document.body) return;
[bgCanvas, spotlight, scrollBar, confettiCanvas, rippleLayer].forEach(function (el) { if (!el.parentNode) document.body.appendChild(el); });
}
// TWIX Gaming Lounge — twix-fx.js (Part 4/8: Ambient Cyber-Gold Particles)
var bgCtx = bgCanvas.getContext('2d'), bgParticles = [], bgRaf = 0;
var SHAPES = ['tri', 'cir', 'cross', 'sq', 'dot', 'dot', 'dot'];
function resizeCanvases() {
var dpr = Math.min(window.devicePixelRatio || 1, 2), w = window.innerWidth || 360, h = window.innerHeight || 640;
[bgCanvas, confettiCanvas].forEach(function (cv) {
cv.width = Math.floor(w * dpr); cv.height = Math.floor(h * dpr);
cv.style.width = w + 'px'; cv.style.height = h + 'px';
var ctx = cv.getContext('2d'); if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
});
}
function initBgParticles() {
bgParticles = [];
var w = window.innerWidth || 360, h = window.innerHeight || 640, count = w < 768 ? 20 : 36;
for (var i = 0; i < count; i++) {
var kind = SHAPES[i % SHAPES.length], isGold = i % 3 !== 0;
bgParticles.push({ x:Math.random() * w, y:Math.random() * h, vx:(Math.random() - 0.5) * 0.24, vy:-0.14 - Math.random() * 0.34, r:kind === 'dot' ? 1.2 + Math.random() * 1.9 : 4.5 + Math.random() * 4, rot:Math.random() * Math.PI * 2, vRot:(Math.random() - 0.5) * 0.008, alpha:kind === 'dot' ? 0.16 + Math.random() * 0.28 : 0.09 + Math.random() * 0.1, color:isGold ? '251,191,36' : '34,211,238', kind:kind });
}
}
function drawShape(ctx, p) {
ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
ctx.strokeStyle = 'rgba(' + p.color + ',' + p.alpha + ')';
ctx.fillStyle = 'rgba(' + p.color + ',' + p.alpha + ')';
ctx.lineWidth = 1.25;
if (p.kind === 'dot') { ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill(); }
else if (p.kind === 'cir') { ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.stroke(); }
else if (p.kind === 'sq') { ctx.strokeRect(-p.r, -p.r, p.r * 2, p.r * 2); }
else if (p.kind === 'tri') { ctx.beginPath(); ctx.moveTo(0, -p.r * 1.15); ctx.lineTo(p.r, p.r * 0.85); ctx.lineTo(-p.r, p.r * 0.85); ctx.closePath(); ctx.stroke(); }
else { ctx.beginPath(); ctx.moveTo(-p.r * 0.85, -p.r * 0.85); ctx.lineTo(p.r * 0.85, p.r * 0.85); ctx.moveTo(p.r * 0.85, -p.r * 0.85); ctx.lineTo(-p.r * 0.85, p.r * 0.85); ctx.stroke(); }
ctx.restore();
}
function stepBg() {
bgRaf = 0;
if (!bgCtx || document.hidden || isReduced()) return;
var w = window.innerWidth || 360, h = window.innerHeight || 640;
bgCtx.clearRect(0, 0, w, h);
if (!isAdminView()) {
for (var i = 0; i < bgParticles.length; i++) {
var p = bgParticles[i]; p.x += p.vx; p.y += p.vy; p.rot += p.vRot;
if (p.y < -24) { p.y = h + 20; p.x = Math.random() * w; }
if (p.x < -24) p.x = w + 20; if (p.x > w + 24) p.x = -20;
drawShape(bgCtx, p);
}
}
bgRaf = requestAnimationFrame(stepBg);
}
function startBgLoop() { if (!bgRaf && !document.hidden && !isReduced()) bgRaf = requestAnimationFrame(stepBg); }
// TWIX Gaming Lounge — twix-fx.js (Part 5/8: Confetti, Ripples & UI Event SFX)
var confCtx = confettiCanvas.getContext('2d'), confPieces = [], confRaf = 0, lastCelebrateAt = 0;
var CONF_COLORS = ['#fbbf24', '#f59e0b', '#fde047', '#22d3ee', '#34d399', '#f472b6', '#ffffff'];
function celebrate(originX, originY) {
if (isReduced() || isAdminView() || !confCtx) return;
var now = Date.now(); if (now - lastCelebrateAt < 850) return;
lastCelebrateAt = now;
var w = window.innerWidth || 360, h = window.innerHeight || 640;
var ox = typeof originX === 'number' ? originX : w * 0.5, oy = typeof originY === 'number' ? originY : h * 0.28;
for (var i = 0; i < 64; i++) {
var angle = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 1.45, speed = 4 + Math.random() * 9.5;
confPieces.push({ x:ox + (Math.random() - 0.5) * 40, y:oy + (Math.random() - 0.5) * 20, vx:Math.cos(angle) * speed, vy:Math.sin(angle) * speed - 2, w:5 + Math.random() * 6, h:3 + Math.random() * 4, rot:Math.random() * Math.PI * 2, vRot:(Math.random() - 0.5) * 0.28, color:CONF_COLORS[i % CONF_COLORS.length], life:1 });
}
if (!confRaf) confRaf = requestAnimationFrame(stepConfetti);
}
function stepConfetti() {
confRaf = 0; if (!confCtx || isReduced()) { confPieces = []; return; }
var w = window.innerWidth || 360, h = window.innerHeight || 640;
confCtx.clearRect(0, 0, w, h);
var alive = [];
for (var i = 0; i < confPieces.length; i++) {
var c = confPieces[i]; c.x += c.vx; c.y += c.vy; c.vy += 0.26; c.vx *= 0.985; c.rot += c.vRot; c.life -= 0.011;
if (c.life > 0 && c.y < h + 30) {
alive.push(c); confCtx.save(); confCtx.globalAlpha = Math.max(0, Math.min(1, c.life));
confCtx.translate(c.x, c.y); confCtx.rotate(c.rot); confCtx.fillStyle = c.color;
confCtx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h); confCtx.restore();
}
}
confPieces = alive; if (confPieces.length > 0) confRaf = requestAnimationFrame(stepConfetti);
}
document.addEventListener('pointerdown', function (e) {
ensureAudio(); if (isReduced()) return;
var target = e.target && e.target.closest ? e.target.closest('button, a, [role="button"], summary') : null;
if (!target || target.disabled) return;
mountBodyLayers();
var wave = document.createElement('span'); wave.className = 'twix-click-wave';
wave.style.left = e.clientX + 'px'; wave.style.top = e.clientY + 'px';
rippleLayer.appendChild(wave);
var kill = function () { if (wave.parentNode) wave.parentNode.removeChild(wave); };
wave.addEventListener('animationend', kill, { once: true }); setTimeout(kill, 650);
}, { passive: true });
document.addEventListener('click', function (e) {
ensureAudio();
var el = e.target && e.target.closest ? e.target.closest('button, a, [role="button"], summary, input[type="checkbox"]') : null;
if (!el || el.disabled || isMicOrCallBusy()) return;
var txt = (el.textContent || '').trim(), cls = el.className || '', admin = isAdminView();
if (txt.indexOf('الصوت: مكتوم') !== -1 || txt.indexOf('Sound: Muted') !== -1) { setTimeout(function () { playSfx('win', true); }, 60); return; }
if (isSoundMuted()) return;
lastUiSoundMs = Date.now();
if (el.tagName === 'INPUT' && el.type === 'checkbox') playSfx('toggle');
else if (el.closest('header nav') || el.classList.contains('twix-nav-pill')) playSfx('nav');
else if (txt === '+' && el.parentElement && el.parentElement.querySelector('span.font-mono')) playSfx('plus');
else if (txt === '-' && el.parentElement && el.parentElement.querySelector('span.font-mono')) playSfx('minus');
else if (txt.indexOf('🔔') !== -1 && el.closest('header')) playSfx('bell');
else if (cls.indexOf('twix-slot-pill') !== -1 || cls.indexOf('twix-pay-option') !== -1) playSfx('slot');
else if (txt.indexOf('المتابعة للدفع') !== -1 || txt.indexOf('Continue to Payment') !== -1 || txt.indexOf('دفع الحفلة') !== -1) playSfx('book');
else if (/^(❤️|🔥|😂|👍|👏|🎮)/.test(txt) && txt.length <= 8) playSfx('react');
else if ((txt === 'إرسال' || txt === 'Send' || txt === 'Go') && el.closest('form')) playSfx('msgSend');
else if (cls.indexOf('twix-cta-pulse') !== -1 || txt.indexOf('احجز') !== -1 || txt.indexOf('Book') !== -1) playSfx('nav');
else if (txt.indexOf('QR') !== -1 || txt.indexOf('🎟️') !== -1) playSfx('qr');
else if (!admin && (txt.indexOf('دَوّر') !== -1 || txt.indexOf('SPIN') !== -1)) playSfx('toggle');
else playSfx('tap');
}, true);
// TWIX Gaming Lounge — twix-fx.js (Part 6/8: Hover, Tilt & Header/Main Enhancer)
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
var doc = document.documentElement, max = Math.max(1, doc.scrollHeight - window.innerHeight);
var ratio = doc.scrollHeight <= window.innerHeight + 20 ? 0 : Math.min(1, Math.max(0, window.scrollY / max));
scrollBar.style.setProperty('--twix-scroll', ratio.toFixed(3));
}
window.addEventListener('scroll', updateScrollBar, { passive: true });
function bindTilt(el) {
if (!el || el.dataset.twixTiltBound || el.classList.contains('fixed') || el.querySelector('.fixed')) return;
el.dataset.twixTiltBound = '1'; el.classList.add('twix-tilt');
el.addEventListener('pointermove', function (e) {
if (e.pointerType !== 'mouse' || isReduced()) return;
var r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
el.style.setProperty('--twix-ry', (((e.clientX - r.left) / r.width - 0.5) * 8).toFixed(2) + 'deg');
el.style.setProperty('--twix-rx', (-((e.clientY - r.top) / r.height - 0.5) * 8).toFixed(2) + 'deg');
}, { passive: true });
el.addEventListener('pointerleave', function () { el.style.setProperty('--twix-rx', '0deg'); el.style.setProperty('--twix-ry', '0deg'); }, { passive: true });
}
function staggerOnce(el, idx) {
if (!el || el.dataset.twixStagger || el.classList.contains('fixed') || el.querySelector('.fixed')) return;
el.dataset.twixStagger = '1'; el.style.setProperty('--twix-d', Math.min(idx, 8) * 45 + 'ms'); el.classList.add('twix-stagger');
var clean = function () { el.classList.remove('twix-stagger'); };
el.addEventListener('animationend', clean, { once: true }); setTimeout(clean, 850);
}
var wheelWasSpinning = false;
function enhanceApp() {
mountBodyLayers(); syncThemeBackground(); updateScrollBar();
var root = document.getElementById('root'); if (!root) return;
var adminMode = isAdminView(), header = root.querySelector('header');
if (header) {
var brand = header.querySelector('.cursor-pointer.select-none'); if (brand) brand.classList.add('twix-brand-logo');
header.querySelectorAll('nav button').forEach(function (b) { b.classList.add('twix-nav-pill'); if (b.classList.contains('bg-amber-500')) b.classList.add('twix-nav-active'); else b.classList.remove('twix-nav-active'); });
header.querySelectorAll('div.relative > button').forEach(function (b) {
var txt = b.textContent || '';
if (txt.indexOf('🔔') !== -1) { if (b.querySelector('.bg-rose-600')) b.classList.add('twix-bell-alert'); else b.classList.remove('twix-bell-alert'); }
if (txt.indexOf('💳') !== -1) b.classList.add('twix-sheen');
if (b.classList.contains('bg-amber-500') && (txt.indexOf('احجز') !== -1 || txt.indexOf('Book') !== -1)) b.classList.add('twix-cta-pulse');
});
var drawer = header.querySelector('div.xl\\:hidden.bg-neutral-900'); if (drawer) drawer.classList.add('twix-drawer-in');
}
// TWIX Gaming Lounge — twix-fx.js (Part 7/8: Main Cards, Wheel, Modals & Toasts)
var main = root.querySelector('main');
if (main) {
var isTv = (main.textContent || '').indexOf('شاشة الصالة المباشرة') !== -1 || (main.textContent || '').indexOf('Live Lounge Screen') !== -1;
if (!adminMode) {
var stagIdx = 0;
main.querySelectorAll(':scope > div > div:not(.fixed), :scope > div > form, :scope > div > details, .grid > div:not(.fixed)').forEach(function (el) {
if ((el.classList.contains('rounded-3xl') || el.classList.contains('rounded-2xl')) && !el.closest('.overflow-y-auto')) staggerOnce(el, stagIdx++);
});
}
var hero = main.querySelector('.bg-gradient-to-b.from-neutral-900.to-neutral-950.rounded-3xl');
if (hero) { hero.classList.add('twix-hero'); var hs = hero.querySelector('h1 span.text-amber-400'), hc = hero.querySelector('button.bg-amber-500'); if (hs) hs.classList.add('twix-gold-text'); if (hc) hc.classList.add('twix-cta-pulse'); }
main.querySelectorAll('.rounded-3xl').forEach(function (box) {
if (box.classList.contains('fixed') || box.querySelector('.fixed')) return;
var t = box.textContent || '';
if (t.indexOf('أجهزة مشغولة') !== -1 || (t.indexOf('Busy') !== -1 && box.querySelector('span.text-2xl'))) { box.classList.add('twix-capacity-banner'); var ic = box.querySelector('span.text-2xl'); if (ic) ic.classList.add('twix-status-beacon'); }
if (t.indexOf('عروض الصالة الحصرية الآن') !== -1 || t.indexOf('Exclusive Lounge Offers Now') !== -1) { box.classList.add('twix-offers-box'); box.querySelectorAll('.rounded-2xl').forEach(function (oc) { oc.classList.add('twix-sheen'); bindTilt(oc); }); }
if (t.indexOf('Happy Hour') !== -1 && box.classList.contains('from-emerald-500\\/20')) box.classList.add('twix-happy-hour');
if (t.indexOf('زعيم الصالة الحالي') !== -1 || t.indexOf('Current Lounge Boss') !== -1) { box.classList.add('twix-boss-card'); bindTilt(box); var cr = box.querySelector('.w-14.h-14'); if (cr) cr.classList.add('twix-crown-float'); }
});
main.querySelectorAll('.grid.md\\:grid-cols-3 > .rounded-3xl').forEach(function (pod) { if (pod.classList.contains('border-amber-500')) { pod.classList.add('twix-podium-1'); bindTilt(pod); var c = pod.querySelector('span.text-4xl'); if (c) c.classList.add('twix-crown-float'); } else bindTilt(pod); });
if (!adminMode) main.querySelectorAll('.rounded-3xl').forEach(function (card) { if (card.classList.contains('fixed') || card.querySelector('.fixed, form, input, textarea, select')) return; var cls = card.className || '', ct = card.textContent || ''; if ((cls.indexOf('border-purple-500/40') !== -1 && (ct.indexOf('شراء الباقة') !== -1 || ct.indexOf('Buy Pack') !== -1)) || (cls.indexOf('flex-col justify-between') !== -1 && (ct.indexOf('احجز الباقة') !== -1 || ct.indexOf('Book Bundle') !== -1))) { card.classList.add('twix-sheen'); bindTilt(card); } });
var wheelEl = main.querySelector('.twix-wheel-container');
if (wheelEl) {
wheelEl.classList.add('twix-wheel-stage');
var ptr = wheelEl.querySelector('div.-top-4'), btn = wheelEl.querySelector('button');
if (ptr) ptr.classList.add('twix-wheel-pointer');
if (btn) {
btn.classList.add('twix-wheel-center');
if (wheelEl.dataset.spinning === '1') { wheelEl.classList.add('twix-wheel-spinning'); if (!wheelWasSpinning) { wheelWasSpinning = true; playWheelSequence(); } }
else { wheelEl.classList.remove('twix-wheel-spinning'); wheelWasSpinning = false; }
}
} else { wheelWasSpinning = false; clearWheelTicks(); }
main.querySelectorAll('span').forEach(function (sp) { if ((sp.textContent || '').trim() === 'VS') sp.classList.add('twix-vs-pulse'); });
main.querySelectorAll('.rounded-full > div.bg-gradient-to-r, .rounded > div.bg-amber-500').forEach(function (bar) { bar.classList.add('twix-bar-fill'); });
main.querySelectorAll('button.rounded-xl.font-mono.border').forEach(function (sl) { sl.classList.add('twix-slot-pill'); sl.classList.toggle('twix-slot-active', sl.classList.contains('ring-2')); });
main.querySelectorAll('button.rounded-2xl.border.text-right').forEach(function (po) { po.classList.add('twix-pay-option'); });
main.querySelectorAll('.grid.grid-cols-2 > button.rounded-2xl').forEach(function (sb) { sb.classList.add('twix-svc-btn'); });
main.querySelectorAll('.twix-qr-scanner').forEach(function (qr) { if (!qr.dataset.twixQrSfx) { qr.dataset.twixQrSfx = '1'; if (!adminMode) playSfx('qr'); } });
main.querySelectorAll('.overflow-y-auto').forEach(function (cb) { var ready = cb.dataset.twixChatInit === '1'; cb.querySelectorAll(':scope > div.rounded-2xl').forEach(function (msg) { if (!msg.dataset.twixMsg) { msg.dataset.twixMsg = '1'; if (!adminMode) msg.classList.add('twix-msg-in'); if (ready && !adminMode && !msg.classList.contains('bg-amber-500') && !msg.classList.contains('bg-cyan-500')) playSfx('msgIn'); } }); cb.dataset.twixChatInit = '1'; });
if (isTv) { var tvF = main.querySelector('.from-amber-500\\/20.via-purple-600\\/20'); if (tvF) tvF.classList.add('twix-tv-feed'); }
}
// TWIX Gaming Lounge — twix-fx.js (Part 8/8: AI Panel, Modals, Toasts & Lightweight Observer)
var aiWrap = root.querySelector('div.fixed.z-40');
if (aiWrap) {
var aiPanel = aiWrap.querySelector('div.bg-neutral-900.rounded-3xl');
if (aiPanel) { if (!aiPanel.dataset.twixPop) { aiPanel.dataset.twixPop = '1'; aiPanel.classList.add('twix-ai-panel'); playSfx('modalOpen'); } }
else aiWrap.querySelectorAll('button.bg-amber-500').forEach(function (fab) { fab.classList.add('twix-ai-fab', 'twix-sheen'); });
}
root.querySelectorAll('div.fixed.inset-0').forEach(function (modal) {
releaseModalAncestors(modal);
if (!modal.dataset.twixModal) {
modal.dataset.twixModal = '1'; modal.classList.add('twix-modal-backdrop'); modal.scrollTop = 0;
var inner = modal.firstElementChild; if (inner && inner.tagName !== 'BUTTON') { inner.classList.add('twix-modal-pop'); setTimeout(function () { inner.classList.remove('twix-modal-pop'); }, 380); }
if (!adminMode) playSfx(modal.querySelector('.twix-qr-scanner') ? 'qr' : 'modalOpen');
}
});
root.querySelectorAll('div.fixed.top-4 > div').forEach(function (tEl) {
if (!tEl.dataset.twixToast) {
tEl.dataset.twixToast = '1'; tEl.classList.add('twix-toast-in');
var txt = tEl.textContent || '';
if (!adminMode && !tEl.classList.contains('text-rose-200') && /🎉|مبروك|تم إرسال الحجز|تم إرسال الطلب|Sent to Manager|Request sent|تم تسجيل توقعك|Review posted|Challenge posted|Shared!|Won!|Claimed|تم دفع نصك|Paid & booking|تم الإهداء|Gifted to|طلب الكارت/i.test(txt)) celebrate();
}
});
}
var scheduled = false, lastEnhanceMs = 0, enhanceTimer = 0;
function scheduleEnhance() {
var now = Date.now(), wait = Math.max(0, 120 - (now - lastEnhanceMs));
if (scheduled) return;
scheduled = true;
clearTimeout(enhanceTimer);
enhanceTimer = setTimeout(function () {
requestAnimationFrame(function () { scheduled = false; lastEnhanceMs = Date.now(); enhanceApp(); });
}, wait);
}
function boot() {
mountBodyLayers(); resizeCanvases(); initBgParticles(); startBgLoop(); enhanceApp();
var root = document.getElementById('root');
if (root && window.MutationObserver) new MutationObserver(scheduleEnhance).observe(root, { childList:true, subtree:true, attributes:true, attributeFilter:['data-spinning'] });
if (window.MutationObserver) new MutationObserver(function () {
if (isReduced()) { if (bgCtx) bgCtx.clearRect(0, 0, window.innerWidth, window.innerHeight); if (confCtx) confCtx.clearRect(0, 0, window.innerWidth, window.innerHeight); }
else startBgLoop();
}).observe(document.documentElement, { attributes:true, attributeFilter:['class'] });
}
window.addEventListener('resize', function () { resizeCanvases(); initBgParticles(); }, { passive:true });
document.addEventListener('visibilitychange', function () { if (!document.hidden) startBgLoop(); });
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
window.TwixSFX = { play:playSfx, playWheelSequence:playWheelSequence, unlock:ensureAudio };
window.TwixFX = { celebrate:celebrate, refresh:scheduleEnhance };
})();
