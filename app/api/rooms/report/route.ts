"use server";

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const messageId = typeof body.messageId === "string" ? body.messageId : "";
  const reason = typeof body.reason === "string" ? body.reason : "";
  const allowed = ["harassment", "personal_information", "sexual_content", "spam", "other"];
  if (!messageId || !allowed.includes(reason)) return NextResponse.json({ error: "Choose a valid report reason." }, { status: 400 });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anon || !service) return NextResponse.json({ error: "Reporting is not configured yet." }, { status: 503 });
  const store = await cookies();
  const authClient = createServerClient(url, anon, {
    cookies: { getAll: () => store.getAll(), setAll: values => values.forEach(({name,value,options}) => store.set(name,value,options)) },
  });
  const { data: auth } = await authClient.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const admin = createClient(url, service, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: profile } = await admin.from("student_profiles").select("campus_verified_at").eq("user_id", auth.user.id).maybeSingle();
  if (!profile?.campus_verified_at) return NextResponse.json({ error: "Campus verification is required." }, { status: 403 });
  const { error } = await admin.from("anonymous_room_reports").insert({ message_id: messageId, reporter_id: auth.user.id, reason });
  if (error) return NextResponse.json({ error: "This message may already have been reported." }, { status: 409 });
  return NextResponse.json({ status: "received" }, { status: 201 });
}
