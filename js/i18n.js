/* i18n: zh-Hans / zh-Hant / ja / en — auto-detect + settings switch */
(function (global) {
  "use strict";

  const STRINGS = {
    "zh-Hans": {
      "app.title": "噗叽麻糬合合乐",
      "app.subtitle": "丢下去 · 合起来 · 软乎乎！",
      "menu.play": "开始游戏",
      "menu.best": "最高分",
      "menu.settings": "设置",
      "hud.next": "下一个",
      "hint.drag": "左右拖动瞄准，松手放下！",
      "hint.install": "用 Safari 打开本页，点底部分享按钮，再选「添加到主屏幕」，就能像 App 一样全屏离线玩。",
      "hint.installShort": "添加到主屏幕就能全屏玩",
      "hint.installGotIt": "知道了",
      "pause.title": "暂停",
      "pause.resume": "继续",
      "pause.restart": "重新开始",
      "common.home": "主页",
      "common.cancel": "取消",
      "common.done": "完成",
      "common.ok": "好",
      "gameover.title": "游戏结束",
      "gameover.newBest": "新纪录！",
      "gameover.continueFree": "继续一次",
      "gameover.retry": "再来一局",
      "gameover.share": "分享",
      "clean.title": "麻糬清扫",
      "clean.message": "消除所有最小的两种麻糬，每局限用一次。",
      "clean.use": "使用",
      "settings.title": "设置",
      "settings.sound": "音效",
      "settings.haptics": "震动",
      "settings.language": "语言",
      "settings.howToPlay": "玩法",
      "settings.howToPlayBody": "左右拖动，松手就会放下一个麻糬。两个一样的麻糬碰到一起，会合成更大的麻糬，一直合成到金色国王吧！麻糬在虚线上方停留太久，游戏就结束了。",
      "settings.about": "关于",
      "settings.version": "版本",
      "settings.credits": "所有画面和音效都由代码生成。网页版没有广告和内购，每局限用一次「继续」和「清扫」。",
      "settings.install": "添加到主屏幕",
      "share.text": "我在《噗叽麻糬合合乐》拿了 {score} 分！你能超过我吗？",
      "share.copied": "已复制到剪贴板",
    },
    "zh-Hant": {
      "app.title": "噗嘰麻糬合合樂",
      "app.subtitle": "丟下去 · 合起來 · 軟呼呼！",
      "menu.play": "開始遊戲",
      "menu.best": "最高分",
      "menu.settings": "設定",
      "hud.next": "下一個",
      "hint.drag": "左右拖動瞄準，放手落下！",
      "hint.install": "用 Safari 打開本頁，點底部分享按鈕，再選「加入主畫面」，就能像 App 一樣全螢幕離線玩。",
      "hint.installShort": "加入主畫面就能全螢幕玩",
      "hint.installGotIt": "知道了",
      "pause.title": "暫停",
      "pause.resume": "繼續",
      "pause.restart": "重新開始",
      "common.home": "主頁",
      "common.cancel": "取消",
      "common.done": "完成",
      "common.ok": "好",
      "gameover.title": "遊戲結束",
      "gameover.newBest": "新紀錄！",
      "gameover.continueFree": "繼續一次",
      "gameover.retry": "再來一局",
      "gameover.share": "分享",
      "clean.title": "麻糬清掃",
      "clean.message": "消除所有最小的兩種麻糬，每局限用一次。",
      "clean.use": "使用",
      "settings.title": "設定",
      "settings.sound": "音效",
      "settings.haptics": "震動",
      "settings.language": "語言",
      "settings.howToPlay": "玩法",
      "settings.howToPlayBody": "左右拖動，放手就會落下一個麻糬。兩個一樣的麻糬碰在一起，會合成更大的麻糬，一路合成到金色國王吧！麻糬在虛線上方停留太久，遊戲就結束了。",
      "settings.about": "關於",
      "settings.version": "版本",
      "settings.credits": "所有畫面和音效都由程式碼生成。網頁版沒有廣告和內購，每局限用一次「繼續」和「清掃」。",
      "settings.install": "加入主畫面",
      "share.text": "我在《噗嘰麻糬合合樂》拿了 {score} 分！你能超過我嗎？",
      "share.copied": "已複製到剪貼簿",
    },
    ja: {
      "app.title": "ぷにもちマージ",
      "app.subtitle": "おとして・くっつけて・ぷにっ！",
      "menu.play": "あそぶ",
      "menu.best": "ベスト",
      "menu.settings": "設定",
      "hud.next": "つぎ",
      "hint.drag": "ドラッグでねらって、はなして落とそう！",
      "hint.install": "Safari で開いて、下部の共有ボタンから「ホーム画面に追加」すると、アプリのように全画面・オフラインで遊べます。",
      "hint.installShort": "ホーム画面に追加すると全画面で遊べます",
      "hint.installGotIt": "OK",
      "pause.title": "ポーズ",
      "pause.resume": "つづける",
      "pause.restart": "やりなおす",
      "common.home": "ホーム",
      "common.cancel": "キャンセル",
      "common.done": "完了",
      "common.ok": "OK",
      "gameover.title": "ゲームオーバー",
      "gameover.newBest": "ベスト更新！",
      "gameover.continueFree": "1回つづける",
      "gameover.retry": "もう一回",
      "gameover.share": "シェア",
      "clean.title": "もちおそうじ",
      "clean.message": "いちばん小さい2種類のもちを全部消します。1ゲーム1回まで。",
      "clean.use": "使う",
      "settings.title": "設定",
      "settings.sound": "サウンド",
      "settings.haptics": "バイブ",
      "settings.language": "言語",
      "settings.howToPlay": "あそびかた",
      "settings.howToPlayBody": "左右にドラッグして、指をはなすともちが落ちます。同じもち同士がくっつくと、ひとつ大きなもちに合体！金色のキングをめざそう。もちが点線より上に長くいるとゲームオーバーです。",
      "settings.about": "このアプリについて",
      "settings.version": "バージョン",
      "settings.credits": "絵と音はすべてプログラムで描いています。ウェブ版に広告や課金はなく、「つづける」と「おそうじ」は1ゲーム1回まで無料です。",
      "settings.install": "ホーム画面に追加",
      "share.text": "ぷにもちマージで{score}点とったよ！こえられる？",
      "share.copied": "コピーしました",
    },
    en: {
      "app.title": "Puni Mochi Merge",
      "app.subtitle": "Drop · Merge · Squish!",
      "menu.play": "Play",
      "menu.best": "Best",
      "menu.settings": "Settings",
      "hud.next": "NEXT",
      "hint.drag": "Drag to aim, release to drop!",
      "hint.install": "In Safari, tap the Share button, then “Add to Home Screen” to play fullscreen offline like an app.",
      "hint.installShort": "Add to Home Screen for a fullscreen app",
      "hint.installGotIt": "Got it",
      "pause.title": "Paused",
      "pause.resume": "Resume",
      "pause.restart": "Restart",
      "common.home": "Home",
      "common.cancel": "Cancel",
      "common.done": "Done",
      "common.ok": "OK",
      "gameover.title": "Game Over",
      "gameover.newBest": "New Best!",
      "gameover.continueFree": "Continue Once",
      "gameover.retry": "Play Again",
      "gameover.share": "Share",
      "clean.title": "Mochi Cleaner",
      "clean.message": "Pop all of the two smallest mochi. Once per game.",
      "clean.use": "Use",
      "settings.title": "Settings",
      "settings.sound": "Sound",
      "settings.haptics": "Vibration",
      "settings.language": "Language",
      "settings.howToPlay": "How to Play",
      "settings.howToPlayBody": "Drag left and right, then let go to drop a mochi. When two identical mochi touch, they merge into a bigger one. Keep merging to reach the Golden King! If mochi stay above the dashed line for too long, the game is over.",
      "settings.about": "About",
      "settings.version": "Version",
      "settings.credits": "All art and sounds are generated in code. The web version has no ads or purchases. Continue and Clean are each free once per game.",
      "settings.install": "Add to Home Screen",
      "share.text": "I scored {score} points in Puni Mochi Merge! Can you beat me?",
      "share.copied": "Copied to clipboard",
    },
  };

  const LANGS = [
    { id: "zh-Hans", label: "简体中文" },
    { id: "zh-Hant", label: "繁體中文" },
    { id: "ja", label: "日本語" },
    { id: "en", label: "English" },
  ];

  function detectLanguage() {
    const saved = localStorage.getItem(PM.Keys.language);
    if (saved && STRINGS[saved]) return saved;
    const list = Array.isArray(navigator.languages) && navigator.languages.length
      ? navigator.languages
      : [navigator.language || navigator.userLanguage || "en"];
    for (const raw of list) {
      const tag = String(raw || "").toLowerCase().replace(/_/g, "-");
      if (tag.startsWith("zh")) {
        if (/(hans|cn|sg|my)/.test(tag)) return "zh-Hans";
        if (/(hant|tw|hk|mo)/.test(tag)) return "zh-Hant";
        return "zh-Hans";
      }
      if (tag.startsWith("ja")) return "ja";
      if (tag.startsWith("en")) return "en";
    }
    return "en";
  }

  const I18n = {
    lang: "en",
    langs: LANGS,
    init() {
      this.setLanguage(detectLanguage(), false);
    },
    setLanguage(id, persist) {
      if (!STRINGS[id]) id = "en";
      this.lang = id;
      if (persist !== false) localStorage.setItem(PM.Keys.language, id);
      document.documentElement.lang = id === "zh-Hans" ? "zh-CN" : id === "zh-Hant" ? "zh-TW" : id;
      document.title = this.t("app.title");
    },
    t(key, vars) {
      const table = STRINGS[this.lang] || STRINGS.en;
      let s = table[key] || STRINGS.en[key] || key;
      if (vars) {
        Object.keys(vars).forEach((k) => {
          s = s.replace(new RegExp("\\{" + k + "\\}", "g"), vars[k]);
        });
      }
      return s;
    },
    apply(root) {
      const node = root || document;
      node.querySelectorAll("[data-i18n]").forEach((el) => {
        el.textContent = this.t(el.getAttribute("data-i18n"));
      });
      node.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
        el.setAttribute("placeholder", this.t(el.getAttribute("data-i18n-placeholder")));
      });
    },
  };

  global.PM = global.PM || {};
  global.PM.I18n = I18n;
  global.PM.STRINGS = STRINGS;
})(window);
