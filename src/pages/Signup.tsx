import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Heart, Loader2, Building2, HandHeart } from "lucide-react";
import { toast } from "sonner";
import { SKILLS, DAYS } from "@/lib/constants";

const Signup = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const initialRole = (params.get("role") as "ngo" | "volunteer" | null) ?? null;
  const [step, setStep] = useState<"role" | "details">(initialRole ? "details" : "role");
  const [role, setRole] = useState<"ngo" | "volunteer">(initialRole ?? "volunteer");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [orgName, setOrgName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [availability, setAvailability] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const toggle = (arr: string[], v: string, set: (a: string[]) => void) => {
    set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (role === "volunteer" && skills.length === 0) { toast.error("Pick at least one skill"); return; }
    setLoading(true);

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name: role === "ngo" ? orgName : name },
      },
    });

    if (error) { setLoading(false); toast.error(error.message); return; }

    const uid = data.user?.id;
    if (!uid) { setLoading(false); toast.error("Signup failed"); return; }

    // Insert role
    await supabase.from("user_roles").insert({ user_id: uid, role });

    // Update profile
    await supabase.from("profiles").upsert({
      id: uid,
      email,
      name: role === "ngo" ? orgName : name,
      phone,
      city,
      ...(role === "volunteer"
        ? { skills, availability }
        : { org_name: orgName, contact_person: contactPerson }
      ),
    });

    setLoading(false);
    toast.success("Account created! Welcome to VolunteerIQ 🎉");

    // If session exists, navigate directly; otherwise go to login
    if (data.session) {
      navigate(role === "ngo" ? "/ngo/dashboard" : "/volunteer/dashboard");
    } else {
      toast.info("Please log in with your new account");
      navigate("/login");
    }
  };

  if (step === "role") {
    return (
      <div className="min-h-screen flex items-center justify-center gradient-soft p-4">
        <Card className="w-full max-w-md p-8 shadow-elegant">
          <Link to="/" className="flex items-center gap-2 font-bold text-xl justify-center mb-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg gradient-hero">
              <Heart className="h-6 w-6 text-white" fill="currentColor" />
            </div>
            VolunteerIQ
          </Link>
          <h1 className="text-2xl font-bold text-center mb-2">Join VolunteerIQ</h1>
          <p className="text-center text-sm text-muted-foreground mb-6">Choose your role to get started</p>
          <div className="grid grid-cols-1 gap-3">
            <button onClick={() => { setRole("ngo"); setStep("details"); }} className="p-5 border-2 rounded-xl text-left hover:border-primary hover:bg-accent transition-colors">
              <Building2 className="h-7 w-7 text-primary mb-2" />
              <div className="font-semibold">I'm an NGO</div>
              <div className="text-xs text-muted-foreground">Post community needs and find volunteers</div>
            </button>
            <button onClick={() => { setRole("volunteer"); setStep("details"); }} className="p-5 border-2 rounded-xl text-left hover:border-primary hover:bg-accent transition-colors">
              <HandHeart className="h-7 w-7 text-secondary mb-2" />
              <div className="font-semibold">I'm a Volunteer</div>
              <div className="text-xs text-muted-foreground">Find tasks that match your skills</div>
            </button>
          </div>
          <p className="text-center text-sm text-muted-foreground mt-6">
            Already have an account? <Link to="/login" className="text-primary font-medium hover:underline">Log in</Link>
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center gradient-soft p-4 py-10">
      <Card className="w-full max-w-lg p-8 shadow-elegant">
        <Link to="/" className="flex items-center gap-2 font-bold text-xl justify-center mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg gradient-hero">
            <Heart className="h-6 w-6 text-white" fill="currentColor" />
          </div>
          VolunteerIQ
        </Link>
        <h1 className="text-2xl font-bold text-center mb-2">
          {role === "ngo" ? "NGO Sign Up" : "Volunteer Sign Up"}
        </h1>
        <p className="text-center text-sm text-muted-foreground mb-6">
          <button onClick={() => setStep("role")} className="text-primary hover:underline">Change role</button>
        </p>

        <form onSubmit={handleSignup} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div>
              <Label>Password</Label>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
            </div>
          </div>

          {role === "ngo" ? (
            <>
              <div><Label>Organization Name</Label><Input value={orgName} onChange={(e) => setOrgName(e.target.value)} required /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Contact Person</Label><Input value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} required /></div>
                <div><Label>Phone</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} required /></div>
              </div>
              <div><Label>City</Label><Input value={city} onChange={(e) => setCity(e.target.value)} required /></div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Full Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} required /></div>
                <div><Label>Phone</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} required /></div>
              </div>
              <div><Label>City</Label><Input value={city} onChange={(e) => setCity(e.target.value)} required /></div>

              <div>
                <Label className="mb-2 block">Skills (pick all that apply)</Label>
                <div className="flex flex-wrap gap-2">
                  {SKILLS.map((s) => (
                    <button type="button" key={s} onClick={() => toggle(skills, s, setSkills)}
                      className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${skills.includes(s) ? "bg-primary text-primary-foreground border-primary" : "bg-background hover:bg-accent"}`}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Label className="mb-2 block">Availability</Label>
                <div className="grid grid-cols-4 gap-2">
                  {DAYS.map((d) => (
                    <label key={d} className="flex items-center gap-1.5 text-xs cursor-pointer">
                      <Checkbox checked={availability.includes(d)} onCheckedChange={() => toggle(availability, d, setAvailability)} />
                      {d.slice(0, 3)}
                    </label>
                  ))}
                </div>
              </div>
            </>
          )}

          <Button type="submit" disabled={loading} className="w-full gradient-hero text-white border-0">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create Account"}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground mt-6">
          Already have an account? <Link to="/login" className="text-primary font-medium hover:underline">Log in</Link>
        </p>
      </Card>
    </div>
  );
};

export default Signup;