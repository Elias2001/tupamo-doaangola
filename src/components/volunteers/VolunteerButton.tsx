import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useUserVolunteered } from "@/hooks/useUserVolunteered";
import { useVolunteerCount } from "@/hooks/useVolunteerCount";
import { Heart, Check, Users } from "lucide-react";

interface VolunteerButtonProps {
  requestId: string;
  onClick: () => void;
  disabled?: boolean;
}

export function VolunteerButton({ requestId, onClick, disabled }: VolunteerButtonProps) {
  const { volunteered, loading: checkingVolunteered } = useUserVolunteered(requestId);
  const { count } = useVolunteerCount(requestId);

  if (checkingVolunteered) {
    return (
      <Button size="sm" variant="outline" disabled>
        <Heart className="h-4 w-4 mr-1 animate-pulse" />
        Carregando...
      </Button>
    );
  }

  if (volunteered) {
    return (
      <div className="flex items-center gap-2">
        <Button size="sm" variant="secondary" disabled>
          <Check className="h-4 w-4 mr-1" />
          Você se voluntariou
        </Button>
        {count > 1 && (
          <Badge variant="outline" className="flex items-center gap-1">
            <Users className="h-3 w-3" />
            +{count - 1}
          </Badge>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Button size="sm" onClick={onClick} disabled={disabled}>
        <Heart className="h-4 w-4 mr-1" />
        Quero Ajudar
      </Button>
      {count > 0 && (
        <Badge variant="outline" className="flex items-center gap-1">
          <Users className="h-3 w-3" />
          {count}
        </Badge>
      )}
    </div>
  );
}
