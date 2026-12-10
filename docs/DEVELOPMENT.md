# 网站维护

中文目录位于 `cn/index.html`，英文目录位于 `en/index.html`。每份目录按教材顺序链接第 1 至 12 章。根目录的 `index.html` 和 `chapter-N.html` 提供中文短地址。

## 模拟器

每章使用独立 HTML 文件。计算脚本、案例、表格和图表均保存在章节文件中。中英文页面使用相同的文件名、控件 ID、参数范围与公式。语言链接通过 `#module=` 记录当前模块。

更新模拟器时，同时修改 `cn/chapter-N.html` 和 `en/chapter-N.html`。涉及金额单位时，确认页面标签与输入框、图表、税额计算使用的数量级一致。

`assets/css/contents.css` 控制章节目录的排版。`assets/css/chapter-links.css` 和 `assets/js/chapter-links.js` 提供章节顶部的目录和语言链接。

## 本地运行

双击 `index.html` 即可打开网站。也可以在仓库根目录启动本地服务。

```sh
python3 -m http.server 8000
```

运行静态检查与浏览器测试。浏览器测试使用本机 Chrome。

```sh
npm ci
npm run check
npm test
npm run test:browser
```

## 静态部署与评论

发布目录为仓库根目录。GitHub Pages 使用 `main` 的根目录和 `.nojekyll`，Vercel 使用静态站点配置。资源路径均相对于页面。

通过 HTTP 或 HTTPS 打开章节时会加载评论入口。评论使用独立部署的 Cloudflare Worker 和 D1 数据库。配置、权限和本地测试见 [网页评论](COMMENTS.md)。
