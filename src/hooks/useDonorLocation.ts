import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface DonorLocation {
  latitude: number | null;
  longitude: number | null;
}

export function useDonorLocation() {
  const { user } = useAuth();
  const [location, setLocation] = useState<DonorLocation | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDonorLocation() {
      if (!user?.id) {
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from("donors")
          .select("latitude, longitude")
          .eq("user_id", user.id)
          .single();

        if (error && error.code !== "PGRST116") {
          console.error("Error fetching donor location:", error);
        }

        if (data) {
          setLocation({
            latitude: data.latitude,
            longitude: data.longitude,
          });
        }
      } catch (err) {
        console.error("Error fetching donor location:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchDonorLocation();
  }, [user?.id]);

  const hasLocation = location?.latitude !== null && location?.longitude !== null;

  return { location, loading, hasLocation };
}
