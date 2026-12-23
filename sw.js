const CACHE = 'red-shell-v07';

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll([
        './',
        './index.html',
        './manifest.json',
        './red-notification.svg',
        './communications.js'
      ]))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key !== CACHE).map(key => caches.delete(key))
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
          caches.open(CACHE).then(cache => cache.put('./index.html', copy));
          return response;
        })
        .catch(() => caches.match('./index.html'))
    );
  }
});

// RED COMMUNICATIONS — status, message and action notification profiles.
const RED_NOTIFICATION_PROFILES = {
  status: {
    label: 'STATUS',
    tag: 'red-status',
    renotify: false,
    actions: []
  },
  message: {
    label: 'MESSAGE',
    tag: 'red-message',
    renotify: true,
    actions: [{ action: 'reply', title: 'REPLY' }]
  },
  action: {
    label: 'ACTION REQUIRED',
    tag: 'red-action',
    renotify: true,
    actions: [
      { action: 'done', title: '✓ DONE' },
      { action: 'snooze', title: 'SNOOZE 10M' }
    ]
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
    renotify: typeof data.renotify === 'boolean' ? data.renotify : profile.renotify,
    data: {
      url: typeof data.url === 'string' ? data.url : './',
      type,
      reminderId: typeof data.reminderId === 'string' ? data.reminderId : null
    }
  };

  // Some platforms, notably iOS web apps, do not expose notification action
  // buttons. The notification click fallback opens RED's matching action UI.
  if (profile.actions.length) options.actions = profile.actions;
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const data = event.notification.data || {};
  const type = data.type || 'status';
  const requestedUrl = data.url || './';
  let target;

  try {
    const parsed = new URL(requestedUrl, self.location.origin);
    target = parsed.origin === self.location.origin
      ? parsed
      : new URL('./', self.location.origin);
  } catch (error) {
    target = new URL('./', self.location.origin);
  }

  if (event.action === 'done' && data.reminderId) {
    target.searchParams.set('redAction', 'done');
    target.searchParams.set('reminderId', data.reminderId);
  } else if (event.action === 'snooze' && data.reminderId) {
    target.searchParams.set('redAction', 'snooze');
    target.searchParams.set('reminderId', data.reminderId);
    target.searchParams.set('minutes', '10');
  } else if (type === 'message' || event.action === 'reply') {
    target.searchParams.set('redOpen', 'message');
  } else if (type === 'action') {
    target.searchParams.set('redOpen', 'action');
    if (data.reminderId) target.searchParams.set('reminderId', data.reminderId);
  }

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    });
    for (const client of windows) {
      if ('focus' in client) {
        await client.navigate(target.href);
        return client.focus();
      }
    }
    return self.clients.openWindow(target.href);
  })());
});
