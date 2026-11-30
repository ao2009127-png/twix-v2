(function () {
if (window.__twixFxLoaded) return;
window.__twixFxLoaded = true;
function isReduced() {
if (document.documentElement.classList.contains('twix-reduce-motion')) return true;
if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
return false;
}
function isChromiumDesktopOrAndroid() {
var ua = navigator.userAgent || '';
if (/iPhone|iPad|iPod|CriOS|FxiOS|Firefox/i.test(ua)) return false;
if (!window.chrome && !/Chrome|Chromium|Edg|OPR|SamsungBrowser/i.test(ua)) return false;
return !!(window.CSS && CSS.supports && CSS.supports('backdrop-filter', 'blur(2px)'));
}
function buildLiquidLensFilter() {
if (!isChromiumDesktopOrAndroid() || document.getElementById('twix-svg-defs')) return;
var size = 128;
var c = document.createElement('canvas');
c.width = size;
c.height = size;
var ctx = c.getContext('2d');
if (!ctx) return;
var img = ctx.createImageData(size, size);
var data = img.data;
var rad = 0.2;
var rim = 0.095;
for (var y = 0; y < size; y++) {
var ny = y / (size - 1);
for (var x = 0; x < size; x++) {
var nx = x / (size - 1);
var ax = Math.abs(nx - 0.5) - (0.5 - rad);
var ay = Math.abs(ny - 0.5) - (0.5 - rad);
var d = 0;
var vx = 0;
var vy = 0;
if (ax > 0 && ay > 0) {
var len = Math.hypot(ax, ay) || 0.0001;
d = Math.max(0, rad - len);
vx = (nx >= 0.5 ? ax : -ax) / len;
vy = (ny >= 0.5 ? ay : -ay) / len;
} else {
var dx = 0.5 - Math.abs(nx - 0.5);
var dy = 0.5 - Math.abs(ny - 0.5);
d = Math.min(dx, dy);
if (dx < dy) vx = nx >= 0.5 ? 1 : -1;
else vy = ny >= 0.5 ? 1 : -1;
}
var idx = (y * size + x) * 4;
if (d >= rim) {
data[idx] = 128;
data[idx + 1] = 128;
data[idx + 2] = 128;
data[idx + 3] = 255;
} else {
var mag = Math.pow(1 - d / rim, 2.2);
data[idx] = Math.max(0, Math.min(255, Math.round(128 - vx * mag * 127)));
data[idx + 1] = Math.max(0, Math.min(255, Math.round(128 - vy * mag * 127)));
data[idx + 2] = 128;
data[idx + 3] = 255;
}
}
}
ctx.putImageData(img, 0, 0);
var pngUrl = c.toDataURL('image/png');
var probe = new Image();
probe.onload = function () {
var done = function () {
if (document.getElementById('twix-svg-defs')) return;
var ns = 'http://www.w3.org/2000/svg';
var svg = document.createElementNS(ns, 'svg');
svg.id = 'twix-svg-defs';
svg.setAttribute('width', '0');
svg.setAttribute('height', '0');
svg.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none;';
svg.innerHTML = '<defs><filter id="twix-lens" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB"><feImage href="' + pngUrl + '" x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="map"/><feDisplacementMap in="SourceGraphic" in2="map" scale="22" xChannelSelector="R" yChannelSelector="G" result="dR"/><feColorMatrix in="dR" type="matrix" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="rCh"/><feDisplacementMap in="SourceGraphic" in2="map" scale="17" xChannelSelector="R" yChannelSelector="G" result="dG"/><feColorMatrix in="dG" type="matrix" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="gCh"/><feDisplacementMap in="SourceGraphic" in2="map" scale="12" xChannelSelector="R" yChannelSelector="G" result="dB"/><feColorMatrix in="dB" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="bCh"/><feBlend in="rCh" in2="gCh" mode="screen" result="rg"/><feBlend in="rg" in2="bCh" mode="screen"/></filter></defs>';
document.body.appendChild(svg);
document.documentElement.classList.add('twix-lens-ready');
};
if (probe.decode) probe.decode().then(done).catch(done);
else done();
};
probe.src = pngUrl;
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
function setupOverlay() {
if (!document.body) return null;
var ov = document.getElementById('twix-fx-overlay');
if (!ov) {
ov = document.createElement('div');
ov.id = 'twix-fx-overlay';
ov.setAttribute('aria-hidden', 'true');
document.body.appendChild(ov);
}
return ov;
}
function init() {
buildLiquidLensFilter();
var ov = setupOverlay();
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
var maxTilt = hasInputs ? 1.4 : 4.2;
var dx = pos.px - 0.5;
var dy = 0.5 - pos.py;
target.style.setProperty('--rx', (dy * maxTilt).toFixed(2) + 'deg');
target.style.setProperty('--ry', (dx * maxTilt).toFixed(2) + 'deg');
target.style.setProperty('--sx', (-dx * 14).toFixed(1) + 'px');
target.style.setProperty('--sy', (dy * 10).toFixed(1) + 'px');
target.style.setProperty('--lx', (dx * 5).toFixed(1) + 'px');
target.style.setProperty('--ly', (-dy * 5).toFixed(1) + 'px');
target.style.setProperty('--tz', hasInputs ? '3px' : '9px');
target.style.setProperty('--sc', hasInputs ? '1.002' : '1.008');
target.classList.add('twix-3d-tilt');
}
document.addEventListener('pointermove', function (e) {
if (e.pointerType === 'touch') return;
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
var btn = e.target && e.target.closest ? e.target.closest('button:not(:disabled), a') : null;
if (btn && typeof e.clientX === 'number') {
updateSpecular(btn, e.clientX, e.clientY);
if (ov) {
var rp = document.createElement('span');
rp.className = 'twix-fx-ripple';
rp.style.left = e.clientX + 'px';
rp.style.top = e.clientY + 'px';
ov.appendChild(rp);
setTimeout(function () {
if (rp.parentNode) rp.parentNode.removeChild(rp);
}, 480);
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
