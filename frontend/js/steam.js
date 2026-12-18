/* ==========================================================================
   WB Dimsum — uap prosedural (canvas 2D)
   Partikel radial lembut yang naik dari kukusan. Ringan dan bisa dihentikan:
   - berhenti saat hero di luar layar atau tab tersembunyi,
   - DPR dibatasi, jumlah partikel dan fps menyesuaikan perangkat,
   - stop() membersihkan semua pengamat dan kanvas.
   ========================================================================== */
(function () {
  "use strict";

  var WB = (window.WB = window.WB || {});

  WB.steam = {
    start: function (canvas, opts) {
      if (!canvas || !canvas.getContext) return function () {};
      opts = opts || {};

      var ctx = canvas.getContext("2d");
      var count = opts.count || 12;
      var frameGap = 1000 / (opts.fps || 60);
      var dpr = Math.min(window.devicePixelRatio || 1, opts.dprCap || 1.5);
      var w = 0;
      var h = 0;

      var parts = [];
      function spawn(p, initial) {
        p.x = 0.3 + Math.random() * 0.45; // pecahan lebar
        p.y = initial ? 0.3 + Math.random() * 0.4 : 0.62 + Math.random() * 0.12; // pecahan tinggi
        p.r = 0.045 + Math.random() * 0.06; // pecahan tinggi
        p.vy = 0.018 + Math.random() * 0.02; // naik per detik
        p.sway = 0.01 + Math.random() * 0.025;
        p.phase = Math.random() * 6.283;
        p.max = 6 + Math.random() * 5; // detik
        p.life = initial ? Math.random() * p.max : 0;
        p.peak = 0.07 + Math.random() * 0.06; // alpha maksimum (rendah agar teks tetap terbaca)
        return p;
      }
      for (var i = 0; i < count; i++) parts.push(spawn({}, true));

      function resize() {
        var rect = canvas.getBoundingClientRect();
        w = Math.max(1, Math.round(rect.width * dpr));
        h = Math.max(1, Math.round(rect.height * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
      }

      var ro = null;
      if ("ResizeObserver" in window) {
        ro = new ResizeObserver(resize);
        ro.observe(canvas);
      } else {
        window.addEventListener("resize", resize);
      }
      resize();

      var raf = 0;
      var last = 0;
      var inView = true;
      var tabVisible = !document.hidden;
      var stopped = false;

      function draw(now) {
        raf = 0;
        if (stopped || !inView || !tabVisible) return;
        raf = requestAnimationFrame(draw);
        if (now - last < frameGap - 2) return;
        var dt = Math.min(0.05, (now - last) / 1000 || 0.016);
        last = now;

        ctx.clearRect(0, 0, w, h);
        for (var k = 0; k < parts.length; k++) {
          var p = parts[k];
          p.life += dt;
          if (p.life >= p.max) spawn(p, false);
          var t = p.life / p.max;
          var alpha = Math.pow(Math.sin(Math.PI * t), 1.4) * p.peak;
          var radius = p.r * h * (1 + t * 1.7);
          var x = (p.x + Math.sin(p.phase + p.life * 0.55) * p.sway + t * 0.03) * w;
          var y = (p.y - p.vy * p.life) * h;
          var g = ctx.createRadialGradient(x, y, 0, x, y, radius);
          g.addColorStop(0, "rgba(255,240,224," + alpha.toFixed(3) + ")");
          g.addColorStop(1, "rgba(255,240,224,0)");
          ctx.fillStyle = g;
          ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
        }
      }

      function kick() {
        if (!raf && !stopped && inView && tabVisible) {
          last = performance.now();
          raf = requestAnimationFrame(draw);
        }
      }

      var io = null;
      if ("IntersectionObserver" in window) {
        io = new IntersectionObserver(function (entries) {
          inView = entries[entries.length - 1].isIntersecting;
          if (inView) kick();
        });
        io.observe(canvas);
      }

      function onVis() {
        tabVisible = !document.hidden;
        if (tabVisible) kick();
      }
      document.addEventListener("visibilitychange", onVis);

      kick();

      return function stop() {
        stopped = true;
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        if (io) io.disconnect();
        if (ro) ro.disconnect();
        else window.removeEventListener("resize", resize);
        document.removeEventListener("visibilitychange", onVis);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      };
    }
  };
})();
