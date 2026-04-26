import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, LineChart, Line, CartesianGrid } from "recharts";
import { ListTodo, CheckCircle2, Users, MapPin, Sparkles, Trophy, Loader2 } from "lucide-react";
import { format, startOfWeek, subWeeks } from "date-fns";

const Impact = () => {
  const [tasks, setTasks] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [summary, setSummary] = useState("");
  const [loadingSummary, setLoadingSummary] = useState(true);

  useEffect(() => {
    (async () => {
      const [{ data: t }, { data: roles }] = await Promise.all([
        supabase.from("tasks").select("*"),
        supabase.from("user_roles").select("user_id").eq("role", "volunteer"),
      ]);
      setTasks(t ?? []);
      const volIds = (roles ?? []).map(r => r.user_id);
      if (volIds.length > 0) {
        const { data: p } = await supabase.from("profiles").select("*").in("id", volIds);
        setProfiles(p ?? []);
      }

      const stats = {
        totalTasks: t?.length ?? 0,
        completed: (t ?? []).filter(x => x.status === "Completed").length,
        volunteers: volIds.length,
        cities: new Set((t ?? []).map(x => x.city?.toLowerCase()).filter(Boolean)).size,
      };
      const { data: sum } = await supabase.functions.invoke("impact-summary", { body: { stats } });
      setSummary(sum?.summary ?? "");
      setLoadingSummary(false);
    })();
  }, []);

  const totalTasks = tasks.length;
  const completed = tasks.filter(t => t.status === "Completed").length;
  const cities = new Set(tasks.map(t => t.city?.toLowerCase()).filter(Boolean)).size;
  const activeVols = profiles.filter(p => (p.tasks_accepted ?? 0) > 0).length;

  // bar: tasks by category
  const byCategory = Object.entries(
    tasks.reduce<Record<string, number>>((acc, t) => { acc[t.category] = (acc[t.category] ?? 0) + 1; return acc; }, {})
  ).map(([name, value]) => ({ name, value }));

  // line: completed per week (last 8 weeks)
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const ws = startOfWeek(subWeeks(new Date(), 7 - i));
    const we = startOfWeek(subWeeks(new Date(), 6 - i));
    const count = tasks.filter(t => t.status === "Completed" && new Date(t.updated_at) >= ws && new Date(t.updated_at) < we).length;
    return { name: format(ws, "MMM d"), completed: count };
  });

  const top5 = [...profiles]
    .sort((a, b) => (b.tasks_completed ?? 0) - (a.tasks_completed ?? 0))
    .slice(0, 5);

  const cards = [
    { icon: ListTodo, label: "Tasks Posted", value: totalTasks, color: "text-secondary" },
    { icon: CheckCircle2, label: "Tasks Completed", value: completed, color: "text-primary" },
    { icon: Users, label: "Active Volunteers", value: activeVols, color: "text-urgency-high" },
    { icon: MapPin, label: "Cities Served", value: cities, color: "text-urgency-medium" },
  ];

  return (
    <div className="min-h-screen bg-muted/30">
      <Navbar />
      <div className="container py-8">
        <h1 className="text-3xl font-bold mb-2">Impact Analytics</h1>
        <p className="text-muted-foreground mb-6">A live view of community impact powered by VolunteerIQ.</p>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {cards.map(c => (
            <Card key={c.label} className="p-5 shadow-card">
              <c.icon className={`h-6 w-6 mb-2 ${c.color}`} />
              <div className="text-3xl font-bold">{c.value.toLocaleString()}</div>
              <div className="text-xs text-muted-foreground">{c.label}</div>
            </Card>
          ))}
        </div>

        <Card className="p-6 mb-6 shadow-card border-primary/20 bg-gradient-to-br from-accent/40 to-card">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="h-5 w-5 text-primary" />
            <h2 className="font-semibold">AI Impact Summary</h2>
          </div>
          {loadingSummary ? (
            <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Generating insights…</div>
          ) : (
            <p className="text-sm leading-relaxed">{summary || "Not enough activity yet to summarize."}</p>
          )}
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <Card className="p-5 shadow-card">
            <h3 className="font-semibold mb-4">Tasks by Category</h3>
            {byCategory.length === 0 ? <p className="text-sm text-muted-foreground py-12 text-center">No tasks yet</p> : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={byCategory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </Card>
          <Card className="p-5 shadow-card">
            <h3 className="font-semibold mb-4">Completed per Week</h3>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={weeks}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Line type="monotone" dataKey="completed" stroke="hsl(var(--secondary))" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </Card>
        </div>

        <Card className="p-5 shadow-card">
          <div className="flex items-center gap-2 mb-4"><Trophy className="h-5 w-5 text-urgency-medium" /><h3 className="font-semibold">Top 5 Volunteers</h3></div>
          {top5.length === 0 ? <p className="text-sm text-muted-foreground py-8 text-center">No volunteer activity yet</p> : (
            <div className="space-y-2">
              {top5.map((v, i) => (
                <div key={v.id} className="flex items-center gap-4 p-3 rounded-lg bg-muted/50">
                  <div className="h-8 w-8 rounded-full gradient-hero text-white flex items-center justify-center font-bold text-sm">{i + 1}</div>
                  <div className="flex-1">
                    <div className="font-medium text-sm">{v.name || "Volunteer"}</div>
                    <div className="text-xs text-muted-foreground">{v.city} · {v.tasks_completed ?? 0} completed</div>
                  </div>
                  <div className="text-sm font-semibold text-primary">{v.reliability_score ?? 100}%</div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default Impact;
