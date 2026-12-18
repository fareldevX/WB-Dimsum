/* ==========================================================================
   WB Dimsum — tilt 3D mengikuti kursor (CSS perspective + rAF)
   Hanya untuk pointer halus (mouse/trackpad). Tanpa dependensi, dan rAF hanya
   berjalan selama kartu bergerak. init() mengembalikan fungsi pembersih.
   ========================================================================== */
(function () {
  "use strict";

  var WB = (window.WB = window.WB || {});

  WB.tilt = {
    init: function () {
      var cleanups = [];

      document.querySelectorAll("[data-tilt]").forEach(function (host) {
        var target = host.querySelector(".media");
        if (!target || target.classList.contains("is-broken")) return;

        var max = host.classList.contains("craft__media") ? 5 : 6; // derajat
        var glare = document.createElement("div");
        glare.className = "media__glare";
        glare.setAttribute("aria-hidden", "true");
        target.appendChild(glare);

        var cur = { rx: 0, ry: 0 };
        var goal = { rx: 0, ry: 0 };
        var raf = 0;

        function frame() {
          cur.rx += (goal.rx - cur.rx) * 0.12;
          cur.ry += (goal.ry - cur.ry) * 0.12;
          target.style.transform =
            "perspective(900px) rotateX(" + cur.rx.toFixed(2) + "deg) rotateY(" + cur.ry.toFixed(2) + "deg)";
          var settled = Math.abs(goal.rx - cur.rx) < 0.02 && Math.abs(goal.ry - cur.ry) < 0.02;
          if (settled) {
            raf = 0;
            if (goal.rx === 0 && goal.ry === 0) {
              target.style.transform = "";
              target.style.willChange = "";
            }
          } else {
            raf = requestAnimationFrame(frame);
          }
        }
        function go() {
          if (!raf) raf = requestAnimationFrame(frame);
        }

        function onMove(e) {
          if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
          var r = target.getBoundingClientRect();
          var nx = (e.clientX - r.left) / r.width; // 0..1
          var ny = (e.clientY - r.top) / r.height;
          goal.ry = (nx - 0.5) * 2 * max;
          goal.rx = -(ny - 0.5) * 2 * max;
          glare.style.setProperty("--gx", nx * 100 + "%");
          glare.style.setProperty("--gy", ny * 100 + "%");
          glare.style.opacity = "1";
          target.style.willChange = "transform";
          go();
        }
        function onLeave() {
          goal.rx = 0;
          goal.ry = 0;
          glare.style.opacity = "0";
          go();
        }

        host.addEventListener("pointermove", onMove);
        host.addEventListener("pointerleave", onLeave);

        cleanups.push(function () {
          host.removeEventListener("pointermove", onMove);
          host.removeEventListener("pointerleave", onLeave);
          if (raf) cancelAnimationFrame(raf);
          target.style.transform = "";
          target.style.willChange = "";
          if (glare.parentNode) glare.parentNode.removeChild(glare);
        });
      });

      return function destroy() {
        cleanups.forEach(function (fn) {
          fn();
        });
        cleanups = [];
      };
    }
  };
})();
