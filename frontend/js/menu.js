/* ==========================================================================
   WB Dimsum — filter kategori & dialog detail produk
   ========================================================================== */
(function () {
  "use strict";

  var WB = (window.WB = window.WB || {});

  /* ---------- Filter & Pencarian ---------- */
  var chips = Array.prototype.slice.call(document.querySelectorAll(".chip[data-filter]"));
  var dishes = Array.prototype.slice.call(document.querySelectorAll("[data-product]"));
  var duos = Array.prototype.slice.call(document.querySelectorAll(".duo"));
  var statusEl = document.getElementById("filter-status");
  var menuCountEl = document.getElementById("menu-count");
  var searchInput = document.getElementById("menu-search-input");
  var searchClear = document.getElementById("menu-search-clear");
  var activeFilter = "all";
  var activeQuery = "";
  var searchTimer = null;

  function setActiveChip(filter) {
    activeFilter = filter || "all";
    chips.forEach(function (chip) {
      chip.setAttribute("aria-pressed", chip.getAttribute("data-filter") === activeFilter ? "true" : "false");
    });
  }

  function syncSearchUI() {
    if (searchClear) {
      searchClear.hidden = !(searchInput && searchInput.value.length > 0);
    }
  }

  function matchesLocalQuery(dish, q) {
    if (!q) return true;
    var name = (dish.getAttribute("data-name") || "").toLowerCase();
    var detail = (dish.getAttribute("data-detail") || "").toLowerCase();
    var descEl = dish.querySelector(".dish__desc");
    var desc = descEl ? (descEl.textContent || "").toLowerCase() : "";
    return name.indexOf(q) !== -1 || detail.indexOf(q) !== -1 || desc.indexOf(q) !== -1;
  }

  function applyFilter(filter, announce) {
    setActiveChip(filter);
    var q = activeQuery.trim().toLowerCase();
    var shown = 0;
    dishes.forEach(function (dish) {
      var matchCat = activeFilter === "all" || dish.getAttribute("data-category") === activeFilter;
      var matchQuery = matchesLocalQuery(dish, q);
      var match = matchCat && matchQuery;
      dish.hidden = !match;
      if (match) shown++;
    });
    duos.forEach(function (duo) {
      duo.classList.toggle("is-filtered", activeFilter !== "all" || q !== "");
      duo.hidden = Array.prototype.every.call(duo.children, function (c) {
        return c.hidden;
      });
    });

    if (shown === 0 && WB.api && typeof WB.api.showEmpty === "function") {
      WB.api.showEmpty({
        category: activeFilter,
        query: activeQuery.trim(),
        onReset: function () {
          clearSearch(false);
          setActiveChip("all");
          if (WB.api && WB.api.isEnabled && WB.api.isEnabled()) {
            WB.api.loadDimsum({ category: "all", query: "", announce: true });
          } else {
            applyFilter("all", true);
          }
        }
      });
    } else if (shown > 0 && WB.api && typeof WB.api.clearState === "function") {
      WB.api.clearState();
    }

    if (menuCountEl) {
      if (shown === 0) {
        menuCountEl.textContent = "0 MENU";
      } else if (activeFilter === "all" && !q) {
        menuCountEl.textContent = shown + " MENU PILIHAN";
      } else {
        menuCountEl.textContent = shown + " MENU DITEMUKAN";
      }
    }

    if (announce && shown > 0 && window.WB && WB.motion && WB.motion.afterFilter) {
      WB.motion.afterFilter(
        dishes.filter(function (d) {
          return !d.hidden;
        })
      );
    }
    if (announce && statusEl) {
      var active = chips.filter(function (c) {
        return c.getAttribute("data-filter") === activeFilter;
      })[0];
      var summary = "Menampilkan " + shown + " menu: " + (active ? active.textContent.trim() : "");
      if (activeQuery.trim()) summary += " untuk \"" + activeQuery.trim() + "\"";
      statusEl.textContent = summary;
    }
  }

  function triggerSearch(announce) {
    activeQuery = searchInput ? searchInput.value : "";
    syncSearchUI();
    var trimmed = activeQuery.trim();
    if (WB.api && typeof WB.api.isEnabled === "function" && WB.api.isEnabled()) {
      WB.api.loadDimsum({ category: activeFilter, query: trimmed, announce: announce });
      return;
    }
    applyFilter(activeFilter, announce);
  }

  function clearSearch(runFilter) {
    if (searchTimer) {
      window.clearTimeout(searchTimer);
      searchTimer = null;
    }
    activeQuery = "";
    if (searchInput) searchInput.value = "";
    syncSearchUI();
    if (runFilter) triggerSearch(true);
  }

  WB.menu = {
    getActiveFilter: function () {
      return activeFilter;
    },
    getActiveQuery: function () {
      return activeQuery.trim();
    },
    setActiveChip: setActiveChip,
    clearSearch: function () {
      clearSearch(false);
    },
    refresh: function () {
      dishes = Array.prototype.slice.call(document.querySelectorAll("[data-product]"));
      duos = Array.prototype.slice.call(document.querySelectorAll(".duo"));
      applyFilter(activeFilter, false);
    }
  };

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      var nextFilter = chip.getAttribute("data-filter") || "all";
      setActiveChip(nextFilter);
      if (WB.api && typeof WB.api.isEnabled === "function" && WB.api.isEnabled()) {
        WB.api.loadDimsum({ category: nextFilter, query: activeQuery.trim(), announce: true });
        return;
      }
      applyFilter(nextFilter, true);
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", function () {
      syncSearchUI();
      if (searchTimer) window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(function () {
        searchTimer = null;
        triggerSearch(true);
      }, 280);
    });

    searchInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        if (searchTimer) {
          window.clearTimeout(searchTimer);
          searchTimer = null;
        }
        triggerSearch(true);
      } else if (e.key === "Escape" && searchInput.value) {
        e.preventDefault();
        clearSearch(true);
      }
    });
  }

  if (searchClear) {
    searchClear.addEventListener("click", function () {
      clearSearch(true);
      if (searchInput) searchInput.focus();
    });
  }

  /* ---------- Dialog detail ---------- */
  var dialog = document.getElementById("detail-dialog");
  if (!dialog) return;

  var dlgImg = document.getElementById("dlg-img");
  var dlgMedia = document.getElementById("dlg-media");
  var dlgTitle = document.getElementById("dlg-title");
  var dlgPrice = document.getElementById("dlg-price");
  var dlgDesc = document.getElementById("dlg-desc");
  var dlgAdd = document.getElementById("dlg-add");
  var dlgClose = document.getElementById("dlg-close");

  var activeId = null;
  var lastTrigger = null;

  dlgImg.addEventListener("error", function () {
    dlgMedia.classList.add("is-broken");
  });
  dlgImg.addEventListener("load", function () {
    dlgMedia.classList.remove("is-broken");
  });

  function openDetail(id, trigger) {
    var p = WB.cart && WB.cart.products[id];
    if (!p) return;
    activeId = id;
    lastTrigger = trigger || null;

    var srcImg = p.el.querySelector(".media img");
    var srcMedia = p.el.querySelector(".media");

    dlgMedia.setAttribute("data-placeholder", p.name);
    dlgMedia.classList.toggle("is-broken", !!(srcMedia && srcMedia.classList.contains("is-broken")));
    dlgImg.alt = p.name;
    if (srcImg) dlgImg.src = srcImg.currentSrc || srcImg.src;
    dlgTitle.textContent = p.name;
    dlgPrice.textContent = WB.cart.formatRp(p.price);
    dlgDesc.textContent = p.detail;

    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    dlgClose.focus();
  }

  function closeDetail() {
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  }

  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest("[data-open-detail]");
    if (btn) openDetail(btn.getAttribute("data-open-detail"), btn);
  });

  dlgClose.addEventListener("click", closeDetail);

  // Klik di luar panel (pada latar dialog) menutup dialog.
  dialog.addEventListener("click", function (e) {
    if (e.target === dialog) closeDetail();
  });

  dlgAdd.addEventListener("click", function () {
    if (activeId && WB.cart) WB.cart.add(activeId, 1);
    closeDetail();
  });

  // Esc (bawaan <dialog>) maupun tombol tutup: kembalikan fokus ke pemicu.
  dialog.addEventListener("close", function () {
    if (lastTrigger && document.contains(lastTrigger)) lastTrigger.focus();
    lastTrigger = null;
    activeId = null;
  });
})();
