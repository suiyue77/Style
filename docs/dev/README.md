# Dev

[项目入口](../../README.md) · [Design](../design/README.md)

选用 Astro 静态构建、原生 CSS 与一段 TypeScript。手写 HTML 足以验证单期，Astro 能用同一个模板和出版流程生成多期独立 URL。横滑停靠由 CSS Scroll Snap 提供。现有排版只需要一套样式和调色变量，Tailwind 留待组件规模有明确需求时再评估。

GitHub Actions 在 push 和 PR 校验期刊数据与媒体文件，然后构建站点。构建使用仓库子路径测试资产链接。可执行入口是 `npm run build`。本地参考媒体通过忽略规则保留在本机，公开构建从干净 checkout 开始。

技术参考见 [Astro 组件](https://docs.astro.build/en/basics/astro-components/) 和 [CSS Scroll Snap](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll_snap)。Gemini 对话评审建议限制同时活跃的视频、检查离页暂停，并关注手机实际可视区域。首版采用按需加载和用户主动播放。

[网站 Passport](WEBSITE_PASSPORT.md) 记录站点入口、验收和发布责任。

参考目录由 `src/reference-library.js` 定义作品信息、页序和允许发送的文件。素材文件名使用「作品 slug-页码.扩展名」。发布前上传到 Style 项目已有的私有 Blob，保持短期项目 OIDC 和所有部署的登录保护。验收需覆盖首页入口、目录来源链接、图文页翻阅、视频范围请求与匿名访问拒绝。

### 参考媒体上传与验收

上传对话框列出文件时，文件还在待提交阶段。若整批上传长时间没有新增可读对象，先从登录后的预览逐项请求同站媒体接口，用 `HEAD` 的状态和 `Content-Length` 对照本地文件清单。按小批次补传缺失的项，每批读回后再继续。以项目预览和正式站的实际响应作为到货证据，后台文件表可能滞后。

发布前在授权浏览器里从目录打开作品，检查图片、播放及一段视频的 `Range` 请求（预期 `206`）。同时用未登录请求复查目录、作品页和媒体接口的拒绝结果。检查 Git 和静态产物的文件清单，确保参考图与短片只由私有存储提供。验收结束后停止本次启动的本地预览，核对对应端口已释放。

## Recurring engineering and performance review

Every **30 calendar days**, review current reliability, duplicated work, loading and interaction performance, media transfer, and build/maintenance costs; every **90 days**, deepen the review with representative user journeys and comparable measurements. Investigate confirmed regressions promptly. Implement only evidence-backed improvements; preserve content accuracy, accessibility, privacy, existing tests and release gates. Record measured results (or a justified no-change outcome) and next review date separately from delivered changes. Do not force code changes, new dependencies, hosted builds or deployments merely to satisfy the cadence.
