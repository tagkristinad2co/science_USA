import type { Config, Context } from '@netlify/functions';
import { NetlifyBlobsOrderStore } from '../../server-lib/order-store-blobs.ts';
import { NetlifyPremiumAssetStore } from '../../server-lib/premium-store-blobs.ts';
import { servePremiumDownload } from '../../server-lib/premium.ts';
const store = new NetlifyPremiumAssetStore();
const orders = new NetlifyBlobsOrderStore();
const safeHeaders={'Cache-Control':'private, no-store, max-age=0','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'};
export default async (req:Request,_context:Context):Promise<Response> => {
  if (req.method !== 'GET') return new Response('Method not allowed',{status:405,headers:safeHeaders});
  try {
    const url=new URL(req.url);
    const result=await servePremiumDownload(store,orders,url.searchParams.get('order_id')||'',url.searchParams.get('token')||'');
    const headers:Record<string,string>={...safeHeaders,'Content-Type':result.contentType};
    if ('filename' in result && result.filename) headers['Content-Disposition']='attachment; filename="'+result.filename+'"';
    return new Response(typeof result.body==='string'?result.body:new Uint8Array(result.body).buffer,{status:result.status,headers});
  } catch { return new Response('Download temporarily unavailable.',{status:503,headers:safeHeaders}); }
};
export const config:Config={path:'/api/premium-download',rateLimit:{windowLimit:30,windowSize:60,aggregateBy:['ip','domain']}};
