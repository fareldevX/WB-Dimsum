/* ==========================================================================
   WB Dimsum — keranjang & pesan WhatsApp
   Satu sumber kebenaran untuk laci (tablet/desktop) dan bar (mobile).
   Data produk dibaca dari atribut data-* di index.html (tidak diduplikasi di JS).
   Skrip klasik (bukan ES module) agar situs bisa dibuka langsung via file://.
   ========================================================================== */
(function () {
  "use strict";

  var WA_NUMBER = "6281288994455";
  var MAX_QTY = 99;

  var WB = (window.WB = window.WB || {});

  function formatRp(num) {
    return "Rp" + String(num).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  var products = {};
  var cart = {};

  function syncProducts(replaceAll) {
    var nextProducts = {};
    document.querySelectorAll("[data-product]").forEach(function (el) {
      var id = el.getAttribute("data-id");
      if (!id) return;
      var display = el.querySelector('[data-qty-display="' + id + '"]');
      nextProducts[id] = {
        id: id,
        name: el.getAttribute("data-name"),
        price: parseInt(el.getAttribute("data-price"), 10) || 0,
        category: el.getAttribute("data-category"),
        detail: el.getAttribute("data-detail") || "",
        el: el
      };
      // Pertahankan jumlah yang sudah dipilih user jika produk sudah ada sebelumnya.
      if (typeof cart[id] !== "number") {
        cart[id] = display ? parseInt(display.textContent, 10) || 0 : 0;
      }
    });
    if (replaceAll) {
      Object.keys(products).forEach(function (key) {
        delete products[key];
      });
    }
    Object.keys(nextProducts).forEach(function (key) {
      products[key] = nextProducts[key];
    });
  }

  syncProducts(true);

  var els = {
    headerLabel: document.getElementById("header-cart-label"),
    drawerTotal: document.getElementById("drawer-total"),
    bubble: document.getElementById("order-bubble"),
    bubbleCount: document.getElementById("bubble-count"),
    list: document.getElementById("order-list"),
    empty: document.getElementById("order-empty"),
    waDrawer: document.getElementById("wa-checkout"),
    status: document.getElementById("cart-status")
  };

  function setDisabled(link, disabled) {
    if (!link) return;
    if (disabled) {
      link.setAttribute("aria-disabled", "true");
      link.setAttribute("tabindex", "-1");
    } else {
      link.removeAttribute("aria-disabled");
      link.removeAttribute("tabindex");
    }
  }

  function render(announce) {
    var total = 0;
    var count = 0;
    var lines = [];

    els.list.textContent = "";

    Object.keys(products).forEach(function (id) {
      var q = cart[id] || 0;
      var display = document.querySelector('[data-qty-display="' + id + '"]');
      if (display) display.textContent = q;
      if (q <= 0) return;

      var p = products[id];
      var sub = p.price * q;
      total += sub;
      count += q;
      lines.push(lines.length + 1 + ". " + p.name + " x " + q);

      var li = document.createElement("li");
      var name = document.createElement("span");
      name.textContent = p.name + " x " + q;
      var price = document.createElement("span");
      price.className = "price tabular";
      price.textContent = formatRp(sub);
      li.appendChild(name);
      li.appendChild(price);
      els.list.appendChild(li);
    });

    var empty = count === 0;
    if (els.headerLabel) els.headerLabel.textContent = "Pesanan (" + count + ")";
    if (els.drawerTotal) els.drawerTotal.textContent = formatRp(total);
    if (els.bubbleCount) {
      els.bubbleCount.textContent = String(count);
      els.bubbleCount.hidden = empty;
    }
    if (els.bubble) {
      els.bubble.setAttribute(
        "aria-label",
        empty ? "Buka ringkasan pesanan (kosong)" : "Buka ringkasan pesanan (" + count + " porsi, " + formatRp(total) + ")"
      );
    }
    els.list.hidden = empty;
    els.empty.hidden = !empty;

    var href;
    if (empty) {
      href = "https://wa.me/" + WA_NUMBER;
    } else {
      var msg =
        "Halo WB Dimsum, saya ingin memesan:\n\n" +
        lines.join("\n") +
        "\n\nTotal sementara: " + formatRp(total) +
        "\n\nMohon informasi selanjutnya. Terima kasih.";
      href = "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(msg);
    }
    if (els.waDrawer) {
      els.waDrawer.href = href;
      setDisabled(els.waDrawer, empty);
    }

    if (announce && els.status) {
      els.status.textContent = empty
        ? "Pesanan kosong."
        : "Pesanan: " + count + " porsi, total sementara " + formatRp(total) + ".";
    }
    return { count: count, total: total };
  }

  function change(id, delta) {
    if (!products[id]) return;
    cart[id] = Math.min(MAX_QTY, Math.max(0, (cart[id] || 0) + delta));
    render(true);
  }

  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t.closest) return;

    var plus = t.closest("[data-qty-plus]");
    if (plus) return change(plus.getAttribute("data-qty-plus"), 1);

    var minus = t.closest("[data-qty-minus]");
    if (minus) return change(minus.getAttribute("data-qty-minus"), -1);

    var wa = t.closest("#wa-checkout");
    if (wa && wa.getAttribute("aria-disabled") === "true") e.preventDefault();
  });

  WB.cart = {
    products: products,
    add: function (id, n) {
      change(id, n || 1);
    },
    reload: function (replaceAll) {
      syncProducts(!!replaceAll);
      render(false);
    },
    formatRp: formatRp
  };

  render(false);
})();
