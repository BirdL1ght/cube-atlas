# 部署到 GitHub Pages

本站是纯静态页面，不需要构建，直接把仓库根目录发布为 Pages 即可。

## 首次部署

1. 在 GitHub 新建一个 **Public** 仓库，例如 `cube-atlas`，不要勾选自动生成 README。
2. 在项目目录执行（把 `<你的用户名>` 换成 GitHub 用户名）：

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

## 更新

```powershell
git add .
git commit -m "update: 修改说明"
git push
```

## 说明

- 如果希望网址直接是 `https://<你的用户名>.github.io/`，仓库名必须命名为 `<你的用户名>.github.io`。
- 仓库里的 `.nojekyll` 用于跳过 Jekyll 处理，保留它即可。
- 首次部署后如果遇到 404，通常是 Pages 还在构建；等待几分钟并强制刷新即可。
