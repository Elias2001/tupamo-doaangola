import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export function useVolunteerCount(requestId: string) {
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCount();

    const channel = supabase
      .channel(`volunteer-count-${requestId}`)
      .on(
        "postgres_changes",
        { 
          event: "*", 
          schema: "public", 
          table: "request_volunteers",
          filter: `request_id=eq.${requestId}`
        },
        () => fetchCount()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [requestId]);

  const fetchCount = async () => {
    try {
      const { count, error } = await supabase
        .from("request_volunteers")
        .select("*", { count: "exact", head: true })
        .eq("request_id", requestId)
        .neq("status", "cancelled");

      if (error) throw error;
      setCount(count || 0);
    } catch (error) {
      console.error("Error fetching volunteer count:", error);
    } finally {
      setLoading(false);
    }
  };

  return { count, loading };
}
