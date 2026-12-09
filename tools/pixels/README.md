# 「我的订单」记录像素

`om-orders-pixel.js`：顾客下单完成时，把订单摘要（订单编号、时间、商品、数量、金额、图片）存进顾客自己手机浏览器的 `localStorage.omOrders`。主题的「我的」页面 `/pages/me`（`sections/om-me.liquid`）读它显示订单，顾客不用注册、不用登录。

## 安装（店主在后台操作一次）
1. 后台 → 设置 → 客户事件（Customer events）→ 添加自定义像素，名字填「我的订单记录」。
2. 客户隐私（Customer privacy）→ 权限选「不需要（Not required）」；数据销售选「收集的数据不属于数据销售」。
3. 删掉代码框里的示例代码，把 `om-orders-pixel.js` 全部粘进去 → 保存 → 连接（Connect）。

## 说明
- 结账在 `www.yanhua8.com/checkouts/...`，和店铺同一个域名，所以写进的 localStorage 店铺页面能读到。
- 数据只在顾客手机上，不上传。清理微信缓存或换手机后看不到，顾客可用邮箱登录或找客服。
- 像素里拿不到订单号（#1001 这种），显示的是订单 ID（一串数字）。客服在后台打开 `admin/orders/<订单ID>` 即可找到。
