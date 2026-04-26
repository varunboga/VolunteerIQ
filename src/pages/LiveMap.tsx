import { useEffect, useMemo, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { urgencyHex, urgencyClass } from "@/lib/constants";
import { Loader2 } from "lucide-react";

const FILTERS = ["All", "Critical", "High", "Medium", "Low"] as const;

const LiveMap = () => {
  const [tasks, setTasks] = useState<any[]>([]);
  const [filter, setFilter] = useState<typeof FILTERS[number]>("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("tasks").select("*").neq("status", "Completed");
      setTasks(data ?? []); setLoading(false);
    })();
    const ch = supabase.channel("map-tasks")
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks" }, async () => {
        const { data } = await supabase.from("tasks").select("*").neq("status", "Completed");
        setTasks(data ?? []);
      }).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const filtered = useMemo(() =>
    tasks.filter(t => (filter === "All" || t.urgency === filter) && t.lat && t.lng),
  [tasks, filter]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <div className="flex-1 relative">
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[1000] flex flex-wrap gap-2 bg-card/95 backdrop-blur p-2 rounded-full shadow-elegant border">
          {FILTERS.map(f => (
            <Button key={f} size="sm" variant={filter === f ? "default" : "ghost"}
              onClick={() => setFilter(f)}
              className={filter === f ? "gradient-hero text-white border-0" : ""}>
              {f}
            </Button>
          ))}
        </div>

        <div className="absolute bottom-4 right-4 z-[1000] bg-card/95 backdrop-blur p-3 rounded-xl shadow-elegant border">
          <div className="text-xs font-semibold mb-2">Urgency</div>
          <div className="space-y-1">
            {(["Critical", "High", "Medium", "Low"] as const).map(u => (
              <div key={u} className="flex items-center gap-2 text-xs">
                <div className="h-3 w-3 rounded-full" style={{ backgroundColor: urgencyHex(u) }} />
                {u}
              </div>
            ))}
          </div>
        </div>

        {loading && (
          <div className="absolute inset-0 z-[999] flex items-center justify-center bg-background/50">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        )}

        <MapContainer center={[22.97, 78.65]} zoom={5} style={{ height: "calc(100vh - 4rem)", width: "100%" }}>
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; OpenStreetMap'
          />
          {filtered.map(t => (
            <CircleMarker key={t.id} center={[t.lat, t.lng]} radius={10}
              pathOptions={{ color: urgencyHex(t.urgency), fillColor: urgencyHex(t.urgency), fillOpacity: 0.7, weight: 2 }}>
              <Popup>
                <div className="min-w-[200px]">
                  <div className="font-semibold mb-1">{t.title}</div>
                  <div className="text-xs text-muted-foreground mb-2">{t.ngo_name}</div>
                  <div className="flex gap-1 mb-2">
                    <Badge className={urgencyClass(t.urgency)}>{t.urgency}</Badge>
                    <Badge variant="secondary">{t.category}</Badge>
                  </div>
                  <div className="text-xs">📍 {t.location}, {t.city}</div>
                  <div className="text-xs">👥 {(t.accepted_volunteers ?? []).length}/{t.volunteers_needed} accepted · {(t.matched_volunteers ?? []).length} matched</div>
                </div>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
};

export default LiveMap;
