# Cube Atlas · 魔方公式图谱

一个纯静态的魔方公式学习网页，收录三阶入门层先法、CFOP 全套，以及二阶层先法与面先法，共 **150 条公式**。每条公式都配有自动生成的彩色图解，并在构建时通过魔方状态引擎逐条校验。

## 内容

| 模块 | 内容 | 数量 |
| --- | --- | --- |
| 三阶 · 层先法 | 底层十字、角块、第二层、顶面、顶层归位 | 10 |
| CFOP · F2L | 基础插入、角在槽、棱在槽、槽内错位 | 41 |
| CFOP · OLL | 标准 OLL 1–57，按形状分组 | 57 |
| CFOP · PLL | Ua/Ub、H、Z、Aa/Ab、E、F、Ra/Rb、Ja/Jb、T、Ga–Gd、V、Y、Na/Nb | 21 |
| 二阶 · 层先法 | 2×2 OLL 7 例 + 顶层 PLL 2 例 | 9 |
| 二阶 · 面先法 | 2×2 OLL 7 例 + PBL 5 例 | 12 |

页面还提供：

- 按分组筛选、按编号/名称/公式搜索
- 全站命令面板（`Ctrl / Cmd + K`）
- 公式点击复制
- 3D 互动演示：首页 5 条入门示例，以及公式库任意卡片的 3D 弹窗演示；输入框支持任意公式片段（含括号）
- 3×3 测速台：随机打乱、打乱后的 3D 状态、空格开始/停止、最近十次平均
- 本地学习进度（`localStorage`）
- 深色 / 浅色主题
- 统一魔方配色：白底、黄顶、蓝前、红右、绿后、橙左；红色面对自己时，左侧为蓝色
- 150 条公式速查表，可直接打印或导出 PDF
- 公式记号说明（单层、双层、中层、整体转体）

## 3D 互动演示

首页「让公式动起来」区域使用 Canvas 绘制 26 个小方块，不依赖 Three.js 等外部库。选择示例公式后，会先从复原态倒推出该公式的典型局面，再逐步播放：

- 播放 / 暂停、上一步 / 下一步、重置
- 0.75× / 1× / 1.5× 速度
- 当前步骤高亮，并实时说明“哪一层、从哪个方向看、顺时针还是逆时针”
- 滚动进入视口后自动播放一次；`prefers-reduced-motion` 下不自动播放
- 输入框支持粘贴任意公式片段（如 `R U R' U2`、`r M x`、`(R U')(R U)`、`[R U]`），从复原态开始演示

公式库中的每张卡片也内置了演示入口：鼠标悬停卡片图片会出现「▶ 演示」，点击图片或按钮即可打开 3D 弹窗。弹窗使用构建时由 Python 引擎导出的**图解对应局面**，而不是简单从复原态倒推：层先法满足对应步骤的前置层，F2L 保留十字和其他槽，OLL 保留完整 F2L，PLL 额外保留顶面朝向。播放时按公式逐步转动并回到复原态（可能带整体转体）。弹窗支持 `Esc` 关闭、上一步/下一步、重置和 0.75×–1.5× 速度；自动播放遵循 `prefers-reduced-motion`。手机上悬停不可用，直接点图片即可。

演示只负责“看懂方向和顺序”，不替代公式卡片中的目标局面说明；练习时仍以卡片图解和实际魔方为准。

层先顶面十字的「点 / 一字 / 拐」卡片使用只显示顶面边块的简化顶视图，动画则从对应的完整合法局面开始，因此动画中会看到角块的其它颜色。

## 测速台

顶部导航「测速」进入 3×3 计时页。每次准备一把随机 20 步打乱，并在左侧用同一套 Canvas 引擎绘制打乱后的真实状态。

- 空格开始计时；再按空格停止并记录，随后自动生成下一把打乱
- 回到页面或从计时页切走时不会把后台时间算进成绩
- 显示最近 10 次的滚动平均、会话最佳和完成次数
- 历史成绩与当前会话保存在浏览器本地（`localStorage`），最多保留最近 100 条
- 每条历史成绩右侧可单独删除，平均值、最佳成绩和完成次数会同步更新
- 桌面端可点击「开始计时 / 停止计时」，手机端滚动到计时卡即可操作

测速页不需要后端，也不上传任何成绩。


## 打开方式

不需要安装依赖，直接双击 `index.html` 即可。也可以在当前目录启动一个本地静态服务器：

```powershell
python -m http.server 8000
```

然后访问 <http://127.0.0.1:8000/>。

> 站点使用原生 HTML / CSS / JavaScript，没有构建步骤，也没有运行时依赖。

## 校验公式

```powershell
python scripts\validate.py
```

