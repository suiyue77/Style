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
| 界面检查 | 1440 × 900 桌面与 440 × 956 DPR 3 触屏模拟。检查封面可读、动作层级、翻页进度、显示比例、键盘与 44 px 控件、减弱动效、短片起播与离页暂停。 |
| 访问检查 | 匿名请求验证 HTML、索引和媒体均经 Vercel 登录保护。用获准账号验证实际生产内容。 |

## 视觉评审交付

请用户判断呈现效果时，直接展示图片，或交付一个打开即可看到全部评审图片的嵌图 HTML。改前、改后使用相同内容、视口、主题和交互状态并排展示，标清改前、改后、设备或模拟视口、主题及基线和候选版本。

交付前从接收者使用的入口打开，确认图片可见，并沿用现有访问范围。Markdown 链接可作为证据索引，只有需要逐张点开的链接不算完成视觉交付。功能检查和发布验收分别记录。
