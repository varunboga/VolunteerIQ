import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Loader2, Sparkles } from "lucide-react";
import { CATEGORIES, URGENCIES, SKILLS, cityToLatLng } from "@/lib/constants";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

interface PostTaskDialogProps {
  onCreated: () => void;
  open?: boolean;
  onOpenChange?: (v: boolean) => void;
}

export const PostTaskDialog = ({ onCreated, open: controlledOpen, onOpenChange }: PostTaskDialogProps) => {
  const { user } = useAuth();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [city, setCity] = useState("");
  const [location, setLocation] = useState("");
  const [urgency, setUrgency] = useState<string>("Medium");
  const [needed, setNeeded] = useState(1);
  const [dateTime, setDateTime] = useState("");
  const [skills, setSkills] = useState<string[]>([]);

  const toggleSkill = (s: string) => setSkills((p) => p.includes(s) ? p.filter(x => x !== s) : [...p, s]);

  const resetForm = () => {
    setTitle(""); setDescription(""); setCity(""); setLocation("");
    setNeeded(1); setDateTime(""); setSkills([]);
    setCategory(CATEGORIES[0]); setUrgency("Medium");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (skills.length === 0) { toast.error("Pick at least one required skill"); return; }
    setLoading(true);

    const { data: profile } = await supabase.from("profiles").select("org_name,name").eq("id", user.id).maybeSingle();
    const ngoName = profile?.org_name || profile?.name || "NGO";
    const [lat, lng] = cityToLatLng(city);

    const { data, error } = await supabase.from("tasks").insert({
      ngo_id: user.id,
      ngo_name: ngoName,
      title, category, description,
      location, city, lat, lng,
      urgency, volunteers_needed: needed,
      skills_required: skills,
      date_time: new Date(dateTime).toISOString(),
      status: "Open",
    }).select().single();

    if (error) { setLoading(false); toast.error(error.message); return; }

    toast.success("Task posted! AI is matching volunteers...", { icon: <Sparkles className="h-4 w-4" /> });
    setOpen(false);
    setLoading(false);
    resetForm();
    onCreated();

    // Trigger AI matching
    supabase.functions.invoke("match-volunteers", { body: { taskId: data.id } }).then(({ data: m, error: e2 }) => {
      if (e2) { toast.error("AI matching failed"); return; }
      const count = m?.matched?.length ?? 0;
      toast.success(`Found ${count} matched volunteer${count === 1 ? "" : "s"}!`, { icon: <Sparkles className="h-4 w-4" /> });
      onCreated();
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gradient-hero text-white border-0"><Plus className="h-4 w-4 mr-2" />Post New Need</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Post a New Need</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div><Label>Task Title</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} required /></div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Urgency</Label>
              <Select value={urgency} onValueChange={setUrgency}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{URGENCIES.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>

          <div><Label>Description</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} required /></div>

          <div className="grid grid-cols-2 gap-3">
            <div><Label>City</Label><Input value={city} onChange={(e) => setCity(e.target.value)} required /></div>
            <div><Label>Area / Location</Label><Input value={location} onChange={(e) => setLocation(e.target.value)} required /></div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div><Label>Volunteers Needed</Label><Input type="number" min={1} value={needed} onChange={(e) => setNeeded(parseInt(e.target.value || "1"))} /></div>
            <div><Label>Date & Time</Label><Input type="datetime-local" value={dateTime} onChange={(e) => setDateTime(e.target.value)} required /></div>
          </div>

          <div>
            <Label className="mb-2 block">Skills Required</Label>
            <div className="flex flex-wrap gap-2">
              {SKILLS.map((s) => (
                <button type="button" key={s} onClick={() => toggleSkill(s)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${skills.includes(s) ? "bg-primary text-primary-foreground border-primary" : "bg-background hover:bg-accent"}`}>
                  {s}
                </button>
              ))}
            </div>
          </div>

          <Button type="submit" disabled={loading} className="w-full gradient-hero text-white border-0">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Sparkles className="h-4 w-4 mr-2" />Post & Match Volunteers</>}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};