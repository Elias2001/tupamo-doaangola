import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useRoles } from "@/hooks/useRoles";
import { playAlertSound } from "@/lib/alertSound";

interface HospitalRequest {
  id: string;
  hospital_name: string;
  blood_type: string;
  quantity_needed: number;
  urgency: string;
  status: string;
  source: string;
  city?: string;
  created_at: string;
}

export function useUrgentRequestAlerts() {
  const { user } = useAuth();
  const { canManage } = useRoles();
  const processedIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!user || !canManage) return;

    

    const channel = supabase
      .channel("urgent-requests-alerts")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "hospital_requests",
        },
        (payload) => {
          const request = payload.new as HospitalRequest;
          
          // Only alert for urgent/critical requests that haven't been processed
          if (
            (request.urgency === "critical" || request.urgency === "high") &&
            !processedIds.current.has(request.id)
          ) {
            processedIds.current.add(request.id);
            
            
            showUrgentToast(request);
          }
        }
      )
      .subscribe((status) => {
        
      });

    return () => {
      
      supabase.removeChannel(channel);
    };
  }, [user, canManage]);
}

function showUrgentToast(request: HospitalRequest) {
  const isCritical = request.urgency === "critical";
  const emoji = isCritical ? "🚨" : "⚠️";
  const urgencyLabel = isCritical ? "CRÍTICO" : "URGENTE";
  const sourceLabel = request.source === "family" ? "Familiar" : "Hospital";
  
  const locationText = request.city ? ` em ${request.city}` : "";
  
  const title = `${emoji} Pedido ${urgencyLabel}!`;
  const description = `${request.hospital_name} precisa de ${request.quantity_needed} unid. de sangue tipo ${request.blood_type}${locationText} [${sourceLabel}]`;

  // Play alert sound
  playAlertSound(isCritical ? "critical" : "urgent");

  toast.error(title, {
    description,
    duration: isCritical ? 10000 : 6000,
    action: {
      label: "Ver pedidos",
      onClick: () => {
        window.location.href = "/requests";
      },
    },
  });
}
