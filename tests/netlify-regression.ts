// Offline only: real Netlify handlers with in-memory order store and stubbed Stripe / email / CAPI.
import assert from 'node:assert/strict';
import { calculatePrice, YEAR_END_STARTS_AT, YEAR_END_ENDS_AT } from '../shared/pricing.ts';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { NetlifyPremiumAssetStore } from '../server-lib/premium-store-blobs.ts';
import { MemoryPremiumAssetStore, getPremiumDownloadUrl, PREMIUM_ASSET_SHA256 } from '../server-lib/premium.ts';
import adminLogout from '../netlify/functions/admin-logout.mts';
import adminAsset from '../netlify/functions/admin-premium-asset.mts';
import premiumDownload from '../netlify/functions/premium-download.mts';
import { InMemoryOrderStore } from '../server-lib/order-store-memory.ts';
import { NetlifyBlobsOrderStore } from '../server-lib/order-store-blobs.ts';
import { getStripeClient } from '../server-lib/stripe.ts';
import { createAdminSessionCookie } from '../server-lib/admin-auth.ts';
import checkout from '../netlify/functions/checkout.mts';
import orderStatus from '../netlify/functions/order-status.mts';
import stripeWebhook from '../netlify/functions/stripe-webhook.mts';
import methods from '../netlify/functions/payment-methods.mts';
import adminSend from '../netlify/functions/admin-send-email.mts';
import adminAction from '../netlify/functions/admin-action.mts';
import adminOrders from '../netlify/functions/admin-orders.mts';

