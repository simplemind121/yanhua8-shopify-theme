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

线上主题「yanhua8-shopify-theme/main」`#211229835633` 连着本仓库的 `main` 分支（Shopify GitHub 集成）：推到 `main` 就是上线，后台和产品台的改动也会自动提交回仓库。

```bash
git fetch && git rebase origin/main                  # 先同步，后台/产品台的改动会自动回写到 main
shopify theme dev --store 1ivr51-fs.myshopify.com    # 本地预览
shopify theme push --unpublished --theme "<名字>"     # 推成未发布副本，在微信里测
# 店主说「应用」后：在 CHANGELOG.md 写一条，然后
git tag vYYYY.MM.DD && git push origin main --tags
```

每次上线记录见 [CHANGELOG.md](CHANGELOG.md)。

## tools/

- `tools/discover-copy/`：节日组合文章的小红书文案数据与生成脚本（写入文章元字段 custom.xhs_*）
- `tools/share-tests/`：分享功能的本地测试（jsdom 跑面板逻辑、canvas 渲染海报）
