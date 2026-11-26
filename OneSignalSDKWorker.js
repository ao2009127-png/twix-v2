self.addEventListener("notificationclick", (event) => {
if (event.action === "reject") {
event.stopImmediatePropagation();
event.notification.close();
const raw = event.notification?.data || {};
const ex = raw.custom?.a || raw.a || raw;
const rTok = ex?.rejectToken || "";
if (rTok) {
event.waitUntil(fetch("https://twixair.ao5533441100.workers.dev/calls/reject", {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ rejectToken: rTok })
}).catch((e) => {}));
}
return;
}
});
importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");
const CACHE_NAME = "twix-offline-v3";
const PRECACHE_URLS = ["/", "/index.html", "/admin.html", "/manifest.json", "/twix-animations.css", "/twix-fx.js"];
self.addEventListener("install", (event) => {
event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).catch((e) => {}));
});
self.addEventListener("activate", (event) => {
event.waitUntil(
caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("twix-offline-") && k !== CACHE_NAME).map((k) => caches.delete(k))))
);
});
self.addEventListener("fetch", (event) => {
if (event.request.method !== "GET") return;
const url = new URL(event.request.url);
if (url.origin !== self.location.origin) return;
if (url.pathname === "/OneSignalSDKWorker.js" || url.pathname === "/_headers" || url.pathname === "/robots.txt") return;
const cacheKey = url.pathname === "/" ? "/index.html" : url.pathname;
event.respondWith(
fetch(event.request)
.then((res) => {
if (res && res.status === 200 && res.type === "basic") {
const copy = res.clone();
caches.open(CACHE_NAME).then((cache) => cache.put(cacheKey, copy)).catch((e) => {});
}
return res;
})
.catch(async () => {
const cached = (await caches.match(cacheKey)) || (await caches.match(event.request));
if (cached) return cached;
if (event.request.mode === "navigate") {
return (await caches.match(url.pathname.includes("admin") ? "/admin.html" : "/index.html")) || (await caches.match("/"));
}
return new Response("", { status: 503, statusText: "Offline" });
})
);
});
