import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/Navbar";
import { Building2, HandHeart, Sparkles, MapPin, Users, CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const Index = () => {
  const [stats, setStats] = useState({ completed: 0, volunteers: 0, cities: 0 });

  useEffect(() => {
    (async () => {
      const [{ data: tasks }, { data: vols }] = await Promise.all([
        supabase.from("tasks").select("status,city"),
        supabase.from("user_roles").select("user_id").eq("role", "volunteer"),
      ]);
      const completed = (tasks ?? []).filter(t => t.status === "Completed").length;
      const cities = new Set((tasks ?? []).map(t => t.city?.toLowerCase()).filter(Boolean)).size;
      setStats({ completed, volunteers: (vols ?? []).length, cities });
    })();
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden gradient-soft">
        <div className="container py-20 md:py-32">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
              <Sparkles className="h-4 w-4" />
              AI-powered volunteer matching
            </div>
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-6">
               The right volunteer,
  <br />
  <span className="bg-gradient-to-r from-green-500 to-blue-500 bg-clip-text text-transparent">
  at the right place,
</span>
  <br />
  at the right time.
</h1>

            <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
              VolunteerIQ uses AI to instantly match NGOs with the most relevant volunteers based on skills, location, and availability — so help arrives faster.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/signup?role=ngo">
                <Button size="lg" className="gradient-hero text-white border-0 shadow-elegant w-full sm:w-auto">
                  <Building2 className="h-5 w-5 mr-2" />
                  I'm an NGO
                </Button>
              </Link>
              <Link to="/signup?role=volunteer">
                <Button size="lg" variant="outline" className="border-2 w-full sm:w-auto">
                  <HandHeart className="h-5 w-5 mr-2" />
                  I'm a Volunteer
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="container py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: CheckCircle2, label: "Tasks Completed", value: stats.completed, color: "text-primary" },
            { icon: Users, label: "Volunteers Registered", value: stats.volunteers, color: "text-secondary" },
            { icon: MapPin, label: "Cities Served", value: stats.cities, color: "text-urgency-high" },
          ].map((s) => (
            <div key={s.label} className="p-8 rounded-2xl border bg-card shadow-card text-center">
              <s.icon className={`h-8 w-8 mx-auto mb-3 ${s.color}`} />
              <div className="text-4xl font-bold mb-1">{s.value.toLocaleString()}</div>
              <div className="text-sm text-muted-foreground">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="container py-16">
        <div className="max-w-2xl mx-auto text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold mb-3">How VolunteerIQ works</h2>
          <p className="text-muted-foreground">Three steps to make volunteering effortless.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { n: "1", t: "NGO posts a need", d: "Describe the task, urgency, location, and skills required." },
            { n: "2", t: "AI matches volunteers", d: "Gemini ranks the best volunteers by skills, location, and availability." },
            { n: "3", t: "Help arrives", d: "Volunteers accept, complete, and build their reliability score." },
          ].map((s) => (
            <div key={s.n} className="p-6 rounded-2xl border bg-card shadow-card">
              <div className="h-10 w-10 rounded-lg gradient-hero flex items-center justify-center text-white font-bold mb-4">{s.n}</div>
              <h3 className="font-semibold text-lg mb-2">{s.t}</h3>
              <p className="text-sm text-muted-foreground">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t py-8 mt-16">
        <div className="container text-center text-sm text-muted-foreground">
          Built with ❤️ for impact · VolunteerIQ
        </div>
      </footer>
    </div>
  );
};

export default Index;
