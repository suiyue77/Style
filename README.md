# Style

用海报和短片写一份能在手机上翻完的微杂志。[Wish](docs/wish/README.md) · [Design](docs/design/README.md) · [Dev](docs/dev/README.md)

## 本地预览

使用 Node.js 22.23.4 或更新版本。运行 `npm ci` 和 `npm run dev`。首页首屏放映王力宏专题，下方案例库提供 HTML 初版、Astro 复刻和原创样刊《光落下来的时候》的放映入口。手机横滑，桌面可用箭头翻页。动图页默认静音，点画面暂停或继续，声音按钮在画面右下方。

## 做新一期

复制 `src/content/first-light.json`，改成独立的 `slug`，按顺序写每页的栏目、标题和短文。可加 `image`、`alt` 和 `video`。把有权公开的媒体放在 `public/media/`，用 `media/文件名` 引用。打开 `/<slug>/` 预览。提交后 GitHub Actions 会检查内容和媒体路径，并生成静态站点。

## 设计参考

登录正式站后，从「设计参考」进入收录作品与站内复刻。目录文字和页面代码由 `src/reference-library.js` 维护。原图与短片通过当前项目的私有存储读取。

## 本地参考

运行 `node scripts/import-reference.mjs "/path/to/saved-post"`，然后打开 `/local-reference/`。导入文件由 Git 忽略。开发环境中的设计参考也会使用本机素材调试。

公开仓库内容仅供个人阅读与学习。详见 [LICENSE](LICENSE)。

## 本机有声样片

有权使用的《火力全开》成片可放在 `.local-reference/leehom-14.mp4`。用 `STYLE_PRIVATE_AUDIO=1 npm run dev -- --host 127.0.0.1` 启动后，首页点「火力全开」便能打开该页。本机媒体不会进入静态构建或现有导出包。

## 导出王力宏海报

在王力宏专题页点「导出 16 页」，可下载 PNG 或 Apple Live Photo 配对包。后者每页含同名 JPG 和 MOV，解压后在 Mac「照片」中同时导入每对同名文件。打开显示「实况」徽标的项目，可按 Option+空格播放。

维护导出包时，在 macOS 准备 Chrome、Playwright、FFmpeg 和 Swift，启动本机预览后运行 `node scripts/export-posters.mjs <王力宏预览地址>`。脚本生成 `public/exports/` 的两个 ZIP，并用系统 PhotoKit 逐页验证。Playwright 装在项目之外时，用 `STYLE_PLAYWRIGHT` 指向其模块路径。

仅供本机使用的带声版可在命令末尾附上参考视频目录。脚本从编号为 `02.mp4` 至 `15.mp4` 的参考文件提取原声，将音频及带声 ZIP 写进 Git 忽略的 `.local-reference/`。用 `STYLE_PRIVATE_AUDIO=1 npm run dev -- --host 127.0.0.1` 预览参考原声和带声下载，正式构建只包含无参考原声的下载选项。

复验时可用 `STYLE_EXPORT_DIR=.local-reference/baseline` 将无声基线 ZIP 写到本机目录，保留网页当前的下载包。

本机成片按页编号放在 `.local-reference/leehom-02.mp4` 至 `.local-reference/leehom-15.mp4`。在原导出命令前设置 `STYLE_EXPORT_LOCAL_CLIPS=1`，脚本会用首页同一成片生成配对，保留整段声音和画面，并从第 1 秒取配对用的 JPG 关键帧。另行下载的 PNG 保留整页海报排版。可在同名 `.txt` 文件记录来源与时间码，导出包会附上这些说明。成片与 `leehom-live-photo-sample.zip`、`leehom-png-sample.zip` 均留在本机。开启本机有声预览后，可从专题导出窗口下载。