const fakeEnv = {
  NODE_ENV:'production',
  STRIPE_SECRET_KEY:'sk_test_OFFLINE_MOCK_ONLY',
  STRIPE_WEBHOOK_SECRET:'whsec_OFFLINE_MOCK_ONLY',
  RESEND_API_KEY:'re_mock_offline',
  EMAIL_FROM:'mock <test@example.invalid>',
  META_PIXEL_ID:'1663255244980495',
  META_CAPI_ACCESS_TOKEN:'offline_mock_capi',
  META_TEST_EVENT_CODE:'MOCK_ONLY',
  ADMIN_SESSION_SECRET:'offline_mock_only_secret_012345678901234567890',
  SITE_URL:'https://example.invalid',
  DOWNLOAD_LINK_100:'https://files.example.invalid/test-100',
  DOWNLOAD_LINK_200:'https://files.example.invalid/test-200',
  PREMIUM_DOWNLOAD_SIGNING_SECRET:'offline_mock_signing_secret_012345678901234567890',
  ULTIMATE_CHECKOUT_ENABLED:'true',
};
for (const [k,v] of Object.entries(fakeEnv)) process.env[k]=v;
for (const k of ['TELEGRAM_BOT_TOKEN','TELEGRAM_CHAT_ID']) delete process.env[k];
const filePath=process.argv[2];if(!filePath)throw new Error('Pass path to approved ZIP in private workspace; never copy it into source.');
const approvedZip=new Uint8Array(fs.readFileSync(filePath));
assert.equal(crypto.createHash('sha256').update(approvedZip).digest('hex'),PREMIUM_ASSET_SHA256);
const memoryAsset=new MemoryPremiumAssetStore();
for(const k of ['metadata','read','write'] as const) (NetlifyPremiumAssetStore.prototype as any)[k]=(memoryAsset[k] as any).bind(memoryAsset);
const store=new InMemoryOrderStore();
for(const k of ['get','create','update','list','findByReceiptHash'] as const) {
  (NetlifyBlobsOrderStore.prototype as any)[k]=(store[k] as any).bind(store);
}
const stripe = getStripeClient();
const sessions = new Map<string,any>();
const creates:any[]=[];
(stripe.checkout.sessions as any).create=async (params:any) => {
  creates.push(params);
  const id='cs_test_MOCK_'+creates.length;
  const session={ id,url:'https://checkout.stripe.com/mock/'+id,metadata:params.metadata,client_reference_id:params.client_reference_id,
    payment_status:'unpaid',status:'open',currency:'usd',amount_total:params.line_items[0].price_data.unit_amount,payment_intent:'pi_mock_'+creates.length };
  sessions.set(id,session);return session;
};
(stripe.checkout.sessions as any).retrieve=async (id:string) => {
  if(!sessions.has(id)) throw new Error('unknown mock session');
  return sessions.get(id);
};
const mails:any[]=[];const capi:any[]=[];
globalThis.fetch=async (url:any,init:any)=>{
  const s=String(url);
  if(s==='https://api.resend.com/emails') {
    mails.push(JSON.parse(init.body));return new Response(JSON.stringify({id:'mock-email-'+mails.length}),{status:200});
  }
  if(s.startsWith('https://graph.facebook.com/v21.0/1663255244980495/events?')) {
    capi.push(JSON.parse(init.body));return new Response(JSON.stringify({events_received:1}),{status:200});
  }
  throw new Error('Unexpected external fetch blocked: '+s);
};
const context={ip:'192.0.2.1'} as any;
const base='https://example.invalid';
const adminCookie='admin_session='+createAdminSessionCookie().cookieValue;
async function call(fn:any,path:string,body?:any,headers:Record<string,string>={}) {
  const response:Response=await fn(new Request(base+path,{
    ...(body!==undefined?{method:'POST',body:typeof body==='string'?body:JSON.stringify(body)}:{}),
    headers:{'Content-Type':'application/json',...headers}
  }),context);
  return { status: response.status, headers:response.headers, data:await response.json() };
}
async function status(orderId:string, sessionId:string) {
  const r=await call(orderStatus,'/api/order-status?order_id='+encodeURIComponent(orderId)+'&session_id='+encodeURIComponent(sessionId));
  assert.equal(r.headers.get('Cache-Control'),'private, no-store');
  return r;
}
async function sendWebhook(session:any,type='checkout.session.completed',valid=true) {
  const body=JSON.stringify({id:'evt_test_mock',object:'event',type,data:{object:session}});
  const header=valid?stripe.webhooks.generateTestHeaderString({payload:body,secret:fakeEnv.STRIPE_WEBHOOK_SECRET}):'bad';
  return call(stripeWebhook,'/api/stripe/webhook',body,{'stripe-signature':header});
}
const requestBody={name:'Offline Tester',email:'test@example.invalid',fbp:'fb.1.mock',fbc:'fb.1.mockclick',amount:1,currency:'MYR'};
function noLinks(data:any) {
  assert.equal(data.downloadLink,undefined); assert.equal(data.downloadLinks,undefined);
  assert(!JSON.stringify(data).includes('files.example.invalid'));
  assert(!JSON.stringify(data).includes('/api/premium-download'));
}
async function run(){
  const start = Date.parse(YEAR_END_STARTS_AT), end = Date.parse(YEAR_END_ENDS_AT);
  for(const pack of ['100','200'] as const) {
    const cents = pack==='100'?1299:1999;
    for(const t of [start-1,start,end-1,end,end+1]) assert.equal(calculatePrice(pack,t).amountCents,cents);
  }
  assert.equal(calculatePrice('ultimate',start-1).amountCents,5999);
  assert.equal(calculatePrice('ultimate',start).amountCents,4199);
  assert.equal(calculatePrice('ultimate',end-1).amountCents,4199);
  assert.equal(calculatePrice('ultimate',end).amountCents,5999);
  assert.equal(calculatePrice('ultimate',end+1).isYearEndOffer,false);
  // Stale or tampered displayed amounts must never create a checkout session.
  const originalNow = Date.now;
  try {
    Date.now = () => end;
    const stale=await call(checkout,'/api/checkout',{...requestBody,pack:'ultimate',expectedAmountCents:4199});
    assert.equal(stale.status,409);assert.equal(creates.length,0);assert.equal((await store.list()).length,0);
    Date.now = () => end-1;
    assert.equal((await call(checkout,'/api/checkout',{...requestBody,pack:'ultimate',expectedAmountCents:5999})).status,409);
  } finally { Date.now = originalNow; }
  console.log('PASS year-end UTC boundary, legacy prices, and stale/tampered checkout guard');
  const before=await call(methods,'/api/payment-methods');
  assert.equal(before.data.ultimateAvailable,false); noLinks(before.data);
  const blocked=await call(checkout,'/api/checkout',{...requestBody,pack:'ultimate'});
  assert.equal(blocked.status,503); assert.equal(creates.length,0); assert.equal((await store.list()).length,0);noLinks(blocked.data);
  const invalid=await call(checkout,'/api/checkout',{...requestBody,pack:'bogus'});
  assert.equal(invalid.status,400); assert.equal(creates.length,0);
  async function upload(bytes:Uint8Array,auth=true,replace=false){
    const response=await adminAsset(new Request(base+'/api/admin/premium-asset'+(replace?'?replace=1':''),{method:'POST',headers:{'Content-Type':'application/zip',...(auth?{cookie:adminCookie}:{})},body:new Uint8Array(bytes)}),context);
    return {status:response.status,data:await response.json()};
  }
  assert.equal((await upload(approvedZip,false)).status,401);
  assert.equal((await call(adminAsset,'/api/admin/premium-asset')).status,401);
  const corrupt=new Uint8Array(approvedZip);corrupt[10]^=1;
  assert.equal((await upload(corrupt)).status,400);
  assert.equal((await upload(new Uint8Array(6*1024*1024))).status,413);
  const initialUpload=await upload(approvedZip);assert.equal(initialUpload.status,200);
  assert.equal((await upload(approvedZip)).data.unchanged,true);
  assert.equal((await upload(approvedZip,true,true)).status,200);
  assert.equal((await call(adminAsset,'/api/admin/premium-asset',undefined,{cookie:adminCookie})).data.verified,true);
  // Verify all three availability prerequisites (old USD tiers do not depend on premium).
  delete process.env.PREMIUM_DOWNLOAD_SIGNING_SECRET;
  assert.equal((await call(methods,'/api/payment-methods')).data.ultimateAvailable,false);
  assert.equal((await call(checkout,'/api/checkout',{...requestBody,pack:'ultimate'})).status,503);
  process.env.PREMIUM_DOWNLOAD_SIGNING_SECRET=fakeEnv.ADMIN_SESSION_SECRET;
  assert.equal((await call(methods,'/api/payment-methods')).data.ultimateAvailable,false);
  process.env.PREMIUM_DOWNLOAD_SIGNING_SECRET=fakeEnv.PREMIUM_DOWNLOAD_SIGNING_SECRET;
  // Simulate valid metadata but corrupt private stored bytes: server must refuse the charge.
  await memoryAsset.write(corrupt,{sha256:PREMIUM_ASSET_SHA256,size:approvedZip.byteLength},true);
  assert.equal((await call(adminAsset,'/api/admin/premium-asset',undefined,{cookie:adminCookie})).data.verified,false);
  assert.equal((await upload(approvedZip)).status,409);
  assert.equal((await call(checkout,'/api/checkout',{...requestBody,pack:'ultimate'})).status,503);
  assert.equal((await upload(approvedZip,true,true)).status,200);
  // New sessions require explicit production enablement (fail closed).
  delete process.env.ULTIMATE_CHECKOUT_ENABLED;
  assert.equal((await call(methods,'/api/payment-methods')).data.ultimateAvailable,false);
  assert.equal((await call(checkout,'/api/checkout',{...requestBody,pack:'ultimate'})).status,503);
  assert.equal(creates.length,0); assert.equal((await store.list()).length,0);
  process.env.ULTIMATE_CHECKOUT_ENABLED='false';
  const previousLinks=[fakeEnv.DOWNLOAD_LINK_100,fakeEnv.DOWNLOAD_LINK_200];
  const orders:any[]=[];
  for (const pack of ['100','200','ultimate'] as const) {
    if(pack==='ultimate'){
      // Both legacy packs succeeded while the new-ultimate switch was off.
      process.env.ULTIMATE_CHECKOUT_ENABLED='true';
      delete process.env.DOWNLOAD_LINK_200;
      assert.equal((await call(methods,'/api/payment-methods')).data.ultimateAvailable,false);
      assert.equal((await call(checkout,'/api/checkout',{...requestBody,pack})).status,503);
      process.env.DOWNLOAD_LINK_200=fakeEnv.DOWNLOAD_LINK_200;
      assert.equal((await call(methods,'/api/payment-methods')).data.ultimateAvailable,true);
    }
    const cents=calculatePrice(pack).amountCents; const productId='smv-'+pack;
    const {name: oldName, ...emailOnly}=requestBody;
    const created=await call(checkout,'/api/checkout',{...(pack==='ultimate' ? emailOnly : requestBody),pack,expectedAmountCents:cents});
    assert.equal(created.status,200); noLinks(created.data);
    const args=creates.at(-1);
    assert.equal(args.currency,'usd');assert.equal(args.line_items[0].price_data.unit_amount,cents);
    assert.equal(args.metadata.pack,pack);assert.equal(args.metadata.content_id,productId);
    assert.equal(args.payment_intent_data.metadata.pack,pack);
    assert.equal(args.payment_intent_data.metadata.content_id,productId);
    assert.equal(args.customer_email,'test@example.invalid');assert.equal(args.branding_settings.display_name,'Science Made Visual');
    assert.deepEqual(args.allowed_payment_method_types,['card']);assert.equal(args.adaptive_pricing.enabled,false);
    const session=[...sessions.values()].at(-1);const id=args.metadata.orderId;
    const potential=getPremiumDownloadUrl(id,base)!;
    const pendingDownload=await premiumDownload(new Request(potential),context);assert.equal(pendingDownload.status,404);
    const pending=await status(id,session.id);
    assert.equal(pending.data.status,'pending');noLinks(pending.data);
    const wrong=await status(id,session.id+'wrong');assert.equal(wrong.status,404);noLinks(wrong.data);
    const spoof=await sendWebhook({...session,payment_status:'paid'},undefined,false);assert.equal(spoof.status,400);
    assert.equal((await store.get(id))?.status,'pending');
    const premature=await call(adminSend,'/api/admin/send-email',{orderId:id,email:'test@example.invalid'},{cookie:adminCookie});
    assert.equal(premature.status,400);
    assert.equal((await call(adminAction,'/api/admin/action',{orderId:id,action:'approve',paymentRefNo:'MOCK123456'},{cookie:adminCookie})).status,400);
    const good={...session,payment_status:'paid',status:'complete',customer_details:{name:'Stripe Buyer',email:'test@example.invalid'}};
    if(pack==='ultimate') assert.equal((await store.get(id))?.name,'');
    // Paid flag alone must not release files if amount/currency/metadata disagree.
    for (const bad of [{...good,amount_total:cents-1},{...good,currency:'myr'},{...good,metadata:{...good.metadata,pack:pack==='100'?'200':'100'}}]) {
      sessions.set(session.id,bad);
      const denied=await status(id,session.id);
      assert.equal(denied.data.status,'pending');noLinks(denied.data);
    }
    sessions.set(session.id,good);
    if(pack==='ultimate') {
      // Simulate a valid open session that completes AFTER emergency sales pause.
      process.env.ULTIMATE_CHECKOUT_ENABLED='false';
      assert.equal((await call(methods,'/api/payment-methods')).data.ultimateAvailable,false);
      const beforeCreates=creates.length;
      assert.equal((await call(checkout,'/api/checkout',{...requestBody,pack:'ultimate'})).status,503);
      assert.equal(creates.length,beforeCreates);
    }
    const beforeMail=mails.length, beforeCapi=capi.length;
    // Exercise both webhook and Stripe retrieval fallback.
    if(pack==='200') {
      const confirmed=await status(id,session.id);assert.equal(confirmed.data.status,'paid');
    }else{
      const response=await sendWebhook(good);assert.equal(response.status,200);
    }
    const paid=await status(id,session.id);
    assert.equal(paid.data.status,'paid');assert.equal(paid.data.pack,pack);assert.equal(paid.data.amount,cents);
    assert.equal(paid.data.currency,'usd');assert.equal(paid.data.emailSent,true);
    assert.equal((await store.get(id))?.name,pack==='ultimate'?'Stripe Buyer':'Offline Tester');
    if(pack==='ultimate') assert(mails.at(-1).text.includes('Hi Stripe'));
    const expected=pack==='ultimate'?[previousLinks[1],potential]:[pack==='100'?previousLinks[0]:previousLinks[1]];
    assert.deepEqual(paid.data.downloadLinks.map((d:any)=>d.url),expected);
    assert.equal(paid.data.downloadLink,expected[0]);
    assert.equal(mails.length,beforeMail+1);assert.equal(capi.length,beforeCapi+1);
    for(const link of expected){assert(mails.at(-1).html.replaceAll('&amp;','&').includes(link));assert(mails.at(-1).text.includes(link));}
    if(pack!=='ultimate') assert(!JSON.stringify(mails.at(-1)).includes('/api/premium-download'));
    if(pack==='ultimate'){
      const response=await premiumDownload(new Request(potential),context);assert.equal(response.status,200);
      assert.equal(response.headers.get('Content-Type'),'application/zip');assert(response.headers.get('Content-Disposition')?.includes('attachment'));assert(response.headers.get('Cache-Control')?.includes('no-store'));
      const actual=new Uint8Array(await response.arrayBuffer());assert.equal(crypto.createHash('sha256').update(actual).digest('hex'),PREMIUM_ASSET_SHA256);assert.equal(actual.byteLength,approvedZip.byteLength);
      const broken=new URL(potential);const token=broken.searchParams.get('token')!;broken.searchParams.set('token',token.slice(0,-1)+(token.endsWith('a')?'b':'a'));assert.equal((await premiumDownload(new Request(broken),context)).status,404);
      broken.searchParams.set('token','é'.repeat(43));assert.equal((await premiumDownload(new Request(broken),context)).status,404);
      broken.searchParams.set('token',token);broken.searchParams.set('order_id',orders[0].id);assert.equal((await premiumDownload(new Request(broken),context)).status,404);
    }else assert.equal((await premiumDownload(new Request(potential),context)).status,404);
    const event=capi.at(-1).data[0];assert.equal(event.event_name,'Purchase');assert.equal(event.event_id,id);
    assert.equal(event.custom_data.value,cents/100);assert.equal(event.custom_data.currency,'USD');assert.deepEqual(event.custom_data.content_ids,[productId]);
    assert.equal(capi.at(-1).test_event_code,'MOCK_ONLY');
    assert.equal((await sendWebhook(good)).status,200);
    assert.equal(mails.length,beforeMail+1);assert.equal(capi.length,beforeCapi+1);
    assert.equal((await store.get(id))?.emailSentCount,1);
    assert.equal((await call(adminSend,'/api/admin/send-email',{orderId:id,email:'test@example.invalid'})).status,401);
    const resend=await call(adminSend,'/api/admin/send-email',{orderId:id,email:'test@example.invalid'},{cookie:adminCookie});
    assert.equal(resend.status,200);assert.equal(resend.data.emailSentCount,2);
    for(const link of expected)assert(mails.at(-1).text.includes(link));
    const resend2=await call(adminAction,'/api/admin/action',{orderId:id,action:'resend_email'},{cookie:adminCookie});
    assert.equal(resend2.status,200);assert.equal((await store.get(id))?.emailSentCount,3);
    for(const link of expected)assert(mails.at(-1).html.replaceAll('&amp;','&').includes(link));
    orders.push({pack,id,sessionId:session.id});
    console.log('PASS pack',pack,cents,'paid links',expected.length,'distinct event ID',id);
  }
  assert.equal(process.env.ULTIMATE_CHECKOUT_ENABLED,'false');
  console.log('PASS switch off blocks only NEW Ultimate sessions; already-open paid webhook, signed download, email and legacy checkouts remain functional');
  // Simulated prior failed CAPI send: no immediate duplicate attempt; one recent retry with same ID.
  const recent=orders[0], recentBefore=capi.length;
  await store.update(recent.id,{capiSentAt:undefined,capiLastAttemptAt:new Date().toISOString()});
  await status(recent.id,recent.sessionId);assert.equal(capi.length,recentBefore);
  await store.update(recent.id,{capiLastAttemptAt:new Date(Date.now()-61_000).toISOString()});
  await status(recent.id,recent.sessionId);assert.equal(capi.length,recentBefore+1);
  assert.equal(capi.at(-1).data[0].event_id,recent.id);
  await status(recent.id,recent.sessionId);assert.equal(capi.length,recentBefore+1);
  const logout=await call(adminLogout,'/api/admin/logout',{}, {cookie:adminCookie});assert.equal(logout.status,200);assert(logout.headers.get('set-cookie')?.includes('Max-Age=0'));
  const ultimate=orders.at(-1);
  delete process.env.PREMIUM_DOWNLOAD_SIGNING_SECRET;
  const noPremium=await status(ultimate.id,ultimate.sessionId); assert.equal(noPremium.data.status,'paid');
  assert.equal(noPremium.data.downloadUnavailable,true);noLinks(noPremium.data);
  const mailCount=mails.length;
  const failedResend=await call(adminSend,'/api/admin/send-email',{orderId:ultimate.id,email:'test@example.invalid'},{cookie:adminCookie});
  assert.equal(failedResend.status,503);assert.equal(mails.length,mailCount);
  const old=await status(orders[1].id,orders[1].sessionId);assert.equal(old.data.downloadLinks[0].url,previousLinks[1]);
  const adminList=await call(adminOrders,'/api/admin/orders?tab=all',undefined,{cookie:adminCookie});
  assert.equal(adminList.status,200);
  console.log('PASS private admin ZIP upload/hash/auth; verified paid attachment bytes; tampered/Unicode/cross-pack denied; paid-only resend; legacy unaffected');
  console.log('PASS all offline actual Netlify handler regression checks');
}
run().catch(err=>{console.error(err);process.exitCode=1});
