# Style

用海报和短片写一份能在手机上翻完的微杂志。[Wish](docs/wish/README.md) · [Design](docs/design/README.md) · [Dev](docs/dev/README.md)

## 本地预览

使用 Node.js 22.23.4 或更新版本。运行 `npm ci` 和 `npm run dev`。首页展示原创样刊《光落下来的时候》。横滑、点箭头或用方向键翻页，点「播放」观看动图页。

## 做新一期

复制 `src/content/first-light.json`，改成独立的 `slug`，按顺序写每页的栏目、标题和短文。可加 `image`、`alt` 和 `video`。把有权公开的媒体放在 `public/media/`，用 `media/文件名` 引用。打开 `/<slug>/` 预览。提交后 GitHub Actions 会检查内容和媒体路径，并生成静态站点。

## 设计参考

登录正式站后，从「设计参考」进入收录作品与站内复刻。目录文字和页面代码由 `src/reference-library.js` 维护。原图与短片通过当前项目的私有存储读取。

## 本地参考

运行 `node scripts/import-reference.mjs "/path/to/saved-post"`，然后打开 `/local-reference/`。导入文件由 Git 忽略。开发环境中的设计参考也会使用本机素材调试。

公开仓库内容仅供个人阅读与学习。详见 [LICENSE](LICENSE)。
