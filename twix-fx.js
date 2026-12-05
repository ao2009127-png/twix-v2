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
function setupLayers() {
if (!document.body) return null;
var oldCv = document.getElementById('twix-fx-caustics');
if (oldCv && oldCv.parentNode) oldCv.parentNode.removeChild(oldCv);
var bd = document.getElementById('twix-fx-backdrop');
if (!bd) {
bd = document.createElement('div');
bd.id = 'twix-fx-backdrop';
bd.setAttribute('aria-hidden', 'true');
for (var i = 1; i <= 4; i++) {
var orb = document.createElement('div');
orb.className = 'twix-fx-orb twix-fx-orb-' + i;
bd.appendChild(orb);
}
document.body.insertBefore(bd, document.body.firstChild);
}
var ov = document.getElementById('twix-fx-overlay');
if (!ov) {
ov = document.createElement('div');
ov.id = 'twix-fx-overlay';
ov.setAttribute('aria-hidden', 'true');
document.body.appendChild(ov);
}
return { bd: bd, ov: ov };
}
function init() {
var layers = setupLayers();
if (!layers) return;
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
card.style.removeProperty('--mx');
card.style.removeProperty('--my');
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
if (btn !== activeBtn) {
if (activeBtn) {
activeBtn.style.removeProperty('--mx');
activeBtn.style.removeProperty('--my');
}
activeBtn = btn;
}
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
target.style.setProperty('--sx', (-dx * 12).toFixed(1) + 'px');
target.style.setProperty('--sy', (dy * 10).toFixed(1) + 'px');
target.style.setProperty('--lx', (dx * 5).toFixed(1) + 'px');
target.style.setProperty('--ly', (-dy * 5).toFixed(1) + 'px');
target.style.setProperty('--tz', hasInputs ? '3px' : '9px');
target.style.setProperty('--sc', hasInputs ? '1.002' : '1.007');
target.classList.add('twix-3d-tilt');
}
document.addEventListener('pointermove', function (e) {
if (e.pointerType === 'touch') return;
lastEv = e;
if (!rafId) rafId = window.requestAnimationFrame(applyFrame);
}, { passive: true });
document.addEventListener('pointerleave', function () {
if (activeCard) {
resetCard(activeCard);
activeCard = null;
}
if (activeBtn) {
activeBtn.style.removeProperty('--mx');
activeBtn.style.removeProperty('--my');
activeBtn = null;
}
}, { passive: true });
window.addEventListener('blur', function () {
if (activeCard) {
resetCard(activeCard);
activeCard = null;
}
if (activeBtn) {
activeBtn.style.removeProperty('--mx');
activeBtn.style.removeProperty('--my');
activeBtn = null;
}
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
if (btn && layers.ov && typeof e.clientX === 'number') {
var rp = document.createElement('span');
rp.className = 'twix-fx-ripple';
rp.style.left = e.clientX + 'px';
rp.style.top = e.clientY + 'px';
layers.ov.appendChild(rp);
setTimeout(function () {
if (rp.parentNode) rp.parentNode.removeChild(rp);
}, 470);
}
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
