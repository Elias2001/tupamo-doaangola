import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface SearchedDonor {
  donor_id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  blood_type: string;
  is_eligible: boolean;
  last_donation_date: string | null;
  total_donations: number;
  registered_org_name: string | null;
  registered_org_id: string | null;
}

export function useDonorSearch() {
  const [searching, setSearching] = useState(false);
  const [foundDonor, setFoundDonor] = useState<SearchedDonor | null>(null);

  const searchDonor = async (email?: string, phone?: string) => {
    if (!email && !phone) {
      setFoundDonor(null);
      return null;
    }

    setSearching(true);
    try {
      const { data, error } = await supabase.rpc("search_donor_by_contact", {
        search_email: email || null,
        search_phone: phone || null,
      });

      if (error) {
        console.error("Error searching donor:", error);
        setFoundDonor(null);
        return null;
      }

      if (data && data.length > 0) {
        const donor = data[0] as SearchedDonor;
        setFoundDonor(donor);
        return donor;
      }

      setFoundDonor(null);
      return null;
    } catch (error) {
      console.error("Error searching donor:", error);
      setFoundDonor(null);
      return null;
    } finally {
      setSearching(false);
    }
  };

  const clearSearch = () => {
    setFoundDonor(null);
  };

  return {
    searching,
    foundDonor,
    searchDonor,
    clearSearch,
  };
}
