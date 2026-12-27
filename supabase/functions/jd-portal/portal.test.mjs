import assert from "node:assert/strict";
import test from "node:test";
const owner="11111111-1111-1111-1111-111111111111", partner="22222222-2222-2222-2222-222222222222", pending="33333333-3333-3333-3333-333333333333", newcomer="44444444-4444-4444-4444-444444444444", unverified="55555555-5555-5555-5555-555555555555";
const origin="https://example.supabase.co", role={ [partner]:"approved",[pending]:"pending" };
const env={SUPABASE_URL:origin,SUPABASE_ANON_KEY:"test-anon",SUPABASE_SERVICE_ROLE_KEY:"test-service",APP_ORIGIN:"https://example.github.io",RATE_LIMIT_SECRET:"test-only",JD_OWNER_USER_ID:owner};
let handler;const content=new Map();
globalThis.Deno={env:{get:key=>env[key]},serve:fn=>{handler=fn}};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json"}});
globalThis.fetch=async (input,init={})=>{
 const url=new URL(input), token=new Headers(init.headers).get("Authorization")?.replace("Bearer ","");
 if(url.pathname==="/rest/v1/rpc/jd_consume_contact_limit")return json(true);
 if(url.pathname==="/auth/v1/signup")return json({user:{id:"fictional-only"}});
 if(url.pathname==="/auth/v1/token"){
   const {email}=JSON.parse(init.body);
   const id=email.split("@")[0];
   return json({access_token:id,refresh_token:"mock-refresh",expires_in:3600,user:{id,email}});
 }
 if(url.pathname==="/auth/v1/user"){
   if(![owner,partner,pending,newcomer,unverified].includes(token))return json({},401);
   return json({id:token,email:token+"@example.org",email_confirmed_at:token===unverified?null:"2026-01-01T00:00:00Z"});
 }
 if(url.pathname==="/rest/v1/jd_partner_requests"){
   const id=url.searchParams.get("user_id")?.replace("eq.","");
   if(init.method==="POST"){const body=JSON.parse(init.body);role[body.user_id]??="pending";return new Response(null,{status:201})}
   if(init.method==="PATCH"){const body=JSON.parse(init.body);role[id]=body.status;return json([{user_id:id}]);}
   if(id)return json(role[id]?[{status:role[id],email:id+"@example.org"}]:[]);
   return json(Object.entries(role).map(([user_id,status])=>({user_id,status,email:user_id+"@example.org"})));
 }
 if(url.pathname==="/rest/v1/jd_site_text"){
   if(init.method==="POST"){const row=JSON.parse(init.body);content.set(row.text_key,row);return new Response(null,{status:201});}
   if(init.method==="DELETE"){content.delete(url.searchParams.get("text_key").replace("eq.",""));return new Response(null,{status:204});}
   return json([...content.values()]);
 }
 if(url.pathname==="/rest/v1/jd_site_images")return json([]);
 throw Error("Unexpected network call: "+url.pathname);
};
await import("./index.ts");
const call=(action,method="GET",token="",body)=>handler(new Request(origin+"/functions/v1/jd-portal?action="+action,{method,headers:{Origin:origin,"Sec-Fetch-Site":"same-origin",...(token?{Cookie:"jd_admin_access="+token}:{}),...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{})}));
test("deny anonymous and pending; approved partner and owner may view media",async()=>{
 assert.equal((await call("admin-images")).status,401);
 assert.equal((await call("admin-images","GET",pending)).status,401);
 assert.equal((await call("admin-images","GET",partner)).status,200);
 assert.equal((await call("admin-images","GET",owner)).status,200);
 assert.equal((await call("image-delete","POST",pending,{image_key:"test-image"})).status,401);
});
test("only owner can approve and revoke; revoked partner immediately loses media access",async()=>{
 assert.equal((await call("partner-review","GET",partner)).status,403);
 assert.equal((await call("partner-review","POST",partner,{user_id:pending,status:"approved"})).status,403);
 assert.equal((await call("partner-review","POST",owner,{user_id:pending,status:"approved"})).status,200);
 assert.equal((await call("admin-images","GET",pending)).status,200);
 assert.equal((await call("partner-review","POST",owner,{user_id:pending,status:"revoked"})).status,200);
 assert.equal((await call("admin-images","GET",pending)).status,401);
});
test("foreign origin cannot administer portal",async()=>{
 const res=await handler(new Request(origin+"/functions/v1/jd-portal?action=partner-review",{headers:{Origin:"https://evil.example",Cookie:"jd_admin_access="+owner}}));
 assert.equal(res.status,403);
});

