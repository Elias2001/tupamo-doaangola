import { CheckCircle, Clock, User, Droplet } from "lucide-react";

interface TimelineEvent {
  type: "created" | "approved" | "volunteer" | "donated" | "completed";
  date: string;
  description: string;
}

interface RequestTimelineProps {
  events: TimelineEvent[];
}

export function RequestTimeline({ events }: RequestTimelineProps) {
  const getEventIcon = (type: TimelineEvent["type"]) => {
    switch (type) {
      case "created":
        return <Clock className="h-4 w-4 text-muted-foreground" />;
      case "approved":
        return <CheckCircle className="h-4 w-4 text-primary" />;
      case "volunteer":
        return <User className="h-4 w-4 text-blue-500" />;
      case "donated":
        return <Droplet className="h-4 w-4 text-destructive" />;
      case "completed":
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getEventColor = (type: TimelineEvent["type"]) => {
    switch (type) {
      case "created":
        return "border-muted-foreground";
      case "approved":
        return "border-primary";
      case "volunteer":
        return "border-blue-500";
      case "donated":
        return "border-destructive";
      case "completed":
        return "border-green-600";
      default:
        return "border-muted-foreground";
    }
  };

  if (events.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-4">
        Sem actualizações ainda
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {events.map((event, index) => (
        <div key={index} className="flex gap-3">
          <div className="flex flex-col items-center">
            <div className={`rounded-full border-2 p-1.5 ${getEventColor(event.type)} bg-background`}>
              {getEventIcon(event.type)}
            </div>
            {index < events.length - 1 && (
              <div className="w-0.5 flex-1 bg-border mt-1" />
            )}
          </div>
          <div className="flex-1 pb-4">
            <p className="text-sm font-medium">{event.description}</p>
            <p className="text-xs text-muted-foreground">
              {new Date(event.date).toLocaleDateString("pt-PT", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
