import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export function useUserVolunteered(requestId: string) {
  const { user } = useAuth();
  const [volunteered, setVolunteered] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    checkVolunteered();

    const channel = supabase
      .channel(`user-volunteered-${requestId}-${user.id}`)
      .on(
        "postgres_changes",
        { 
          event: "*", 
          schema: "public", 
          table: "request_volunteers",
          filter: `request_id=eq.${requestId}`
        },
        () => checkVolunteered()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [requestId, user]);

  const checkVolunteered = async () => {
    if (!user) return;

    try {
      // First get donor id
      const { data: donor } = await supabase
        .from("donors")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (!donor) {
        setVolunteered(false);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("request_volunteers")
        .select("id, status")
        .eq("request_id", requestId)
        .eq("donor_id", donor.id)
        .neq("status", "cancelled")
        .maybeSingle();

      if (error) throw error;
      setVolunteered(!!data);
    } catch (error) {
      console.error("Error checking volunteered status:", error);
    } finally {
      setLoading(false);
    }
  };

  return { volunteered, loading, refresh: checkVolunteered };
}