脚本会使用 `scripts/cube.py` 的 3×3 / 2×2 状态引擎，对每一条公式做逆推 setup，再逐步执行并检查目标状态：

- 层先法：底层、第二层或顶面/顶层是否达到目标
- F2L：目标槽是否归位，其余槽是否不被破坏
- OLL：F2L 保持完整、顶面颜色是否统一
- PLL：顶面保持、顶层角/棱置换是否正确
- 2×2：对应层/面与 PBL 置换

构建时同一份 setup 也会导出到 `data.js`，卡片 3D 弹窗从该局面开始，因此不会出现“OLL 动画连底下两层都没复原”的情况。

当前结果：

```text
0 failures
```

## 修改公式并重新生成图解

1. 编辑 `scripts/source_data.py`（三阶层先、F2L、PLL、二阶数据）。
2. OLL 标准 57 例位于 `scripts/oll_canon.py`，由 `source_data.py` 导入；卡片名称、分组、提示词位于 `scripts/catalog_meta.json`。
3. 运行构建：

```powershell
python scripts\build_data.py
```

4. 再运行一次校验：

```powershell
python scripts\validate.py
```

`build_data.py` 会重新生成：

- `assets/img/*.svg`：所有公式图解
- `assets/js/data.js`：前端使用的卡片数据，包含每张卡片的动画 `setup` 与 `view`

## 图解约定

- 顶视图 / 双层图统一以**黄色为顶面（U）**，灰色斜线表示该格不是黄色。
- 顶视图四周的彩色条表示相邻侧面的贴纸颜色。
- PLL 与 2×2 PBL 的箭头表示**该块需要移动到的方向**。
- F2L 使用 3D 等轴测图，卡片角标标注目标槽（如 `FR`）。
- 2×2 层先法使用单顶视图；面先法的 PBL 使用“上层 / 下层”双视图。

## 目录结构

```text
cube-atlas/
├─ index.html                 页面骨架
├─ assets/
│  ├─ css/style.css           视觉样式、响应式、主题
│  ├─ css/modal.css           公式 3D 弹窗样式
│  ├─ js/app.js               路由、筛选、搜索、进度、主题、卡片演示入口
│  ├─ js/motion.js            Canvas 3D 播放器与弹窗控制器
│  ├─ js/data.js              构建生成的 150 条卡片数据
│  └─ img/                    构建生成的 SVG 图解
├─ scripts/
│  ├─ cube.py                 3×3 / 2×2 状态引擎与校验函数
│  ├─ source_data.py          三阶层先 / F2L / PLL / 二阶公式数据
│  ├─ oll_canon.py            标准 OLL 57 例
│  ├─ catalog_meta.json       卡片标题、分组、提示与图解文件名
│  ├─ diagrams.py             SVG 图解生成
│  ├─ build_data.py           图解 + data.js 构建入口
│  └─ validate.py             全量公式校验
└─ README.md
```

## 公式来源与说明

公式整理自公开的标准魔方教程与公式表（CubeSkills、Speedcubing.org、J Perm 等常见资料），并统一转写为本站的状态引擎可解析记号。OLL 使用标准编号 1–57；不同教程的 OLL 编号、起始朝向可能不同，本站以“黄色顶面 + 图示朝向”为准。

图解由脚本根据魔方状态实时生成，不是手工抠图；因此修改公式后重新构建即可同步更新图片。

## 兼容性

- 现代 Chromium / Edge / Firefox / Safari
- 移动端已按 390px 视口适配
- 打印速查表时会隐藏导航、筛选和按钮，只保留表格

## 部署到 GitHub Pages

本站是纯静态页面，不需要构建，直接把仓库根目录发布为 Pages 即可。

1. 在 GitHub 新建一个 **Public** 仓库，例如 `cube-atlas`，不要勾选自动生成 README。
2. 在本目录执行（把 `<你的用户名>` 换成 GitHub 用户名）：

```powershell
git init
git add .
git commit -m "feat: Cube Atlas 魔方公式图鉴"
git branch -M main
git remote add origin https://github.com/<你的用户名>/cube-atlas.git
git push -u origin main
```

3. 打开仓库的 **Settings → Pages**：
   - Source 选 **Deploy from a branch**
   - Branch 选 **main**
   - 目录选 **/ (root)**
   - 点击 **Save**
4. 等待 1–2 分钟，访问：

```text
https://<你的用户名>.github.io/cube-atlas/
```

以后更新只需：

```powershell
git add .
git commit -m "update: 修改说明"
git push
```

如果希望网址直接是 `https://<你的用户名>.github.io/`，仓库名必须命名为 `<你的用户名>.github.io`。仓库里的 `.nojekyll` 用于跳过 Jekyll 处理，保留它即可。
