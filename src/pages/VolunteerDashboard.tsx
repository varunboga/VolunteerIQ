import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { TaskCard } from "@/components/TaskCard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Inbox, Loader2, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { Progress } from "@/components/ui/progress";

const VolunteerDashboard = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);

  const load = async () => {
    if (!user) return;
    const [{ data: t }, { data: p }] = await Promise.all([
      supabase.from("tasks").select("*").order("created_at", { ascending: false }),
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    ]);
    setTasks(t ?? []);
    setProfile(p);
    setLoading(false);
  };

  useEffect(() => {
    load();
    if (!user) return;
    const ch = supabase.channel("vol-tasks")
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks" }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user]);

  if (!user) return null;

  const myMatched = tasks
    .filter(t => (t.matched_volunteers ?? []).some((m: any) => m.id === user.id))
    .filter(t => !(t.accepted_volunteers ?? []).includes(user.id))
    .filter(t => t.status === "Open" || t.status === "Matched")
    .map(t => {
      const m = (t.matched_volunteers ?? []).find((x: any) => x.id === user.id);
      return { ...t, _score: m?.score ?? 0, _reason: m?.reason ?? "" };
    })
    .sort((a, b) => b._score - a._score);

  const myAccepted = tasks.filter(t => (t.accepted_volunteers ?? []).includes(user.id));

  const accept = async (task: any) => {
    setActing(task.id);
    const newAccepted = [...(task.accepted_volunteers ?? []), user.id];
    const newStatus = newAccepted.length >= task.volunteers_needed ? "In Progress" : "Matched";
    const { error } = await supabase.from("tasks").update({
      accepted_volunteers: newAccepted,
      status: newStatus,
    }).eq("id", task.id);
    if (!error) {
      await supabase.from("profiles").update({ tasks_accepted: (profile?.tasks_accepted ?? 0) + 1 }).eq("id", user.id);
      toast.success("Task accepted!");
    } else toast.error(error.message);
    setActing(null); load();
  };

  const complete = async (task: any) => {
    setActing(task.id);
    const completed = [...(task.completed_volunteers ?? []), user.id];
    const allDone = completed.length >= (task.accepted_volunteers ?? []).length;
    const { error } = await supabase.from("tasks").update({
      completed_volunteers: completed,
      status: allDone ? "Completed" : "In Progress",
    }).eq("id", task.id);
    if (!error) {
      const newCompleted = (profile?.tasks_completed ?? 0) + 1;
      const newAccepted = profile?.tasks_accepted ?? 1;
      const reliability = Math.round((newCompleted / Math.max(newAccepted, 1)) * 100);
      await supabase.from("profiles").update({ tasks_completed: newCompleted, reliability_score: reliability }).eq("id", user.id);
      toast.success("Task marked complete! 🎉");
    } else toast.error(error.message);
    setActing(null); load();
  };

  const reliability = profile?.reliability_score ?? 100;

  return (
    <div className="min-h-screen bg-muted/30">
      <Navbar />
      <div className="container py-8">
        {/* Header card */}
        <div className="rounded-2xl p-6 mb-6 gradient-hero text-white shadow-elegant">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-sm opacity-90">Welcome back,</p>
              <h1 className="text-2xl md:text-3xl font-bold">{profile?.name || "Volunteer"} 👋</h1>
              <p className="text-sm opacity-90 mt-1">{profile?.tasks_completed ?? 0} tasks completed · {profile?.tasks_accepted ?? 0} accepted</p>
            </div>
            <div className="bg-white/15 backdrop-blur rounded-xl p-4 min-w-[200px]">
              <div className="flex items-center gap-2 text-sm mb-2"><TrendingUp className="h-4 w-4" />Reliability Score</div>
              <div className="text-3xl font-bold mb-2">{reliability}%</div>
              <Progress value={reliability} className="h-2 bg-white/30" />
            </div>
          </div>
        </div>

        <Tabs defaultValue="available">
          <TabsList>
            <TabsTrigger value="available">Available Tasks ({myMatched.length})</TabsTrigger>
            <TabsTrigger value="mine">My Tasks ({myAccepted.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="available" className="mt-6">
            {loading ? (
              <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
            ) : myMatched.length === 0 ? (
              <div className="text-center py-20 rounded-2xl border-2 border-dashed">
                <Inbox className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                <h3 className="font-semibold mb-1">No matched tasks yet</h3>
                <p className="text-sm text-muted-foreground">When NGOs post tasks matching your skills, they'll show up here.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myMatched.map(t => (
                  <TaskCard key={t.id} task={t} matchScore={t._score} matchReason={t._reason} showNgo
                    action={{ label: "Accept Task", onClick: () => accept(t), loading: acting === t.id }} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="mine" className="mt-6">
            {myAccepted.length === 0 ? (
              <div className="text-center py-20 rounded-2xl border-2 border-dashed">
                <Inbox className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                <h3 className="font-semibold">No accepted tasks yet</h3>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myAccepted.map(t => {
                  const done = (t.completed_volunteers ?? []).includes(user.id);
                  return (
                    <TaskCard key={t.id} task={t} showNgo
                      action={done ? undefined : { label: "Mark Complete", onClick: () => complete(t), loading: acting === t.id, variant: "outline" }} />
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default VolunteerDashboard;
