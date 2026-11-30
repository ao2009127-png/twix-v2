(function () {
if (window.__twixFxLoaded) return;
window.__twixFxLoaded = true;
function isReduced() {
if (document.documentElement.classList.contains('twix-reduce-motion')) return true;
if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
return false;
}
function isCardSafe(el) {
if (!el || el.nodeType !== 1) return false;
var tag = el.tagName;
if (tag === 'HTML' || tag === 'BODY' || tag === 'HEADER' || tag === 'FOOTER' || tag === 'MAIN' || tag === 'NAV') return false;
var cl = el.classList;
if (!cl) return false;
if (cl.contains('fixed') || cl.contains('bg-white') || cl.contains('overflow-y-auto') || cl.contains('overflow-x-auto') || cl.contains('no-scrollbar') || cl.contains('twix-wheel-container')) return false;
if (el.id === 'root' || el.id === 'printable-receipt' || el.id === 'printable-qr-sheet') return false;
if (el.closest('[data-twix-ai="1"], [data-twix-call-active], .twix-wheel-container, .overflow-y-auto')) return false;
if (el.querySelector('.fixed, video, canvas, audio, [style*="transform"]')) return false;
var r = el.getBoundingClientRect();
if (r.width < 85 || r.height < 52 || r.height > window.innerHeight * 0.86) return false;
return cl.contains('bg-neutral-900') || cl.contains('bg-neutral-950') || cl.contains('border') || cl.contains('bg-gradient-to-r') || cl.contains('bg-gradient-to-b') || cl.contains('bg-gradient-to-br');
}
function setupFxLayers() {
if (!document.body) return null;
var bd = document.getElementById('twix-fx-backdrop');
if (!bd) {
bd = document.createElement('div');
bd.id = 'twix-fx-backdrop';
bd.setAttribute('aria-hidden', 'true');
var cv = document.createElement('canvas');
cv.id = 'twix-fx-canvas';
bd.appendChild(cv);
var spot = document.createElement('div');
spot.className = 'twix-fx-spot';
bd.appendChild(spot);
document.body.insertBefore(bd, document.body.firstChild);
}
var ov = document.getElementById('twix-fx-overlay');
if (!ov) {
ov = document.createElement('div');
ov.id = 'twix-fx-overlay';
ov.setAttribute('aria-hidden', 'true');
document.body.appendChild(ov);
}
return { bd: bd, ov: ov, cv: bd.querySelector('#twix-fx-canvas'), spot: bd.querySelector('.twix-fx-spot') };
}
function startLiquidCanvas(cv) {
if (!cv || !cv.getContext) return;
var ctx = cv.getContext('2d', { alpha: true });
if (!ctx) return;
var w = 0;
var h = 0;
var ptrX = 0.5;
var ptrY = 0.35;
var gyroX = 0;
var gyroY = 0;
var t = 0;
var blobs = [
{ x: 0.18, y: 0.22, vx: 0.14, vy: 0.11, r: 0.36, c1: 'rgba(251, 191, 36, 0.36)', c2: 'rgba(217, 119, 6, 0)' },
{ x: 0.82, y: 0.2, vx: -0.12, vy: 0.15, r: 0.34, c1: 'rgba(34, 211, 238, 0.3)', c2: 'rgba(6, 182, 212, 0)' },
{ x: 0.72, y: 0.8, vx: 0.11, vy: -0.13, r: 0.38, c1: 'rgba(168, 85, 247, 0.3)', c2: 'rgba(147, 51, 234, 0)' },
{ x: 0.22, y: 0.82, vx: -0.13, vy: -0.1, r: 0.32, c1: 'rgba(16, 185, 129, 0.26)', c2: 'rgba(5, 150, 105, 0)' }
];
var motes = [];
var mCnt = window.innerWidth < 768 ? 10 : 20;
for (var i = 0; i < mCnt; i++) {
motes.push({
x: Math.random(),
y: Math.random(),
z: 0.35 + Math.random() * 0.65,
sp: 0.04 + Math.random() * 0.06,
ph: Math.random() * 6.28,
gold: i % 2 === 0
});
}
function resize() {
var scale = window.innerWidth < 768 ? 0.42 : 0.5;
w = Math.max(240, Math.floor(window.innerWidth * scale));
h = Math.max(240, Math.floor(window.innerHeight * scale));
cv.width = w;
cv.height = h;
}
resize();
window.addEventListener('resize', resize, { passive: true });
window.__twixFxPtr = function (nx, ny) {
ptrX = nx;
ptrY = ny;
};
if (window.DeviceOrientationEvent && typeof window.DeviceOrientationEvent.requestPermission !== 'function') {
window.addEventListener('deviceorientation', function (e) {
if (typeof e.gamma === 'number' && typeof e.beta === 'number') {
gyroX = Math.max(-1, Math.min(1, e.gamma / 35));
gyroY = Math.max(-1, Math.min(1, (e.beta - 35) / 35));
}
}, { passive: true });
}
var lastMs = 0;
function tick(ms) {
window.requestAnimationFrame(tick);
if (document.hidden || isReduced()) return;
if (ms - lastMs < 28) return;
lastMs = ms;
if (document.querySelector('[data-twix-call-active]')) return;
t += 0.014;
ctx.clearRect(0, 0, w, h);
ctx.globalCompositeOperation = 'lighter';
for (var i = 0; i < blobs.length; i++) {
var b = blobs[i];
var cx = (b.x + Math.sin(t * b.vx * 3 + i * 1.7) * 0.16 + (ptrX - 0.5) * 0.08 + gyroX * 0.09) * w;
var cy = (b.y + Math.cos(t * b.vy * 3 + i * 2.1) * 0.16 + (ptrY - 0.5) * 0.08 + gyroY * 0.09) * h;
var rad = Math.max(w, h) * b.r;
var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
g.addColorStop(0, b.c1);
g.addColorStop(1, b.c2);
ctx.fillStyle = g;
ctx.beginPath();
ctx.arc(cx, cy, rad, 0, 6.283);
ctx.fill();
}
for (var j = 0; j < motes.length; j++) {
var m = motes[j];
m.y -= m.sp * 0.008 * m.z;
if (m.y < -0.05) {
m.y = 1.05;
m.x = Math.random();
}
var mx = (m.x + Math.sin(t * 1.4 + m.ph) * 0.025 + gyroX * 0.04 * m.z) * w;
var my = (m.y + gyroY * 0.04 * m.z) * h;
var mr = (1.6 + m.z * 2.4);
ctx.fillStyle = m.gold ? 'rgba(253, 224, 71, 0.55)' : 'rgba(103, 232, 249, 0.45)';
ctx.beginPath();
ctx.arc(mx, my, mr, 0, 6.283);
ctx.fill();
}
ctx.globalCompositeOperation = 'source-over';
}
window.requestAnimationFrame(tick);
}
function init() {
var layers = setupFxLayers();
if (!layers) return;
startLiquidCanvas(layers.cv);
var activeCard = null;
var activeBtn = null;
var rafId = 0;
var lastEv = null;
function resetCard(card) {
if (!card) return;
card.classList.remove('twix-3d-tilt');
card.style.removeProperty('--rx');
card.style.removeProperty('--ry');
card.style.removeProperty('--tz');
card.style.removeProperty('--sc');
card.style.removeProperty('--sx');
card.style.removeProperty('--sy');
card.style.removeProperty('--lx');
card.style.removeProperty('--ly');
}
function updateSpecular(el, clientX, clientY) {
if (!el) return null;
var r = el.getBoundingClientRect();
if (!r.width || !r.height) return null;
var px = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
var py = Math.max(0, Math.min(1, (clientY - r.top) / r.height));
el.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
el.style.setProperty('--my', (py * 100).toFixed(1) + '%');
return { px: px, py: py };
}
function applyPointerFrame() {
rafId = 0;
if (!lastEv || document.hidden || isReduced()) return;
var e = lastEv;
if (window.__twixFxPtr && window.innerWidth && window.innerHeight) {
window.__twixFxPtr(e.clientX / window.innerWidth, e.clientY / window.innerHeight);
}
if (layers.spot && e.pointerType !== 'touch') {
layers.spot.style.transform = 'translate3d(' + e.clientX + 'px, ' + e.clientY + 'px, 0)';
}
if (e.pointerType === 'touch') return;
var btn = e.target && e.target.closest ? e.target.closest('button:not(:disabled), a[class*="rounded-"]') : null;
if (btn !== activeBtn) activeBtn = btn;
if (activeBtn) updateSpecular(activeBtn, e.clientX, e.clientY);
var target = e.target && e.target.closest ? e.target.closest('.rounded-3xl, .rounded-2xl') : null;
if (target && !isCardSafe(target)) target = null;
if (activeCard && activeCard !== target) {
resetCard(activeCard);
activeCard = null;
}
if (!target) return;
activeCard = target;
var pos = updateSpecular(target, e.clientX, e.clientY);
if (!pos) return;
var ae = document.activeElement;
var typingInside = ae && target.contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName);
if (typingInside) {
resetCard(target);
return;
}
var hasInputs = !!target.querySelector('input, textarea, select');
var maxTilt = hasInputs ? 1.6 : 4.8;
var dx = pos.px - 0.5;
var dy = 0.5 - pos.py;
target.style.setProperty('--rx', (dy * maxTilt).toFixed(2) + 'deg');
target.style.setProperty('--ry', (dx * maxTilt).toFixed(2) + 'deg');
target.style.setProperty('--sx', (-dx * 16).toFixed(1) + 'px');
target.style.setProperty('--sy', (dy * 12).toFixed(1) + 'px');
target.style.setProperty('--lx', (dx * 6).toFixed(1) + 'px');
target.style.setProperty('--ly', (-dy * 6).toFixed(1) + 'px');
target.style.setProperty('--tz', hasInputs ? '3px' : '11px');
target.style.setProperty('--sc', hasInputs ? '1.003' : '1.01');
target.classList.add('twix-3d-tilt');
}
document.addEventListener('pointermove', function (e) {
lastEv = e;
if (!rafId) rafId = window.requestAnimationFrame(applyPointerFrame);
}, { passive: true });
document.addEventListener('pointerleave', function () {
if (activeCard) {
resetCard(activeCard);
activeCard = null;
}
activeBtn = null;
}, { passive: true });
window.addEventListener('blur', function () {
if (activeCard) {
resetCard(activeCard);
activeCard = null;
}
activeBtn = null;
}, { passive: true });
window.addEventListener('scroll', function () {
if (activeCard) {
resetCard(activeCard);
activeCard = null;
}
}, { passive: true });
document.addEventListener('pointerdown', function (e) {
if (isReduced() || document.hidden) return;
if (window.__twixFxPtr && window.innerWidth && window.innerHeight && typeof e.clientX === 'number') {
window.__twixFxPtr(e.clientX / window.innerWidth, e.clientY / window.innerHeight);
}
if (layers.spot && e.pointerType === 'touch' && typeof e.clientX === 'number') {
layers.spot.style.transform = 'translate3d(' + e.clientX + 'px, ' + e.clientY + 'px, 0)';
}
var btn = e.target && e.target.closest ? e.target.closest('button:not(:disabled), a') : null;
if (btn && typeof e.clientX === 'number') {
updateSpecular(btn, e.clientX, e.clientY);
if (layers.ov) {
var rp = document.createElement('span');
rp.className = 'twix-fx-ripple';
rp.style.left = e.clientX + 'px';
rp.style.top = e.clientY + 'px';
layers.ov.appendChild(rp);
setTimeout(function () {
if (rp.parentNode) rp.parentNode.removeChild(rp);
}, 570);
}
}
var card = e.target && e.target.closest ? e.target.closest('.rounded-3xl, .rounded-2xl') : null;
if (card && isCardSafe(card)) updateSpecular(card, e.clientX, e.clientY);
}, { passive: true });
if ('IntersectionObserver' in window) {
var io = new IntersectionObserver(function (entries) {
if (isReduced()) return;
for (var i = 0; i < entries.length; i++) {
var ent = entries[i];
if (ent.isIntersecting) {
var el = ent.target;
io.unobserve(el);
if (!el.dataset.twixPop) {
el.dataset.twixPop = '1';
el.classList.add('twix-card-pop');
}
}
}
}, { threshold: 0.08 });
function scanCards() {
if (isReduced()) return;
var nodes = document.querySelectorAll('main .rounded-3xl, main .rounded-2xl');
for (var i = 0; i < nodes.length; i++) {
var el = nodes[i];
if (!el.dataset.twixObs && isCardSafe(el)) {
el.dataset.twixObs = '1';
io.observe(el);
}
}
}
scanCards();
var moTimer = 0;
var mo = new MutationObserver(function () {
if (moTimer) return;
moTimer = setTimeout(function () {
moTimer = 0;
scanCards();
}, 180);
});
var rootEl = document.getElementById('root') || document.body;
mo.observe(rootEl, { childList: true, subtree: true });
}
}
if (document.body) init();
else document.addEventListener('DOMContentLoaded', init);
})();
