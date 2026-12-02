# yanhua8-shopify-theme

大胖虎星舰（yanhua8.com）的 Shopify 主题代码与维护资料。维护规则和代码结构见 [CLAUDE.md](CLAUDE.md)。

## 第一次：把线上主题拉进这个仓库

在本仓库目录里执行（或让 Claude Code 执行）：

```bash
npm install -g @shopify/cli
shopify theme pull --store <店铺>.myshopify.com --theme 211024085361 --path .
git add . && git commit -m "从线上主题 211024085361 拉取" && git push
```

## 日常改动

```bash
shopify theme pull --theme 211024085361 --path .   # 先拉最新，产品台也会改主题
shopify theme dev                                   # 本地预览
shopify theme push --unpublished                     # 推成新的未发布主题，在微信里测
# 店主说「应用」后：
shopify theme push --theme 211024085361
```

推荐以后改用 Shopify 后台的 GitHub 集成（在线商店 → 主题 → 添加主题 → 从 GitHub 连接），选这个仓库的 main 分支：仓库的提交会自动同步到主题，后台和产品台的改动也会自动提交回仓库。

## tools/

- `tools/discover-copy/`：节日组合文章的小红书文案数据与生成脚本（写入文章元字段 custom.xhs_*）
- `tools/share-tests/`：分享功能的本地测试（jsdom 跑面板逻辑、canvas 渲染海报）
