async function hashPin(pin){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(pin+":hisab-khata"));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}
const CORS={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET,POST,OPTIONS","Access-Control-Allow-Headers":"Content-Type"};
const json=(o,st=200)=>new Response(JSON.stringify(o),{status:st,headers:{"Content-Type":"application/json; charset=utf-8",...CORS}});
async function getData(env){const v=await env.HISAB_KV.get("data");return v?JSON.parse(v):{pinHash:null,persons:["প্রধান ব্যক্তি"],txns:[],nextId:1}}
async function putData(env,d){await env.HISAB_KV.put("data",JSON.stringify(d))}
export default{async fetch(req,env){
 const url=new URL(req.url);
 if(req.method==="OPTIONS")return new Response(null,{headers:CORS});
 if(url.pathname==="/")return Response.redirect("https://gmslbd.github.io/comiti/hisab.html",302);
 if(req.method!=="POST")return json({error:"Not found"},404);
 const b=await req.json().catch(()=>({}));
 if(!/^\d{4,6}$/.test(b.pin||""))return json({error:"PIN ৪-৬ সংখ্যার হতে হবে"},400);
 const d=await getData(env),h=await hashPin(b.pin);
 if(!d.pinHash){d.pinHash=h;await putData(env,d)}
 else if(d.pinHash!==h)return json({error:"PIN ভুল হয়েছে"},401);
 if(url.pathname==="/api/login")return json({ok:true});
 if(url.pathname==="/api/data")return json({persons:d.persons,txns:d.txns});
 if(url.pathname==="/api/person"){const name=String(b.name||"").slice(0,60);if(!name)return json({error:"নাম দিন"},400);if(!d.persons.includes(name))d.persons.push(name);await putData(env,d);return json({ok:true})}
 if(url.pathname==="/api/save"){
  const amount=Math.round(+b.amount);if(!amount||amount<=0)return json({error:"সঠিক টাকার পরিমাণ দিন"},400);
  const txn={person:String(b.person||d.persons[0]),type:b.type==="out"?"out":"in",amount,date:String(b.date||new Date().toISOString().slice(0,10)),method:String(b.method||"ক্যাশ").slice(0,30),note:String(b.note||"").slice(0,200)};
  if(b.id){const t=d.txns.find(x=>x.id===b.id);if(!t)return json({error:"লেনদেন পাওয়া যায়নি"},404);Object.assign(t,txn)}
  else d.txns.push({id:d.nextId++,...txn});
  await putData(env,d);return json({ok:true});
 }
 if(url.pathname==="/api/delete"){d.txns=d.txns.filter(x=>x.id!==b.id);await putData(env,d);return json({ok:true})}
 return json({error:"Not found"},404);
}};
