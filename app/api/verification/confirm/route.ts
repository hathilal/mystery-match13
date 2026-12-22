import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const { email, token } = await request.json().catch(() => ({}));
  if (typeof email !== "string" || typeof token !== "string" || !/^\d{6}$/.test(token.trim())) {
    return NextResponse.json({ error: "Enter the six-digit code sent to your campus email." }, { status: 400 });
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anon || !serviceRole) return NextResponse.json({ error: "Verification is not configured." }, { status: 503 });

  const cookieStore = await cookies();
  const authClient = createServerClient(url, anon, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (values) => values.forEach(({ name, value, options }) => cookieStore.set(name, value, options)),
    },
  });
  const { data, error } = await authClient.auth.verifyOtp({ email: email.trim().toLowerCase(), token: token.trim(), type: "email" });
  if (error || !data.user) return NextResponse.json({ error: "The code is invalid or expired. Request a new one." }, { status: 401 });

  const domain = data.user.email?.split("@")[1]?.toLowerCase();
  const alias = data.user.user_metadata?.alias;
  if (!domain || typeof alias !== "string" || !/^[a-zA-Z0-9_]{2,24}$/.test(alias)) {
    await authClient.auth.signOut();
    return NextResponse.json({ error: "Verification details are incomplete. Start again." }, { status: 400 });
  }

  const admin = createClient(url, serviceRole, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: campus, error: campusError } = await admin.from("campus_domains")
    .select("domain").eq("domain", domain).eq("enabled", true).maybeSingle();
  if (campusError || !campus) {
    await authClient.auth.signOut();
    return NextResponse.json({ error: "This campus email domain is not currently approved." }, { status: 403 });
  }

  const { error: profileError } = await admin.from("student_profiles").upsert({
    user_id: data.user.id,
    alias,
    campus_domain: domain,
    campus_verified_at: new Date().toISOString(),
    matching_enabled: true,
  }, { onConflict: "user_id" });
  if (profileError) return NextResponse.json({ error: "Email verified, but the campus profile could not be created." }, { status: 500 });

  return NextResponse.json({
    status: "verified",
    message: "Your campus email is verified. This confirms control of an approved campus mailbox, not current enrollment status.",
  });
}
