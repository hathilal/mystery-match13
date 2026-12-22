import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const story = typeof body.story === "string" ? body.story.trim() : "";
  const consent = body.matchingConsent === true;
  if (story.length < 120 || story.length > 5000) {
    return NextResponse.json({ error: "Your story must be between 120 and 5,000 characters." }, { status: 400 });
  }
  if (!consent) return NextResponse.json({ error: "Explicitly opt in before your story enters AI matching." }, { status: 400 });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anon || !serviceRole) return NextResponse.json({ error: "Story service is not configured." }, { status: 503 });

  const cookieStore = await cookies();
  const authClient = createServerClient(url, anon, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (values) => values.forEach(({ name, value, options }) => cookieStore.set(name, value, options)),
    },
  });
  const { data: auth } = await authClient.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Verify and sign in with your campus email first." }, { status: 401 });

  const admin = createClient(url, serviceRole, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: profile } = await admin.from("student_profiles").select("campus_verified_at,matching_enabled")
    .eq("user_id", auth.user.id).maybeSingle();
  if (!profile?.campus_verified_at) return NextResponse.json({ error: "Campus email verification is required." }, { status: 403 });
  if (!profile.matching_enabled) return NextResponse.json({ error: "Matching is paused for your account." }, { status: 403 });

  const { data: previous } = await admin.from("student_stories").select("story_version")
    .eq("user_id", auth.user.id).maybeSingle();
  const { error } = await admin.from("student_stories").upsert({
    user_id: auth.user.id,
    story_text: story,
    story_version: (previous?.story_version ?? 0) + 1,
    submitted_at: new Date().toISOString(),
    matching_consent_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }, { onConflict: "user_id" });
  if (error) return NextResponse.json({ error: "Could not securely save your story." }, { status: 500 });

  return NextResponse.json({ status: "waiting", message: "Your story is saved privately and added to the opt-in matching pool." });
}
