# Kylian 个人网站

双语静态作品集，使用 Astro 7、TypeScript 和原生 CSS。中文首页 `/zh/`，英文首页 `/`，原站 `/en/` 系列地址继续有效。可部署到用户根域名下的 GitHub Pages。

如果正在查看交付文件，`Kylian-Review.html` 是独立的图文对照手册，可在浏览器中打开。`Kylian-Source.zip` 是本工程的源码快照，`Kylian-Static.zip` 的根目录是网站发布内容，`Kylian-Studio.zip` 包含可编辑的美术场景和原尺寸素材。

TB2 Diagnostics 从项目概览进入六步诊断详解。中文路径为 `/zh/projects/tb2-diagnostics/walkthrough/`，英文为 `/projects/tb2-diagnostics/walkthrough/`。旧项目的 GitHub 仓库及 PDF 仍作为原始资料链接。山景只在首页作为背景切换，历史图集地址回到同语言首页。

- [设计说明与参考出处](DESIGN.md)
- [迭代记录与阶段截图](docs/ITERATIONS.md)
- [网站验收记录](design-qa.md)
- [Blender、地形、字体和分享图](art/README.md)

![首页](docs/gallery/zh-home-1440.webp)

## 本地使用

推荐 Node.js 24，最低版本 22.12。安装依赖后，日常修改运行开发服务器即可。

```sh
npm ci
npm run dev
```

检查最终静态页面，在项目根目录执行以下命令，打开终端输出的本地地址。默认中文入口为 `http://127.0.0.1:4360/zh/`。图片、字体和脚本使用根路径，请通过 HTTP 访问网站。另附的离线对照文档可以直接双击打开。

```sh
npm run check
npm run serve
```

如果只有发布包，把它的内容解压到同一目录，通过静态服务器将包含 `index.html` 的这一层作为站点根目录即可。比如进入该目录后运行 `python -m http.server 8080 --bind 127.0.0.1`。要检查分段下载和自定义 404，推荐用源码工程自带的 `npm run serve`。

## 目录与日常修改

| 位置 | 内容 |
| --- | --- |
| `src/pages` | 英文、中文、旧英文别名和错误页的静态入口 |
| `src/data/content.ts` | 作者信息、履历、项目、证据与 F1 随笔正文 |
| `src/data/atlas.ts` | 导航、网站地图、项目排序、卡片文案、项目外链与短札标题拆分 |
| `src/data/diagnostics.ts` | TB2 诊断流程、案例与改进、历史计数、原始文档 |
| `src/data/prints.ts`、`survey.ts` | 首页背景选项与 GeoAgent 演示测点。后者由高程脚本生成 |
| `src/layouts/BaseLayout.astro` | 语言互链、规范地址、分享信息和公共页面骨架 |
| `src/components` | 首页角色、作品对比、TB2 诊断详解、各项目流程、图片查看器、短札、兴趣、关于和桌宠 |
| `src/styles`、`src/scripts` | 全局风格、字号适配、页面布局、键盘与跨页状态、会话计时 |
| `public` | 本站静态图片、字体、问候动画和分享卡 |
| `art`、`licenses` | 可复现的美术制作代码和相关许可。无需执行这部分即可构建网站 |
| `tests`、`scripts` | 自动化测试、链接和隐私检查、静态服务器与离线读本生成器 |
| `docs` | `compare` 为双语新旧图对照，`gallery` 与 `pages` 为当前版本的首屏和长图，`iterations` 为逐轮凭据。文档不进入发布包 |
| `dist`、`output` | 分别由网站构建和素材工具生成，默认不纳入 Git |

TB2 的三个章节为 `#roadmap`、`#mapping`、`#validation`。将 `?step=4#roadmap` 加到详解地址后可直达人工复核，用 `?view=all#roadmap` 展开全部步骤。主线与支撑文档的界线、标签统计口径和来源见 [设计说明](DESIGN.md)。

新增正式地址时同步修改各语言入口、`siteMap`、`scripts/review/pages.mjs` 以及 `art/shares.mjs` 的画面选择。更新大段中文后按美术说明重新生成字体子集。修改个人资料和作品集文案后应检查两种语言，尤其是数字所用数据集、分工和研究范围。

## 自动化与交付记录

```sh
npx playwright install chromium firefox webkit
npm test
npm run review
npm run review:check
```

- `npm run check` 包含 Astro 类型检查、生产构建、离线链接与站点地图校验、分享图检查和隐私扫描。有本地 Git 目录时也扫描本地 Git 历史。
- `npm test` 自动构建并启动本地静态服务，检查三种浏览器引擎。Linux 若缺失浏览器运行库，可用 Playwright 提供的 `install --with-deps`。自备浏览器时，可设置 `CHROME_PATH` 和 `WEBKIT_PATH`。
- `npm run review` 读取随源码交付的截图和说明，输出 `output/review.html`。如需重新截取当前版本的 62 张首屏和 62 张长图，先启动 `npm run serve`，在另一个终端运行 `npm run review:shots`，然后再次生成读本。历史阶段的图片会保留。
- `npm run review:measure` 需要先启动 `npm run serve`。使用 Chromium 对全部正式页面和错误页做 93 次首次加载采样。`npm run review:check` 单独检验离线手册，加载后断网测试同尺寸对照、图片解码、章节跳转、键盘和打印准备。
- 本地静态服务默认只监听回环地址，端口可以用 `PORT` 设置。Playwright 测试和截图脚本使用相同端口。

## 发布

`.github/workflows/deploy.yml` 继续使用已有 GitHub Pages 发布流程。该流程由 `main` 分支的推送或手动触发启动。此交付只包含本地工程和发布文件。永久域名仍为 [mogwai911.github.io](https://mogwai911.github.io/)，站点根目录为 `/`。迁移到其他域名时需一并修改 Astro 配置、robots、分享图页脚和链接检查器中的域名。

现有个人照片、文章和项目素材沿用作者公开主页。地形数据、字体及工具许可见美术说明。参考库图像仅用于研究，没有收进发布资源。
