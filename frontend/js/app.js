/* ==========================================================================
   WB Dimsum — inisialisasi umum: fallback gambar, navigasi aktif, laci pesanan
   ========================================================================== */
(function () {
  "use strict";

  var WB = (window.WB = window.WB || {});

  /* ---------- Fallback gambar ----------
     Foto menu memakai URL Stitch (tidak bisa diunduh saat pembangunan). Bila gagal
     dimuat, bingkai menampilkan placeholder bernama alih-alih ikon gambar rusak. */
  function bindMediaFallbacks(root) {
    (root || document).querySelectorAll(".media img").forEach(function (img) {
      if (img.id === "dlg-img" || img.getAttribute("data-media-bound") === "true") return;
      img.setAttribute("data-media-bound", "true");
      var media = img.closest(".media");
      function broken() {
        media.classList.add("is-broken");
      }
      img.addEventListener("error", broken);
      img.addEventListener("load", function () {
        media.classList.remove("is-broken");
      });
      if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) broken();
    });
  }

  WB.app = {
    bindMediaFallbacks: bindMediaFallbacks
  };

  bindMediaFallbacks(document);

  /* ---------- Navigasi aktif (IntersectionObserver, tanpa listener scroll) ---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".site-nav a[href^='#']"));
  var sectionToNav = { beranda: "beranda", tentang: "tentang", menu: "menu", promo: "menu", kontak: "kontak" };

  function setCurrent(sectionId) {
    var target = sectionToNav[sectionId];
    navLinks.forEach(function (a) {
      if (a.getAttribute("href") === "#" + target) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) setCurrent(entry.target.id);
        });
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );
    Object.keys(sectionToNav).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) io.observe(el);
    });
  }

  /* ---------- Bubble & popup ringkasan pesanan ---------- */
  var drawer = document.getElementById("order-drawer");
  var drawerClose = document.getElementById("drawer-close");
  var orderBubble = document.getElementById("order-bubble");
  var headerCart = document.getElementById("header-cart");
  var lastTrigger = null;

  function setDrawerOpen(open, focusDrawer, trigger) {
    if (!drawer) return;
    drawer.hidden = !open;
    if (orderBubble) orderBubble.setAttribute("aria-expanded", String(open));
    if (headerCart) headerCart.setAttribute("aria-expanded", String(open));
    if (open) {
      if (trigger) lastTrigger = trigger;
      if (focusDrawer) drawer.focus({ preventScroll: true });
    } else if (lastTrigger && document.contains(lastTrigger) && focusDrawer) {
      lastTrigger.focus({ preventScroll: true });
      lastTrigger = null;
    }
  }

  function toggleFromTrigger(trigger) {
    if (!drawer) return;
    setDrawerOpen(drawer.hidden, true, trigger);
  }

  setDrawerOpen(false, false);

  if (orderBubble) {
    orderBubble.addEventListener("click", function () {
      toggleFromTrigger(orderBubble);
    });
  }
  if (headerCart) {
    headerCart.addEventListener("click", function () {
      toggleFromTrigger(headerCart);
    });
  }
  if (drawerClose) {
    drawerClose.addEventListener("click", function () {
      setDrawerOpen(false, true);
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && drawer && !drawer.hidden) {
      setDrawerOpen(false, true);
    }
  });

  document.addEventListener("click", function (e) {
    if (!drawer || drawer.hidden) return;
    var t = e.target;
    if (drawer.contains(t)) return;
    if (orderBubble && orderBubble.contains(t)) return;
    if (headerCart && headerCart.contains(t)) return;
    if (t.closest && t.closest("[data-qty-plus], [data-qty-minus]")) return;
    setDrawerOpen(false, false);
  });
})();
