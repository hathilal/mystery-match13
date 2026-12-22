"use server";

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
const ROOMS = new Set(["after-hours", "overthinking-club", "creative-chaos", "study-break"]);

async function getContext() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anon || !service) return { error: "The conversation service is not configured yet.", status: 503 as const };
  const store = await cookies();
  const authClient = createServerClient(url, anon, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (values) => values.forEach(({ name, value, options }) => store.set(name, value, options)),
    },
  });
  const { data: auth } = await authClient.auth.getUser();
  if (!auth.user) return { error: "Campus sign-in is required to enter a room.", status: 401 as const };
  const admin = createClient(url, service, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: profile } = await admin.from("student_profiles")
    .select("alias,campus_domain,campus_verified_at").eq("user_id", auth.user.id).maybeSingle();
  if (!profile?.campus_verified_at) return { error: "Verify your campus email before entering anonymous rooms.", status: 403 as const };
  return { admin, userId: auth.user.id, profile };
}

export async function GET(request: Request) {
  const room = new URL(request.url).searchParams.get("room") || "";
  if (!ROOMS.has(room)) return NextResponse.json({ error: "Choose a valid room." }, { status: 400 });
  const context = await getContext();
  if ("error" in context) return NextResponse.json({ error: context.error }, { status: context.status });
  const { data: peers, error: peerError } = await context.admin.from("student_profiles")
    .select("user_id").eq("campus_domain", context.profile.campus_domain).not("campus_verified_at", "is", null).limit(500);
  if (peerError) return NextResponse.json({ error: "Could not load the room." }, { status: 500 });
  const ids = (peers || []).map((p) => p.user_id);
  if (!ids.length) return NextResponse.json({ messages: [] });
  const { data, error } = await context.admin.from("anonymous_room_messages")
    .select("id,alias,body,created_at").eq("room_key", room).in("user_id", ids)
    .order("created_at", { ascending: false }).limit(60);
  if (error) return NextResponse.json({ error: "Could not load the room messages." }, { status: 500 });
  return NextResponse.json({ messages: (data || []).reverse(), alias: context.profile.alias });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const room = typeof body.room === "string" ? body.room : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!ROOMS.has(room)) return NextResponse.json({ error: "Choose a valid room." }, { status: 400 });
  if (!message || message.length > 600) return NextResponse.json({ error: "Messages must be 1–600 characters." }, { status: 400 });
  const context = await getContext();
  if ("error" in context) return NextResponse.json({ error: context.error }, { status: context.status });
  const { data, error } = await context.admin.from("anonymous_room_messages").insert({
    room_key: room, user_id: context.userId, alias: context.profile.alias, body: message,
  }).select("id,alias,body,created_at").single();
  if (error) return NextResponse.json({ error: error.message.includes("Message limit") || error.message.includes("wait a moment") ? error.message : "Your message could not be sent. Please try again." }, { status: 429 });
  return NextResponse.json({ message: data }, { status: 201 });
}
