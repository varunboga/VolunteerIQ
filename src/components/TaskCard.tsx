import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { MapPin, Calendar, Users, Sparkles } from "lucide-react";
import { format } from "date-fns";
import { urgencyClass, statusClass } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

interface TaskCardProps {
  task: any;
  matchScore?: number;
  matchReason?: string;
  action?: { label: string; onClick: () => void; loading?: boolean; variant?: "default" | "outline" | "secondary" };
  showNgo?: boolean;
}

export const TaskCard = ({ task, matchScore, matchReason, action, showNgo }: TaskCardProps) => {
  const matched = (task.matched_volunteers ?? []).length;
  const accepted = (task.accepted_volunteers ?? []).length;
  return (
    <Card className="p-5 shadow-card hover:shadow-elegant transition-shadow">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-lg truncate">{task.title}</h3>
          {showNgo && <p className="text-sm text-muted-foreground">{task.ngo_name}</p>}
        </div>
        <div className="flex flex-col gap-1.5 items-end shrink-0">
          <Badge className={urgencyClass(task.urgency)}>{task.urgency}</Badge>
          <Badge variant="outline" className={statusClass(task.status)}>{task.status}</Badge>
        </div>
      </div>

      <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{task.description}</p>

      <div className="flex flex-wrap gap-1.5 mb-3">
        <Badge variant="secondary" className="text-xs">{task.category}</Badge>
        {(task.skills_required ?? []).slice(0, 4).map((s: string) => (
          <Badge key={s} variant="outline" className="text-xs">{s}</Badge>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground mb-3">
        <div className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{task.location}, {task.city}</div>
        <div className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" />{format(new Date(task.date_time), "MMM d, h:mm a")}</div>
        <div className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5" />{accepted}/{task.volunteers_needed} accepted</div>
        <div className="flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5" />{matched} matched</div>
      </div>

      {matchScore !== undefined && (
        <div className="mb-3 p-3 rounded-lg bg-accent/50 border border-primary/20">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-medium text-primary">AI Match Score</span>
            <span className="text-sm font-bold text-primary">{matchScore}%</span>
          </div>
          <Progress value={matchScore} className="h-1.5" />
          {matchReason && <p className="text-xs text-muted-foreground mt-2 italic">"{matchReason}"</p>}
        </div>
      )}

      {action && (
        <Button onClick={action.onClick} disabled={action.loading} variant={action.variant ?? "default"} className={action.variant ? "" : "w-full gradient-hero text-white border-0"}>
          {action.loading ? "..." : action.label}
        </Button>
      )}
    </Card>
  );
};
