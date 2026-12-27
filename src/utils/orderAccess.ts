// Capture private Stripe order identifiers before loading tracking scripts, then remove them
// from the thank-you URL. Session-scoped storage permits refresh in the same tab.
type Access = {orderId:string;sessionId:string};
const key='smv_private_order_access';
let captured:Access|null=null;
export function captureOrderAccess():void {
  if(typeof window==='undefined')return;
  if(!window.location.pathname.startsWith('/thank-you')) { clearOrderAccess(); return; }
  const url=new URL(window.location.href);
  const orderId=url.searchParams.get('order_id')||url.searchParams.get('orderId')||'';
  const sessionId=url.searchParams.get('session_id')||url.searchParams.get('sessionId')||'';
  if(orderId&&sessionId){
    captured={orderId,sessionId};
    try{sessionStorage.setItem(key,JSON.stringify(captured));}catch{}
  }
  if(orderId||sessionId) {
    // Keep no bearer or tracking parameters in the visible thank-you URL.
    window.history.replaceState(null,'',url.pathname);
  }
}
export function getOrderAccess():Access {
  if(captured)return captured;
  try{
    const parsed=JSON.parse(sessionStorage.getItem(key)||'null');
    if(parsed&&typeof parsed.orderId==='string'&&typeof parsed.sessionId==='string')return parsed;
  }catch{}
  return {orderId:'',sessionId:''};
}

export function clearOrderAccess():void { captured=null;try{sessionStorage.removeItem(key);}catch{} }
