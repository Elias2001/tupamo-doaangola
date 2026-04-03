import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle, XCircle, Clock, User, CalendarDays, History } from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

interface ValidationHistoryCardProps {
  donorId: string;
}

interface DonorValidation {
  id: string;
  donor_id: string;
  validated_by: string | null;
  validated_at: string;
  blood_type_result: string;
  is_eligible: boolean;
  ineligibility_reason: string | null;
  reassessment_date: string | null;
  triage_notes: string | null;
  created_at: string;
  validator_name?: string;
}

export function ValidationHistoryCard({ donorId }: ValidationHistoryCardProps) {
  const [isOpen, setIsOpen] = useState(false);

  const { data: validations, isLoading } = useQuery({
    queryKey: ["donor-validations", donorId],
    queryFn: async (): Promise<DonorValidation[]> => {
      const { data, error } = await supabase
        .from("donor_validations")
        .select(`
          id,
          donor_id,
          validated_by,
          validated_at,
          blood_type_result,
          is_eligible,
          ineligibility_reason,
          reassessment_date,
          triage_notes,
          created_at
        `)
        .eq("donor_id", donorId)
        .order("validated_at", { ascending: false });

      if (error) throw error;

      // Fetch validator names
      const validatorIds = (data || [])
        .map((v) => v.validated_by)
        .filter((id): id is string => id !== null);

      if (validatorIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", validatorIds);

        const profileMap = new Map(
          (profiles || []).map((p) => [p.id, p.full_name])
        );

        return (data || []).map((v) => ({
          ...v,
          validator_name: v.validated_by
            ? profileMap.get(v.validated_by) || "Desconhecido"
            : undefined,
        }));
      }

      return data || [];
    },
    enabled: !!donorId,
  });

  if (isLoading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  if (!validations || validations.length === 0) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground p-3 bg-muted/50 rounded-md">
        <History className="h-4 w-4" />
        <span>Sem histórico de validações anteriores</span>
      </div>
    );
  }

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger asChild>
        <Button variant="ghost" className="w-full justify-between p-3 h-auto">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4" />
            <span className="font-medium">Histórico de Triagens</span>
            <Badge variant="secondary" className="ml-2">
              {validations.length}
            </Badge>
          </div>
          {isOpen ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-3 pt-2">
        {validations.map((validation) => (
          <div
            key={validation.id}
            className="border rounded-lg p-3 space-y-2 bg-muted/30"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {validation.is_eligible ? (
                  <Badge className="bg-green-500/10 text-green-600 border-green-500/30">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Apto
                  </Badge>
                ) : (
                  <Badge className="bg-red-500/10 text-red-600 border-red-500/30">
                    <XCircle className="h-3 w-3 mr-1" />
                    Inapto
                  </Badge>
                )}
                <Badge variant="outline" className="font-mono">
                  {validation.blood_type_result}
                </Badge>
              </div>
              <span className="text-xs text-muted-foreground">
                {format(new Date(validation.validated_at), "dd/MM/yyyy HH:mm", {
                  locale: ptBR,
                })}
              </span>
            </div>

            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <User className="h-3 w-3" />
                <span>{validation.validator_name || "Sistema"}</span>
              </div>
              {validation.reassessment_date && (
                <div className="flex items-center gap-1">
                  <CalendarDays className="h-3 w-3" />
                  <span>
                    Reavaliação:{" "}
                    {format(new Date(validation.reassessment_date), "dd/MM/yyyy", {
                      locale: ptBR,
                    })}
                  </span>
                </div>
              )}
            </div>

            {validation.ineligibility_reason && (
              <div className="text-xs bg-red-500/10 text-red-600 p-2 rounded">
                <strong>Motivo:</strong> {validation.ineligibility_reason}
              </div>
            )}

            {validation.triage_notes && (
              <div className="text-xs text-muted-foreground bg-muted p-2 rounded">
                {validation.triage_notes}
              </div>
            )}
          </div>
        ))}
      </CollapsibleContent>
    </Collapsible>
  );
}
