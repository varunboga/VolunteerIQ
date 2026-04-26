import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { TaskCard } from "@/components/TaskCard";
import { PostTaskDialog } from "@/components/PostTaskDialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { ListChecks, Plus, BarChart3, Inbox, Loader2 } from "lucide-react";

const NgoDashboard = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [postOpen, setPostOpen] = useState(false);

  const load = async () => {
    if (!user) return;
    const { data } = await supabase.from("tasks").select("*").eq("ngo_id", user.id).order("created_at", { ascending: false });
    setTasks(data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
    if (!user) return;
    const ch = supabase.channel("ngo-tasks")
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks", filter: `ngo_id=eq.${user.id}` }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user]);

  const stats = {
    total: tasks.length,
    open: tasks.filter(t => t.status === "Open" || t.status === "Matched").length,
    inProgress: tasks.filter(t => t.status === "In Progress").length,
    completed: tasks.filter(t => t.status === "Completed").length,
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <Navbar />
      <div className="container py-8">
        <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-6">
          <aside className="space-y-1">
            <div className="px-3 py-2 text-xs font-semibold uppercase text-muted-foreground">NGO Menu</div>
            <button className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-accent text-accent-foreground font-medium text-sm">
              <ListChecks className="h-4 w-4" />My Tasks
            </button>
            <button
              onClick={() => setPostOpen(true)}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-accent text-sm"
            >
              <Plus className="h-4 w-4" />Post New Need
            </button>
            <a href="/impact" className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-accent text-sm">
              <BarChart3 className="h-4 w-4" />Impact Report
            </a>

            <div className="mt-6 p-4 rounded-xl bg-card border shadow-card space-y-2">
              <div className="text-xs text-muted-foreground">Quick stats</div>
              <div className="flex justify-between text-sm"><span>Total</span><span className="font-bold">{stats.total}</span></div>
              <div className="flex justify-between text-sm"><span>Active</span><span className="font-bold text-primary">{stats.open + stats.inProgress}</span></div>
              <div className="flex justify-between text-sm"><span>Completed</span><span className="font-bold">{stats.completed}</span></div>
            </div>
          </aside>

          <main>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-3xl font-bold">My Tasks</h1>
                <p className="text-muted-foreground">Manage your community needs</p>
              </div>
              <PostTaskDialog onCreated={load} open={postOpen} onOpenChange={setPostOpen} />
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
            ) : tasks.length === 0 ? (
              <div className="text-center py-20 rounded-2xl border-2 border-dashed">
                <Inbox className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                <h3 className="font-semibold mb-1">No tasks yet</h3>
                <p className="text-sm text-muted-foreground mb-4">Post your first community need to get started</p>
                <PostTaskDialog onCreated={load} />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {tasks.map(t => <TaskCard key={t.id} task={t} />)}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};

export default NgoDashboard;