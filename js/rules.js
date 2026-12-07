/* Game rules & data — port of GameRules.swift / Keys */
(function (global) {
  "use strict";

  const Keys = {
    bestScore: "punimochi.bestScore",
    soundOn: "punimochi.soundOn",
    hapticsOn: "punimochi.hapticsOn",
    language: "punimochi.language",
    hasSeenHint: "punimochi.hasSeenHint",
    hasSeenInstallHint: "punimochi.hasSeenInstallHint",
  };

  const Decoration = {
    sesame: "sesame",
    petal: "petal",
    dust: "dust",
    leaf: "leaf",
    star: "star",
    sprout: "sprout",
    beans: "beans",
    bubbles: "bubbles",
    seeds: "seeds",
    peach: "peach",
    crown: "crown",
  };

  function rgb(hex) {
    return {
      r: ((hex >> 16) & 0xff) / 255,
      g: ((hex >> 8) & 0xff) / 255,
      b: (hex & 0xff) / 255,
    };
  }

  const tiers = [
    { level: 0, radius: 15, base: rgb(0xf7f3ea), light: rgb(0xffffff), shade: rgb(0xd6cbb6), decoration: Decoration.sesame },
    { level: 1, radius: 20, base: rgb(0xffc7d9), light: rgb(0xffe8f0), shade: rgb(0xee98b6), decoration: Decoration.petal },
    { level: 2, radius: 26, base: rgb(0xf3d9a4), light: rgb(0xfff1d2), shade: rgb(0xd6ae66), decoration: Decoration.dust },
    { level: 3, radius: 33, base: rgb(0xa8d88a), light: rgb(0xd9f3c6), shade: rgb(0x72ae58), decoration: Decoration.leaf },
    { level: 4, radius: 40, base: rgb(0xc7a6e8), light: rgb(0xe8dafa), shade: rgb(0x9870c6), decoration: Decoration.star },
    { level: 5, radius: 48, base: rgb(0xffd45e), light: rgb(0xfff2b5), shade: rgb(0xeda92a), decoration: Decoration.sprout },
    { level: 6, radius: 57, base: rgb(0xc98b7a), light: rgb(0xeabbac), shade: rgb(0x9b5b4d), decoration: Decoration.beans },
    { level: 7, radius: 67, base: rgb(0x9ed9f5), light: rgb(0xdaf3ff), shade: rgb(0x58acdb), decoration: Decoration.bubbles },
    { level: 8, radius: 78, base: rgb(0xff8a8a), light: rgb(0xffc6c6), shade: rgb(0xdd565b), decoration: Decoration.seeds },
    { level: 9, radius: 90, base: rgb(0xffb59a), light: rgb(0xffded0), shade: rgb(0xec876a), decoration: Decoration.peach },
    { level: 10, radius: 104, base: rgb(0xffe27a), light: rgb(0xfff7cc), shade: rgb(0xe5b232), decoration: Decoration.crown },
  ];

  const GameRules = {
    designWidth: 360,
    tiers,
    maxLevel: tiers.length - 1,
    spawnWeights: [32, 28, 20, 12, 8],
    earlyDrops: 5,
    dropGrace: 1.0,
    overLineLimit: 2.2,
    dropCooldown: 0.5,
    kingPairBonus: 200,
    continueClearsUpToLevel: 2,
    cleanClearsUpToLevel: 1,
    pointsForCreating(level) {
      if (level <= 0) return 0;
      return (level * (level + 1)) / 2;
    },
    randomSpawnLevel(dropCount, random) {
      const rand = random || Math.random;
      const weights = dropCount < this.earlyDrops ? this.spawnWeights.slice(0, 3) : this.spawnWeights;
      const total = weights.reduce((a, b) => a + b, 0);
      let roll = Math.floor(rand() * total);
      for (let i = 0; i < weights.length; i++) {
        if (roll < weights[i]) return i;
        roll -= weights[i];
      }
      return 0;
    },
  };

  /** SplitMix64 — same as SeededGenerator.swift, for deterministic decorations. */
  class SeededGenerator {
    constructor(seed) {
      this.state = (BigInt(seed) + 0x9e3779b97f4a7c15n) & 0xffffffffffffffffn;
    }
    nextU64() {
      this.state = (this.state + 0x9e3779b97f4a7c15n) & 0xffffffffffffffffn;
      let z = this.state;
      z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & 0xffffffffffffffffn;
      z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & 0xffffffffffffffffn;
      return z ^ (z >> 31n);
    }
    /** Uniform float in [0, 1). */
    next() {
      return Number(this.nextU64() >> 11n) / 0x20000000000000;
    }
    inRange(min, max) {
      return min + (max - min) * this.next();
    }
  }

  function storageBool(key, defaultValue) {
    const raw = localStorage.getItem(key);
    if (raw === null) return defaultValue;
    return raw === "1" || raw === "true";
  }
  function setStorageBool(key, value) {
    localStorage.setItem(key, value ? "1" : "0");
  }
  function storageInt(key, defaultValue) {
    const raw = localStorage.getItem(key);
    if (raw === null) return defaultValue;
    const n = parseInt(raw, 10);
    return Number.isFinite(n) ? n : defaultValue;
  }

  global.PM = global.PM || {};
  Object.assign(global.PM, {
    Keys,
    Decoration,
    GameRules,
    SeededGenerator,
    rgb,
    storageBool,
    setStorageBool,
    storageInt,
  });
})(window);
