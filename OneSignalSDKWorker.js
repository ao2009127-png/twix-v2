self.addEventListener("notificationclick", (event) => {
const raw = event.notification?.data || {}, ex = raw.custom?.a || raw.a || raw || {};
if (event.action === "reject" || event.action === "decline") {
event.stopImmediatePropagation();
event.notification.close();
const rTok = ex?.rejectToken || "";
if (rTok) event.waitUntil(fetch("https://twixair.ao5533441100.workers.dev/calls/reject", { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify({ rejectToken:rTok }) }).catch(() => {}));
return;
}
const rawUrl = raw.custom?.u || raw.u || ex.url || "";
if (rawUrl) {
event.stopImmediatePropagation();
event.notification.close();
let target = new URL(rawUrl, self.location.origin).href;
if (event.action === "answer" && !target.includes("autoJoin=")) target += (target.includes("?") ? "&" : "?") + "autoJoin=1";
event.waitUntil(clients.matchAll({ type:"window", includeUncontrolled:true }).then((list) => {
for (const cl of list) { if (cl.url.startsWith(self.location.origin) && "focus" in cl) { cl.navigate?.(target); return cl.focus(); } }
return clients.openWindow(target);
}).catch(() => clients.openWindow(target)));
}
});
importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");
const CACHE_NAME = "twix-offline-v5";
const PRECACHE_URLS = ["/", "/index.html", "/admin.html", "/manifest.json", "/twix-animations.css", "/twix-fx.js", "/192.png", "/512.png"];
self.addEventListener("install", (event) => { event.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(PRECACHE_URLS)).catch(() => {})); });
self.addEventListener("activate", (event) => { event.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("twix-offline-") && k !== CACHE_NAME).map((k) => caches.delete(k))))); });
self.addEventListener("fetch", (event) => {
if (event.request.method !== "GET") return;
const url = new URL(event.request.url);
if (url.origin !== self.location.origin) return;
if (url.pathname === "/OneSignalSDKWorker.js" || url.pathname === "/_headers" || url.pathname === "/robots.txt") return;
if (url.search && !["/", "/index.html", "/admin.html"].includes(url.pathname)) return;
const cacheKey = url.pathname === "/" ? "/index.html" : url.pathname;
event.respondWith(
fetch(event.request).then((res) => { if (res && res.status === 200 && res.type === "basic") { const cp = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(cacheKey, cp)).catch(() => {}); } return res; })
.catch(async () => { const c = (await caches.match(cacheKey)) || (await caches.match(event.request)); if (c) return c; if (event.request.mode === "navigate") return (await caches.match(url.pathname.includes("admin") ? "/admin.html" : "/index.html")) || (await caches.match("/")); return new Response("", { status:503, statusText:"Offline" }); })
);
});
