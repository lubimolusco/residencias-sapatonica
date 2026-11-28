// Service worker: recebe as notificações dos gatos e abre o app ao tocar.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {}); // deixa o app instalável; a rede segue normal

self.addEventListener('push', event => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch (e) {}
  const n = payload.notification || {};
  const d = payload.data || {};
  const title = n.title || d.title || 'Tarefas da casa';
  const options = {
    body: n.body || d.body || '',
    icon: n.icon || d.icon || './icons/icon-192.png',
    badge: './icons/badge-96.png',
    tag: d.tag || n.tag || undefined,
    data: { link: (payload.fcmOptions && payload.fcmOptions.link) || d.link || './' }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const link = (event.notification.data && event.notification.data.link) || './';
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) { if ('focus' in c) { c.navigate(link).catch(() => {}); return c.focus(); } }
    return self.clients.openWindow(link);
  })());
});
