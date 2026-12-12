# 素材与制作

日常改内容或部署，只需网站源码包的 Node 环境。成品贴图在 `public/`，开发机器不用安装 Blender。另附的美术工程包已经包含七份可编辑场景。下列步骤供重做画面或改动动作时使用。

网站只使用三张山景背景及对应缩略图。原有水墨版、晕渲与地形短片作为制作过程保存在美术包中，均已移出网站发布目录。重做这些素材时，`art/print.sh` 和 `art/motion/encode.sh` 写入 `output/archive`。

## 美术包快速索引

- `watch/terrain.mp4` 与 `watch/wave.webp` 可直接在浏览器里查看，分别为 7 秒的短片与 1.8 秒的问候。问候只播一次，重新打开可以重播。
- `terrain/flight` 和 `terrain/ink` 包含三地两套全尺寸 PNG 原图及各自的地形晕渲，另有三幅等高线 SVG。没有经过网页端的缩小和有损编码。
- `output/plates` 与 `output/topo` 中的透明 PNG 可直接放到版面上。`output/topo/frames` 为 36 帧 992 像素的透明问候序列。
- `output/motion` 为可改的地形影片，`output/elevation` 为离线高程输入。`licenses` 收录所用字体与工具许可。
- 本文后面的 `art/`、`public/` 和 `src/` 路径均相对于配套的**网站源码**。程序与渲染工具独立安装，打开美术包不需要运行网站。

## 打开可编辑场景

整体解压美术包，保留 `output` 内各目录的相对位置。可将其中的 `output` 合并到网站工程根目录。用 Blender 5.3.1 打开场景，在相机视图查看构图，F12 渲染当前帧。请先另存改稿，重跑导出脚本会写入同名文件。

| 文件，相对于 `output/` | 内容 | 参考输出 |
| --- | --- | --- |
| `topo/static/topo.blend` | 小图正常造型，分层材质、关节控制、形变键与运动时间轴 | 2080 × 2080，起始帧 1，第 7 帧看图，第 15 帧招呼，第 19 帧眨眼，第 36 帧回位 |
| `topo/lost/topo.blend` | 迷路姿态、旋涡眼和低垂耳朵 | 1740 × 1740，404 采用第 7 帧 |
| `plates/tb2.blend` | 拆开的检测镜筒 | 1600 × 1152，透明底 |
| `plates/fomo.blend` | 分离的滤片与外壳 | 1600 × 1152，透明底 |
| `plates/geo.blend` | 等高地形块、路线与标记 | 1600 × 1152，透明底 |
| `plates/helmet.blend` | 个人签名头盔、涂装和反光板 | 2400 × 1728，透明底 |
| `motion/huangshan.blend` | 地形投影序列、标题图层、油墨遮罩、时间线 | 1920 × 1080，24 fps，1 至 168 帧 |

`motion/camera` 是 72 幅实际重算投影。`motion/type` 是短片中的文字栅格，`motion/fonts` 供工具包重新生成字层。直接打开已有场景使用保存的图像，无需安装工具包。修改题字时，请从 `art/motion/title.py` 重新生成对应图层。使用工具包编辑文字时，将环境变量 `BLENDER2DKITS_FONT_DIRS` 指向解压后的 `output/motion/fonts`。

## 高程与插图

