// Railway supplies its real public hostname at runtime. Prefer it over
// copied configuration examples, with a conventional local-development fallback.
function httpOrigin(value){
 if(typeof value!=='string'||!value.trim())return null;
 try{
  const url=new URL(value.trim());const host=url.hostname.toLowerCase();
  if(!['http:','https:'].includes(url.protocol)||url.username||url.password||!host)return null;
  if(/(^|\.)(example|invalid|test)$/.test(host)||/(^|\.)example\.(com|org|net)$/.test(host))return null;
  return url.origin;
 }catch{return null}
}
export function studentJoinURL(env,headers={}){
 const railway=env.RAILWAY_PUBLIC_DOMAIN?httpOrigin('https://'+env.RAILWAY_PUBLIC_DOMAIN.trim()):null;
 const configured=httpOrigin(env.PUBLIC_URL);
 const forwardedHost=String(headers['x-forwarded-host']||headers.host||'localhost:3000').split(',')[0].trim();
 const forwardedProto=String(headers['x-forwarded-proto']||'http').split(',')[0].trim().toLowerCase()==='https'?'https':'http';
 const incoming=httpOrigin(forwardedProto+'://'+forwardedHost);
 const origin=railway||configured||incoming;
 if(!origin)throw new Error('No valid public game address is configured.');
 return new URL('/play',origin).href;
}
