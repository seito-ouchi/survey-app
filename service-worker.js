// ========================================
// アンケートPWA キャッシュ管理
// ========================================

// 更新時にバージョンを変更
const CACHE_NAME = "survey-app-v5";

// オフラインで必要なファイル
const FILES_TO_CACHE = [
  "./",
  "./index.html",
  "./manifest.json"
];

// ========================================
// インストール
// ========================================
self.addEventListener("install", event => {

  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(FILES_TO_CACHE);
    }).then(() => {
      return self.skipWaiting();
    })
  );

});

// ========================================
// 有効化
// ========================================
self.addEventListener("activate", event => {

  event.waitUntil(
    caches.keys().then(keys => {

      return Promise.all(
        keys
          .filter(key =>
            key.startsWith("survey-app-") &&
            key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      );

    }).then(() => {
      return self.clients.claim();
    })
  );

});

// ========================================
// 通信処理
// ========================================
self.addEventListener("fetch", event => {

  const request = event.request;

  // GET以外の通信には干渉しない
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // 外部サイトへの通信には干渉しない
  if (url.origin !== self.location.origin) return;

  // HTMLはオンライン優先
  if (request.mode === "navigate") {

    event.respondWith(
      fetch(request).then(response => {

        if (response.ok) {

          const copy = response.clone();

          event.waitUntil(
            caches.open(CACHE_NAME).then(cache => {
              return cache.put(
                "./index.html",
                copy
              );
            })
          );

        }

        return response;

      }).catch(async () => {

        const cache = await caches.open(CACHE_NAME);

        const cached = await cache.match(
          "./index.html"
        );

        return cached || Response.error();

      })
    );

    return;
  }

  // その他のファイルはキャッシュ優先
  event.respondWith(
    caches.match(request).then(cached => {

      return cached || fetch(request);

    })
  );

});
