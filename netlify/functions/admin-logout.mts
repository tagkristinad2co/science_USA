import type {Config, Context} from '@netlify/functions';
export default async(req:Request,_context:Context):Promise<Response>=>{
  if(req.method!=='POST')return new Response(JSON.stringify({error:'Method not allowed'}),{status:405});
  return new Response(JSON.stringify({ok:true}),{status:200,headers:{'Content-Type':'application/json','Cache-Control':'no-store','Set-Cookie':'admin_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT'}});
};
export const config:Config={path:'/api/admin/logout'};
