/* UI shell, input, game loop, PWA — entry point */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const I18n = PM.I18n;

  function isStandalone() {
    return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  }
  function isIOS() {
    const ua = navigator.userAgent || "";
    return /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }

  I18n.init();

  const canvas = $("game");
  const game = new PM.Game(canvas);
  game.resize();

  const ui = {
    menu: $("menu"),
    hud: $("hud"),
    pause: $("pause"),
    gameover: $("gameover"),
    settings: $("settings"),
    confirm: $("confirm"),
    score: $("hud-score"),
    best: $("hud-best"),
    menuBest: $("menu-best"),
    menuBestValue: $("menu-best-value"),
    dragHint: $("drag-hint"),
    wandWrap: $("wand-wrap"),
    newBest: $("new-best"),
    goScore: $("go-score"),
    goBest: $("go-best"),
    btnContinue: $("btn-continue"),
    installHint: $("install-hint"),
    installText: $("install-hint-text"),
    nextCanvas: $("next-canvas"),
    goFace: $("go-face"),
    toast: $("toast"),
    langGrid: $("lang-grid"),
  };

  function paintMenuHero() {
    const host = $("menu-hero");
    host.innerHTML = "";
    const levels = [1, 4, 10, 3, 0];
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const level of levels) {
      const r = level === 10 ? 42 : 26;
      const img = PM.MochiArt.image(level, r, "happy", dpr);
      const side = PM.MochiArt.canvasSize(r);
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      c.style.width = side + "px";
      c.style.height = side + "px";
      if (level === 10) c.style.transform = "translateY(-10px)";
      else c.style.transform = "translateY(6px)";
      c.getContext("2d").drawImage(img, 0, 0);
      host.appendChild(c);
    }
  }

  function paintNext() {
    const c = ui.nextCanvas;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = 46, cssH = 34;
    c.width = cssW * dpr;
    c.height = cssH * dpr;
    c.style.width = cssW + "px";
    c.style.height = cssH + "px";
    const ctx = c.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    const r = 15;
    const img = PM.MochiArt.image(game.nextLevel, r, "happy", dpr);
    const side = PM.MochiArt.canvasSize(r);
    ctx.drawImage(img, (cssW - side) / 2, (cssH - side) / 2 + 2, side, side);
  }

  function paintGoFace() {
    const c = ui.goFace;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = 34;
    const side = PM.MochiArt.canvasSize(r);
    c.width = side * dpr;
    c.height = side * dpr;
    c.style.width = side + "px";
    c.style.height = side + "px";
    const ctx = c.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, side, side);
    const img = PM.MochiArt.image(1, r, "dizzy", dpr);
    ctx.drawImage(img, 0, 0, side, side);
  }

  function refreshLang() {
    I18n.apply(document);
    document.title = I18n.t("app.title");
    ui.installText.textContent = I18n.t("hint.install");
    buildLangGrid();
  }

  function buildLangGrid() {
    ui.langGrid.innerHTML = "";
    for (const lang of I18n.langs) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = lang.label;
      b.className = lang.id === I18n.lang ? "active" : "";
      b.addEventListener("click", () => {
        PM.Feedback.tap();
        I18n.setLanguage(lang.id);
        refreshLang();
        sync();
      });
      ui.langGrid.appendChild(b);
    }
  }

  function showInstallHint() {
    const seen = PM.storageBool(PM.Keys.hasSeenInstallHint, false);
    if (!isIOS() || isStandalone() || seen) {
      ui.installHint.classList.add("hidden");
      return;
    }
    ui.installText.textContent = I18n.t("hint.install");
    ui.installHint.classList.remove("hidden");
  }

  function sync() {
    const st = game.getState();
    const playing = st.phase === "playing" || st.phase === "gameOver";
    ui.menu.classList.toggle("hidden", st.phase !== "menu");
    ui.hud.classList.toggle("hidden", !playing);
    ui.pause.classList.toggle("hidden", !(st.phase === "playing" && st.isPaused));
    ui.gameover.classList.toggle("hidden", st.phase !== "gameOver");

    ui.score.textContent = String(st.score);
    ui.best.textContent = String(st.best);
    ui.goScore.textContent = String(st.score);
    ui.goBest.textContent = String(st.best);

    if (st.best > 0) {
      ui.menuBest.classList.remove("hidden");
      ui.menuBestValue.textContent = String(st.best);
    } else {
      ui.menuBest.classList.add("hidden");
    }

    ui.dragHint.classList.toggle("hidden", !(st.phase === "playing" && !st.isPaused && game.showHint));
    ui.wandWrap.classList.toggle("hidden", !(st.phase === "playing" && !st.isPaused && !st.cleanUsed));
    ui.btnContinue.classList.toggle("hidden", !(st.phase === "gameOver" && !st.continueUsed));
    ui.newBest.classList.toggle("hidden", !(st.phase === "gameOver" && game.isNewBest));

    if (playing) paintNext();
    if (st.phase === "gameOver") paintGoFace();
  }

  game.on(sync);
  refreshLang();
  paintMenuHero();
  showInstallHint();
  sync();

  $("toggle-sound").checked = PM.storageBool(PM.Keys.soundOn, true);
  $("toggle-haptics").checked = PM.storageBool(PM.Keys.hapticsOn, true);
  $("toggle-sound").addEventListener("change", (e) => {
    PM.setStorageBool(PM.Keys.soundOn, e.target.checked);
    if (e.target.checked) PM.Feedback.tap();
  });
  $("toggle-haptics").addEventListener("change", (e) => {
    PM.setStorageBool(PM.Keys.hapticsOn, e.target.checked);
    if (e.target.checked) PM.Feedback.tap();
  });

  function openSettings() {
    PM.Feedback.tap();
    refreshLang();
    ui.settings.classList.remove("hidden");
  }
  function closeSettings() {
    PM.Feedback.tap();
    ui.settings.classList.add("hidden");
  }

  $("btn-play").addEventListener("click", () => { PM.Feedback.unlock(); PM.Feedback.tap(); game.play(); });
  $("btn-settings").addEventListener("click", openSettings);
  $("btn-pause-settings").addEventListener("click", openSettings);
  $("btn-settings-done").addEventListener("click", closeSettings);
  ui.settings.addEventListener("click", (e) => { if (e.target === ui.settings) closeSettings(); });
  $("btn-pause").addEventListener("click", () => { PM.Feedback.tap(); game.pause(); });
  $("btn-resume").addEventListener("click", () => { PM.Feedback.tap(); game.resume(); });
  $("btn-restart").addEventListener("click", () => { PM.Feedback.tap(); game.restart(); });
  $("btn-pause-home").addEventListener("click", () => { PM.Feedback.tap(); game.goHome(); paintMenuHero(); showInstallHint(); });
  $("btn-retry").addEventListener("click", () => { PM.Feedback.tap(); game.play(); });
  $("btn-home").addEventListener("click", () => { PM.Feedback.tap(); game.goHome(); paintMenuHero(); showInstallHint(); });
  $("btn-continue").addEventListener("click", () => { PM.Feedback.tap(); game.continueAfterReward(); });
  $("btn-wand").addEventListener("click", () => {
    PM.Feedback.tap();
    I18n.apply(ui.confirm);
    ui.confirm.classList.remove("hidden");
  });
  $("btn-clean-use").addEventListener("click", () => {
    ui.confirm.classList.add("hidden");
    game.clearSmallMochi();
  });
  $("btn-clean-cancel").addEventListener("click", () => {
    PM.Feedback.tap();
    ui.confirm.classList.add("hidden");
  });
  $("btn-install-dismiss").addEventListener("click", () => {
    PM.setStorageBool(PM.Keys.hasSeenInstallHint, true);
    ui.installHint.classList.add("hidden");
  });
  $("btn-share").addEventListener("click", async () => {
    PM.Feedback.tap();
    const text = I18n.t("share.text", { score: game.score });
    try {
      if (navigator.share) {
        await navigator.share({ text: text, title: I18n.t("app.title") });
        return;
      }
    } catch (err) {
      if (err && err.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(text);
      toast(I18n.t("share.copied"));
    } catch (_) {
      toast(text);
    }
  });

  let toastTimer = 0;
  function toast(msg) {
    ui.toast.textContent = msg;
    ui.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ui.toast.classList.remove("show"), 1800);
  }

  // Pause when the tab goes to the background
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) game.pause();
  });

  // Prevent iOS bounce / pinch / double-tap zoom / pull-to-refresh
  const prevent = (e) => { e.preventDefault(); };
  document.addEventListener("gesturestart", prevent, { passive: false });
  document.addEventListener("gesturechange", prevent, { passive: false });
  document.addEventListener("gestureend", prevent, { passive: false });
  document.addEventListener("touchmove", (e) => {
    if (e.target.closest && e.target.closest(".sheet")) return;
    e.preventDefault();
  }, { passive: false });
  let lastTouchEnd = 0;
  document.addEventListener("touchend", (e) => {
    const now = Date.now();
    if (now - lastTouchEnd < 300) e.preventDefault();
    lastTouchEnd = now;
  }, { passive: false });

  function eventOnCanvas(target) {
    if (!target) return true;
    if (target === canvas || target === document.getElementById("app") || target === document.body) return true;
    const overlays = document.getElementById("overlays");
    if (target === overlays) return true;
    // HUD spacer / score are not interactive (pointer-events none) but the event
    // may land on hud when the jar is visible underneath — only treat as canvas
    // if no button/control is the target.
    if (target.closest && target.closest("button, .sheet, .card, #menu, #pause, #gameover, #settings, #confirm, a, input, label")) {
      return false;
    }
    return true;
  }

  function point(e) {
    if (e.touches && e.touches[0]) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
    if (e.changedTouches && e.changedTouches[0]) return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
    return { x: e.clientX, y: e.clientY };
  }

  canvas.addEventListener("pointerdown", (e) => {
    PM.Feedback.unlock();
    if (!eventOnCanvas(e.target)) return;
    if (game.phase !== "playing" || game.isPaused) return;
    canvas.setPointerCapture(e.pointerId);
    const p = point(e);
    game.pointerStart(p.x, p.y);
    e.preventDefault();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!game.pointerDown) return;
    const p = point(e);
    game.pointerMove(p.x, p.y);
    e.preventDefault();
  });
  function endPointer(e) {
    if (!game.pointerDown) return;
    const p = point(e);
    game.pointerEnd(p.x, p.y);
  }
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);

  // Also listen on overlays during a drag that started on the canvas, in case
  // the pointer leaves the canvas element (it shouldn't — canvas is fullscreen).
  window.addEventListener("pointerup", (e) => {
    if (game.pointerDown) endPointer(e);
  });

  // Game loop — rAF, dt capped like GameScene.swift (max 1/20s)
  let last = 0;
  function frame(now) {
    const t = now / 1000;
    let dt = last ? t - last : 0;
    last = t;
    if (dt < 0) dt = 0;
    if (dt > 1 / 20) dt = 1 / 20;
    // Two substeps when a frame is chunky, to keep stacks stable at 60/120 Hz
    if (dt > 1 / 80) {
      const n = 2;
      const step = dt / n;
      for (let i = 0; i < n; i++) game.update(step);
    } else {
      game.update(dt);
    }
    game.draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Register service worker (same-origin, relative path — works on Pages subpaths)
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }

  // Public API for tests / debugging
  globalThis.PuniMochi = {
    game,
    play() { game.play(); },
    dropAt(x) { game.moveAim(x); return game.dropCurrent(); },
    setQueue(current, next, hold) { game.setQueue(current, next, hold); },
    getState() { return game.getState(); },
    continueOnce() { game.continueAfterReward(); },
    clean() { game.clearSmallMochi(); },
    version: "1.0-web",
  };
})();
