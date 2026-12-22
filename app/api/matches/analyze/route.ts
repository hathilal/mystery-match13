import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Story = { user_id: string; story_text: string };
type Profile = { user_id: string; alias: string; campus_domain: string };

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const openAiKey = process.env.OPENAI_API_KEY;
  if (!url || !anon || !serviceRole || !openAiKey) {
    return jsonError("Matching service is not configured. Ask the campus administrator.", 503);
  }

  const cookieStore = await cookies();
  const authClient = createServerClient(url, anon, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (values) => values.forEach(({ name, value, options }) => cookieStore.set(name, value, options)),
    },
  });
  const { data: auth, error: authError } = await authClient.auth.getUser();
  if (authError || !auth.user) return jsonError("Sign in before requesting matches.", 401);

  const admin = createClient(url, serviceRole, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: profile, error: profileError } = await admin
    .from("student_profiles")
    .select("user_id,alias,campus_domain,campus_verified_at,matching_enabled")
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (profileError) return jsonError("Could not verify your campus profile.", 500);
  if (!profile || !profile.campus_verified_at) return jsonError("Complete campus verification before matching.", 403);
  if (!profile.matching_enabled) return jsonError("Matching is currently paused for your account.", 403);

  const { data: ownStory, error: ownError } = await admin
    .from("student_stories")
    .select("user_id,story_text,submitted_at,matching_consent_at")
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (ownError) return jsonError("Could not load your story.", 500);
  if (!ownStory?.submitted_at || !ownStory.matching_consent_at) {
    return jsonError("Submit your story and explicitly opt in to AI matching first.", 409);
  }

  const { data: profiles, error: profilesError } = await admin
    .from("student_profiles")
    .select("user_id,alias,campus_domain")
    .eq("campus_domain", profile.campus_domain)
    .eq("matching_enabled", true)
    .not("campus_verified_at", "is", null)
    .neq("user_id", auth.user.id)
    .limit(150);

  if (profilesError) return jsonError("Could not load the verified campus pool.", 500);
  const candidates = (profiles ?? []) as Profile[];
  if (!candidates.length) {
    return NextResponse.json({ status: "waiting", message: "Your story is in the queue. We will look again when other verified students opt in.", matches: [] });
  }

  const ids = candidates.map((p) => p.user_id);
  const { data: stories, error: storiesError } = await admin
    .from("student_stories")
    .select("user_id,story_text,submitted_at,matching_consent_at")
    .in("user_id", ids)
    .not("submitted_at", "is", null)
    .not("matching_consent_at", "is", null);

  if (storiesError) return jsonError("Could not load submitted stories.", 500);
  const eligibleStories = (stories ?? []) as Story[];
  if (!eligibleStories.length) {
    return NextResponse.json({ status: "waiting", message: "Your story is safely waiting for other students to submit theirs.", matches: [] });
  }

  const profileById = new Map(candidates.map((p) => [p.user_id, p]));
  const comparisons = eligibleStories.map((candidate) => ({
    candidate_id: candidate.user_id,
    candidate_alias: profileById.get(candidate.user_id)?.alias ?? "Unknown",
    story: candidate.story_text,
  }));

  const aiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${openAiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_MATCHING_MODEL || "gpt-4.1-mini",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: "You are a cautious campus social-connection analyst. Compare two student-authored stories for friendship, study, gaming, creative collaboration and conversation potential. Do not infer protected traits, mental health, sexuality, religion, caste, ethnicity, political views, financial status or other sensitive attributes. Do not diagnose, rank human worth, or treat writing style as personality truth. Use only explicit shared interests, stated goals, preferred activities and conversation hooks. Return JSON: {matches:[{candidate_id:string,score:integer,shared_signals:string[],conversation_starters:string[],caution:string}]}. Score meaningful connection potential, not romance or attractiveness. Keep explanations concise, kind and evidence-based. Include only candidates with a credible shared signal; maximum 8."
        },
        {
          role: "user",
          content: JSON.stringify({ own_story: ownStory.story_text, candidates: comparisons }),
        },
      ],
    }),
  });

  if (!aiResponse.ok) return jsonError("AI matching is temporarily unavailable. Your story remains saved.", 502);
  const aiJson = await aiResponse.json();
  const raw = aiJson.choices?.[0]?.message?.content;
  if (typeof raw !== "string") return jsonError("The matching service returned an invalid response.", 502);

  let parsed: { matches?: Array<{ candidate_id?: string; score?: number; shared_signals?: string[]; conversation_starters?: string[]; caution?: string }> };
  try { parsed = JSON.parse(raw); } catch { return jsonError("The matching service returned unreadable results.", 502); }

  const safeMatches = (parsed.matches ?? [])
    .filter((m) => ids.includes(m.candidate_id ?? "") && Number.isFinite(m.score))
    .slice(0, 8);

  const records = safeMatches.map((m) => {
    const a = auth.user.id < m.candidate_id! ? auth.user.id : m.candidate_id!;
    const b = auth.user.id < m.candidate_id! ? m.candidate_id! : auth.user.id;
    const boundedScore = Math.max(0, Math.min(100, Math.round(m.score ?? 0)));
    return {
      user_a: a, user_b: b, score: boundedScore,
      explanation: {
        shared_signals: (m.shared_signals ?? []).slice(0, 5),
        conversation_starters: (m.conversation_starters ?? []).slice(0, 3),
        caution: m.caution ?? "This is an exploratory suggestion, not a prediction of compatibility.",
      },
    };
  });

  if (records.length) {
    const { error: saveError } = await admin.from("story_matches").upsert(records, { onConflict: "user_a,user_b", ignoreDuplicates: true });
    if (saveError) return jsonError("Matches were analysed but could not be saved.", 500);
  }

  return NextResponse.json({
    status: records.length ? "analysed" : "waiting",
    message: records.length ? "New story comparisons are ready for your review." : "No strong shared signals yet. Your story remains in the matching pool.",
    matches: records.map((r) => ({ alias: profileById.get(r.user_a === auth.user.id ? r.user_b : r.user_a)?.alias ?? "Campus member", score: r.score, explanation: r.explanation })),
  });
}
