// 离线可用 + 背景推播。改版时更新 V
const V = 'pb-1.3.0', FILES = ['./', 'index.html', 'icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return; // 云端与汇率请求不经过缓存
  // 先取网络（拿到最新版），4 秒内没回应或离线就用缓存
  e.respondWith((async () => { const c = await caches.open(V), hit = await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' ? await c.match('index.html') : null); try { const r = await (hit ? Promise.race([fetch(e.request), new Promise((_, no) => setTimeout(no, 4000))]) : fetch(e.request)); if (r.ok) c.put(e.request, r.clone()); return r; } catch (x) { if (hit) return hit; throw x; } })());
});
self.addEventListener('push', e => { let d = {}; try { d = e.data.json(); } catch {} e.waitUntil(self.registration.showNotification(d.title || '收款提醒', { body: d.body || '', tag: d.tag, icon: 'icon.png', badge: 'icon.png', data: { go: d.orderId ? '#order-' + d.orderId : '#notifs' } })); });
self.addEventListener('notificationclick', e => { e.notification.close(); const go = e.notification.data.go; e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => { const c = cs[0]; if (c) { c.postMessage({ go }); return c.focus(); } return self.clients.openWindow('./' + go); })); });
