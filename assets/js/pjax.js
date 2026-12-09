/*
 * 同文档导航（Pjax）
 * - 只替换 <main>，不重建文档，因此不会出现浏览器切页时的空白画布
 * - 换页直接替换 DOM（0ms 硬切），不做过渡动画：旧页面一直显示到新内容就绪
 * - 背景在 <main> 之外，换页时不重绘
 * - 内容脚本通过 window.__pjaxHooks 注册重初始化函数
 */
(function () {
  "use strict";

  var CONTAINER = "main.main";
  var CACHE_LIMIT = 12;
  var CACHE_TTL = 5 * 60 * 1000;
  var PREFETCH_LIMIT = 8;
  var SKIP_PATHS = [];
  var NON_HTML = /\.(xml|json|txt|pdf|zip|gz|tar|png|jpe?g|gif|svg|webp|ico|mp4|webm|mp3|css|js|woff2?)$/i;

  var cache = new Map();
  var positions = new Map();
  var prefetched = Object.create(null);
  var prefetchBudget = PREFETCH_LIMIT;
  var busy = false;
  var hasNavigated = false;
  var currentKey = "";

  /* 选中文字后的 click 不触发链接：拖选或双击选词都会留下选区 */
  document.addEventListener(
    "click",
    function (event) {
      var sel = window.getSelection && window.getSelection();
      if (!sel || sel.isCollapsed || !sel.toString().trim()) return;
      var node = sel.anchorNode;
      if (node && node.nodeType === 3) node = node.parentNode;
      var nav = event.target && event.target.closest ? event.target.closest("a[href], [data-card-href]") : null;
      if (!nav || !node) return;
      if (node === nav || nav.contains(node)) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    true
  );

  var reduceMotion = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  /* SPA 式导航必须自己记录/恢复滚动位置 */
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  /* 全站 html 开了 scroll-behavior:smooth，这里必须瞬时定位，否则换页会滑一段 */
  function instantScroll(top) {
    var root = document.documentElement;
    var prev = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    try {
      window.scrollTo({ top: top, left: 0, behavior: "instant" });
    } catch (err) {
      window.scrollTo(0, top);
    }
    root.style.scrollBehavior = prev;
  }

  /* 但整页刷新 / 从站外返回时，浏览器不再帮忙恢复，需要自己补 */
  var navType = (function () {
    try {
      var entry = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
      return entry ? entry.type : "navigate";
    } catch (err) {
      return "navigate";
    }
  })();

  function scrollKey(url) {
    return "pjax-scroll:" + url.origin + url.pathname + url.search;
  }

  function rememberScroll() {
    try {
      sessionStorage.setItem(scrollKey(new URL(location.href)), String(Math.round(window.scrollY)));
    } catch (err) {}
  }

  if (navType === "back_forward" || navType === "reload") {
    (function () {
      var saved = null;
      try {
        saved = sessionStorage.getItem(scrollKey(new URL(location.href)));
      } catch (err) {}
      if (saved === null) return;
      var y = parseInt(saved, 10);
      if (!isFinite(y) || y <= 0) return;
      var restore = function () {
        instantScroll(y);
      };
      if (document.readyState === "complete") restore();
      else window.addEventListener("load", restore, { once: true });
    })();
  }

  window.addEventListener("pagehide", rememberScroll);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") {
      rememberScroll();
    } else {
      // 回到标签页时丢弃内存缓存，下次导航重新走条件请求，
      // 避免在发布后仍看到 5 分钟窗口内的旧页面。
      cache.clear();
      prefetched = Object.create(null);
    }
  });

  function hooks() {
    if (!window.__pjaxHooks) window.__pjaxHooks = [];
    return window.__pjaxHooks;
  }

  function keyOf(url) {
    return url.origin + url.pathname + url.search;
  }

  function isSkipped(url) {
    for (var i = 0; i < SKIP_PATHS.length; i++) {
      if (url.pathname.indexOf(SKIP_PATHS[i]) === 0) return true;
    }
    return false;
  }

  /* 站内链接解析：只做「能不能走同文档导航」的通用判断，不排除当前页 */
  function resolve(anchor, event) {
    if (!anchor || !anchor.getAttribute) return null;
    if (anchor.target && anchor.target !== "_self") return null;
    if (anchor.hasAttribute("download")) return null;
    if (anchor.closest && anchor.closest('[data-pjax="off"]')) return null;
    if (event) {
      if (event.defaultPrevented) return null;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
      if (typeof event.button === "number" && event.button !== 0) return null;
    }
    var raw = anchor.getAttribute("href");
    if (!raw || raw.charAt(0) === "#") return null;
    var url;
    try {
      url = new URL(raw, location.href);
    } catch (err) {
      return null;
    }
    if (!/^https?:$/.test(url.protocol)) return null;
    if (url.origin !== location.origin) return null;
    if (isSkipped(url)) return null;
    if (NON_HTML.test(url.pathname)) return null;
    if (anchor.getAttribute("rel") === "external") return null;
    return url;
  }

  /* /foo/ 与 /foo/index.html 视为同一页 */
  function pathKey(url) {
    return url.pathname.replace(/\/index\.html?$/i, "/").replace(/\/+$/, "") || "/";
  }

  function samePage(url, base) {
    var here = base ? base : new URL(location.href);
    return url.origin === here.origin && pathKey(url) === pathKey(here) && url.search === here.search;
  }

  function eligible(anchor, event) {
    var url = resolve(anchor, event);
    if (!url) return null;
    if (samePage(url)) return null;
    return url;
  }

  function fresh(entry) {
    return entry && Date.now() - entry.ts < CACHE_TTL;
  }

  function fetchPage(url, priority, force) {
    var key = keyOf(url);
    var entry = cache.get(key);
    if (!force && fresh(entry)) return Promise.resolve({ doc: entry.doc, url: entry.url });
    if (force) cache.delete(key);

    var options = {
      credentials: "same-origin",
      headers: { "X-Requested-With": "pjax" },
      /* HTML 在 CDN 上带 max-age=600，默认会直接吃本地旧副本；
       * 每次导航都做一次条件请求（未变更返回 304），保证发布后立刻看到新内容 */
      cache: "no-cache"
    };
    if (priority) options.priority = priority;
    /* refresh 是「再点当前页链接」的软刷新语义，必须绕过浏览器 HTTP 缓存 */
    if (force) options.cache = "reload";

    return fetch(url.href, options)
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.text().then(function (text) {
          return { text: text, finalUrl: res.url || url.href };
        });
      })
      .then(function (res) {
        var doc = new DOMParser().parseFromString(res.text, "text/html");
        if (!doc.querySelector(CONTAINER)) throw new Error("missing " + CONTAINER);
        var finalUrl = new URL(res.finalUrl, location.href);
        cache.set(key, { doc: doc, url: finalUrl, ts: Date.now() });
        if (cache.size > CACHE_LIMIT) {
          cache.delete(cache.keys().next().value);
        }
        return { doc: doc, url: finalUrl };
      });
  }

  function prefetchLink(anchor) {
    if (prefetchBudget <= 0) return;
    var url = eligible(anchor, null);
    if (!url) return;
    var key = keyOf(url);
    if (prefetched[key] || fresh(cache.get(key))) return;
    prefetched[key] = true;
    prefetchBudget--;
    fetchPage(url, "low").catch(function () {});
  }

  function updateMenu(url) {
    var path = url.pathname.replace(/\/+$/, "");
    var links = document.querySelectorAll("#menu a[href]");
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      var href = a.getAttribute("href");
      if (!href || href.charAt(0) === "#") continue;
      var target;
      try {
        target = new URL(href, location.origin);
      } catch (err) {
        continue;
      }
      if (target.origin !== location.origin) continue;
      var span = a.querySelector("span");
      if (!span) continue;
      span.classList.toggle("active", target.pathname.replace(/\/+$/, "") === path);
    }
  }

  function clearFocus() {
    var el = document.activeElement;
    if (el && el !== document.body && el.blur) el.blur();
  }

  function scrollToHash(hash, smooth) {
    if (!hash || hash === "#") return false;
    var id;
    try {
      id = decodeURIComponent(hash.slice(1));
    } catch (err) {
      id = hash.slice(1);
    }
    var target = document.getElementById(id);
    if (!target) return false;
    try {
      target.scrollIntoView({ block: "start", behavior: smooth ? "smooth" : "auto" });
    } catch (err) {
      target.scrollIntoView();
    }
    return true;
  }

  /* 目标页 <head> 独有的脚本（目前是搜索页的 Fuse/fastsearch 包）要先加载完，
   * 否则 <main> 换进来后搜索框没有行为，看起来像整页重载。 */
  function ensureHeadAssets(doc) {
    var scripts = doc.querySelectorAll("head script[src]");
    var pending = [];

    for (var i = 0; i < scripts.length; i++) {
      var source = scripts[i].getAttribute("src");
      if (!source) continue;

      var href;
      try {
        href = new URL(source, location.href).href;
      } catch (err) {
        continue;
      }

      var exists = false;
      var current = document.head.querySelectorAll("script[src]");
      for (var j = 0; j < current.length; j++) {
        if (current[j].src === href) {
          exists = true;
          break;
        }
      }
      if (exists) continue;

      pending.push(
        (function (node, url) {
          return new Promise(function (resolve) {
            var script = document.createElement("script");
            script.src = url;
            script.async = false;
            var integrity = node.getAttribute("integrity");
            if (integrity) script.integrity = integrity;
            var crossorigin = node.getAttribute("crossorigin");
            if (crossorigin !== null) script.crossOrigin = crossorigin;
            script.onload = resolve;
            script.onerror = function () {
              resolve();
            };
            document.head.appendChild(script);
          });
        })(scripts[i], href)
      );
    }

    return Promise.all(pending);
  }

  function apply(doc, mode) {
    var oldMain = document.querySelector(CONTAINER);
    var newMain = doc.querySelector(CONTAINER);
    if (!oldMain || !newMain) throw new Error("missing " + CONTAINER);

    document.title = doc.title;

    if (doc.body) {
      document.body.className = doc.body.className;
      document.body.id = doc.body.id || "top";
      /* 首页单双列偏好由本地存储控制，换页后要补回 */
      if (localStorage.getItem("home-layout") === "two") {
        document.body.classList.add("two-col");
      }
    }

    oldMain.replaceWith(document.importNode(newMain, true));
    updateMenu(new URL(location.href));
    currentKey = keyOf(new URL(location.href));

    if (mode !== "pop") instantScroll(0);
  }

  function reinit(url, mode) {
    clearFocus();
    var list = hooks();
    for (var i = 0; i < list.length; i++) {
      try {
        list[i]();
      } catch (err) {
        console.error("[pjax] init hook failed", err);
      }
    }
    var scrolled = url.hash ? scrollToHash(url.hash, mode !== "pop") : false;
    if (!scrolled && mode === "pop") {
      var saved = positions.get(keyOf(url));
      if (typeof saved === "number") instantScroll(saved);
    }
    document.dispatchEvent(new CustomEvent("pjax:complete", { detail: { url: url.href } }));
  }

  function navigate(url, mode) {
    if (busy) return;
    busy = true;
    hasNavigated = true;

    /* pop 时 location 已变成目标页，再记录会覆盖目标页的历史位置 */
    if (mode !== "pop" && mode !== "refresh") {
      positions.set(keyOf(new URL(location.href)), window.scrollY);
      rememberScroll();
    }

    /* refresh：再点当前页链接时当作软刷新，绕过缓存重新取一次 */
    fetchPage(url, undefined, mode === "refresh")
      .then(function (result) {
        return ensureHeadAssets(result.doc).then(function () {
          return result;
        });
      })
      .then(function (result) {
        var target = result.url;
        if (mode === "push") {
          history.pushState({ pjax: true }, "", target.href);
        }
        /* 参考站同款：不做过渡，直接换 DOM 并同步重初始化 */
        apply(result.doc, mode);
        reinit(target, mode);
      })
      .catch(function (err) {
        console.warn("[pjax] fallback to full load:", err);
        location.href = url.href;
      })
      .then(function () {
        busy = false;
      });
  }

  /* 供整卡点击等脚本复用同文档导航 */
  window.__pjaxVisit = function (href) {
    if (!href) return;
    var probe = document.createElement("a");
    probe.setAttribute("href", href);
    var url = resolve(probe, null);
    if (!url) {
      location.href = href;
      return;
    }
    if (busy) return;
    if (samePage(url)) {
      navigate(url, "refresh");
      return;
    }
    navigate(url, "push");
  };

  document.addEventListener(
    "click",
    function (event) {
      /* 页脚已有 hash 链接处理（初始页面），不要重复 pushHistory */
      if (event.defaultPrevented) return;
      var anchor = event.target && event.target.closest ? event.target.closest("a[href]") : null;
      if (!anchor) return;

      /* 纯锚点：同文档平滑滚动 + 写入历史，Pjax 后新内容里的链接也能用 */
      var raw = anchor.getAttribute("href");
      if (raw && raw.charAt(0) === "#") {
        if (raw.length < 2) return;
        var target = null;
        try {
          target = document.getElementById(raw.slice(1)) ||
            document.getElementById(decodeURIComponent(raw.slice(1)));
        } catch (err) {
          target = document.getElementById(raw.slice(1));
        }
        if (!target) return;
        event.preventDefault();
        if (reduceMotion && reduceMotion.matches) {
          target.scrollIntoView();
        } else {
          target.scrollIntoView({ block: "start", behavior: "smooth" });
        }
        if (target.tabIndex < 0 && !target.hasAttribute("tabindex")) {
          target.setAttribute("tabindex", "-1");
        }
        target.focus({ preventScroll: true });
        if (raw === "#top") {
          history.replaceState(null, "", " ");
        } else {
          history.pushState(null, "", raw);
        }
        return;
      }

      var url = resolve(anchor, event);
      if (!url) return;

      /* 点当前页的链接（如已在首页再点「首页」）：原来是浏览器整页刷新，
       * 会白屏闪一下。这里改成同文档软刷新：重取一次内容、回到顶部，不动历史。 */
      if (samePage(url)) {
        event.preventDefault();
        if (busy) return;
        navigate(url, "refresh");
        return;
      }

      if (busy) return;
      event.preventDefault();
      navigate(url, "push");
    },
    false
  );

  window.addEventListener("popstate", function () {
    if (!hasNavigated) return;
    var url = new URL(location.href);
    if (url.origin !== location.origin) return;
    /* 只有 hash 变化（如文章内锚点）时不该重新取页 */
    if (keyOf(url) === currentKey) {
      scrollToHash(url.hash, false);
      return;
    }
    navigate(url, "pop");
  });

  ["pointerover", "focusin", "touchstart"].forEach(function (type) {
    document.addEventListener(
      type,
      function (event) {
        var anchor = event.target && event.target.closest ? event.target.closest("a[href]") : null;
        if (anchor) prefetchLink(anchor);
      },
      { capture: true, passive: true }
    );
  });
})();
