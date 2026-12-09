// 大胖虎星舰 ·「我的订单」记录像素
// 放在：Shopify 后台 → 设置 → 客户事件（Customer events）→ 添加自定义像素
// 作用：顾客下单完成时，把订单摘要存进这台手机浏览器的 localStorage（键 omOrders），
//       主题里的「我的」页面（sections/om-me.liquid）读取并显示，顾客不用注册登录。
// 只存在顾客自己的手机上，不发送到任何服务器。最多保留 30 笔。
analytics.subscribe('checkout_completed', async (event) => {
  try {
    const c = event.data && event.data.checkout;
    if (!c || !c.order || !c.order.id) return;
    const id = String(c.order.id).split('/').pop();
    const num = (v) => (v && v.amount != null ? Number(v.amount) : null);
    const items = (c.lineItems || []).slice(0, 30).map((l) => {
      const v = l.variant || {};
      const p = v.product || {};
      return {
        ti: l.title || p.title || '',
        v: v.title || '',
        q: l.quantity || 1,
        p: num(l.finalLinePrice) != null ? num(l.finalLinePrice) : (num(v.price) || 0) * (l.quantity || 1),
        img: (v.image && v.image.src) || '',
        u: p.url || '',
        vid: v.id ? String(v.id).split('/').pop() : ''
      };
    });
    const rec = {
      id,
      t: event.timestamp || new Date().toISOString(),
      total: num(c.totalPrice),
      cur: (c.totalPrice && c.totalPrice.currencyCode) || c.currencyCode || '',
      items
    };
    let list = [];
    try { list = JSON.parse((await browser.localStorage.getItem('omOrders')) || '[]') || []; } catch (e) { list = []; }
    if (!Array.isArray(list)) list = [];
    list = list.filter((o) => o && String(o.id) !== id);
    list.unshift(rec);
    await browser.localStorage.setItem('omOrders', JSON.stringify(list.slice(0, 30)));
  } catch (e) {}
});
