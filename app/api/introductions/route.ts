import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

async function context() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anon || !service) return { error: "The introduction service is not configured.", status: 503 as const };
  const store = await cookies();
  const authClient = createServerClient(url, anon, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: values => values.forEach(({name,value,options}) => store.set(name,value,options)),
    },
  });
  const { data } = await authClient.auth.getUser();
  if (!data.user) return { error: "Sign in with your campus account first.", status: 401 as const };
  const admin = createClient(url, service, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: profile } = await admin.from("student_profiles")
    .select("alias,campus_domain,campus_verified_at").eq("user_id",data.user.id).maybeSingle();
  if (!profile?.campus_verified_at || !profile.campus_domain || !profile.alias)
    return { error: "Verified campus access is required.", status: 403 as const };
  return { admin, userId: data.user.id, profile };
}

export async function GET() {
  const ctx = await context();
  if ("error" in ctx) return NextResponse.json({error:ctx.error},{status:ctx.status});
  const { data: pair } = await ctx.admin.from("blind_intro_pairs")
    .select("id,user_a,user_b,alias_a,alias_b,prompt,accepted_a,accepted_b,status,created_at,expires_at")
    .or(`user_a.eq.${ctx.userId},user_b.eq.${ctx.userId}`)
    .in("status",["pending","mutual"]).gt("expires_at",new Date().toISOString())
    .order("created_at",{ascending:false}).limit(1).maybeSingle();
  const { data: queued } = await ctx.admin.from("blind_intro_queue")
    .select("user_id").eq("user_id",ctx.userId).gt("created_at",new Date(Date.now()-15*60*1000).toISOString()).maybeSingle();
  if (!pair) return NextResponse.json({state:queued?"waiting":"idle"});
  const isA = pair.user_a === ctx.userId;
  return NextResponse.json({
    state:pair.status === "mutual"?"mutual":"matched",
    pairId:pair.id,
    partnerAlias:isA?pair.alias_b:pair.alias_a,
    prompt:pair.prompt,
    acceptedByMe:isA?pair.accepted_a:pair.accepted_b,
    acceptedByPartner:isA?pair.accepted_b:pair.accepted_a,
    expiresAt:pair.expires_at,
  });
}

export async function POST(request: Request) {
  const ctx = await context();
  if ("error" in ctx) return NextResponse.json({error:ctx.error},{status:ctx.status});
  const body = await request.json().catch(()=>({}));
  const action = typeof body.action==="string"?body.action:"";
  if (action==="join") {
    const {data,error}=await ctx.admin.rpc("find_blind_intro_partner",{
      p_user_id:ctx.userId,p_campus_domain:ctx.profile.campus_domain,p_alias:ctx.profile.alias,
    });
    if(error) return NextResponse.json({error:"Could not enter the introduction queue."},{status:500});
    if(data?.length) return NextResponse.json({state:"matched",pairId:data[0].pair_id,partnerAlias:data[0].partner_alias,prompt:data[0].prompt,acceptedByMe:false,acceptedByPartner:false});
    return NextResponse.json({state:"waiting"});
  }
  if(action==="leave") {
    await ctx.admin.from("blind_intro_queue").delete().eq("user_id",ctx.userId);
    await ctx.admin.from("blind_intro_pairs").update({status:"closed"})
      .in("status",["pending","mutual"]).or(`user_a.eq.${ctx.userId},user_b.eq.${ctx.userId}`);
    return NextResponse.json({state:"idle"});
  }
  if(action==="accept") {
    const {data:pair}=await ctx.admin.from("blind_intro_pairs").select("id,user_a,user_b,accepted_a,accepted_b,status")
      .eq("id",body.pairId).in("status",["pending","mutual"]).gt("expires_at",new Date().toISOString()).maybeSingle();
    if(!pair || (pair.user_a!==ctx.userId && pair.user_b!==ctx.userId))
      return NextResponse.json({error:"This introduction is no longer available."},{status:404});
    const isA=pair.user_a===ctx.userId;
    const update=isA?{accepted_a:true}:{accepted_b:true};
    const both=(isA?true:pair.accepted_a)&&(isA?pair.accepted_b:true);
    const {error}=await ctx.admin.from("blind_intro_pairs").update({...update,status:both?"mutual":"pending",...(both?{expires_at:new Date(Date.now()+7*24*60*60*1000).toISOString()}:{})}).eq("id",pair.id);
    if(error) return NextResponse.json({error:"Could not confirm the introduction."},{status:500});
    return NextResponse.json({state:both?"mutual":"matched"});
  }
  return NextResponse.json({error:"Unknown action."},{status:400});
}
