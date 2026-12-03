# MyBlog

基于 Hugo 的个人博客仓库。

## 目录

- `content/`：文章与页面内容
- `layouts/`、`assets/`：博客布局与样式扩展
- `static/`：静态资源
- `themes/PaperMod/`：Hugo 主题子模块
- `public/`：Hugo 构建产物

## 本地预览

```bash
hugo server
```

推送 `main` 分支后，GitHub Actions 会构建并发布到 GitHub Pages。
