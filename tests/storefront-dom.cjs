// Offline rendered React DOM regression using JSDOM supplied by test environment.
// Install jsdom in a separate temporary test workspace or set NODE_PATH accordingly.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');
const dist=path.resolve(__dirname,'../dist');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const file=fs.readdirSync(path.join(dist,'assets')).find(x=>x.startsWith('index-')&&x.endsWith('.js'));
const js=fs.readFileSync(path.join(dist,'assets',file),'utf8');
assert(!js.includes('1cEqKJ4sx3U9PAdl7y9a1vMtsaBW-JPQj'),'Legacy private delivery URL leaked to static bundle');
assert(!js.includes('PREMIUM_DOWNLOAD_SIGNING_SECRET'),'Signing secret configuration leaked to static bundle');
assert(!js.includes('6b1de3a4fe7a3c8cc9e28d2a2a1a8b80b330cb4b535b3ff68d4908b30591fd1c'),'Private asset checksum leaked to public bundle unexpectedly');
const sleep=(n=100)=>new Promise(r=>setTimeout(r,n));
const bodyCalls=[];
function dom(url,mock,now=Date.parse('2026-12-28T18:00:00Z')){
 const d=new JSDOM(html,{url,runScripts:'outside-only',pretendToBeVisual:true});const w=d.window;w.Date.now=()=>now;
 w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};
 w.fetch=async (u,opt)=>mock(u,opt);
 return d;
}
function button(d,text){return [...d.querySelectorAll('button')].find(el=>el.textContent.includes(text));}
function setInput(w,el,v){const setter=Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,'value').set;setter.call(el,v);el.dispatchEvent(new w.Event('input',{bubbles:true}));el.dispatchEvent(new w.Event('change',{bubbles:true}));}
async function execute(d){d.window.eval(js);await sleep(2000);}
async function run(){
 const first=dom('https://example.invalid/?fbclid=offline-test',(u,opt)=>{
   if(u==='/api/payment-methods')return {ok:true,json:async()=>({ultimateAvailable:true})};
   if(u==='/api/checkout'){bodyCalls.push(JSON.parse(opt.body));return {ok:false,json:async()=>({error:'Mock checkout; no payment'})};}
   throw new Error('Unexpected route '+u);
 });
 const w=first.window,d=w.document;await execute(first);
 assert(d.querySelector('h1').textContent.includes('Science revision'));assert(d.body.textContent.includes('$41.99'));assert(d.body.textContent.includes('YEAR-END LAUNCH OFFER'));
 assert(d.querySelector('a[href="/samples/science-revision-free-sampler.zip"]'));
 const price={100:12.99,200:19.99,ultimate:41.99};
 for(const pack of ['100','200','ultimate','100','ultimate']){
   const btn=button(d,pack==='ultimate'?'GET ULTIMATE BUNDLE':'CHOOSE '+pack+' SHEETS');
   assert(btn&&!btn.disabled);btn.click();await sleep();
   const dialog=d.querySelector('[role=dialog]');assert(dialog?.textContent.includes('$'+price[pack]));
   setInput(w,d.querySelector('#checkout-name'),'Offline Tester');setInput(w,d.querySelector('#checkout-email'),'test@example.invalid');
   await sleep();button(d,'CONTINUE TO STRIPE').click();await sleep();
   assert.equal(bodyCalls.at(-1).pack,pack);assert.equal(bodyCalls.at(-1).expectedAmountCents,Math.round(price[pack]*100));assert(bodyCalls.at(-1).fbc.includes('offline-test'));
   d.querySelector('[aria-label="Close modal"]').click();await sleep();
 }
 const events=Array.from(w.fbq.queue,x=>Array.from(x));
 assert(events.some(e=>e[0]==='init'&&e[1]==='1663255244980495'));
 const carts=events.filter(e=>e[1]==='AddToCart');assert.equal(carts.length,3);
 for(const pack of ['100','200','ultimate']){
   assert(carts.some(e=>e[2].content_ids[0]==='smv-'+pack&&e[2].value===price[pack]&&e[2].currency==='USD'));
   assert(events.some(e=>e[1]==='InitiateCheckout'&&e[2].content_ids[0]==='smv-'+pack&&e[2].value===price[pack]));
 }
 console.log('PASS rendered storefront, all 3 modal prices/payloads and Meta content IDs; repeat AddToCart deduplicated');
 w.close();
 const expired=dom('https://example.invalid/',u=>({ok:true,json:async()=>({ultimateAvailable:true})}),Date.parse('2027-01-01T05:00:00Z'));
 await execute(expired);
 assert(expired.window.document.body.textContent.includes('$59.99'));
 assert(!expired.window.document.body.textContent.includes('$41.99'));
 assert(!expired.window.document.querySelector('.year-end-badge'));
 expired.window.close();
 console.log('PASS automatic price and sale messaging removal at January 1 00:00 ET');
 const gated=dom('https://example.invalid/',u=>({ok:true,json:async()=>({ultimateAvailable:false})}));
 await execute(gated);assert(button(gated.window.document,'CURRENTLY UNAVAILABLE').disabled);
 assert(!button(gated.window.document,'CHOOSE 100 SHEETS').disabled);assert(!button(gated.window.document,'CHOOSE 200 SHEETS').disabled);
 gated.window.close();
 const received=[];
 const paid=dom('https://example.invalid/thank-you?order_id=OFFLINE1&session_id=cs_test_OFFLINE',u=>{
  assert(String(u).includes('order_id=OFFLINE1')&&String(u).includes('session_id=cs_test_OFFLINE'));
  return {ok:true,json:async()=>({status:'paid',orderId:'OFFLINE1',pack:'ultimate',amount:4199,currency:'usd',emailSent:true,downloadLinks:[{label:'Download 200 illustrated science sheets (PDF)',url:'https://old.example.invalid/200'},{label:'Download complete revision library (ZIP)',url:'https://example.invalid/api/premium-download?token=OFFLINE'}]})};
 });
 paid.window.open=(u)=>received.push(u);await execute(paid);
 assert.equal(paid.window.location.search,'');assert(!paid.window.fbq,'Private thank-you page must not initialize browser pixel');
 assert(!paid.window.document.querySelector('a[href*="premium-download"]'),'Bearer token must not be present in page href');
 const zip=button(paid.window.document,'Download complete revision library');assert(zip);zip.click();
 assert.equal(received[0],'https://example.invalid/api/premium-download?token=OFFLINE');paid.window.close();
 console.log('PASS availability gating and paid page query redaction, no Pixel init, two separate private download buttons');
}
run().catch(err=>{console.error(err);process.exit(1)});
