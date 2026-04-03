import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface DonorRankingItem {
  id: string;
  full_name: string;
  city: string;
  points: number;
  total_donations: number;
  level: string;
  rank: number;
}

/**
 * Hook to fetch donor ranking using secure database function
 * This avoids exposing sensitive donor data through direct table access
 */
export function useDonorRanking(limit: number = 100) {
  return useQuery({
    queryKey: ["donor-ranking", limit],
    queryFn: async (): Promise<DonorRankingItem[]> => {
      const { data, error } = await supabase.rpc("get_donor_ranking", {
        limit_count: limit,
      });

      if (error) {
        console.error("Error fetching donor ranking:", error);
        throw error;
      }

      return (data || []).map((item: any) => ({
        id: item.id,
        full_name: item.full_name,
        city: item.city,
        points: item.points,
        total_donations: item.total_donations,
        level: item.level,
        rank: Number(item.rank),
      }));
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

/**
 * Get level badge color based on donor level
 */
export function getLevelColor(level: string): string {
  switch (level) {
    case "diamond":
      return "bg-gradient-to-r from-blue-400 to-purple-500 text-white";
    case "gold":
      return "bg-gradient-to-r from-yellow-400 to-amber-500 text-white";
    case "silver":
      return "bg-gradient-to-r from-gray-300 to-gray-400 text-gray-800";
    case "bronze":
    default:
      return "bg-gradient-to-r from-orange-400 to-amber-600 text-white";
  }
}

/**
 * Get level display name in Portuguese
 */
export function getLevelName(level: string): string {
  switch (level) {
    case "diamond":
      return "Diamante";
    case "gold":
      return "Ouro";
    case "silver":
      return "Prata";
    case "bronze":
    default:
      return "Bronze";
  }
}
