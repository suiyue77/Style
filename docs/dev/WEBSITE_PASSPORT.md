# Style 网站 Passport

| 管理项 | 实际入口 |
| --- | --- |
| 网站职责 | 用手机读完一期短小的图文微杂志，支持静态页与原始短片混排。 |
| 正式站 | [Style](https://style-ruby-rho.vercel.app/) · Vercel 生产与预览部署都要求登录。 |
| 源码 | [suiyue77/Style](https://github.com/suiyue77/Style) · `main`。 |
| 内容与产品 | [Wish](../wish/LATEST.md) 与 `src/content/` 中的期刊 JSON。 |
| 设计 | [阅读器设计](../design/README.md) · `src/Reader.astro` 与 `src/styles/reader.css`。 |
| 阅读索引 | `/agent/`、`/agent/site.json`、`/llms.txt` 从同一份期刊数据生成。 |
| 工程与发布 | [Dev](README.md) · `npm ci && npm run build`。GitHub Actions 构建，Vercel 预览与生产独立验收。 |
| 媒体边界 | 期刊发布素材按既有约定管理。设计参考原素材存放于 Style 项目私有 Blob，通过同站 API 读取并受 All Deployments 登录保护。公开 Git、静态构建与期刊阅读索引只包含代码或必要的引用信息。 |
| 界面检查 | 先记录实际桌面视口。模拟使用 1280 × 800 CSS 像素、DPR 2。翻到边界时，焦点应留在阅读器，且只有当前页标为选中。检查封面可读、动作层级、翻页进度、显示比例、键盘与 44 px 控件、减弱动效、短片起播与离页暂停。 |
| 访问检查 | 匿名请求验证 HTML、索引和媒体均经 Vercel 登录保护。用获准账号验证实际生产内容。 |
