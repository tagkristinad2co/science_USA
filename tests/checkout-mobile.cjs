// Isolated UI regression. All URLs, Stripe responses and Meta events are intercepted.
// No requests reach real Stripe, Netlify, Meta, or any other external service.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const dist=path.resolve(__dirname,'../dist');
const root='https://smv-preview.invalid';
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.zip':'application/zip','.svg':'image/svg+xml'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const width of [360,390,430,768,1366]){
   const context=await browser.newContext({reducedMotion:'reduce',viewport:{width,height:width<500?740:900}});
   const page=await context.newPage();let availability='held',resolveGate,requests=[],events=[],paymentResult='fail';
   await page.exposeBinding('auditMeta',(_,args)=>events.push(args));
   await page.addInitScript(()=>{Date.now=()=>Date.parse('2026-12-30T00:00:00Z');window.fbq=(...args)=>window.auditMeta(args);});
   await page.route('**/*',async route=>{
    const req=route.request();const u=new URL(req.url());
    if(u.hostname==='checkout.stripe.com')return route.fulfill({status:200,contentType:'text/html',body:'<h1>Offline Stripe handoff</h1>'});
    if(u.origin!==root) return route.abort();
    if(u.pathname==='/api/payment-methods'){
     if(availability==='held')await new Promise(r=>{resolveGate=r;});
     if(availability==='error')return route.fulfill({status:503,contentType:'application/json',body:'{}'});
     return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ultimateAvailable:availability==='available'})})
    }
    if(u.pathname==='/api/checkout'){
     requests.push(req.postDataJSON());
     return paymentResult==='fail'?route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Mock checkout failure'})}):route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({url:'https://checkout.stripe.com/mock'})})
    }
    if(u.pathname==='/api/recent-sales')return route.fulfill({status:200,body:'{"sales":[],"last24hCount":0}',contentType:'application/json'});
    const full=path.resolve(dist,'.'+(u.pathname==='/'?'/index.html':u.pathname));
    if(!full.startsWith(dist+'/')||!fs.existsSync(full)||fs.statSync(full).isDirectory())return route.fulfill({status:404,body:'Not found'});
    return route.fulfill({status:200,contentType:MIME[path.extname(full)]||'application/octet-stream',body:fs.readFileSync(full)});
   });
   await page.goto(root+'/?fbclid=offline-check');
   const hero=page.locator('.ultimate-hero');
   await hero.getByRole('button',{name:'CHECKING SECURE CHECKOUT…'}).waitFor();
   assert(await hero.getByRole('button',{name:'CHECKING SECURE CHECKOUT…'}).isDisabled());
   assert(!(await page.locator('body').innerText()).toLowerCase().includes('currently unavailable'));
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   // Delayed first check fails, user can retry successfully, with no unavailable label on error.
   availability='error';resolveGate();
   await hero.getByRole('button',{name:'TRY AGAIN →'}).waitFor();
   assert(!(await hero.innerText()).includes('unavailable at the moment'));
   availability='available';await hero.getByRole('button',{name:'TRY AGAIN →'}).click();
   await hero.getByRole('button',{name:'GET THE ULTIMATE BUNDLE →'}).waitFor();
   for(const pack of ['100','200','ultimate']){
    const name=pack==='ultimate'?'GET THE ULTIMATE BUNDLE →':'CHOOSE '+pack+' SHEETS';
    const target=pack==='ultimate'?hero.getByRole('button',{name}):page.getByRole('button',{name:new RegExp('^'+name)});
    await target.click();
    const dialog=page.getByRole('dialog');
    await dialog.waitFor();
    assert.equal(await dialog.locator('input').count(),1);
    const price={100:1299,200:1999,ultimate:4199}[pack];
    assert((await dialog.innerText()).includes('$'+(price/100).toFixed(2)));
    await dialog.getByLabel('Email address').fill('tester@example.invalid');
    const b=await dialog.boundingBox();const card=await dialog.locator('.modal-card').boundingBox();assert(b&&card&&card.x>=0&&card.x+card.width<=width+1&&card.height<=b.height);
    await dialog.getByRole('button',{name:'CONTINUE TO SECURE PAYMENT'}).click();
    await dialog.getByRole('alert').waitFor();
    assert.equal(requests.at(-1).pack,pack);assert.equal(requests.at(-1).expectedAmountCents,price);assert(!('name' in requests.at(-1)));assert(requests.at(-1).fbc.includes('offline-check'));
    assert(!events.some(e=>e[1]==='StripeCheckoutCreated'||e[1]==='AddPaymentInfo'));
    await dialog.getByRole('button',{name:'Close modal'}).click();
   }
   await hero.getByRole('button',{name:'GET THE ULTIMATE BUNDLE →'}).click();
   await page.getByLabel('Email address').fill('tester@example.invalid');
   paymentResult='success';
   await page.getByRole('button',{name:'CONTINUE TO SECURE PAYMENT'}).click();
   await page.getByRole('heading',{name:'Offline Stripe handoff'}).waitFor();
   const created=events.filter(e=>e[0]==='trackCustom'&&e[1]==='StripeCheckoutCreated');
   assert.equal(created.length,1);assert.equal(created[0][2].value,41.99);assert.deepEqual(created[0][2].content_ids,['smv-ultimate']);assert(!JSON.stringify(created[0]).includes('tester@'));
   assert(!events.some(e=>e[1]==='AddPaymentInfo'||e[1]==='Purchase'));
   console.log('PASS '+width+'px: no overflow, retry after slow/error, all tiers email-only, accurate successful session event');
   await context.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
