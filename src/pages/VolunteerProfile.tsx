import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { SKILLS, DAYS } from "@/lib/constants";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { TaskCard } from "@/components/TaskCard";

const VolunteerProfile = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [skills, setSkills] = useState<string[]>([]);
  const [availability, setAvailability] = useState<string[]>([]);
  const [city, setCity] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ data: p }, { data: t }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        supabase.from("tasks").select("*").contains("accepted_volunteers", [user.id]).order("created_at", { ascending: false }),
      ]);
      if (p) {
        setProfile(p); setSkills(p.skills ?? []); setAvailability(p.availability ?? []); setCity(p.city ?? "");
      }
      setTasks(t ?? []);
    })();
  }, [user]);

  const save = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("profiles").update({ skills, availability, city }).eq("id", user.id);
    setSaving(false);
    if (error) toast.error(error.message); else toast.success("Profile saved");
  };

  const reliability = profile?.reliability_score ?? 100;
  const r = 36, c = 2 * Math.PI * r;

  if (!profile) return <div className="min-h-screen"><Navbar /><div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div></div>;

  return (
    <div className="min-h-screen bg-muted/30">
      <Navbar />
      <div className="container py-8">
        <h1 className="text-3xl font-bold mb-6">My Profile</h1>

        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6">
          <Card className="p-6 shadow-card text-center h-fit">
            <div className="relative h-24 w-24 mx-auto mb-3">
              <svg viewBox="0 0 100 100" className="-rotate-90">
                <circle cx="50" cy="50" r={r} fill="none" stroke="hsl(var(--muted))" strokeWidth="8" />
                <circle cx="50" cy="50" r={r} fill="none" stroke="hsl(var(--primary))" strokeWidth="8"
                  strokeDasharray={c} strokeDashoffset={c - (reliability / 100) * c} strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center text-xl font-bold">{reliability}%</div>
            </div>
            <div className="font-semibold">{profile.name}</div>
            <div className="text-xs text-muted-foreground mb-4">{profile.email}</div>
            <div className="flex justify-around text-center pt-3 border-t">
              <div><div className="text-lg font-bold">{profile.tasks_completed ?? 0}</div><div className="text-xs text-muted-foreground">Done</div></div>
              <div><div className="text-lg font-bold">{profile.tasks_accepted ?? 0}</div><div className="text-xs text-muted-foreground">Accepted</div></div>
            </div>
          </Card>

          <div className="space-y-6">
            <Card className="p-6 shadow-card">
              <h3 className="font-semibold mb-4">Edit Profile</h3>
              <div className="space-y-4">
                <div><Label>City</Label><Input value={city} onChange={(e) => setCity(e.target.value)} /></div>
                <div>
                  <Label className="mb-2 block">Skills</Label>
                  <div className="flex flex-wrap gap-2">
                    {SKILLS.map(s => (
                      <button key={s} type="button" onClick={() => setSkills(p => p.includes(s) ? p.filter(x => x !== s) : [...p, s])}
                        className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${skills.includes(s) ? "bg-primary text-primary-foreground border-primary" : "hover:bg-accent"}`}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <Label className="mb-2 block">Availability</Label>
                  <div className="grid grid-cols-4 gap-2">
                    {DAYS.map(d => (
                      <label key={d} className="flex items-center gap-1.5 text-xs cursor-pointer">
                        <Checkbox checked={availability.includes(d)} onCheckedChange={() => setAvailability(p => p.includes(d) ? p.filter(x => x !== d) : [...p, d])} />
                        {d.slice(0, 3)}
                      </label>
                    ))}
                  </div>
                </div>
                <Button onClick={save} disabled={saving} className="gradient-hero text-white border-0">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Changes"}
                </Button>
              </div>
            </Card>

            <Card className="p-6 shadow-card">
              <h3 className="font-semibold mb-4">Task History</h3>
              {tasks.length === 0 ? <p className="text-sm text-muted-foreground">No tasks yet.</p> : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {tasks.map(t => <TaskCard key={t.id} task={t} showNgo />)}
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VolunteerProfile;
