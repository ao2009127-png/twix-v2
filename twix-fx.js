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
if (r.width < 75 || r.height < 45 || r.height > window.innerHeight * 0.9) return false;
return cl.contains('bg-neutral-900') || cl.contains('bg-neutral-950') || cl.contains('border') || cl.contains('bg-gradient-to-r') || cl.contains('bg-gradient-to-b') || cl.contains('bg-gradient-to-br');
}
function setupLayers() {
if (!document.body) return null;
var cv = document.getElementById('twix-fx-caustics');
if (!cv) {
cv = document.createElement('canvas');
cv.id = 'twix-fx-caustics';
cv.setAttribute('aria-hidden', 'true');
document.body.insertBefore(cv, document.body.firstChild);
}
var ov = document.getElementById('twix-fx-overlay');
if (!ov) {
ov = document.createElement('div');
ov.id = 'twix-fx-overlay';
ov.setAttribute('aria-hidden', 'true');
document.body.appendChild(ov);
}
return { cv: cv, ov: ov };
}
function startCaustics(cv) {
if (!cv || !cv.getContext) return;
var ctx = cv.getContext('2d', { alpha: true });
if (!ctx) return;
var w = 0;
var h = 0;
var t = 0;
var lastDraw = 0;
function resize() {
var sc = window.innerWidth < 768 ? 0.35 : 0.5;
w = Math.max(160, Math.floor(window.innerWidth * sc));
h = Math.max(160, Math.floor(window.innerHeight * sc));
cv.width = w;
cv.height = h;
}
resize();
window.addEventListener('resize', resize, { passive: true });
function render(now) {
window.requestAnimationFrame(render);
if (document.hidden || isReduced()) return;
if (now - lastDraw < 33) return;
lastDraw = now;
if (document.querySelector('[data-twix-call-active]')) return;
t += 0.018;
ctx.clearRect(0, 0, w, h);
ctx.globalCompositeOperation = 'screen';
var count = window.innerWidth < 768 ? 6 : 11;
var cx = w * 0.5;
var cy = h * 0.88;
for (var i = 0; i < count; i++) {
var angle = (i / count) * Math.PI - (Math.PI * 0.5);
var wave = Math.sin(t * 1.5 + i * 0.8) * 0.12;
var rX = w * (0.35 + (i % 3) * 0.08);
var rY = h * (0.16 + (i % 2) * 0.06);
ctx.save();
ctx.translate(cx, cy);
ctx.rotate(angle + wave);
ctx.beginPath();
ctx.ellipse(0, 0, rX, rY, 0, 0, Math.PI * 2);
if (i % 3 === 0) {
ctx.strokeStyle = 'rgba(34, 211, 238, 0.12)';
ctx.lineWidth = 1.4;
} else if (i % 3 === 1) {
ctx.strokeStyle = 'rgba(251, 191, 36, 0.12)';
ctx.lineWidth = 1.2;
} else {
ctx.strokeStyle = 'rgba(233, 213, 255, 0.1)';
ctx.lineWidth = 1.0;
}
ctx.stroke();
ctx.restore();
}
ctx.globalCompositeOperation = 'source-over';
}
window.requestAnimationFrame(render);
}
function init() {
var layers = setupLayers();
if (!layers) return;
startCaustics(layers.cv);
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
function applyFrame() {
rafId = 0;
if (!lastEv || document.hidden || isReduced()) return;
var e = lastEv;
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
var maxTilt = hasInputs ? 1.4 : 3.8;
var dx = pos.px - 0.5;
var dy = 0.5 - pos.py;
target.style.setProperty('--rx', (dy * maxTilt).toFixed(2) + 'deg');
target.style.setProperty('--ry', (dx * maxTilt).toFixed(2) + 'deg');
target.style.setProperty('--sx', (-dx * 14).toFixed(1) + 'px');
target.style.setProperty('--sy', (dy * 10).toFixed(1) + 'px');
target.style.setProperty('--lx', (dx * 5).toFixed(1) + 'px');
target.style.setProperty('--ly', (-dy * 5).toFixed(1) + 'px');
target.style.setProperty('--tz', hasInputs ? '3px' : '10px');
target.style.setProperty('--sc', hasInputs ? '1.002' : '1.007');
target.classList.add('twix-3d-tilt');
}
document.addEventListener('pointermove', function (e) {
lastEv = e;
if (!rafId) rafId = window.requestAnimationFrame(applyFrame);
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
}, 520);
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
}, 220);
});
var rootEl = document.getElementById('root') || document.body;
mo.observe(rootEl, { childList: true, subtree: true });
}
}
if (document.body) init();
else document.addEventListener('DOMContentLoaded', init);
})();