地形来自 [Mapzen Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。数据归属包括 USGS 的 SRTM 与 GMTED2010。每处取 zoom 12 的 3 × 3 张 Terrarium 瓦片，拼成 768 × 768 网格。`art/elevation.mjs` 把前三通道还原为米，保存边长、中心、间距和浮点高程。`art/relief.cpp` 计算视线遮挡和坡面受光，`art/flight.h` 绘制游戏场景的天空、薄雾与笔触。

以下命令在工程根目录执行，要求已运行 `npm ci`，并有 C++17、curl、ImageMagick 7。若解压了美术包里的 `output/elevation/*.bin`，可以省略首条命令，离线重画。

```sh
node art/elevation.mjs
sh art/print.sh
node art/lines.mjs
node art/grain.mjs
sh art/landscapes.sh
```

- `art/places.mjs` 管理取景中心。`art/flight.tsv` 管理各幅游戏场景的镜头和样点横向位置。`art/landscapes.sh` 最后调用 `art/pins.mjs`，将取景校核结果存到 `output/day/markers.ts`，供制作时复查。
- `art/lines.mjs` 生成等高线与 GeoAgent 读数。调整采样后同时复核 `src/data/survey.ts`、站内说明和相应测试。坐标和读数代表取样结果，插画做了垂直比例调整。
- 游戏场景主图宽 3072 像素，水墨版宽 3200 像素。网页按用途导出 2560、1280 像素版本及缩略图。项目示意、轨迹和刻度采用 SVG 与 CSS 绘制。
- 模型封面的说明符号、F1 票根与翼面、首页环形标记都在 `src/components`。它们叠在网页排版层，编辑模型无需把标题烘焙进图像。

## 三维模型与问候

本次在独立 Linux 目录中使用 Blender 5.3.1，安装、配置、缓存、临时文件与输出都在该工作环境内。没有访问 Windows 的 C 盘。使用自己的工具目录时，可通过环境变量 `BLENDER` 指定解压后的程序，不必注册到系统。命令示例使用 POSIX shell。

```sh
sh art/models.sh
sh art/helmet.sh
PHASE=still sh art/topo/export.sh
PHASE=lost sh art/topo/export.sh
PHASE=motion sh art/topo/export.sh
```

- 三张项目图使用 Cycles 108 采样，头盔 96 采样。模型由 `art/plates.py` 和 `art/helmet.py` 生成。
- `art/topo/build.py` 生成飞行角色、关节、镜头、光源、Freestyle 轮廓与分层材质。静态图采样数为 48 和 40。网页动画从 992 像素、10 采样的 36 帧透明图导出，使用 FFmpeg 的 libwebp_anim，宽 768，20 fps，播放一次。
- 只重做某一帧可在另一个输出目录运行 `blender -b --factory-startup -P art/topo/build.py -- --out output/proof --size 820 --pose 19 --look cell --samples 8`。低采样预览用于查看动作与轮廓。

## 七秒地形短片（制作存档）

使用用户提供的 [Pandluto / blender-2d-kits-beta](https://github.com/Pandluto/blender-2d-kits-beta/tree/6faf9e93afd9b361fb96353de7bb897e2844d718)。制作脚本位于 `art/motion`，所用工具包由上游提供，参考其安装说明和 GPL-3.0 许可。`title.py` 以 GPL-3.0-or-later 提供，对应文本在 `licenses/blender-2d-kits-GPL-3.0.txt`。美术包不包含 Blender 程序或工具包本身。

先完成前述高程、水墨和纸纤维步骤。以下命令在网站工程根目录开始。`KITS` 指向包含 `blender2dkits` 的仓库，`BLENDER_EXE` 指向 Blender 可执行程序。Python 需安装 fontTools 和 Brotli，FFmpeg 需支持 libx264、AAC 和 libwebp。

```sh
export WEB_ROOT="$PWD"
export BLENDER2DKITS_SHARP="$WEB_ROOT/node_modules/sharp"
python art/motion/prepare.py
export BLENDER2DKITS_FONT_DIRS="$WEB_ROOT/output/motion/fonts"
cd "$KITS/blender2dkits"
python tools/farm.py selftest
cat RENDER_SELFTEST.md
PROOF=1 python tools/farm.py run "$WEB_ROOT/art/motion/title.py"
python tools/farm.py run "$WEB_ROOT/art/motion/title.py"
cd "$WEB_ROOT"
sh art/motion/encode.sh
```

首次自测记录了本机无独立显卡，工具包采用 EEVEE 单进程，2D 1080p 自测约 6.61 秒每帧。更换机器应以自己的自测为准。试片覆盖 11 个时刻，正式渲染包含 168 帧。`encode.sh` 检查帧数后分两步封装，静音音轨用于兼容部分播放器。存档成片输出到 `output/archive/terrain.mp4`，在美术包中可打开 `watch/terrain.mp4`。七个工程均生成后，可以运行 `blender -b --factory-startup --python-exit-code 1 -P art/portable.py`，把可迁移副本生成到 `output/portable/output`。另外执行 `sh art/studio.sh`，将原尺寸地形、问候序列、成片、说明与许可一并放入 `output/portable`，即可打包。

## 字体来源与子集

网页字体都由本站提供，运行时不依赖外部字体服务。字体随附的 SIL Open Font License 1.1 在 `public/fonts/`、`art/motion/fonts/` 与 `licenses/`。

| 字体 | 取用版本或来源 | 用处 |
| --- | --- | --- |
| [Protest Strike](https://fontsource.org/fonts/protest-strike) | @fontsource/protest-strike 5.3.1，Latin 400 | 字标、计时和少量数字 |
| [Space Grotesk](https://fontsource.org/fonts/space-grotesk) | @fontsource-variable/space-grotesk 5.3.1 | 英文正文与导航 |
| [Outfit](https://fontsource.org/fonts/outfit) | @fontsource-variable/outfit 5.3.1 | 栏目与案例标题 |
| [IBM Plex Mono](https://fontsource.org/fonts/ibm-plex-mono) | @fontsource/ibm-plex-mono 5.3.2 | 数据、序号、短片 |
| [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc) | 2.004-H2，© 2014–2021 Adobe | 页面中文可变字体 |
| [Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc) | 2.003-H1，© 2017–2024 Adobe，随附上游 OFL | 影片题签 |
| [Bodoni Moda](https://fontsource.org/fonts/bodoni-moda)、[Inter](https://fontsource.org/fonts/inter) | Fontsource Variable 5.3.1 | 仅用于短片制作环境 |

中文正文子集包含 870 个码位，英文页的小字集有 28 个码位，短片宋体字集有 19 个码位。增加新字时，可在本机准备原始可变字体运行以下命令。只传第一个字体就会保留原有影片字集。英文页新增中文词组，记得同步维护 `bridge-sc` 的短列表。字体缺字时浏览器会继续尝试系统字体。

```sh
python -m pip install "fonttools[woff]" Brotli
python art/fonts.py path/to/NotoSansSC.ttf path/to/NotoSerifSC.ttf
```

## 封面与档案

`public/images` 继承自作者公开网站，包含维也纳、隆德、赛车照片，FOMO 原型、AIGC 作品帧和桌宠精灵图。日常重建无需重新下载。游戏活动图只用于研究，未作为站内图片。模型、概念器件、小图、轨迹、地形着色与 F1 插画均为本次设计制作。

`art/shares.mjs` 在桌面 Chromium 中以两倍像素密度重新排版并导出 30 张 JPG。站点变更标题或主图时，先构建，运行本地静态服务，在第二个终端运行下列命令。导出后重新构建，新的分享图才会进入发布目录。网页主机地址默认对应作者的 GitHub Pages。可在命令后追加不含语言前缀的路径，例如 `node art/shares.mjs /projects/tb2-diagnostics/walkthrough/` 只重新生成这个页面的中英文分享图。

```sh
node art/shares.mjs
npm run check
npm run review:shots
npm run review
```

`docs/iterations` 保留历史阶段截图。`docs/gallery` 与 `docs/pages` 分别记录交付版 31 个页面的首屏和全页长图，各有桌面和手机视图。`scripts/review` 把它们与设计说明、迭代记录、这份说明和验收记录编为单文件读本。读本留在 `output`，不随个人网站上线。
