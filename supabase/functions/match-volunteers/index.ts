import { createClient } from "npm:@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function scoreVolunteer(volunteer: any, task: any): number {
  let score = 0;
  const taskSkills: string[] = task.skills_required ?? [];
  const volSkills: string[] = volunteer.skills ?? [];
  const matchedSkills = taskSkills.filter((s: string) => volSkills.includes(s));
  if (taskSkills.length > 0) score += (matchedSkills.length / taskSkills.length) * 50;
  if (volunteer.city?.toLowerCase() === task.city?.toLowerCase()) score += 30;
  score += 20;
  return Math.round(score);
}

function reasonText(volunteer: any, task: any): string {
  const taskSkills: string[] = task.skills_required ?? [];
  const volSkills: string[] = volunteer.skills ?? [];
  const matched = taskSkills.filter((s: string) => volSkills.includes(s));
  const parts = [];
  if (matched.length > 0) parts.push(`Has ${matched.join(", ")} skills`);
  if (volunteer.city?.toLowerCase() === task.city?.toLowerCase()) parts.push(`Located in ${task.city}`);
  return parts.join(", ") || "Potential match";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { taskId } = await req.json();
    if (!taskId) throw new Error("taskId required");

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: task } = await admin.from("tasks").select("*").eq("id", taskId).single();
    if (!task) throw new Error("Task not found");

    const { data: volRoles } = await admin.from("user_roles").select("user_id").eq("role", "volunteer");
    const volIds = (volRoles ?? []).map((r: any) => r.user_id);

    if (volIds.length === 0) {
      await admin.from("tasks").update({ matched_volunteers: [], status: "Open" }).eq("id", taskId);
      return new Response(JSON.stringify({ matched: [] }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const { data: volunteers } = await admin.from("profiles").select("id,name,city,skills,availability").in("id", volIds);
    const vols = volunteers ?? [];

    // Try Gemini first, fall back to local scoring
    let matches = [];
    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");

    if (GEMINI_API_KEY) {
      try {
        const prompt = `You are a volunteer matching AI. Return best matches as JSON array only, no markdown.
Task: ${JSON.stringify({ title: task.title, category: task.category, skills: task.skills_required, city: task.city, urgency: task.urgency })}
Volunteers: ${JSON.stringify(vols.map((v: any) => ({ id: v.id, name: v.name, city: v.city, skills: v.skills ?? [] })))}
Score 0-100: skill match 50%, location 30%, availability 20%.
Return ONLY: [{"id":"uid","score":95,"reason":"explanation"}]`;

        const aiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.1 } }),
          }
        );

        if (aiRes.ok) {
          const aiData = await aiRes.json();
          const text = aiData.candidates?.[0]?.content?.parts?.[0]?.text ?? "[]";
          const clean = text.replace(/```json|```/g, "").trim();
          const parsed = JSON.parse(clean);
          const validIds = new Set(vols.map((v: any) => v.id));
          matches = parsed.filter((m: any) => validIds.has(m.id)).slice(0, 10).sort((a: any, b: any) => b.score - a.score);
          console.log("Gemini matching succeeded");
        } else {
          throw new Error(`Gemini ${aiRes.status}`);
        }
      } catch (e) {
        console.log("Gemini failed, using local scoring:", e);
        matches = [];
      }
    }

    // Fallback: local skill-based scoring
    if (matches.length === 0) {
      console.log("Using local scoring fallback");
      matches = vols
        .map((v: any) => ({ id: v.id, score: scoreVolunteer(v, task), reason: reasonText(v, task) }))
        .filter((m: any) => m.score > 0)
        .sort((a: any, b: any) => b.score - a.score)
        .slice(0, 10);
    }

    await admin.from("tasks").update({
      matched_volunteers: matches,
      status: matches.length > 0 ? "Matched" : "Open",
    }).eq("id", taskId);

    return new Response(JSON.stringify({ matched: matches }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("match-volunteers error", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
