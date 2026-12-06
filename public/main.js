/* Envision General Contractors — main.js (no dependencies)
   1. dataLayer tracking: call_click, quote_click, form_view, form_submit
   2. Scroll-build hero: rAF-driven crossfade + parallax across 5 stages
*/
(function () {
  "use strict";

  /* =========================================================
     1. TRACKING
     Pushes to window.dataLayer only. No tracking IDs are installed;
     add your tag manager in index.html <head> when you have one.
     ========================================================= */
  var dataLayer = (window.dataLayer = window.dataLayer || []);
  function track(event, params) {
    var payload = { event: event };
    if (params) for (var k in params) payload[k] = params[k];
    dataLayer.push(payload);
  }
  window.envisionTrack = track;

  // call_click / quote_click on any element with data-track
  document.addEventListener("click", function (e) {
    var el = e.target.closest && e.target.closest("[data-track]");
    if (!el) return;
    track(el.getAttribute("data-track"), {
      cta_location: el.getAttribute("data-loc") || "",
      link_url: el.getAttribute("href") || ""
    });
  });

  // form_view: fires once when the lead-form slot is at least 40% visible
  var formSlot = document.querySelector("[data-form-slot]");
  if (formSlot && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) { track("form_view"); io.disconnect(); return; }
      }
    }, { threshold: 0.4 });
    io.observe(formSlot);
  }

  /* ----- FORM SUBMIT HOOK -------------------------------------------------
     Cross-origin embedded forms can't be observed directly. Use ONE of:
     a) The provider's "on submit" JS callback  -> call window.envisionFormSubmitted()
     b) The provider's postMessage events        -> set FORM_ORIGIN below and adjust
                                                    isSubmitMessage() to its docs
     c) A thank-you page redirect                -> fire form_submit on that page
     ----------------------------------------------------------------------- */
  var FORM_ORIGIN = ""; // [FORM_PROVIDER_ORIGIN] e.g. "https://forms.example.com"
  var submitted = false;
  window.envisionFormSubmitted = function (meta) {
    if (submitted) return; // de-dupe
    submitted = true;
    track("form_submit", meta || {});
  };
  function isSubmitMessage(data) {
    // Adjust to the provider's documented message shape.
    if (!data) return false;
    var str = typeof data === "string" ? data : JSON.stringify(data);
    return /submit/i.test(str);
  }
  window.addEventListener("message", function (e) {
    if (!FORM_ORIGIN || e.origin !== FORM_ORIGIN) return;
    if (isSubmitMessage(e.data)) window.envisionFormSubmitted({ form_provider: e.origin });
  });

  // Footer year
  var yr = document.querySelector("[data-year]");
  if (yr) yr.textContent = String(new Date().getFullYear());

  /* =========================================================
     2. SCROLL-BUILD HERO
     ========================================================= */
  var build = document.querySelector("[data-build]");
  if (!build) return;

  var track_ = build.querySelector(".build__track");
  var layers = Array.prototype.slice.call(build.querySelectorAll(".layer"));
  var lines = Array.prototype.slice.call(build.querySelectorAll(".stage-line"));
  var meter = build.querySelector(".build__meter-fill");
  var N = layers.length; // 5
  var reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Missing image -> hide it so the CSS gradient placeholder shows.
  layers.forEach(function (pic) {
    var img = pic.querySelector("img");
    img.addEventListener("error", function () { img.classList.add("is-missing"); });
  });

  function loadLayer(i) {
    var pic = layers[i];
    if (!pic || pic.dataset.loaded) return;
    pic.dataset.loaded = "1";
    var sources = pic.querySelectorAll("source[data-srcset]");
    for (var s = 0; s < sources.length; s++) {
      sources[s].srcset = sources[s].getAttribute("data-srcset");
      sources[s].removeAttribute("data-srcset");
    }
    var img = pic.querySelector("img[data-src]");
    if (img) { img.src = img.getAttribute("data-src"); img.removeAttribute("data-src"); }
  }
  layers[0].dataset.loaded = "1";


  var activeIdx = 0;
  function setActive(i) {
    if (i === activeIdx) return;
    lines[activeIdx] && lines[activeIdx].classList.remove("is-active");
    lines[i] && lines[i].classList.add("is-active");
    activeIdx = i;
  }

  // --- Static mode (reduced motion): show the finished home, no animation.
  function enableStatic() {
    build.classList.remove("is-animated");
    build.classList.add("is-static");
    document.documentElement.classList.remove("anim");
    loadLayer(N - 1);
    layers.forEach(function (l) { l.style.opacity = ""; l.style.transform = ""; });
    if (meter) meter.style.transform = "scaleX(1)";
    setActive(N - 1);
    stopListening();
  }

  // --- Animated mode
  var trackTop = 0, scrollable = 1, ticking = false, listening = false;

  function measure() {
    // Layout reads happen here only (load / resize), never per scroll frame.
    var rect = track_.getBoundingClientRect();
    trackTop = rect.top + window.pageYOffset;
    scrollable = Math.max(1, track_.offsetHeight - build.querySelector(".build__stage").offsetHeight);
  }

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function isAnimated() { return build.classList.contains("is-animated"); }

  function render() {
    ticking = false;
    if (!isAnimated()) return;
    var p = clamp((window.pageYOffset - trackTop) / scrollable, 0, 1);
    // Map to stage space 0..4, finishing slightly early so stage 5 holds.
    var s = clamp(p * (N - 1) * 1.12, 0, N - 1);

    for (var i = 0; i < N; i++) {
      // Layer i fades in over the window [i-0.8, i-0.3] of stage space.
      var o = i === 0 ? 1 : clamp((s - (i - 0.8)) / 0.5, 0, 1);
      // Gentle parallax: each layer drifts upward as you pass through it.
      var local = clamp(s - i + 1, 0, 2) / 2; // 0..1 around this stage
      var ty = (0.5 - local) * 3; // +1.5% .. -1.5%
      var sc = 1.04 + local * 0.03;
      var l = layers[i];
      l.style.opacity = o;
      l.style.transform = "translate3d(0," + ty.toFixed(3) + "%,0) scale(" + sc.toFixed(4) + ")";
    }
    if (meter) meter.style.transform = "scaleX(" + (s / (N - 1)).toFixed(4) + ")";
    setActive(clamp(Math.round(s), 0, N - 1));

    // Load on demand, two stages ahead of the current position, so each image
    // is decoded before its crossfade starts without fetching all five up front.
    var ahead = p > 0 ? Math.min(N - 1, Math.floor(s) + 2) : 0; // nothing extra until the visitor scrolls
    for (var j = 1; j <= ahead; j++) loadLayer(j);
  }

  function onScroll() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(render); }
  }
  function onResize() { measure(); onScroll(); }

  function startListening() {
    if (listening) return;
    listening = true;
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
  }
  function stopListening() {
    if (!listening) return;
    listening = false;
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onResize);
  }

  function enableAnimated() {
    build.classList.remove("is-static");
    build.classList.add("is-animated");
    document.documentElement.classList.add("anim");
    measure();
    startListening();
    render();
  }

  function applyMode() {
    if (reduceMQ.matches) enableStatic();
    else enableAnimated();
  }
  applyMode();
  if (reduceMQ.addEventListener) reduceMQ.addEventListener("change", applyMode);

  // After load, prefetch stage 2 when idle (the visitor's first scroll needs it).
  // Stages 3-5 load on demand from render().
  function scheduleRest() {
    if (!isAnimated()) return;
    var idle = window.requestIdleCallback || function (cb) { return setTimeout(cb, 200); };
    idle(function () { loadLayer(1); }, { timeout: 2500 });
  }
  if (document.readyState === "complete") scheduleRest();
  else window.addEventListener("load", function () {
    scheduleRest();
    if (isAnimated()) { measure(); onScroll(); } // fonts/images may have shifted the track
  });
})();
