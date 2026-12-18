/* ==========================================================================
   WB Dimsum — orkestrasi motion
   Lapisan:
     1. Ambient (tanpa GSAP): uap kanvas + tilt 3D kursor.
     2. Scroll (GSAP + ScrollTrigger): intro hero, dolly kamera, rotasi 3D masuk,
        paralaks foto, transisi antar-section.
     3. Cadangan bila GSAP gagal dimuat: reveal IntersectionObserver.
   Semua scroll-animasi dibuat di dalam gsap.matchMedia() sehingga trigger dan tween
   dibersihkan otomatis saat kondisi (reduced-motion, lebar layar, pointer) berubah.
   Tidak ada pin dan tidak ada scroll-jacking: scroll tetap native.
   ========================================================================== */
(function () {
  "use strict";

  var WB = (window.WB = window.WB || {});

  var mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var mqFine = window.matchMedia("(hover: hover) and (pointer: fine)");
  var mqWide = window.matchMedia("(min-width: 768px)");

  var scrollActive = false; // true selama animasi scroll GSAP berlaku
  var introPlayed = false;

  /* ---------- 1. Ambient: uap + tilt ---------- */
  var stopSteam = null;
  var stopTilt = null;

  function syncAmbient() {
    if (stopSteam) stopSteam();
    if (stopTilt) stopTilt();
    stopSteam = stopTilt = null;
    if (mqReduce.matches) return;

    var canvas = document.getElementById("steam");
    if (canvas && WB.steam) {
      stopSteam = WB.steam.start(canvas, {
        count: mqWide.matches ? 14 : 7,
        fps: mqWide.matches ? 60 : 30,
        dprCap: mqWide.matches ? 1.5 : 1
      });
    }
    if (mqFine.matches && WB.tilt) stopTilt = WB.tilt.init();
  }

  function listen(mq, fn) {
    if (mq.addEventListener) mq.addEventListener("change", fn);
    else if (mq.addListener) mq.addListener(fn);
  }

  /* ---------- 2. Scroll: GSAP + ScrollTrigger ---------- */
  function q(sel, root) {
    return (root || document).querySelector(sel);
  }
  function qa(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  function setupGsap() {
    var gsap = window.gsap;
    var ST = window.ScrollTrigger;
    gsap.registerPlugin(ST);
    ST.config({ ignoreMobileResize: true });

    var mm = gsap.matchMedia();

    mm.add(
      {
        motion: "(prefers-reduced-motion: no-preference)",
        fine: "(hover: hover) and (pointer: fine)",
        wide: "(min-width: 768px)"
      },
      function (context) {
        var c = context.conditions;
        if (!c.motion) return; // reduced-motion: konten statis dan terbaca penuh

        var wide = c.wide;
        var cleanups = [];
        scrollActive = true;

        /* ----- Hero: intro sinematik (sekali per muat halaman) ----- */
        var heroImg = q(".hero__bg img");
        var copyKids = qa(".hero__copy > *");
        var steam = q("#steam");

        gsap.set(heroImg, { transformPerspective: 1400, transformOrigin: "50% 50%" });

        if (!introPlayed) {
          introPlayed = true;
          var intro = gsap.timeline({ defaults: { ease: "power3.out" } });
          intro
            .fromTo(heroImg, { scale: 1.22 }, { scale: 1.06, duration: 2.4, ease: "power2.out" }, 0)
            .from(qa(".site-header .pill, .site-header .btn"), { y: -16, opacity: 0, duration: 0.8, stagger: 0.08 }, 0.2)
            .from(copyKids, { y: 36, opacity: 0, duration: 1.1, stagger: 0.12 }, 0.35)
            .from(qa(".hero__cue"), { opacity: 0, duration: 1 }, 1.2);
        } else {
          gsap.set(heroImg, { scale: 1.06 });
        }

        /* ----- Hero: dolly kamera saat menggulir keluar ----- */
        gsap
          .timeline({
            scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true }
          })
          .to(".hero__bg", { yPercent: 12, scale: 1.08, ease: "none" }, 0)
          .to(".hero__copy", { y: -70, ease: "none" }, 0)
          .to(".hero__copy", { opacity: 0.1, ease: "power2.in" }, 0)
          .to(steam, { yPercent: -8, ease: "none" }, 0);

        /* ----- Hero: kedalaman berlapis mengikuti kursor (hanya pointer halus) ----- */
        if (c.fine) {
          var hero = q(".hero");
          var bgRX = gsap.quickTo(heroImg, "rotationX", { duration: 1.2, ease: "power3.out" });
          var bgRY = gsap.quickTo(heroImg, "rotationY", { duration: 1.2, ease: "power3.out" });
          var bgX = gsap.quickTo(heroImg, "x", { duration: 1.2, ease: "power3.out" });
          var bgY = gsap.quickTo(heroImg, "y", { duration: 1.2, ease: "power3.out" });
          var stX = gsap.quickTo(steam, "x", { duration: 1.4, ease: "power3.out" });
          var stY = gsap.quickTo(steam, "y", { duration: 1.4, ease: "power3.out" });
          var cpX = gsap.quickTo(".hero__copy", "x", { duration: 1.0, ease: "power3.out" });

          var onMove = function (e) {
            var r = hero.getBoundingClientRect();
            var nx = (e.clientX - r.left) / r.width - 0.5; // -0.5..0.5
            var ny = (e.clientY - r.top) / r.height - 0.5;
            bgRY(nx * 4);
            bgRX(-ny * 3);
            bgX(-nx * 14);
            bgY(-ny * 10);
            stX(-nx * 26);
            stY(-ny * 16);
            cpX(nx * 12);
          };
          var onLeave = function () {
            bgRX(0);
            bgRY(0);
            bgX(0);
            bgY(0);
            stX(0);
            stY(0);
            cpX(0);
          };
          hero.addEventListener("pointermove", onMove);
          hero.addEventListener("pointerleave", onLeave);
          cleanups.push(function () {
            hero.removeEventListener("pointermove", onMove);
            hero.removeEventListener("pointerleave", onLeave);
          });
        }

        /* ----- Craft: foto 3D yang "diluruskan" saat masuk, teks bertahap ----- */
        gsap.fromTo(
          ".craft__media",
          {
            transformPerspective: 1200,
            transformOrigin: "50% 60%",
            rotationX: wide ? 16 : 8,
            rotationY: wide ? -12 : 0,
            y: wide ? 90 : 40,
            scale: wide ? 0.93 : 0.96,
            opacity: 0.25
          },
          {
            rotationX: 0,
            rotationY: 0,
            y: 0,
            scale: 1,
            opacity: 1,
            ease: "none",
            scrollTrigger: { trigger: ".craft__media", start: "top 98%", end: "top 45%", scrub: 0.6 }
          }
        );
        gsap.from(".craft__copy > *", {
          y: 32,
          opacity: 0,
          duration: 0.9,
          stagger: 0.1,
          ease: "power3.out",
          scrollTrigger: { trigger: ".craft__copy", start: "top 82%", once: true }
        });

        /* ----- Transisi gelap ↔ terang: cahaya hangat di pita ----- */
        qa(".band").forEach(function (band) {
          gsap
            .timeline({
              scrollTrigger: { trigger: band, start: "top bottom", end: "bottom top", scrub: true }
            })
            .fromTo(band, { "--glow": 0 }, { "--glow": 0.6, duration: 1, ease: "sine.in" })
            .to(band, { "--glow": 0, duration: 1, ease: "sine.out" });
        });

        /* ----- Menu: judul, toolbar, lalu tiap hidangan masuk dengan rotasi 3D ----- */
        gsap.from([".menu__title-block > *", ".menu-toolbar"], {
          y: 28,
          opacity: 0,
          duration: 0.8,
          stagger: 0.1,
          ease: "power3.out",
          scrollTrigger: { trigger: ".menu__head", start: "top 85%", once: true }
        });

        qa(".dish").forEach(function (dish) {
          var media = q(".dish__media", dish);
          var info = qa(".dish__info > *", dish);
          var tl = gsap.timeline({
            defaults: { ease: "power3.out" },
            scrollTrigger: { trigger: dish, start: "top 82%", once: true }
          });
          tl.from(
            media,
            { y: 70, rotationX: wide ? 12 : 6, opacity: 0, transformPerspective: 1000, duration: 1.1 },
            0
          ).from(info, { y: 24, opacity: 0, duration: 0.8, stagger: 0.08 }, 0.2);
        });

        /* ----- Promo ----- */
        gsap.from(".promo__copy > *", {
          y: 32,
          opacity: 0,
          duration: 0.9,
          stagger: 0.1,
          ease: "power3.out",
          scrollTrigger: { trigger: ".promo__copy", start: "top 82%", once: true }
        });
        gsap.from(".promo__media", {
          x: wide ? 60 : 0,
          y: 50,
          rotationY: wide ? -10 : 0,
          transformPerspective: 1000,
          opacity: 0,
          duration: 1.1,
          ease: "power3.out",
          scrollTrigger: { trigger: ".promo__media", start: "top 85%", once: true }
        });

        /* ----- Footer ----- */
        gsap.from([".site-footer__cta > *", ".info-item"], {
          y: 28,
          opacity: 0,
          duration: 0.8,
          stagger: 0.08,
          ease: "power3.out",
          scrollTrigger: { trigger: ".site-footer__top", start: "top 88%", once: true }
        });

        /* ----- Paralaks foto di dalam bingkai (di luar hero) ----- */
        qa(".craft .media img, .menu .media img, .promo .media img").forEach(function (img) {
          gsap.fromTo(
            img,
            { yPercent: -5, scale: 1.12 },
            {
              yPercent: 5,
              ease: "none",
              scrollTrigger: { trigger: img.closest(".media"), start: "top bottom", end: "bottom top", scrub: true }
            }
          );
        });

        return function () {
          scrollActive = false;
          cleanups.forEach(function (fn) {
            fn();
          });
        };
      }
    );

    // Tata letak final: font dan gambar bisa menggeser posisi trigger.
    var refresh = function () {
      ST.refresh();
    };
    if (document.readyState === "complete") refresh();
    else window.addEventListener("load", refresh, { once: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);

    WB.motion.afterFilter = function (els) {
      if (!scrollActive || !els || !els.length) return;
      gsap.fromTo(
        els,
        { opacity: 0, y: 28 },
        { opacity: 1, y: 0, duration: 0.6, stagger: 0.08, ease: "power3.out", clearProps: "opacity,transform" }
      );
      ST.refresh();
    };
  }

  /* ---------- 3. Cadangan tanpa GSAP ---------- */
  var fallbackObserver = null;

  function setupFallback() {
    if (mqReduce.matches || !("IntersectionObserver" in window)) return; // konten tetap terlihat
    var targets = qa(
      ".craft__media, .craft__copy > *, .menu__title-block > *, .menu-toolbar, .dish, .promo__copy > *, .promo__media, .site-footer__cta > *, .info-item"
    );
    document.documentElement.classList.add("fx-io");
    fallbackObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("is-in");
            fallbackObserver.unobserve(en.target);
          }
        });
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.05 }
    );
    targets.forEach(function (el) {
      el.setAttribute("data-fx", "");
      fallbackObserver.observe(el);
    });
  }

  /* ---------- Pemuatan GSAP: CDN (di HTML) → vendor lokal → cadangan ---------- */
  function loadScript(src, ok, fail) {
    var s = document.createElement("script");
    s.src = src;
    s.async = false;
    s.onload = ok;
    s.onerror = fail;
    document.head.appendChild(s);
  }

  function ensureGsap(done) {
    if (window.gsap && window.ScrollTrigger) return done(true);
    // CDN gagal/terblokir → pakai salinan lokal (kedua file, agar versinya sama).
    loadScript(
      "vendor/gsap.min.js",
      function () {
        loadScript(
          "vendor/ScrollTrigger.min.js",
          function () {
            done(!!(window.gsap && window.ScrollTrigger));
          },
          function () {
            done(false);
          }
        );
      },
      function () {
        done(false);
      }
    );
  }

  WB.motion = {
    afterFilter: function () {},
    refresh: function () {
      if (stopTilt) {
        stopTilt();
        stopTilt = null;
      }
      if (!mqReduce.matches && mqFine.matches && WB.tilt) {
        stopTilt = WB.tilt.init();
      }
      if (window.ScrollTrigger) {
        window.ScrollTrigger.refresh();
      }
      if (fallbackObserver) {
        qa(".dish:not([data-fx])").forEach(function (el) {
          el.setAttribute("data-fx", "");
          fallbackObserver.observe(el);
        });
      }
    },
    mode: "none"
  };

  function init() {
    syncAmbient();
    listen(mqReduce, syncAmbient);
    listen(mqFine, syncAmbient);
    listen(mqWide, syncAmbient);

    ensureGsap(function (ok) {
      if (ok) {
        WB.motion.mode = "gsap";
        setupGsap();
      } else {
        WB.motion.mode = "fallback";
        setupFallback();
      }
      document.documentElement.setAttribute("data-motion", WB.motion.mode);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
