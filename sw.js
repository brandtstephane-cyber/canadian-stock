/* Service worker de Canadian Market.
   Deux roles :
   1. recevoir les notifications push ;
   2. garder une copie de l'application pour qu'elle s'ouvre sans reseau.

   La copie n'est JAMAIS servie en priorite : on demande toujours la version
   en ligne d'abord, et on ne se rabat sur la copie que si le reseau ne repond
   pas. Une nouvelle version mise en ligne est donc prise tout de suite. */

const CACHE = 'cam-coquille-v1';
const PAGE  = '/canadian-stock/';

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.add(PAGE); }).catch(function () {}));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (noms) {
      return Promise.all(noms.map(function (n) { return n === CACHE ? null : caches.delete(n); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  /* On ne s'occupe que de l'ouverture de la page elle-meme.
     Les appels a la base de donnees et aux images passent sans etre touches. */
  if (e.request.mode !== 'navigate') return;
  e.respondWith(
    fetch(e.request).then(function (rep) {
      const copie = rep.clone();
      caches.open(CACHE).then(function (c) { c.put(PAGE, copie); }).catch(function () {});
      return rep;
    }).catch(function () {
      return caches.match(PAGE).then(function (r) { return r || Response.error(); });
    })
  );
});

self.addEventListener('push', function (e) {
  const data = e.data ? e.data.json() : {};
  self.registration.showNotification(data.title || 'Canadian Market', {
    body: data.body || '',
    icon: '/canadian-stock/icon.png',
    badge: '/canadian-stock/icon.png',
    tag: data.tag || 'default',
    renotify: true,
    data: data
  });
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(clients.openWindow('/canadian-stock/'));
});
