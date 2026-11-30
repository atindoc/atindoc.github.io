/*
 * 静态资源缓存（Service Worker）
 * - 只处理同源静态资源（CSS/JS/字体/图片/JSON），不处理 HTML 文档
 * - 带指纹的资源（stylesheet.<hash>.css 等）内容不会变：命中缓存直接返回
 * - 不带指纹的资源（bg.jpg、字体等）：先返回缓存，后台静默刷新
 * - HTML 始终走网络，避免部署后看到旧页面
 */
"use strict";

var CACHE = "tj-blog-static-v1";
var MAX_ENTRIES = 160;
var CACHEABLE = /\.(?:css|js|mjs|woff2?|ttf|otf|eot|png|jpe?g|gif|webp|avif|svg|ico|json|mp3|mp4|webm)$/i;
var HASHED = /\.[0-9a-f]{16,}\.[a-z0-9]+$/i;

self.addEventListener("install", function () {
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          if (key !== CACHE && key.indexOf("tj-blog-") === 0) return caches.delete(key);
          return null;
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function trim(cache) {
  return cache.keys().then(function (keys) {
    var extra = keys.length - MAX_ENTRIES;
    if (extra <= 0) return null;
    return Promise.all(
      keys.slice(0, extra).map(function (key) {
        return cache.delete(key);
      })
    );
  });
}

/* 网络取回后写入缓存，响应立即返回，写入不阻塞 */
function network(request, cache) {
  return fetch(request).then(function (res) {
    if (res && res.ok && res.type !== "opaque") {
      cache.put(request, res.clone()).then(function () {
        return trim(cache);
      }).catch(function () {});
    }
    return res;
  });
}

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;

  var url;
  try {
    url = new URL(request.url);
  } catch (err) {
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate" || request.destination === "document") return;
  if (request.headers.has("range")) return;
  if (!CACHEABLE.test(url.pathname)) return;

  /* 搜索索引 /index.json 会随文章更新，且文件名不带指纹：
   * 缓存优先会让刚发布的文章搜不到，所以这里单独走网络优先，离线才回退缓存。 */
  if (/\/index\.json$/.test(url.pathname)) {
    event.respondWith(
      caches.open(CACHE).then(function (cache) {
        return fetch(request).then(function (res) {
          if (res && res.ok) {
            cache.put(request, res.clone()).catch(function () {});
          }
          return res;
        }).catch(function () {
          return cache.match(request).then(function (cached) {
            return cached || Response.error();
          });
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.open(CACHE).then(function (cache) {
      return cache.match(request).then(function (cached) {
        if (!cached) return network(request, cache);
        /* 指纹资源永不变；其余后台刷新，下次访问即为新版 */
        if (!HASHED.test(url.pathname)) {
          network(request, cache).catch(function () {});
        }
        return cached;
      });
    })
  );
});
