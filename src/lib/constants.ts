export const SKILLS = [
  "First Aid",
  "Food Distribution",
  "Teaching",
  "Construction",
  "Disaster Relief",
  "Medical",
  "Transportation",
  "Counseling",
  "Tech Support",
  "Fundraising",
] as const;

export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

export const CATEGORIES = [
  "Food Distribution",
  "Medical Aid",
  "Disaster Relief",
  "Education",
  "Construction",
  "Transportation",
  "Other",
] as const;

export const URGENCIES = ["Low", "Medium", "High", "Critical"] as const;

export type Urgency = typeof URGENCIES[number];
export type TaskStatus = "Open" | "Matched" | "In Progress" | "Completed";

export const urgencyClass = (u: string) => {
  switch (u) {
    case "Critical": return "bg-urgency-critical text-white";
    case "High": return "bg-urgency-high text-white";
    case "Medium": return "bg-urgency-medium text-foreground";
    case "Low": return "bg-urgency-low text-white";
    default: return "bg-muted text-foreground";
  }
};

export const urgencyHex = (u: string) => {
  switch (u) {
    case "Critical": return "#ef4444";
    case "High": return "#f97316";
    case "Medium": return "#eab308";
    case "Low": return "#16a34a";
    default: return "#64748b";
  }
};

export const statusClass = (s: string) => {
  switch (s) {
    case "Open": return "bg-secondary/10 text-secondary border-secondary/30";
    case "Matched": return "bg-primary/10 text-primary border-primary/30";
    case "In Progress": return "bg-urgency-medium/15 text-foreground border-urgency-medium/40";
    case "Completed": return "bg-muted text-muted-foreground border-border";
    default: return "bg-muted text-muted-foreground";
  }
};

// Approximate India city coordinates for map display
export const CITY_COORDS: Record<string, [number, number]> = {
  mumbai: [19.076, 72.8777],
  delhi: [28.6139, 77.209],
  bangalore: [12.9716, 77.5946],
  bengaluru: [12.9716, 77.5946],
  hyderabad: [17.385, 78.4867],
  chennai: [13.0827, 80.2707],
  kolkata: [22.5726, 88.3639],
  pune: [18.5204, 73.8567],
  ahmedabad: [23.0225, 72.5714],
  jaipur: [26.9124, 75.7873],
  lucknow: [26.8467, 80.9462],
  surat: [21.1702, 72.8311],
  kanpur: [26.4499, 80.3319],
  nagpur: [21.1458, 79.0882],
  indore: [22.7196, 75.8577],
  bhopal: [23.2599, 77.4126],
  patna: [25.5941, 85.1376],
  chandigarh: [30.7333, 76.7794],
  kochi: [9.9312, 76.2673],
  goa: [15.2993, 74.124],
};

export const cityToLatLng = (city: string): [number, number] => {
  const key = (city || "").toLowerCase().trim();
  if (CITY_COORDS[key]) return CITY_COORDS[key];
  // jitter around India center
  const jx = (key.charCodeAt(0) || 0) % 10;
  const jy = (key.charCodeAt(1) || 0) % 10;
  return [22.5 + jx * 0.4, 78 + jy * 0.4];
};
