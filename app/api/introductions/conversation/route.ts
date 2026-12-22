import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
async function context(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,service=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!anon||!service)return {error:"Conversation service is not configured.",status:503 as const};
 const store=await cookies();
 const auth=createServerClient(url,anon,{cookies:{getAll:()=>store.getAll(),setAll:values=>values.forEach(({name,value,options})=>store.set(name,value,options))}});
 const {data}=await auth.auth.getUser();
 if(!data.user)return {error:"Sign in is required.",status:401 as const};
 const admin=createClient(url,service,{auth:{autoRefreshToken:false,persistSession:false}});
 const {data:profile}=await admin.from("student_profiles").select("alias,campus_domain,campus_verified_at").eq("user_id",data.user.id).maybeSingle();
 if(!profile?.campus_verified_at)return {error:"Verified campus access is required.",status:403 as const};
 return {admin,userId:data.user.id,profile};
}
async function getPair(admin:any,pairId:string,userId:string){
 const {data:pair,error}=await admin.from("blind_intro_pairs").select("*").eq("id",pairId).maybeSingle();
 if(error||!pair||(pair.user_a!==userId&&pair.user_b!==userId))return null;
 return pair;
}
export async function GET(request:Request){
 const ctx=await context();if("error" in ctx)return NextResponse.json({error:ctx.error},{status:ctx.status});
 const pairId=new URL(request.url).searchParams.get("pairId")||"";
 const pair=await getPair(ctx.admin,pairId,ctx.userId);
 if(!pair||pair.status!=="mutual"||new Date(pair.expires_at).getTime()<=Date.now())return NextResponse.json({error:"This conversation is no longer available."},{status:404});
 const {data:block}=await ctx.admin.from("blind_intro_blocks").select("id").eq("pair_id",pairId).limit(1).maybeSingle();
 if(block)return NextResponse.json({error:"This conversation has been closed."},{status:403});
 const {data:messages,error}=await ctx.admin.from("blind_intro_messages").select("id,sender_id,sender_alias,body,created_at").eq("pair_id",pairId).order("created_at",{ascending:true}).limit(150);
 if(error)return NextResponse.json({error:"Could not load messages."},{status:500});
 const isA=pair.user_a===ctx.userId,otherRevealed=isA?pair.reveal_b:pair.reveal_a;
 const otherLabel=isA?pair.reveal_label_b:pair.reveal_label_a;
 return NextResponse.json({messages:(messages||[]).map((m:any)=>({id:m.id,sender_alias:m.sender_alias,body:m.body,created_at:m.created_at,is_mine:m.sender_id===ctx.userId})),partnerAlias:isA?pair.alias_b:pair.alias_a,revealByMe:isA?pair.reveal_a:pair.reveal_b,revealByPartner:otherRevealed,revealedLabel:pair.reveal_a&&pair.reveal_b?otherLabel:null,expiresAt:pair.expires_at});
}
export async function POST(request:Request){
 const ctx=await context();if("error" in ctx)return NextResponse.json({error:ctx.error},{status:ctx.status});
 const body=await request.json().catch(()=>({})),pairId=typeof body.pairId==="string"?body.pairId:"",action=typeof body.action==="string"?body.action:"";
 const pair=await getPair(ctx.admin,pairId,ctx.userId);
 if(!pair||pair.status!=="mutual"||new Date(pair.expires_at).getTime()<=Date.now())return NextResponse.json({error:"This conversation is no longer available."},{status:404});
 const isA=pair.user_a===ctx.userId,partnerId=isA?pair.user_b:pair.user_a;
 if(action==="send"){
  const message=typeof body.message==="string"?body.message.trim():"";
  if(!message||message.length>1200)return NextResponse.json({error:"Messages must be 1–1,200 characters."},{status:400});
  const {data,error}=await ctx.admin.from("blind_intro_messages").insert({pair_id:pairId,sender_id:ctx.userId,sender_alias:ctx.profile.alias,body:message}).select("id,sender_id,sender_alias,body,created_at").single();
  if(error)return NextResponse.json({error:error.message.includes("Message limit")||error.message.includes("wait")?error.message:"Message could not be sent."},{status:429});
  return NextResponse.json({message:{id:data.id,sender_alias:data.sender_alias,body:data.body,created_at:data.created_at,is_mine:true}},{status:201});
 }
 if(action==="report"){
  const messageId=typeof body.messageId==="string"?body.messageId:"",reason=typeof body.reason==="string"?body.reason:"other";
  if(!["harassment","personal_information","sexual_content","spam","threats","other"].includes(reason))return NextResponse.json({error:"Choose a valid report reason."},{status:400});
  const {data:message}=await ctx.admin.from("blind_intro_messages").select("id,sender_id,pair_id").eq("id",messageId).eq("pair_id",pairId).maybeSingle();
  if(!message||message.sender_id===ctx.userId)return NextResponse.json({error:"That message cannot be reported."},{status:400});
  const {error}=await ctx.admin.from("blind_intro_message_reports").insert({message_id:messageId,pair_id:pairId,reporter_id:ctx.userId,reason});
  if(error)return NextResponse.json({error:"This message may already have been reported."},{status:409});
  return NextResponse.json({ok:true});
 }
 if(action==="block"){
  const {error:blockError}=await ctx.admin.from("blind_intro_user_blocks").upsert({blocker_id:ctx.userId,blocked_id:partnerId},{onConflict:"blocker_id,blocked_id"});
  if(blockError)return NextResponse.json({error:"Could not save this block."},{status:500});
  const {error}=await ctx.admin.from("blind_intro_blocks").insert({pair_id:pairId,blocker_id:ctx.userId,blocked_id:partnerId});
  await ctx.admin.from("blind_intro_pairs").update({status:"closed"}).eq("id",pairId);
  if(error&&error.code!=="23505")return NextResponse.json({error:"Could not close this conversation."},{status:500});
  return NextResponse.json({ok:true});
 }
 if(action==="reveal"){
  const label=typeof body.label==="string"?body.label.trim():"";
  if(label.length<2||label.length>60)return NextResponse.json({error:"Enter a name or contact label between 2 and 60 characters."},{status:400});
  const update=isA?{reveal_a:true,reveal_label_a:label}:{reveal_b:true,reveal_label_b:label};
  const {error}=await ctx.admin.from("blind_intro_pairs").update(update).eq("id",pairId);
  if(error)return NextResponse.json({error:"Could not save your reveal choice."},{status:500});
  return NextResponse.json({ok:true,waiting:!(isA?pair.reveal_b:pair.reveal_a)});
 }
 return NextResponse.json({error:"Unknown action."},{status:400});
}
