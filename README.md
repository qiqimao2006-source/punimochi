# ぷにもちマージ / Puni Mochi Merge（网页版）

静态网站，无需构建。所有资源都在本目录内，不依赖 CDN，在大陆网络也能打开。

本地预览：

```
python3 -m http.server 8080 --bind 127.0.0.1
```

然后用手机 Safari 打开电脑的地址，或在电脑浏览器打开 `http://127.0.0.1:8080/`。

放到 GitHub Pages 时，把整个目录作为仓库（或 `docs/`），因为用的都是相对路径，放在 `https://用户名.github.io/punimochi/` 这样的子路径也能用。

iPhone：用 Safari 打开 → 底部分享按钮 →「添加到主屏幕」，即可全屏离线玩。
