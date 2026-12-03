# MyBlog

一个基于 Hugo 的个人博客，同时配有 Blog Pop 本地创作工作台和同风格的 Typora 主题。工作台覆盖文章创建、最近文章预览、封面管理、收藏、友链与发布流程，让写作和维护都集中在一个界面中完成。

## 效果展示

### Blog Pop 博客工作台

![Blog Pop 博客工作台：新建文章与封面库](docs/screenshots/blog-pop.png)

Blog Pop 是为这套 Hugo 博客定制的本地创作与维护应用，将原本分散在命令行和文件目录中的常用操作收进一个统一界面。它支持创建或更新文章、选择分类、管理和复用封面、预览并继续编辑最近文章，以及维护收藏和友链；完成内容后还可以直接触发博客发布流程。应用采用高饱和配色、粗黑描边和错位阴影，延续轻松鲜明的 Pop 视觉风格，同时保持操作区域清晰直接。

### Blog Pop Typora 主题

![Blog Pop Typora 主题：标题、重点、引用、列表与代码块](docs/screenshots/typora-theme.png)

Blog Pop Typora Theme 是与工作台配套的 Markdown 写作主题，用奶油纸底、马克笔笔触和粗黑边框建立清楚的内容层级。标题使用黄色手绘高亮，重点文字、引用、列表、代码块和侧边栏分别通过不同的笔触与色彩区分；字体、字号和中英文混排间距也经过针对性调整。主题尽量对齐 Blog Pop 最近文章预览的排版效果，让 Typora 中的编辑体验与发布前预览保持一致。

## 主要内容

- `scripts/blog_studio.py`：Blog Pop 本地工作台
- `typora-themes/blog-pop.css`：与工作台视觉一致的 Typora 主题
- `content/`：Hugo 博客内容
- `layouts/`、`assets/`：博客布局与样式扩展

## 本地使用

```bash
# 启动 Blog Pop
./sh/blog-pop-app.sh

# 本地预览博客
hugo server
```

安装 Typora 主题时，将 `typora-themes/blog-pop.css` 复制到 Typora 的主题目录，然后在 Typora 的“主题”菜单中选择 `Blog Pop`。
