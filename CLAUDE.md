# 大胖虎星舰（yanhua8.com）Shopify 主题 · 长期维护说明

本仓库是线上主题的代码。给 Claude Code 读：先读这份，再动手。

## 店铺与主题
- 店铺：yanhua8.com（Shopify），烟花零售，主要访客在中国大陆、多在微信里打开。
- 店铺域名：`1ivr51-fs.myshopify.com`
- 线上主题（MAIN）：`211229835633`「yanhua8-shopify-theme/main」，**连着本仓库 GitHub `main` 分支**（2026-12-02 起）。
  - 推到 GitHub `main` = 上线；后台/产品台改线上主题会以 `Update from Shopify for theme …` 提交回写到 `main`。
  - 所以动手前先 `git fetch && git rebase origin/main`，不要用 `shopify theme push` 直接推线上。
- 旧线上主题 `211024085361`「首屏主视频版」已下线，仅作回滚备用。
- 提速版副本（未发布，实验用）：`211200508273`「大胖虎星舰 · 提速版」——首页分类分批加载的试验，结论未定，不要直接发布。
- 预览：`shopify theme dev --store 1ivr51-fs.myshopify.com`，或推成未发布副本 `shopify theme push --unpublished --theme "<名字>"`，用 `https://www.yanhua8.com/?preview_theme_id=<id>` 在微信里测。
- 发布：只在店主明确同意后发布；店主的确认口令是「应用」。
- 版本日志：每次上线在 `CHANGELOG.md` 最上面写一条（版本号 `vYYYY.MM.DD`），并打同名 git 标签一起推送。

## 工作规则（店主的要求）
- 所有交互必须和现在一致：任何提速、重构都不能改变交互（分享、声音、滑动、搜索、分类跳转）。
- 改之前先读懂现有代码，尤其视频播放（`assets/om-cinema.js`），之前就因为没读懂旧逻辑而叠加代码，导致静音和变慢。
- 每次改完：手机尺寸实测 → 提交 → 推未发布副本让店主在微信里测 → 店主说「应用」→ 写 CHANGELOG、打标签 → 推 GitHub `main` 上线 → 打开线上页面确认。
- 产品台（店主自己的系统）也会直接写这个主题（例如 `snippets/fwdesk-cn-video.liquid`、`templates/product.json`），拉取前先确认没有覆盖它的改动。

## 页面结构（自定义部分都以 om- 开头）
- 首页 = 点单页：`sections/order-menu.liquid`（分类导航 + 商品分组 `snippets/om-group.liquid` + 顶部大视频 `snippets/om-hero.liquid`）
- 前端脚本：
  - `assets/order-menu.js`：购物车、商品卡弹层（sheet）、`?om_p=<handle>` 打开指定商品卡
  - `assets/om-cinema.js`：所有视频（列表静音预览、顶部大视频、商品卡视频、全屏滑动视频）
  - `assets/om-search.js`：搜索（页面内商品 + suggest.json）
  - `assets/om-share.js` / `om-share.css` / `om-qr.js`：分享面板、海报、购物车清单链接
- 发现页（节日组合）：`sections/om-discover.liquid`、`sections/om-article.liquid`、`snippets/om-disc-card.liquid`
  - 组合文章在博客 discover；组合商品在文章元字段 `custom.bundle`，数量在标签 `pN:handle*qty`
  - 小红书文案在文章元字段 `custom.xhs_title / xhs_cover / xhs_tags / xhs_body`

## 视频（最容易出问题的部分）
- 来源顺序由 `om-cinema.js` 的 `sourcesFor()` 决定；一个来源失败或超时（watchdog 4–7 秒）自动换下一个。
- 国内地址：商品元字段 `fwdesk.media`（JSON）里的 `cn_video`，由产品台同步，目前 43 个商品有。
  - 在微信里或大陆时区（`CNV`）时，商品卡/全屏/分享打开的视频先用国内地址，Shopify 视频做后备；列表静音预览仍用 Shopify 小文件。
  - 测试强制开启：网址加 `?cnv=1`；调试日志：`?vdebug=1`。
  - 国内地址都在厂家/平台服务器（alicdn.fireworks-online.cn、j.if1f.com、sp.fwmall.com.cn），是 1080p 原片，可能随时失效，Shopify 视频必须保留。
- 声音规则：
  - `safePlay()` 只有在 `NotAllowedError`（真的被拦截自动播放）时才静音，并标记 `_autoMuted`，下次触碰自动恢复声音。`AbortError`（被下一次滑动打断）绝不能动声音——之前就是这个导致部分视频静音。
  - 全屏滑动默认有声（`omCineSound`），用户关掉后记住。
  - 微信里依赖 `WeixinJSBridge` 回调和触碰重试（`retryWanted`），不要再叠加另一套解锁逻辑。

## 分享
- 每页的分享数据：`snippets/om-share-data.liquid` 输出 `#om-share-page` JSON；按钮 `snippets/om-share-btn.liquid`（`data-om-share`，可用 data-url/title/text/imgs/price 覆盖）。
- 分享链接带 `utm_source=share&utm_medium=<渠道>&utm_campaign=<类型>`。
- 商品分享链接打开时：`layout/theme.liquid` 的 `<head>` 最前面把 `/products/x?utm_source=share` 跳到 `/?om_p=x`，直接弹出带视频的商品卡（微信预览卡仍用商品页的标题和图）。
- 购物车分享：`/?om_cart=vid:qty,...` 打开时自动加购后跳到购物车。
- 海报：canvas 1080×1440，样式在 om-share.css 的 `.omp__*`（曾因上传截断丢失过，改 CSS 后检查文件完整）。
- 主题设置里有「分享」分组，可改按钮和海报文字。
- 订阅号不能自定义微信分享卡片（没有 JS-SDK），用的是引导点右上角「···」。

## 待办
- 关注领券：等店主提供订阅号二维码和券规则（如满300减30）。
- 首页提速：提速版副本里有两套试验（分批加载 / content-visibility），交互一致性要求下尚未定稿。
- 视频：长期建议把 720p 版本放到店主自己的国内对象存储，写回同一个 `cn_video` 字段。
- 其他：Mac 端亮点检测方案待选；各地区燃放规定文章；1900–2900 价位的组合空档。

## 已知坑
- Shopify 主题 JSON 模板开头有注释块，用 jq 前先去掉。
- 线上主题有时被别处改过（如 password.json），发布会提示冲突，先确认再覆盖。
