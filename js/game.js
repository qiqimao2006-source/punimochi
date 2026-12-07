/* Game scene, entities, loop — port of GameScene.swift / GameModel.swift */
(function (global) {
  "use strict";

  const PHASE = { menu: "menu", playing: "playing", gameOver: "gameOver" };

  class Particle {
    constructor(x, y, color, unit) {
      const angle = Math.random() * Math.PI * 2;
      const dist = (0.4 + Math.random() * 0.6);
      const spread = this.spread;
      this.x = x;
      this.y = y;
      this.vx = Math.cos(angle);
      this.vy = Math.sin(angle);
      this.dist = dist;
      this.color = color;
      this.size = (5 + Math.random() * 6) * unit;
      this.life = 0;
      this.duration = 0.45;
      this.spread = 0; // set by caller
    }
  }

  class Mochi {
    constructor(level, radius) {
      this.level = level;
      this.radius = radius;
      this.body = new PM.Body(0, 0, radius);
      this.isMerging = false;
      this.bornTime = 0;
      this.overLineSince = null;
      this.mood = "happy";
      this.scale = 1;
      this.alpha = 1;
      this.hasPhysics = false;
      this.blinkT = 2.8 + (Math.random() * 3 - 1.5);
      this.blinkUntil = 0;
      this.anim = null; // { type, t, dur, from, to, ... }
      this.pendingRemove = false;
      this.removeIn = 0;
    }
    get x() { return this.body.x; }
    get y() { return this.body.y; }
    set x(v) { this.body.x = v; }
    set y(v) { this.body.y = v; }
    setMood(mood) {
      this.mood = mood;
      if (mood === "happy") this.blinkT = 2.8 + (Math.random() * 3 - 1.5);
    }
    startBlinking() {
      this.mood = "happy";
      this.blinkT = 2.8 + (Math.random() * 3 - 1.5);
    }
  }

  class Game {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: false, desynchronized: true });
      this.phase = PHASE.menu;
      this.score = 0;
      this.best = PM.storageInt(PM.Keys.bestScore, 0);
      this.isNewBest = false;
      this.bestAtStart = 0;
      this.nextLevel = 0;
      this.currentLevel = 0;
      this.continueUsed = false;
      this.cleanUsed = false;
      this.isPaused = false;
      this.showHint = false;
      this.mergeCount = 0;

      this.world = new PM.PhysicsWorld();
      this.mochi = [];
      this.preview = null;
      this.fx = [];
      this.floaters = [];

      this.unit = 1;
      this.leftX = 0;
      this.rightX = 0;
      this.floorY = 0;
      this.topY = 0;
      this.dropY = 0;
      this.width = 0;
      this.height = 0;
      this.dpr = 1;
      this.safe = { top: 0, right: 0, bottom: 0, left: 0 };
      this.bg = null;
      this.bgKey = "";
      this.dangerState = 0;
      this.dangerPulse = 0;
      this.aimX = 0;
      this.canDrop = false;
      this.dropCount = 0;
      this.gameTime = 0;
      this.lastScan = 0;
      this.cooldown = 0;
      this.isGameOver = false;
      this.isRunning = false;
      this.pointerDown = false;
      this.needsLayout = true;
      this.listeners = [];
      this.queuedForce = null; // for tests: {current, next}

      this._onResize = () => { this.needsLayout = true; };
      window.addEventListener("resize", this._onResize);
      window.addEventListener("orientationchange", this._onResize);
    }

    on(fn) { this.listeners.push(fn); }
    emit() { for (const fn of this.listeners) fn(this); }

    measureSafeArea() {
      const s = getComputedStyle(document.documentElement);
      const read = (name) => {
        const v = getComputedStyle(document.documentElement).getPropertyValue(name);
        return parseFloat(v) || 0;
      };
      // Use a probe for env() values
      if (!this._probe) {
        this._probe = document.createElement("div");
        this._probe.style.cssText = "position:fixed;pointer-events:none;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)";
        document.body.appendChild(this._probe);
      }
      const cs = getComputedStyle(this._probe);
      this.safe = {
        top: parseFloat(cs.paddingTop) || 0,
        right: parseFloat(cs.paddingRight) || 0,
        bottom: parseFloat(cs.paddingBottom) || 0,
        left: parseFloat(cs.paddingLeft) || 0,
      };
    }

    resize() {
      const oldUnit = this.unit;
      const oldLeft = this.leftX;
      const oldFloor = this.floorY;
      const cssW = Math.max(1, window.innerWidth);
      const cssH = Math.max(1, window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      this.dpr = dpr;
      this.width = cssW;
      this.height = cssH;
      this.canvas.width = Math.ceil(cssW * dpr);
      this.canvas.height = Math.ceil(cssH * dpr);
      this.canvas.style.width = cssW + "px";
      this.canvas.style.height = cssH + "px";
      this.measureSafeArea();
      this.layoutWorld();
      if (this.isRunning && oldUnit > 0 && Math.abs(this.unit - oldUnit) + Math.abs(this.leftX - oldLeft) + Math.abs(this.floorY - oldFloor) > 0.01) {
        const s = this.unit / oldUnit;
        const remap = (m) => {
          m.x = this.leftX + (m.x - oldLeft) * s;
          m.y = this.floorY - (oldFloor - m.y) * s;
          m.radius = this.radiusFor(m.level);
          const b = m.body;
          b.x = m.x;
          b.y = m.y;
          b.radius = m.radius;
          b.mass = Math.PI * b.radius * b.radius;
          b.invMass = 1 / b.mass;
          b.inertia = 0.5 * b.mass * b.radius * b.radius;
          b.invI = 1 / b.inertia;
          b.vx *= s;
          b.vy *= s;
        };
        for (const m of this.mochi) remap(m);
        if (this.preview) {
          this.preview.radius = this.radiusFor(this.preview.level);
          this.preview.body.radius = this.preview.radius;
          this.preview.x = this.clampX(this.aimX, this.preview.radius);
          this.preview.y = this.dropY;
        }
      }
      this.needsLayout = false;
    }

    layoutWorld() {
      const sizeW = this.width;
      const sizeH = this.height;
      const jarWidth = Math.min(sizeW - 28, 420);
      this.unit = jarWidth / PM.GameRules.designWidth;
      this.leftX = (sizeW - jarWidth) / 2;
      this.rightX = this.leftX + jarWidth;
      this.dropY = this.safe.top + 118;
      this.topY = this.dropY + 58 * this.unit;
      const minFloorFromBottom = this.safe.bottom + 58;
      const maxJarH = sizeH - this.topY - minFloorFromBottom;
      const jarHeight = Math.min(maxJarH, jarWidth * 1.38);
      this.floorY = this.topY + jarHeight;
      this.world.setJar(this.leftX, this.rightX, this.floorY, 20 * this.unit, -400);
      const bgKey = sizeW + "x" + sizeH + "@" + this.dpr;
      if (this.bgKey !== bgKey) {
        this.bg = PM.MochiArt.background(sizeW, sizeH, this.dpr);
        this.bgKey = bgKey;
      }
      if (this.preview) {
        this.preview.radius = this.radiusFor(this.preview.level);
        this.preview.body.radius = this.preview.radius;
        this.preview.x = this.clampX(this.aimX, this.preview.radius);
        this.preview.y = this.dropY;
      }
    }

    radiusFor(level) {
      return PM.GameRules.tiers[level].radius * this.unit;
    }
    clampX(x, r) {
      return Math.min(Math.max(x, this.leftX + r + 2), this.rightX - r - 2);
    }

    play() {
      this.bestAtStart = this.best;
      this.isNewBest = false;
      this.continueUsed = false;
      this.cleanUsed = false;
      this.isPaused = false;
      this.score = 0;
      this.mergeCount = 0;
      this.showHint = !PM.storageBool(PM.Keys.hasSeenHint, false);
      PM.setStorageBool(PM.Keys.hasSeenHint, true);
      this.startNewGame();
      this.phase = PHASE.playing;
      this.emit();
    }

    startNewGame() {
      this.world.clear();
      this.mochi = [];
      this.fx = [];
      this.floaters = [];
      this.preview = null;
      this.layoutWorld();
      this.score = 0;
      this.dropCount = 0;
      this.gameTime = 0;
      this.lastScan = 0;
      this.cooldown = 0;
      this.isGameOver = false;
      this.isRunning = true;
      this.dangerState = 0;
      this.dangerPulse = 0;
      if (this.queuedForce) {
        this.currentLevel = this.queuedForce.current;
        this.nextLevel = this.queuedForce.next;
      } else {
        this.currentLevel = PM.GameRules.randomSpawnLevel(0);
        this.nextLevel = PM.GameRules.randomSpawnLevel(1);
      }
      this.aimX = this.width / 2;
      this.canDrop = true;
      this.spawnPreview();
    }

    endGame() {
      this.isRunning = false;
      this.isGameOver = false;
      this.isPaused = false;
      this.preview = null;
      this.world.clear();
      this.mochi = [];
      this.fx = [];
      this.floaters = [];
      this.dangerState = 0;
      this.phase = PHASE.menu;
      this.emit();
    }

    pause() {
      if (this.phase !== PHASE.playing || this.isGameOver) return;
      this.isPaused = true;
      this.emit();
    }
    resume() {
      this.isPaused = false;
      this.emit();
    }
    restart() {
      this.isPaused = false;
      this.play();
    }
    goHome() {
      this.endGame();
    }

    addScore(n) {
      this.score += n;
      if (this.score > 0) this.showHint = false;
      if (this.score > this.best) {
        this.best = this.score;
        localStorage.setItem(PM.Keys.bestScore, String(this.best));
      }
      this.emit();
    }

    continueAfterReward() {
      if (!this.isRunning || !this.isGameOver || this.continueUsed) return;
      const unit = this.unit;
      for (const m of this.mochi.slice()) {
        if (m.level <= PM.GameRules.continueClearsUpToLevel || m.y - m.radius < this.topY + 6 * unit) {
          this.poof(m);
        } else {
          m.overLineSince = null;
          m.bornTime = this.gameTime;
          m.setMood("happy");
        }
      }
      this.continueUsed = true;
      this.isGameOver = false;
      this.dangerState = 0;
      this.canDrop = true;
      this.phase = PHASE.playing;
      this.spawnPreview();
      this.emit();
    }

    clearSmallMochi() {
      if (!this.isRunning || this.isGameOver || this.cleanUsed) return;
      this.cleanUsed = true;
      for (const m of this.mochi.slice()) {
        if (m.level <= PM.GameRules.cleanClearsUpToLevel) this.poof(m);
      }
      PM.Feedback.clean();
      this.emit();
    }

    spawnPreview() {
      if (!this.isRunning || this.isGameOver) return;
      const r = this.radiusFor(this.currentLevel);
      const node = new Mochi(this.currentLevel, r);
      node.x = this.clampX(this.aimX, r);
      node.y = this.dropY;
      node.hasPhysics = false;
      node.scale = 0.3;
      node.anim = { kind: "spawn", t: 0, dur: 0.15 };
      node.startBlinking();
      this.preview = node;
    }

    moveAim(x) {
      if (!this.isRunning || this.isGameOver) return;
      this.aimX = x;
      if (this.preview) {
        this.preview.x = this.clampX(x, this.preview.radius);
      }
    }

    dropCurrent() {
      if (!this.isRunning || this.isGameOver || !this.canDrop || !this.preview) return false;
      this.canDrop = false;
      const node = this.preview;
      this.preview = null;
      node.bornTime = this.gameTime;
      node.hasPhysics = true;
      node.scale = 1;
      node.anim = null;
      node.body.vy = 80;
      node.body.omega = -0.8 + Math.random() * 1.6;
      this.world.add(node.body);
      this.mochi.push(node);
      this.dropCount += 1;
      this.cooldown = PM.GameRules.dropCooldown;
      PM.Feedback.drop();
      return true;
    }

    advanceQueue() {
      if (!this.isRunning || this.isGameOver) return;
      this.currentLevel = this.nextLevel;
      if (this.queuedForce && this.queuedForce.hold) {
        this.nextLevel = this.queuedForce.next;
      } else {
        this.nextLevel = PM.GameRules.randomSpawnLevel(this.dropCount + 1);
      }
      this.canDrop = true;
      this.spawnPreview();
      this.emit();
    }

    queueMerge(a, b) {
      if (!this.isRunning || this.isGameOver) return;
      if (a === b || a.level !== b.level) return;
      if (a.isMerging || b.isMerging) return;
      if (!a.hasPhysics || !b.hasPhysics) return;
      a.isMerging = true;
      b.isMerging = true;
      this.merge(a, b);
    }

    merge(a, b) {
      const level = a.level;
      const posX = (a.x + b.x) / 2;
      const posY = (a.y + b.y) / 2;
      const va = a.body, vb = b.body;
      const color = PM.cssRGB(PM.GameRules.tiers[level].base);
      this.removeMochi(a, false);
      this.removeMochi(b, false);

      let gained;
      if (level >= PM.GameRules.maxLevel) {
        gained = PM.GameRules.kingPairBonus;
        this.burst(posX, posY, color, 30, 160 * this.unit);
        PM.Feedback.king();
      } else {
        const newLevel = level + 1;
        const r = this.radiusFor(newLevel);
        const n = new Mochi(newLevel, r);
        n.x = this.clampX(posX, r);
        n.y = Math.min(posY, this.floorY - r);
        n.bornTime = this.gameTime;
        n.hasPhysics = true;
        n.body.vx = (va.vx + vb.vx) / 2;
        n.body.vy = (va.vy + vb.vy) / 2 - 30;
        n.scale = 0.6;
        n.anim = { kind: "pop", t: 0 };
        n.startBlinking();
        this.world.add(n.body);
        this.mochi.push(n);
        gained = PM.GameRules.pointsForCreating(newLevel);
        this.burst(posX, posY, PM.cssRGB(PM.GameRules.tiers[newLevel].base), 8 + newLevel, (40 + newLevel * 8) * this.unit);
        PM.Feedback.merge(newLevel);
      }
      this.mergeCount += 1;
      this.addScore(gained);
      this.floaters.push({
        text: "+" + gained,
        x: posX,
        y: posY,
        t: 0,
        dur: 0.7,
      });
    }

    removeMochi(m, animate) {
      m.isMerging = true;
      if (m.hasPhysics) this.world.remove(m.body);
      m.hasPhysics = false;
      const i = this.mochi.indexOf(m);
      if (i >= 0) this.mochi.splice(i, 1);
    }

    poof(m) {
      this.burst(m.x, m.y, PM.cssRGB(PM.GameRules.tiers[m.level].base), 8, 40 * this.unit);
      if (m.hasPhysics) this.world.remove(m.body);
      m.hasPhysics = false;
      m.isMerging = true;
      m.anim = { kind: "poof", t: 0, dur: 0.18, startScale: m.scale, startAlpha: m.alpha };
    }

    burst(x, y, color, count, spread) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = (0.4 + Math.random() * 0.6) * spread;
        this.fx.push({
          x, y,
          tx: Math.cos(angle) * dist,
          ty: Math.sin(angle) * dist,
          color,
          size: (5 + Math.random() * 6) * this.unit,
          t: 0,
          dur: 0.45,
        });
      }
    }

    scanTouchingPairs() {
      const list = this.mochi;
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        if (a.isMerging || !a.hasPhysics) continue;
        for (let j = i + 1; j < list.length; j++) {
          const b = list[j];
          if (b.isMerging || !b.hasPhysics) continue;
          if (a.level !== b.level) continue;
          const dx = b.x - a.x, dy = b.y - a.y;
          const min = a.radius + b.radius + 0.5;
          if (dx * dx + dy * dy <= min * min) this.queueMerge(a, b);
        }
      }
    }

    triggerGameOver() {
      if (this.isGameOver) return;
      this.isGameOver = true;
      this.canDrop = false;
      this.preview = null;
      this.cooldown = 0;
      this.isNewBest = this.score > this.bestAtStart && this.score > 0;
      for (const m of this.mochi) m.setMood("dizzy");
      PM.Feedback.gameOver();
      this.phase = PHASE.gameOver;
      this.emit();
    }

    update(dt) {
      if (this.needsLayout) this.resize();
      if (!this.isRunning || this.isPaused) return;

      this.gameTime += dt;

      // Animations always run (even on game over, for poof / dizzy already set)
      this.updateAnims(dt);

      if (this.isGameOver) return;

      if (this.cooldown > 0) {
        this.cooldown -= dt;
        if (this.cooldown <= 0) {
          this.cooldown = 0;
          this.advanceQueue();
        }
      }

      const contacts = this.world.step(dt);
      for (const [ba, bb] of contacts) {
        const a = this._mochiOf(ba);
        const b = this._mochiOf(bb);
        if (a && b) this.queueMerge(a, b);
      }

      let state = 0;
      for (const m of this.mochi.slice()) {
        if (!m.hasPhysics || m.isMerging) continue;
        if (m.y > this.floorY + 80 || m.x < this.leftX - 60 || m.x > this.rightX + 60) {
          this.removeMochi(m, false);
          continue;
        }
        const top = m.y - m.radius; // smaller Y is higher (toward danger line / drop)
        const settled = this.gameTime - m.bornTime > PM.GameRules.dropGrace;
        if (settled && top < this.topY) {
          const since = m.overLineSince == null ? this.gameTime : m.overLineSince;
          m.overLineSince = since;
          state = 2;
          if (this.gameTime - since > PM.GameRules.overLineLimit) {
            this.triggerGameOver();
            return;
          }
        } else {
          m.overLineSince = null;
          if (settled && top < this.topY + 40 * this.unit) state = Math.max(state, 1);
        }
      }
      this.dangerState = state;
      if (state === 2) this.dangerPulse += dt;

      if (this.gameTime - this.lastScan > 0.3) {
        this.lastScan = this.gameTime;
        this.scanTouchingPairs();
      }
    }

    _mochiOf(body) {
      for (const m of this.mochi) if (m.body === body) return m;
      return null;
    }

    updateAnims(dt) {
      for (const m of this.mochi) {
        this._tickMochiAnim(m, dt);
      }
      if (this.preview) this._tickMochiAnim(this.preview, dt);

      // remove poofed
      this.mochi = this.mochi.filter((m) => {
        if (m.anim && m.anim.kind === "poof" && m.anim.t >= m.anim.dur) return false;
        return true;
      });

      for (const p of this.fx) p.t += dt;
      this.fx = this.fx.filter((p) => p.t < p.dur);
      for (const f of this.floaters) f.t += dt;
      this.floaters = this.floaters.filter((f) => f.t < f.dur);
    }

    _tickMochiAnim(m, dt) {
      if (m.mood === "happy" || m.mood === "blink") {
        if (m.mood !== "dizzy") {
          if (m.blinkUntil > 0) {
            m.blinkUntil -= dt;
            m.mood = "blink";
            if (m.blinkUntil <= 0) {
              m.mood = "happy";
              m.blinkT = 2.8 + (Math.random() * 3 - 1.5);
            }
          } else {
            m.blinkT -= dt;
            if (m.blinkT <= 0) {
              m.mood = "blink";
              m.blinkUntil = 0.13;
            }
          }
        }
      }
      const a = m.anim;
      if (!a) return;
      a.t += dt;
      if (a.kind === "spawn") {
        const u = Math.min(1, a.t / a.dur);
        m.scale = 0.3 + 0.7 * u;
        if (u >= 1) { m.scale = 1; m.anim = null; }
      } else if (a.kind === "pop") {
        // 0.6 → 1.12 (0.1) → 0.95 (0.07) → 1.0 (0.06)
        const t = a.t;
        if (t < 0.1) m.scale = 0.6 + (1.12 - 0.6) * (t / 0.1);
        else if (t < 0.17) m.scale = 1.12 + (0.95 - 1.12) * ((t - 0.1) / 0.07);
        else if (t < 0.23) m.scale = 0.95 + (1.0 - 0.95) * ((t - 0.17) / 0.06);
        else { m.scale = 1; m.anim = null; }
      } else if (a.kind === "poof") {
        const u = Math.min(1, a.t / a.dur);
        m.scale = (a.startScale || 1) * (1 - 0.9 * u);
        m.alpha = (a.startAlpha || 1) * (1 - u);
      }
    }

    easeOut(u) { return 1 - (1 - u) * (1 - u); }

    draw() {
      const ctx = this.ctx;
      const dpr = this.dpr;
      const w = this.width;
      const h = this.height;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (this.bg) ctx.drawImage(this.bg, 0, 0, w, h);
      else {
        ctx.fillStyle = PM.Palette.skyBottom;
        ctx.fillRect(0, 0, w, h);
      }

      this.drawJar(ctx);
      if (this.phase !== PM.PHASE.menu) {
        if (this.preview && !this.isPaused && !this.isGameOver) this.drawGuide(ctx);
        this.drawDanger(ctx);
      }

      const list = this.mochi.slice().sort((a, b) => a.y - b.y);
      for (const m of list) this.drawMochi(ctx, m);
      if (this.preview) this.drawMochi(ctx, this.preview);

      this.drawParticles(ctx);
      this.drawFloaters(ctx);
      this.drawEvolutionStrip(ctx);
    }

    drawJar(ctx) {
      const L = this.leftX, R = this.rightX, F = this.floorY, T = this.topY;
      const cr = 20 * this.unit;
      const rimTop = T - 10 * this.unit;
      ctx.beginPath();
      ctx.moveTo(L, rimTop);
      ctx.lineTo(L, F - cr);
      ctx.arcTo(L, F, R, F, cr);
      ctx.arcTo(R, F, R, rimTop, cr);
      ctx.lineTo(R, rimTop);
      ctx.closePath();
      ctx.fillStyle = PM.Palette.jarFill;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(L, rimTop);
      ctx.lineTo(L, F - cr);
      ctx.arcTo(L, F, R, F, cr);
      ctx.arcTo(R, F, R, rimTop, cr);
      ctx.lineTo(R, rimTop);
      ctx.strokeStyle = PM.Palette.jarStroke;
      ctx.lineWidth = 5 * this.unit;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
    }

    drawGuide(ctx) {
      if (!this.preview) return;
      const x = this.preview.x;
      ctx.save();
      ctx.strokeStyle = PM.Palette.jarStroke;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 2;
      ctx.setLineDash([4 * this.unit, 6 * this.unit]);
      ctx.beginPath();
      ctx.moveTo(x, this.dropY);
      ctx.lineTo(x, this.floorY);
      ctx.stroke();
      ctx.restore();
    }

    drawDanger(ctx) {
      let alpha = 0.3;
      if (this.dangerState === 1) alpha = 0.7;
      else if (this.dangerState === 2) {
        const p = (Math.sin(this.dangerPulse / 0.18 * Math.PI) + 1) / 2;
        alpha = 0.25 + 0.75 * p;
      }
      ctx.save();
      ctx.strokeStyle = PM.Palette.danger;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 3 * this.unit;
      ctx.setLineDash([10 * this.unit, 8 * this.unit]);
      ctx.beginPath();
      ctx.moveTo(this.leftX + 6 * this.unit, this.topY);
      ctx.lineTo(this.rightX - 6 * this.unit, this.topY);
      ctx.stroke();
      ctx.restore();
    }

    drawMochi(ctx, m) {
      const img = PM.MochiArt.image(m.level, m.radius, m.mood, this.dpr);
      const side = PM.MochiArt.canvasSize(m.radius) * m.scale;
      ctx.save();
      ctx.globalAlpha = m.alpha;
      ctx.translate(m.x, m.y);
      if (m.hasPhysics) ctx.rotate(m.body.angle);
      ctx.drawImage(img, -side / 2, -side / 2, side, side);
      ctx.restore();
    }

    drawParticles(ctx) {
      for (const p of this.fx) {
        const u = Math.min(1, p.t / p.dur);
        const e = this.easeOut(u);
        const x = p.x + p.tx * e;
        const y = p.y + p.ty * e;
        const s = p.size * (1 - 0.7 * u);
        ctx.globalAlpha = 1 - u;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.5, s / 2), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    drawFloaters(ctx) {
      for (const f of this.floaters) {
        const u = Math.min(1, f.t / f.dur);
        const e = this.easeOut(u);
        const y = f.y - 46 * this.unit * e;
        const alpha = u < 0.5 ? 1 : 1 - (u - 0.5) / 0.5;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = PM.Palette.text;
        ctx.font = "800 " + 20 * this.unit + "px 'Avenir Next', 'Nunito', 'Hiragino Maru Gothic ProN', system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(f.text, f.x, y);
        ctx.restore();
      }
    }

    drawEvolutionStrip(ctx) {
      const available = this.height - this.floorY - this.safe.bottom;
      if (available <= 34) return;
      const gap = 6 * this.unit;
      const radii = [];
      for (let i = 0; i <= PM.GameRules.maxLevel; i++) radii.push((5.5 + i * 0.85) * this.unit);
      const total = radii.reduce((a, r) => a + r * 2, 0) + gap * (radii.length - 1);
      let x = (this.width - total) / 2;
      const y = this.floorY + available / 2;
      ctx.save();
      ctx.globalAlpha = 0.9;
      for (let level = 0; level < radii.length; level++) {
        const r = radii[level];
        const img = PM.MochiArt.image(level, r, "happy", this.dpr);
        const side = PM.MochiArt.canvasSize(r);
        ctx.drawImage(img, x + r - side / 2, y - side / 2, side, side);
        x += r * 2 + gap;
      }
      ctx.restore();
    }

    // Input
    pointerStart(x, y) {
      if (this.phase !== PHASE.playing || this.isPaused || this.isGameOver) return;
      this.pointerDown = true;
      this.moveAim(x);
    }
    pointerMove(x, y) {
      if (!this.pointerDown) return;
      this.moveAim(x);
    }
    pointerEnd(x, y) {
      if (!this.pointerDown) return;
      this.pointerDown = false;
      if (typeof x === "number") this.moveAim(x);
      this.dropCurrent();
    }

    // Test / debug API helpers
    setQueue(current, next, hold) {
      this.queuedForce = { current, next, hold: !!hold };
      this.currentLevel = current;
      this.nextLevel = next;
      if (this.preview && !this.preview.hasPhysics) {
        const r = this.radiusFor(current);
        this.preview.level = current;
        this.preview.radius = r;
        this.preview.body.radius = r;
        this.preview.x = this.clampX(this.aimX, r);
      }
      this.emit();
    }

    getState() {
      return {
        phase: this.phase,
        score: this.score,
        best: this.best,
        nextLevel: this.nextLevel,
        currentLevel: this.currentLevel,
        mergeCount: this.mergeCount,
        isGameOver: this.isGameOver,
        isPaused: this.isPaused,
        canDrop: this.canDrop,
        dropCount: this.dropCount,
        continueUsed: this.continueUsed,
        cleanUsed: this.cleanUsed,
        mochi: this.mochi.filter((m) => m.hasPhysics).map((m) => ({
          level: m.level,
          x: m.x,
          y: m.y,
          radius: m.radius,
          mood: m.mood,
        })),
        jar: { left: this.leftX, right: this.rightX, floor: this.floorY, top: this.topY, drop: this.dropY, unit: this.unit },
      };
    }
  }

  global.PM = global.PM || {};
  global.PM.PHASE = PHASE;
  global.PM.Game = Game;
  global.PM.Mochi = Mochi;
})(window);
