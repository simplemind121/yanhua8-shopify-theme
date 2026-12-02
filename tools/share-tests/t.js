const {JSDOM,ResourceLoader}=require('jsdom');const fs=require('fs');
function mk(ua,url){
 const dom=new JSDOM(`<!doctype html><body><script type="application/json" id="om-share-page">${JSON.stringify({root:'/',qr:'/qr.js',shop:'店',page:{type:'bundle',url:'https://yanhua8.com/blogs/discover/xmas-300',title:'300块搞定平安夜',text:'摘要',imgs:['//x/a.jpg'],price:30500}})}</script><button data-om-share="" id="b">s</button><button data-om-share="cart" id="c">c</button></body>`,{url,runScripts:'outside-only',pretendToBeVisual:true,resources:new ResourceLoader({userAgent:ua})});
 const w=dom.window; w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')}; w.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open')};
 w.fetchLog=[];w.fetch=(u,o)=>{w.fetchLog.push([u,o&&o.body]);if(String(u).includes('cart.js'))return Promise.resolve({json:()=>({item_count:3,total_price:12345,items:[{variant_id:111111,quantity:2,product_title:'A',image:'//i/1.jpg'},{variant_id:222222,quantity:1,product_title:'B',image:null}]})});return Promise.resolve({ok:true,json:()=>({})})};
 w.eval(fs.readFileSync('theme/assets/om-share.js','utf8'));return w;}
(async()=>{
 let w=mk('Mozilla/5.0 (iPhone) MicroMessenger/8.0','https://yanhua8.com/blogs/discover/xmas-300');
 w.document.getElementById('b').click();
 let acts=[...w.document.querySelectorAll('.oms__act')].map(b=>b.dataset.act);console.log('wechat acts',acts);
 w.document.querySelector('[data-act=wechat]').click();
 console.log('url after wx:',w.location.href, 'guide open:',!!w.document.querySelector('.oms-wx[open]'));
 w=mk('Mozilla/5.0 (iPhone) xhsdiscover','https://yanhua8.com/');
 w.document.getElementById('c').click(); await new Promise(r=>setTimeout(r,20));
 console.log('xhs cart acts',[...w.document.querySelectorAll('.oms__act')].map(b=>b.textContent), w.document.querySelector('.oms__title').textContent,'|',w.document.querySelector('.oms__sub').textContent);
 w=mk('Mozilla/5.0 (X11; Linux)','https://yanhua8.com/?om_cart=111111:2,222222:1,bad&x=1');
 await new Promise(r=>setTimeout(r,50));
 console.log('cart take:',w.fetchLog.map(f=>f[0]+' '+(f[1]||'')).join(' ; '), '| now', w.location.href);
})();
