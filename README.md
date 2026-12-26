# 珠海 · 海风滑板

[在浏览器中开始滑行](https://nanihaikeyidai.github.io/zhuhai-skate/) · [轻量模式](https://nanihaikeyidai.github.io/zhuhai-skate/?quality=lite)

**[下载离线版 HTML（约 7.95 MB）](https://github.com/nanihaikeyidai/zhuhai-skate/raw/refs/heads/main/Zhuhai-Skate-v3-offline.html)**

保存完整的 `Zhuhai-Skate-v3-offline.html`，用新版 Chrome 或 Edge 双击打开，点「开始滑行」启用声音。游戏、地图和音效都在这一个文件里，无需联网。若浏览器直接显示网页，右键下载链接并选择「链接另存为」。

从爱情灯塔向北滑过珠海渔女、香炉湾和远处的日月贝，到银坑约 10.06 公里。也可以选拱北至唐家湾的 27.01 公里长线，在选站面板跳到沿途地标。

## 怎么玩

| 操作 | 按键 |
| --- | --- |
| 蹬地加速 | W 或 ↑ 点按一次蹬一步，按住连续蹬。直道上限 100 km/h |
| 转向、压板 | A / D 或 ← / →，配合 Shift 压低重心 |
| 跳跃、空中转板 | J 起跳后尽早按 K，或直接按 K 完成 360° |
| 刹车、掉头 | S 或空格，低于 7 km/h 后按 U |
| 巡航 | F，再按一次或刹车退出 |
| 镜头 | V 切换，L 观景，拖动画面环视 |
| 时段、声音 | T 切换自动、日间和夜间，M 静音 |
| 暂停、重来、隐藏界面 | Esc、R、H |

手机支持多指操作，建议横屏。自动时段采用珠海当地时间（UTC+8），日间固定为 12:00，夜间为 21:00。进入后点「开始滑行」开启游戏声音。浏览器需要 WebGL 2 和硬件加速，初次打开需生成场景和编译着色器。

## 本地运行

只有静态文件，无需构建。把仓库下载后解压，在目录内运行 `python -m http.server 8766 --bind 127.0.0.1`，浏览器打开 `http://127.0.0.1:8766/`。

## 数据与署名

场景、人物、纹理和动作由程序生成，音效来自 OpenAI Sound。渲染使用 [Three.js](vendor/LICENSE-three.txt)。

地理数据来自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)、[Geofabrik](https://download.geofabrik.de/asia/china/guangdong.html) 和 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)。[衍生数据库](map/) 按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。[里程算法、地形数据格式与来源](https://nanihaikeyidai.github.io/zhuhai-skate/credits.html) 另有说明。

游戏路线根据公开数据估算，路面、建筑、坡度与灯光均经过场景处理。请勿用于导航或测绘。游戏速度和特技请勿在真实道路上尝试。