test("verified new login creates pending request without session cookie; unverified cannot request",async()=>{
 const actual=await call("login","POST","",{email:newcomer+"@example.org",password:"mock-only-password"});
 assert.equal(actual.status,403);assert.equal(actual.headers.get("set-cookie"),null);assert.equal(role[newcomer],"pending");
 const failed=await call("login","POST","",{email:unverified+"@example.org",password:"mock-only-password"});
 assert.equal(failed.status,403);assert.equal(role[unverified],undefined);
 const approved=await call("login","POST","",{email:partner+"@example.org",password:"mock-only-password"});
 assert.equal(approved.status,200);assert.match(approved.headers.get("set-cookie"),/HttpOnly/);assert.equal((await approved.json()).role,"partner");
});

test("static website CORS bearer login only approved; token never in cookie",async()=>{
 const app="https://example.github.io";
 const login=await handler(new Request(origin+"/functions/v1/jd-portal?action=login",{method:"POST",headers:{Origin:app,"Content-Type":"application/json"},body:JSON.stringify({email:owner+"@example.org",password:"mock-only-password"})}));
 assert.equal(login.status,200);assert.equal(login.headers.get("set-cookie"),null);assert.equal(login.headers.get("access-control-allow-origin"),app);
 const token=(await login.json()).access_token;
 const res=await handler(new Request(origin+"/functions/v1/jd-portal?action=admin-images",{headers:{Origin:app,Authorization:"Bearer "+token}}));assert.equal(res.status,200);
 const rejected=await handler(new Request(origin+"/functions/v1/jd-portal?action=admin-images",{headers:{Origin:app,Authorization:"Bearer "+pending}}));assert.equal(rejected.status,401);
});

test("text API denies unauthorized, protected/unknown keys, HTML and hiding headings",async()=>{
 assert.equal((await call("text-publish","POST","",{text_key:"index-01",mode:"replace",text_value:"test"})).status,401);
 assert.equal((await call("text-publish","POST",pending,{text_key:"index-01",mode:"replace",text_value:"test"})).status,401);
 assert.equal((await call("text-publish","POST",partner,{text_key:"nav-auth",mode:"replace",text_value:"test"})).status,400);
 assert.equal((await call("text-publish","POST",partner,{text_key:"index-01",mode:"replace",text_value:"<script>alert(1)</script>"})).status,400);
 assert.equal((await call("text-publish","POST",partner,{text_key:"index-01",mode:"hide",text_value:""})).status,400);
 assert.equal((await call("text-admin","GET",partner)).status,200);
});
test("approved partner publishes, public reads only safe content, owner restores or hides optional block",async()=>{
 assert.equal((await call("text-publish","POST",partner,{text_key:"index-extra",mode:"replace",text_value:"Fictional local test"})).status,200);
 const publicRes=await call("site-text");
 assert.equal(publicRes.status,200);
 const rows=(await publicRes.json()).text;
 assert.deepEqual(rows,[{text_key:"index-extra",mode:"replace",text_value:"Fictional local test"}]);
 assert.equal((await call("text-publish","POST",owner,{text_key:"index-extra",mode:"hide",text_value:""})).status,200);
 assert.equal((await call("text-publish","POST",owner,{text_key:"index-extra",mode:"default",text_value:""})).status,200);
 assert.deepEqual((await (await call("site-text")).json()).text,[]);
});

test("signup accepts 8 characters, rejects 7 and over 256; no real signup",async()=>{
 const email="fictional-password-boundary@example.invalid";
 assert.equal((await call("signup","POST","",{email,password:"aB1#xyZ"})).status,400);
 assert.equal((await call("signup","POST","",{email,password:"aB1#xyZ8"})).status,200);
 assert.equal((await call("signup","POST","",{email,password:"x".repeat(257)})).status,400);
});
