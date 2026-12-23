const CACHE = 'red-shell-v06';

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll([
        './',
        './index.html',
        './manifest.json',
        './red-notification.svg'
      ]))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key !== CACHE)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          const copy = response.clone();
          caches.open(CACHE).then(cache =>
            cache.put('./index.html', copy)
          );
          return response;
        })
        .catch(() => caches.match('./index.html'))
    );
  }
});

// RED COMMUNICATIONS — one visual identity, three notification intents.
const RED_NOTIFICATION_PROFILES = {
  status: {
    label: 'STATUS',
    tag: 'red-status',
    renotify: false
  },
  message: {
    label: 'MESSAGE',
    tag: 'red-message',
    renotify: true
  },
  action: {
    label: 'ACTION REQUIRED',
    tag: 'red-action',
    renotify: true
  }
};

self.addEventListener('push', event => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (error) {
    data = { body: event.data ? event.data.text() : '' };
  }

  const requestedType = typeof data.type === 'string' ? data.type.toLowerCase() : 'status';
  const type = Object.prototype.hasOwnProperty.call(RED_NOTIFICATION_PROFILES, requestedType)
    ? requestedType
    : 'status';
  const profile = RED_NOTIFICATION_PROFILES[type];

  const suppliedTitle = typeof data.title === 'string' ? data.title.trim() : '';
  const title = suppliedTitle && suppliedTitle !== 'RED'
    ? suppliedTitle
    : 'RED // ' + profile.label;

  const options = {
    body: typeof data.body === 'string' ? data.body : 'You have an update.',
    icon: './red-notification.svg',
    badge: './red-notification.svg',
    tag: typeof data.tag === 'string' ? data.tag : profile.tag,
    renotify: profile.renotify,
    data: {
      url: typeof data.url === 'string' ? data.url : './',
      type,
      reminderId: typeof data.reminderId === 'string' ? data.reminderId : null
    }
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();

  const requestedUrl = event.notification.data && event.notification.data.url
    ? event.notification.data.url
    : './';

  let target;
  try {
    const parsed = new URL(requestedUrl, self.location.origin);
    target = parsed.origin === self.location.origin
      ? parsed.href
      : new URL('./', self.location.origin).href;
  } catch (error) {
    target = new URL('./', self.location.origin).href;
  }

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    });
    for (const client of windows) {
      if ('focus' in client) {
        await client.navigate(target);
        return client.focus();
      }
    }
    return self.clients.openWindow(target);
  })());
});
