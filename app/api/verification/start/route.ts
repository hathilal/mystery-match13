import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const { email, alias } = await request.json().catch(() => ({}));
  if (typeof email !== "string" || typeof alias !== "string") {
    return NextResponse.json({ error: "Enter a campus email and an alias." }, { status: 400 });
  }
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedAlias = alias.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || !/^[a-zA-Z0-9_]{2,24}$/.test(normalizedAlias)) {
    return NextResponse.json({ error: "Check the email address and use a 2–24 character alias." }, { status: 400 });
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anon || !serviceRole) return NextResponse.json({ error: "Verification is not configured." }, { status: 503 });

  const domain = normalizedEmail.split("@")[1];
  const admin = createClient(url, serviceRole, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: campus, error: campusError } = await admin
    .from("campus_domains").select("domain").eq("domain", domain).eq("enabled", true).maybeSingle();
  if (campusError) return NextResponse.json({ error: "Could not check the campus email allowlist." }, { status: 500 });
  if (!campus) return NextResponse.json({ error: "That email domain is not approved for this campus. Contact the campus administrator." }, { status: 403 });

  const publicClient = createClient(url, anon, { auth: { autoRefreshToken: false, persistSession: false } });
  const { error } = await publicClient.auth.signInWithOtp({
    email: normalizedEmail,
    options: { shouldCreateUser: true, data: { alias: normalizedAlias, campus_domain: domain } },
  });
  if (error) return NextResponse.json({ error: "Could not send the verification code. Try again later." }, { status: 502 });
  return NextResponse.json({ status: "code_sent", message: "A one-time code has been sent to your campus email." });
}
