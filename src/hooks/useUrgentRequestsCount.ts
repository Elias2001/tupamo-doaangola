import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useUrgentRequestsCount() {
  return useQuery({
    queryKey: ["urgent-requests-count"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("hospital_requests")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending")
        .in("urgency", ["critical", "high"]);

      if (error) {
        console.error("[useUrgentRequestsCount] Error:", error);
        return 0;
      }
      return count || 0;
    },
    staleTime: 1000 * 60, // 1 minute
    refetchInterval: 1000 * 30, // Refetch every 30 seconds
  });
}
