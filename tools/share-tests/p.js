const {JSDOM,ResourceLoader}=require('jsdom');const fs=require('fs');const N=require('@napi-rs/canvas');N.GlobalFonts.registerFromPath('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc','PingFang SC');
const page={type:'bundle',url:'https://yanhua8.com/blogs/discover/xmas-300',title:'300块搞定平安夜🎄带娃也能出大片',text:'三百块的平安夜：地上转一圈向日葵，十根仙女棒人手一根，66发收尾。',imgs:['//yanhua8.com/a/p0.jpg','//yanhua8.com/a/p1.jpg','//yanhua8.com/a/p2.jpg'],price:30500,price_label:'一套配齐'};
const dom=new JSDOM(`<!doctype html><body><script type="application/json" id="om-share-page">${JSON.stringify({root:'/',qr:'/qr.js',shop:'大胖虎星舰',kicker:'节日烟花 · 一键配齐',tagline:'扫码进店，挑好就能下单',page})}</script><button data-om-share="" id="b">s</button></body>`,{url:'https://yanhua8.com/blogs/discover/xmas-300',runScripts:'outside-only',pretendToBeVisual:true,resources:new ResourceLoader({userAgent:'Mozilla/5.0 (iPhone) MicroMessenger/8.0'})});
const w=dom.window; w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')};
const oc=w.document.createElement.bind(w.document);
w.document.createElement=(t,...a)=>t==='canvas'?N.createCanvas(300,150):oc(t,...a);
const setSrc=Object.getOwnPropertyDescriptor(N.Image.prototype,'src').set;
w.Image=function(){const im=new N.Image();Object.defineProperty(im,'src',{set(v){this._s=v;if(v.startsWith('data:')){fs.writeFileSync('tst/poster.jpg',Buffer.from(v.split(',')[1],'base64'));return;}setSrc.call(im,fs.readFileSync('tst/'+v.split('/').pop()));},get(){return this._s}});return im;};
const OI=w.Image;
w.eval(fs.readFileSync('theme/assets/om-qr.js','utf8'));
w.eval(fs.readFileSync('theme/assets/om-share.js','utf8').replace("}).catch(function () {\n      stage","}).catch(function (e) { console.log('ERR',e&&e.stack);\n      stage"));
// the poster <img> uses jsdom Image via new Image(); restore for display node: patch after load
w.document.getElementById('b').click();
w.document.querySelector('[data-act=poster]').click();
setTimeout(()=>{const im=w.document.querySelector('.omp__img');const src=im&&(im.getAttribute&&im.getAttribute('src')||im.src);
 const st=w.document.querySelector('.omp__stage');console.log('stage',st&&st.innerHTML.slice(0,80));},1500);
