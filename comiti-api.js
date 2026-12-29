let CACHE=null;
async function members(){if(CACHE)return CACHE;const r=await fetch("https://gmslbd.github.io/comiti/members.json");CACHE=await r.json();return CACHE}
async function hashPin(s,pin){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s+":"+pin+":gmslbd"));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}
const CORS={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET,POST,OPTIONS","Access-Control-Allow-Headers":"Content-Type"};
const json=(o,st=200)=>new Response(JSON.stringify(o),{status:st,headers:{"Content-Type":"application/json; charset=utf-8",...CORS}});
async function getAll(env){const v=await env.MEMBERS_KV.get("profiles");return v?JSON.parse(v):{}}
async function putProfile(env,s,p){const a=await getAll(env);a[s]=p;await env.MEMBERS_KV.put("profiles",JSON.stringify(a))}
export default{async fetch(req,env){
 const url=new URL(req.url),MEMBERS=await members();
 if(req.method==="OPTIONS")return new Response(null,{headers:CORS});
 if(url.pathname==="/")return Response.redirect("https://gmslbd.github.io/comiti/",302);
 if(url.pathname==="/api/members"){const all=await getAll(env);return json(MEMBERS.map(m=>{const p=all[m.s];return p?{...m,claimed:true,mobile:p.showMobile?p.mobile:"",ward:p.ward||"",thana:p.thana||"",address:p.address||""}:{...m,claimed:false}}))}
 if(url.pathname==="/api/login"&&req.method==="POST"){
  const {s,pin}=await req.json().catch(()=>({}));
  if(!MEMBERS.some(m=>m.s===s))return json({error:"সদস্য পাওয়া যায়নি"},400);
  if(!/^\d{4,6}$/.test(pin||""))return json({error:"PIN ৪-৬ সংখ্যার হতে হবে"},400);
  const h=await hashPin(s,pin),all=await getAll(env);let p=all[s];
  if(!p){p={pinHash:h,mobile:"",ward:"",thana:"",address:"",showMobile:false};await putProfile(env,s,p);return json({...p,pinHash:undefined,isNew:true})}
  if(p.pinHash!==h)return json({error:"PIN ভুল হয়েছে, অথবা এই নামে আগেই অন্য PIN সেট করা আছে"},401);
  return json({...p,pinHash:undefined,isNew:false});
 }
 if(url.pathname==="/api/update"&&req.method==="POST"){
  const b=await req.json().catch(()=>({})),all=await getAll(env),p=all[b.s];
  if(!p)return json({error:"আগে লগইন করুন"},401);
  if(p.pinHash!==await hashPin(b.s,b.pin||""))return json({error:"PIN ভুল হয়েছে"},401);
  const mobile=String(b.mobile||"").replace(/[\s-]/g,"");
  if(mobile&&!/^(\+?880|0)1[3-9]\d{8}$/.test(mobile))return json({error:"সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)"},400);
  Object.assign(p,{mobile,ward:String(b.ward||"").slice(0,20),thana:String(b.thana||"").slice(0,80),address:String(b.address||"").slice(0,300),showMobile:!!b.showMobile});
  await putProfile(env,b.s,p);return json({ok:true});
 }
 return json({error:"Not found"},404);
}};
