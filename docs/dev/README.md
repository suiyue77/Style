# Dev

[项目入口](../../README.md) · [Design](../design/README.md)

选用 Astro 静态构建、原生 CSS 与一段 TypeScript。手写 HTML 足以验证单期，Astro 能用同一个模板和出版流程生成多期独立 URL。横滑停靠由 CSS Scroll Snap 提供。现有排版只需要一套样式和调色变量，Tailwind 留待组件规模有明确需求时再评估。

GitHub Actions 在 push 和 PR 校验期刊数据与媒体文件，然后构建站点。构建使用仓库子路径测试资产链接。可执行入口是 `npm run build`。本地参考媒体通过忽略规则保留在本机，公开构建从干净 checkout 开始。

技术参考见 [Astro 组件](https://docs.astro.build/en/basics/astro-components/) 和 [CSS Scroll Snap](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll_snap)。Gemini 对话评审建议限制同时活跃的视频、检查离页暂停，并关注手机实际可视区域。首版采用按需加载和用户主动播放。

[网站 Passport](WEBSITE_PASSPORT.md) 记录站点入口、验收和发布责任。

参考目录由 `src/reference-library.js` 定义作品信息、页序和允许发送的文件。素材文件名使用「作品 slug-页码.扩展名」。发布前上传到 Style 项目已有的私有 Blob，保持短期项目 OIDC 和所有部署的登录保护。验收需覆盖首页入口、目录来源链接、图文页翻阅、视频范围请求与匿名访问拒绝。
