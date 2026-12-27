import type { Config, Context } from '@netlify/functions';
import { NetlifyPremiumAssetStore } from '../../server-lib/premium-store-blobs.ts';
import { parseCookies, verifyAdminSession } from '../../server-lib/admin-auth.ts';
import { uploadPremiumAsset, getPremiumAdminInfo, PREMIUM_ASSET_MAX } from '../../server-lib/premium.ts';
const store = new NetlifyPremiumAssetStore();
const json = (status:number,body:unknown) => new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'private, no-store'}});
export default async (req:Request,_context:Context):Promise<Response> => {
  if (!verifyAdminSession(parseCookies(req.headers.get('cookie')).admin_session)) return json(401,{error:'Unauthorized'});
  try {
    if (req.method === 'GET') return json(200,await getPremiumAdminInfo(store));
    if (req.method !== 'POST') return json(405,{error:'Method not allowed'});
    if (req.headers.get('content-type')?.split(';')[0] !== 'application/zip') return json(415,{error:'Select the approved ZIP archive.'});
    // Cross-origin page cannot upload with the existing SameSite=Strict HttpOnly admin cookie; require same origin if supplied.
    const url = new URL(req.url), origin = req.headers.get('origin');
    if (origin && origin !== url.origin) return json(403,{error:'Invalid request origin'});
    const contentLength=Number(req.headers.get('content-length')||0);
    if (contentLength>PREMIUM_ASSET_MAX) return json(413,{error:'ZIP exceeds 5 MB limit'});
    const data=new Uint8Array(await req.arrayBuffer());
    if (data.byteLength>PREMIUM_ASSET_MAX) return json(413,{error:'ZIP exceeds 5 MB limit'});
    const result=await uploadPremiumAsset(store,data,url.searchParams.get('replace')==='1');
    return json(result.status,result.body);
  } catch { return json(500,{error:'Private asset operation failed. Refresh asset status and try again.'}); }
};
export const config:Config={ path:'/api/admin/premium-asset',rateLimit:{windowLimit:15,windowSize:60,aggregateBy:['ip','domain']} };
