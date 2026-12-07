/* Procedural mochi art — port of MochiArt.swift / Palette / Theme */
(function (global) {
  "use strict";

  const Palette = {
    ink: "rgb(69, 46, 41)",
    cheek: "rgba(255, 128, 158, 0.42)",
    jarStroke: "rgb(140, 97, 77)",
    jarFill: "rgba(255, 255, 255, 0.42)",
    danger: "rgb(255, 92, 115)",
    skyTop: "rgb(255, 237, 242)",
    skyBottom: "rgb(255, 247, 224)",
    text: "rgb(107, 69, 56)",
  };

  function cssRGB(c, a) {
    const r = Math.round(c.r * 255);
    const g = Math.round(c.g * 255);
    const b = Math.round(c.b * 255);
    return a == null ? "rgb(" + r + "," + g + "," + b + ")" : "rgba(" + r + "," + g + "," + b + "," + a + ")";
  }

  const imageCache = new Map();

  const MochiArt = {
    canvasSize(radius) {
      return Math.ceil(radius * 2 * 1.42);
    },
    cacheKey(level, radius, mood) {
      return level + "|" + Math.round(radius * 4) + "|" + mood;
    },
    /** Returns a canvas (not an image) at the given CSS radius, already pixel-ratio scaled. */
    image(level, radius, mood, pixelRatio) {
      const pr = pixelRatio || 1;
      const safeLevel = Math.min(Math.max(level | 0, 0), PM.GameRules.maxLevel);
      const key = this.cacheKey(safeLevel, radius, mood || "happy") + "|@" + pr;
      const hit = imageCache.get(key);
      if (hit) return hit;
      const side = this.canvasSize(radius);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.ceil(side * pr));
      canvas.height = Math.max(1, Math.ceil(side * pr));
      const ctx = canvas.getContext("2d");
      ctx.scale(pr, pr);
      const c = side / 2;
      drawMochi(ctx, c, c, radius, PM.GameRules.tiers[safeLevel], mood || "happy");
      imageCache.set(key, canvas);
      return canvas;
    },
    background(width, height, pixelRatio) {
      const pr = pixelRatio || 1;
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.ceil(width * pr));
      canvas.height = Math.max(1, Math.ceil(height * pr));
      const ctx = canvas.getContext("2d");
      ctx.scale(pr, pr);
      const g = ctx.createLinearGradient(0, 0, 0, height);
      g.addColorStop(0, Palette.skyTop);
      g.addColorStop(1, Palette.skyBottom);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
      const rng = new PM.SeededGenerator(7);
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      const step = 46;
      let y = 10;
      let row = 0;
      while (y < height) {
        let x = row % 2 === 0 ? 12 : 35;
        while (x < width) {
          const d = rng.inRange(5, 11);
          ctx.beginPath();
          ctx.arc(x + d / 2, y + d / 2, d / 2, 0, Math.PI * 2);
          ctx.fill();
          x += step;
        }
        y += step * 0.8;
        row += 1;
      }
      return canvas;
    },
  };

  function drawMochi(ctx, cx, cy, r, tier, mood) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    const grad = ctx.createRadialGradient(
      cx - r * 0.35, cy - r * 0.4, 0,
      cx, cy, r * 1.02
    );
    grad.addColorStop(0, cssRGB(tier.light));
    grad.addColorStop(0.55, cssRGB(tier.base));
    grad.addColorStop(1, cssRGB(tier.shade));
    ctx.fillStyle = grad;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    drawSkinDecoration(ctx, tier.decoration, cx, cy, r, tier);
    ctx.restore();

    const lineWidth = Math.max(1.2, r * 0.055);
    ctx.beginPath();
    ctx.arc(cx, cy, r - lineWidth / 2, 0, Math.PI * 2);
    ctx.strokeStyle = cssRGB(tier.shade, 0.95);
    ctx.lineWidth = lineWidth;
    ctx.stroke();

    ctx.save();
    ctx.translate(cx - r * 0.45, cy - r * 0.55);
    ctx.rotate(-Math.PI / 6);
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ellipse(ctx, 0, 0, r * 0.44, r * 0.24);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ellipse(ctx, cx - r * 0.12 + r * 0.05, cy - r * 0.78 + r * 0.05, r * 0.1, r * 0.1);
    ctx.fill();

    drawFace(ctx, cx, cy, r, mood);
    drawTopDecoration(ctx, tier.decoration, cx, cy, r, tier);
  }

  function ellipse(ctx, cx, cy, w, h) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2);
  }

  function drawFace(ctx, cX, cY, r, mood) {
    const eyeY = cY + r * 0.02;
    const eyeDX = r * 0.32;
    const stroke = Math.max(1.2, r * 0.05);

    ctx.fillStyle = Palette.cheek;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cX + side * r * 0.55, cY + r * 0.13 + r * 0.065, r * 0.12, r * 0.065, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = Palette.ink;
    ctx.fillStyle = Palette.ink;
    ctx.lineWidth = stroke;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const side of [-1, 1]) {
      const ex = cX + side * eyeDX;
      if (mood === "happy") {
        ctx.fillStyle = Palette.ink;
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, r * 0.065, r * 0.09, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(ex + r * 0.02, eyeY - r * 0.04, r * 0.03, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = Palette.ink;
      } else if (mood === "blink") {
        ctx.beginPath();
        ctx.moveTo(ex - r * 0.09, eyeY);
        ctx.quadraticCurveTo(ex, eyeY + r * 0.08, ex + r * 0.09, eyeY);
        ctx.stroke();
      } else {
        const s = r * 0.07;
        ctx.beginPath();
        ctx.moveTo(ex - s, eyeY - s);
        ctx.lineTo(ex + s, eyeY + s);
        ctx.moveTo(ex + s, eyeY - s);
        ctx.lineTo(ex - s, eyeY + s);
        ctx.stroke();
      }
    }

    const mouthY = cY + r * 0.17;
    if (mood === "dizzy") {
      ctx.beginPath();
      ctx.ellipse(cX, mouthY + r * 0.03, r * 0.06, r * 0.05, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      const mr = r * 0.065;
      ctx.beginPath();
      ctx.arc(cX - mr, mouthY, mr, 0, Math.PI, false);
      ctx.moveTo(cX + mr * 2, mouthY);
      ctx.arc(cX + mr, mouthY, mr, 0, Math.PI, false);
      ctx.stroke();
    }
  }

  function randomPointAvoidingFace(rng, cX, cY, r) {
    for (let i = 0; i < 20; i++) {
      const a = rng.inRange(0, Math.PI * 2);
      const d = rng.inRange(0.2, 0.88) * r;
      const px = cX + Math.cos(a) * d;
      const py = cY + Math.sin(a) * d;
      if (!(px >= cX - r * 0.5 && px <= cX + r * 0.5 && py >= cY - r * 0.2 && py <= cY + r * 0.3)) {
        return { x: px, y: py };
      }
    }
    return { x: cX, y: cY - r * 0.6 };
  }

  function drawSeed(ctx, x, y, w, h, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSkinDecoration(ctx, deco, cX, cY, r, tier) {
    const rng = new PM.SeededGenerator((tier.level + 1) * 977);
    switch (deco) {
      case "sesame": {
        ctx.fillStyle = "rgba(69, 46, 41, 0.85)";
        const spots = [
          [-0.45, -0.45, 0.5],
          [0.05, -0.68, -0.3],
          [0.45, -0.38, 0.9],
          [-0.62, 0.05, -0.6],
          [0.65, 0.35, 0.2],
        ];
        for (const [dx, dy, rot] of spots) {
          drawSeed(ctx, cX + dx * r, cY + dy * r, r * 0.16, r * 0.09, rot);
        }
        break;
      }
      case "dust": {
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        for (let i = 0; i < 26; i++) {
          const p = randomPointAvoidingFace(rng, cX, cY, r);
          const d = rng.inRange(0.03, 0.07) * r;
          ctx.beginPath();
          ctx.arc(p.x, p.y, d / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case "beans": {
        ctx.fillStyle = "rgba(115, 41, 41, 0.75)";
        for (let i = 0; i < 7; i++) {
          const p = randomPointAvoidingFace(rng, cX, cY, r);
          drawSeed(ctx, p.x, p.y, r * 0.13, r * 0.09, rng.inRange(0, 3));
        }
        break;
      }
      case "bubbles": {
        ctx.strokeStyle = "rgba(255,255,255,0.7)";
        ctx.lineWidth = Math.max(1, r * 0.025);
        for (let i = 0; i < 7; i++) {
          const p = randomPointAvoidingFace(rng, cX, cY, r);
          const d = rng.inRange(0.06, 0.16) * r;
          ctx.beginPath();
          ctx.arc(p.x, p.y, d / 2, 0, Math.PI * 2);
          ctx.stroke();
        }
        break;
      }
      case "seeds": {
        ctx.fillStyle = "rgba(255, 237, 140, 0.95)";
        for (let i = 0; i < 12; i++) {
          const p = randomPointAvoidingFace(rng, cX, cY, r);
          drawSeed(ctx, p.x, p.y, r * 0.05, r * 0.08, 0);
        }
        break;
      }
      case "peach": {
        ctx.beginPath();
        ctx.moveTo(cX + r * 0.05, cY - r * 0.98);
        ctx.quadraticCurveTo(cX + r * 0.22, cY - r * 0.65, cX + r * 0.12, cY - r * 0.3);
        ctx.strokeStyle = cssRGB(tier.shade, 0.6);
        ctx.lineWidth = r * 0.04;
        ctx.lineCap = "round";
        ctx.stroke();
        break;
      }
      default:
        break;
    }
  }

  function drawLeaf(ctx, baseX, baseY, length, angle, color) {
    ctx.save();
    ctx.translate(baseX, baseY);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(length * 0.5, -length * 0.45, length, 0);
    ctx.quadraticCurveTo(length * 0.5, length * 0.45, 0, 0);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(length * 0.1, 0);
    ctx.lineTo(length * 0.85, 0);
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = Math.max(0.8, length * 0.05);
    ctx.stroke();
    ctx.restore();
  }

  function drawFlower(ctx, x, y, petal, color) {
    ctx.fillStyle = color;
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      const pcx = x + Math.cos(a) * petal * 0.8;
      const pcy = y + Math.sin(a) * petal * 0.8;
      ctx.beginPath();
      ctx.arc(pcx, pcy, petal * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgb(255, 242, 179)";
    ctx.beginPath();
    ctx.arc(x, y, petal * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawStar(ctx, x, y, radius, color) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 === 0 ? radius : radius * 0.45;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function drawCrown(ctx, cx, cy, width, height) {
    const left = cx - width / 2;
    const bottom = cy + height * 0.35;
    const top = cy - height * 0.65;
    ctx.beginPath();
    ctx.moveTo(left, bottom);
    ctx.lineTo(left, top + height * 0.3);
    ctx.lineTo(left + width * 0.25, cy - height * 0.05);
    ctx.lineTo(cx, top);
    ctx.lineTo(left + width * 0.75, cy - height * 0.05);
    ctx.lineTo(left + width, top + height * 0.3);
    ctx.lineTo(left + width, bottom);
    ctx.closePath();
    ctx.fillStyle = "rgb(255, 204, 64)";
    ctx.fill();
    ctx.lineWidth = Math.max(1, width * 0.04);
    ctx.strokeStyle = "rgb(217, 140, 26)";
    ctx.stroke();
    const gem = width * 0.12;
    ctx.fillStyle = "rgb(255, 115, 140)";
    ctx.beginPath();
    ctx.arc(cx, cy + height * 0.02 + gem / 2, gem / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawTopDecoration(ctx, deco, cX, cY, r) {
    const green = "rgb(97, 179, 92)";
    switch (deco) {
      case "petal":
        drawFlower(ctx, cX + r * 0.5, cY - r * 0.72, r * 0.2, "rgb(255, 158, 191)");
        break;
      case "leaf":
        drawLeaf(ctx, cX + r * 0.1, cY - r * 0.98, r * 0.55, -0.5, "rgb(77, 148, 69)");
        break;
      case "star":
        drawStar(ctx, cX - r * 0.45, cY - r * 0.75, r * 0.2, "rgb(255, 219, 89)");
        break;
      case "sprout": {
        ctx.beginPath();
        ctx.moveTo(cX, cY - r * 0.92);
        ctx.lineTo(cX + r * 0.04, cY - r * 1.14);
        ctx.strokeStyle = "rgb(115, 84, 51)";
        ctx.lineWidth = r * 0.07;
        ctx.lineCap = "round";
        ctx.stroke();
        drawLeaf(ctx, cX + r * 0.04, cY - r * 1.08, r * 0.42, -0.25, green);
        break;
      }
      case "seeds": {
        ctx.fillStyle = green;
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + (i - 2) * 0.42;
          const tipX = cX + Math.cos(a) * r * 0.42;
          const tipY = cY - r * 0.82 + Math.sin(a) * r * 0.32;
          ctx.beginPath();
          ctx.moveTo(cX - r * 0.08, cY - r * 0.86);
          ctx.lineTo(tipX, tipY);
          ctx.lineTo(cX + r * 0.08, cY - r * 0.86);
          ctx.closePath();
          ctx.fill();
        }
        break;
      }
      case "peach":
        drawLeaf(ctx, cX + r * 0.08, cY - r * 0.95, r * 0.45, -0.35, green);
        drawLeaf(ctx, cX + r * 0.02, cY - r * 0.95, r * 0.36, -2.6, "rgba(97, 179, 92, 0.9)");
        break;
      case "crown":
        drawCrown(ctx, cX, cY - r * 1.0, r * 0.8, r * 0.36);
        drawStar(ctx, cX + r * 0.78, cY - r * 0.7, r * 0.1, "#fff");
        drawStar(ctx, cX - r * 0.82, cY - r * 0.3, r * 0.07, "#fff");
        break;
      default:
        break;
    }
  }

  global.PM = global.PM || {};
  global.PM.Palette = Palette;
  global.PM.MochiArt = MochiArt;
  global.PM.cssRGB = cssRGB;
})(window);
