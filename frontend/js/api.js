/* ==========================================================================
   WB Dimsum — integrasi API Go Fiber (read-only) untuk data menu dimsum
   Menangani tampilan loading (skeleton), error (dengan coba lagi & fallback),
   serta hasil kosong ketika memuat data dari GET /api/v1/dimsum.
   ========================================================================== */
(function () {
  "use strict";

  var WB = (window.WB = window.WB || {});
  var menuList = document.querySelector(".menu__list");
  var menuState = document.getElementById("menu-state");
  var filterStatus = document.getElementById("filter-status");
  var menuCountEl = document.getElementById("menu-count");
  if (!menuList) return;

  var metaBase = document.querySelector('meta[name="wb-api-base"]');
  var rawBase = typeof window.WB_API_BASE === "string"
    ? window.WB_API_BASE
    : (metaBase && metaBase.getAttribute("content")) || "";
  var apiBase = rawBase.replace(/\/+$/, "");

  var fallbackNodes = Array.prototype.slice.call(menuList.childNodes).map(function (node) {
    return node.cloneNode(true);
  });
  var fallbackMode = window.location && window.location.protocol === "file:";
  var activeController = null;
  var lastCategory = "all";
  var lastQuery = "";

  function formatRp(num) {
    if (WB.cart && typeof WB.cart.formatRp === "function") {
      return WB.cart.formatRp(num);
    }
    return "Rp" + String(num).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  function createSvgUse(iconId) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "icon");
    svg.setAttribute("aria-hidden", "true");
    var use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttribute("href", "#" + iconId);
    svg.appendChild(use);
    return svg;
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (typeof text === "string") node.textContent = text;
    return node;
  }

  function buildSkeletonCard(isFeature) {
    var card = el("div", "skeleton-card" + (isFeature ? " skeleton-card--feature" : ""));
    card.appendChild(el("div", "skeleton-block skeleton-block--media"));

    var info = el("div", "skeleton-card__info");
    info.appendChild(el("div", "skeleton-block skeleton-block--kicker"));

    var row = el("div", "skeleton-card__row");
    row.appendChild(el("div", "skeleton-block skeleton-block--title"));
    row.appendChild(el("div", "skeleton-block skeleton-block--price"));
    info.appendChild(row);

    info.appendChild(el("div", "skeleton-block skeleton-block--text"));
    info.appendChild(el("div", "skeleton-block skeleton-block--text-short"));
    info.appendChild(el("div", "skeleton-block skeleton-block--action"));
    card.appendChild(info);
    return card;
  }

  function showLoading(category, query) {
    if (!menuState) return;
    menuList.hidden = true;
    menuState.hidden = false;
    menuState.textContent = "";

    var loadingLabel = "Memuat menu dimsum dari dapur...";
    if (query) {
      loadingLabel = "Mencari \"" + query + "\"...";
    } else if (category && category !== "all") {
      loadingLabel = "Memuat menu kategori " + category + "...";
    }

    var statusPill = el("div", "menu-state__status t-label-md");
    statusPill.setAttribute("role", "status");
    statusPill.appendChild(el("span", "menu-state__spinner"));
    statusPill.appendChild(document.createTextNode(loadingLabel));
    menuState.appendChild(statusPill);

    var skeleton = el("div", "menu-skeleton");
    skeleton.setAttribute("aria-hidden", "true");
    skeleton.appendChild(buildSkeletonCard(true));

    var duo = el("div", "duo");
    duo.appendChild(buildSkeletonCard(false));
    duo.appendChild(buildSkeletonCard(false));
    skeleton.appendChild(duo);

    menuState.appendChild(skeleton);

    if (filterStatus) {
      filterStatus.textContent = "Sedang memuat daftar menu dimsum.";
    }
    if (menuCountEl) {
      menuCountEl.textContent = "MEMUAT MENU...";
    }
  }

  function showError(message, category, query) {
    if (!menuState) return;
    menuList.hidden = true;
    menuState.hidden = false;
    menuState.textContent = "";

    var card = el("div", "menu-state__card menu-state__card--error");
    card.setAttribute("role", "alert");

    var iconWrap = el("div", "menu-state__icon");
    iconWrap.appendChild(createSvgUse("i-alert"));
    card.appendChild(iconWrap);

    card.appendChild(el("span", "kicker kicker--light t-label-md", "KONEKSI API TERGANGGU"));
    card.appendChild(el("h3", "menu-state__title t-headline-md", "Menu gagal dimuat dari server"));
    card.appendChild(
      el(
        "p",
        "menu-state__desc t-body-md",
        "Server API dimsum belum merespons. Pastikan backend Go Fiber berjalan atau tampilkan menu bawaan halaman."
      )
    );

    if (message) {
      card.appendChild(el("code", "menu-state__meta", message));
    }

    var actions = el("div", "menu-state__actions");

    var retryBtn = el("button", "btn btn--light t-label-lg");
    retryBtn.type = "button";
    retryBtn.appendChild(createSvgUse("i-refresh"));
    retryBtn.appendChild(el("span", "", "Coba Lagi"));
    retryBtn.addEventListener("click", function () {
      loadDimsum({
        category: category || lastCategory || "all",
        query: typeof query === "string" ? query : lastQuery,
        announce: true
      });
    });
    actions.appendChild(retryBtn);

    if (fallbackNodes.length) {
      var fallbackBtn = el("button", "btn btn--light-outline t-label-lg", "Tampilkan Menu Bawaan");
      fallbackBtn.type = "button";
      fallbackBtn.addEventListener("click", restoreFallbackMenu);
      actions.appendChild(fallbackBtn);
    }

    card.appendChild(actions);
    menuState.appendChild(card);

    if (filterStatus) {
      filterStatus.textContent = "Gagal memuat menu dari API.";
    }
    if (menuCountEl) {
      menuCountEl.textContent = "KONEKSI TERGANGGU";
    }
  }

  function showEmpty(opts) {
    if (!menuState) return;
    var options = opts || {};
    var category = options.category || "all";
    var query = (options.query || "").trim();
    var isFiltered = category !== "all";
    var hasQuery = query.length > 0;

    menuList.hidden = true;
    menuState.hidden = false;
    menuState.textContent = "";

    var card = el("div", "menu-state__card menu-state__card--empty");
    card.setAttribute("role", "status");

    var iconWrap = el("div", "menu-state__icon");
    iconWrap.appendChild(createSvgUse(hasQuery ? "i-search" : "i-bowl"));
    card.appendChild(iconWrap);

    var kickerText = hasQuery ? "PENCARIAN KOSONG" : isFiltered ? "KATEGORI KOSONG" : "HASIL KOSONG";
    var titleText = hasQuery
      ? "Menu \"" + query + "\" tidak ditemukan"
      : isFiltered
        ? "Belum ada menu pada kategori ini"
        : "Belum ada data dimsum tersedia";
    var descText = hasQuery
      ? isFiltered
        ? "Tidak ada menu yang cocok pada kategori ini. Coba kata kunci lain atau tampilkan semua menu."
        : "Coba kata kunci lain seperti siomay, hakau, udang, atau paket."
      : isFiltered
        ? "Silakan pilih kategori lain atau tampilkan semua kukusan pilihan hari ini."
        : "API mengembalikan daftar menu kosong. Coba muat ulang untuk memeriksa ketersediaan terbaru.";
    var btnText = hasQuery || isFiltered ? "Tampilkan Semua Menu" : "Muat Ulang Menu";

    card.appendChild(el("span", "kicker kicker--light t-label-md", kickerText));
    card.appendChild(el("h3", "menu-state__title t-headline-md", titleText));
    card.appendChild(el("p", "menu-state__desc t-body-md", descText));

    var actions = el("div", "menu-state__actions");
    var actionBtn = el("button", "btn btn--light t-label-lg");
    actionBtn.type = "button";
    actionBtn.appendChild(createSvgUse("i-refresh"));
    actionBtn.appendChild(el("span", "", btnText));
    actionBtn.addEventListener("click", function () {
      if (typeof options.onReset === "function") {
        options.onReset();
        return;
      }
      if (WB.menu && typeof WB.menu.clearSearch === "function") {
        WB.menu.clearSearch();
      }
      if (WB.menu && typeof WB.menu.setActiveChip === "function") {
        WB.menu.setActiveChip("all");
      }
      loadDimsum({ category: "all", query: "", announce: true });
    });
    actions.appendChild(actionBtn);
    card.appendChild(actions);

    menuState.appendChild(card);

    if (filterStatus) {
      filterStatus.textContent = titleText;
    }
    if (menuCountEl) {
      menuCountEl.textContent = "0 MENU";
    }
  }

  function clearState() {
    if (menuState) {
      menuState.hidden = true;
      menuState.textContent = "";
    }
    menuList.hidden = false;
  }

  function restoreFallbackMenu() {
    fallbackMode = true;
    menuList.textContent = "";
    fallbackNodes.forEach(function (node) {
      menuList.appendChild(node.cloneNode(true));
    });
    clearState();

    if (WB.app && typeof WB.app.bindMediaFallbacks === "function") {
      WB.app.bindMediaFallbacks(menuList);
    }
    if (WB.cart && typeof WB.cart.reload === "function") {
      WB.cart.reload(true);
    }
    if (WB.menu && typeof WB.menu.refresh === "function") {
      WB.menu.refresh();
    }
    if (WB.motion && typeof WB.motion.refresh === "function") {
      WB.motion.refresh();
    }
  }

  function buildDish(item) {
    var layout = item.layout || "feature";
    var classes = ["dish"];
    if (layout === "feature") classes.push("dish--feature");
    else if (layout === "feature-flip") classes.push("dish--feature", "dish--flip");
    else if (layout === "card") classes.push("dish--card");
    else if (layout === "card-offset") classes.push("dish--card", "dish--offset");
    else if (layout === "package") classes.push("dish--package");
    else classes.push("dish--feature");

    var article = el("article", classes.join(" "));
    article.setAttribute("data-product", "");
    article.setAttribute("data-id", item.id);
    article.setAttribute("data-name", item.name);
    article.setAttribute("data-price", String(item.price || 0));
    article.setAttribute("data-category", item.category || "kukus");
    article.setAttribute("data-detail", item.detail || item.description || "");

    // Media
    var mediaWrap = el("div", "dish__media");
    mediaWrap.setAttribute("data-tilt", "");
    var media = el("div", "media media--warm shadow-warm");
    media.setAttribute("data-placeholder", item.name);

    var img = document.createElement("img");
    img.src = item.image_url || item.local_image || "";
    if (item.local_image) img.setAttribute("data-local", item.local_image);
    img.width = 800;
    img.height = 600;
    img.loading = "lazy";
    img.decoding = "async";
    img.alt = item.alt || item.name;
    media.appendChild(img);
    mediaWrap.appendChild(media);
    article.appendChild(mediaWrap);

    // Info
    var info = el("div", "dish__info");

    if (item.badge) {
      var kickRow = el("div", "dish__kickrow");
      var kickerPkg = el("span", "dish__kicker t-label-md only-md", item.kicker || "");
      var badge = el("span", "dish__badge t-label-md", item.badge);
      kickRow.appendChild(kickerPkg);
      kickRow.appendChild(badge);
      info.appendChild(kickRow);
    } else if (item.kicker) {
      var kicker = el("span", "dish__kicker t-label-md", item.kicker);
      if (item.pcs_label) {
        kicker.appendChild(el("span", "only-md", " • " + item.pcs_label));
      }
      info.appendChild(kicker);
    }

    var head = el("div", "dish__head");
    head.appendChild(el("h3", "dish__name", item.name));
    head.appendChild(el("span", "dish__price tabular", formatRp(item.price || 0)));
    info.appendChild(head);

    var desc = el("p", "dish__desc t-body-sm" + (item.short_description ? " pretty" : ""));
    if (item.short_description) {
      desc.appendChild(el("span", "only-md", item.description || ""));
      desc.appendChild(el("span", "only-sm", item.short_description));
    } else {
      desc.textContent = item.description || "";
    }
    info.appendChild(desc);

    var actions = el("div", "dish__actions");
    var detailBtn = el("button", "link-detail t-label-lg");
    detailBtn.type = "button";
    detailBtn.setAttribute("data-open-detail", item.id);
    if (layout === "package") {
      detailBtn.appendChild(el("span", "only-md", "Lihat Detail Paket"));
      detailBtn.appendChild(el("span", "only-sm", "Lihat Detail"));
    } else {
      detailBtn.textContent = "Lihat Detail";
    }
    actions.appendChild(detailBtn);

    var qtyGroup = el("div", "qty");
    qtyGroup.setAttribute("role", "group");
    qtyGroup.setAttribute("aria-label", "Jumlah " + item.name);

    var minusBtn = el("button", "qty__btn");
    minusBtn.type = "button";
    minusBtn.setAttribute("data-qty-minus", item.id);
    minusBtn.setAttribute("aria-label", "Kurangi " + item.name);
    minusBtn.appendChild(createSvgUse("i-minus"));

    var qtyVal = el("span", "qty__val tabular", String(item.initial_qty || 0));
    qtyVal.setAttribute("data-qty-display", item.id);
    qtyVal.setAttribute("aria-hidden", "true");

    var plusBtn = el("button", "qty__btn qty__btn--plus");
    plusBtn.type = "button";
    plusBtn.setAttribute("data-qty-plus", item.id);
    plusBtn.setAttribute("aria-label", "Tambah " + item.name);
    plusBtn.appendChild(createSvgUse("i-plus"));

    qtyGroup.appendChild(minusBtn);
    qtyGroup.appendChild(qtyVal);
    qtyGroup.appendChild(plusBtn);
    actions.appendChild(qtyGroup);

    info.appendChild(actions);
    article.appendChild(info);

    return article;
  }

  function renderMenu(items, category, announce) {
    var frag = document.createDocumentFragment();
    var duoBuffer = [];

    function flushDuo() {
      if (!duoBuffer.length) return;
      var duo = el("div", "duo");
      duoBuffer.forEach(function (card) {
        duo.appendChild(card);
      });
      frag.appendChild(duo);
      duoBuffer = [];
    }

    items.forEach(function (item) {
      var dishEl = buildDish(item);
      if (item.layout === "card" || item.layout === "card-offset") {
        duoBuffer.push(dishEl);
        if (duoBuffer.length === 2) flushDuo();
      } else {
        flushDuo();
        frag.appendChild(dishEl);
      }
    });
    flushDuo();

    menuList.textContent = "";
    menuList.appendChild(frag);
    clearState();

    if (WB.app && typeof WB.app.bindMediaFallbacks === "function") {
      WB.app.bindMediaFallbacks(menuList);
    }
    if (WB.cart && typeof WB.cart.reload === "function") {
      WB.cart.reload(category === "all" && !lastQuery);
    }
    if (WB.menu && typeof WB.menu.refresh === "function") {
      WB.menu.refresh();
    }
    if (WB.motion && typeof WB.motion.refresh === "function") {
      WB.motion.refresh();
    }
    if (announce && filterStatus) {
      filterStatus.textContent = "Menampilkan " + items.length + " menu dimsum.";
    }
  }

  function loadDimsum(opts) {
    if (typeof window.fetch !== "function") return;
    if (window.location && window.location.protocol === "file:") return;

    var options = opts || {};
    var category = options.category || "all";
    var query = (options.query || "").trim();
    lastCategory = category;
    lastQuery = query;
    fallbackMode = false;

    if (activeController) {
      activeController.abort();
    }

    var controller = typeof AbortController === "function" ? new AbortController() : null;
    activeController = controller;
    var timedOut = false;
    var timer = controller
      ? window.setTimeout(function () {
          timedOut = true;
          controller.abort();
        }, 4500)
      : null;

    showLoading(category, query);

    var params = [];
    if (category && category !== "all") {
      params.push("category=" + encodeURIComponent(category));
    }
    if (query) {
      params.push("q=" + encodeURIComponent(query));
    }
    var url = apiBase + "/api/v1/dimsum" + (params.length ? "?" + params.join("&") : "");

    var fetchOpts = {
      method: "GET",
      headers: { Accept: "application/json" }
    };
    if (controller) fetchOpts.signal = controller.signal;

    fetch(url, fetchOpts)
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status + " " + res.statusText);
        return res.json();
      })
      .then(function (payload) {
        if (controller && activeController !== controller) return;
        if (!payload || !payload.success || !Array.isArray(payload.data)) {
          throw new Error("Format respons API tidak valid");
        }
        if (payload.data.length === 0) {
          showEmpty({ category: category, query: query });
          return;
        }
        renderMenu(payload.data, category, !!options.announce);
      })
      .catch(function (err) {
        if (err && err.name === "AbortError" && !timedOut) return;
        var detail = timedOut
          ? "Waktu permintaan habis (timeout)"
          : err && err.message
            ? err.message
            : "Tidak dapat terhubung ke " + (apiBase || "server API");
        showError(detail, category, query);
      })
      .finally(function () {
        if (timer) window.clearTimeout(timer);
        if (activeController === controller) {
          activeController = null;
        }
      });
  }

  WB.api = {
    baseUrl: apiBase,
    isEnabled: function () {
      return !fallbackMode && !(window.location && window.location.protocol === "file:");
    },
    loadDimsum: loadDimsum,
    showLoading: showLoading,
    showError: showError,
    showEmpty: showEmpty,
    clearState: clearState,
    restoreFallbackMenu: restoreFallbackMenu
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      loadDimsum({ category: "all", announce: false });
    });
  } else {
    loadDimsum({ category: "all", announce: false });
  }
})();
