import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";

interface BloodStockData {
  blood_type: string;
  total_ml: number;
  available_ml: number;
  expiring_soon: number;
}

interface NotificationMetrics {
  totalSentThisWeek: number;
  urgentNotifications: number;
  normalNotifications: number;
  bloodTypeDemand: { type: string; count: number }[];
}

interface DashboardStats {
  totalDonors: number;
  totalStock: number;
  requestsToday: number;
  criticalAlerts: number;
  donationsThisMonth: number;
  lowStockAlerts: number;
  growthRate: string;
  pendingRequests: number;
  activeCampaigns: number;
  criticalStockTypes: string[];
  notificationsSentToday: number;
  organizationName?: string;
}

interface DonorInfo {
  total_donations: number;
  points: number;
  is_eligible: boolean;
  blood_type: string;
  last_donation_date: string | null;
  gender: string;
}

interface DonorDashboardData {
  stats: DashboardStats;
  recentDonations: any[];
  recentBadges: any[];
  donor: DonorInfo | null;
}

interface ManagerDashboardData {
  stats: DashboardStats;
  bloodStock: BloodStockData[];
  recentRequests: any[];
  recentDonations: any[];
  notificationMetrics: NotificationMetrics;
}

// Hook for donor dashboard with caching
export function useDonorDashboard(userId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ["donor-dashboard", userId],
    queryFn: async (): Promise<DonorDashboardData> => {
      if (!userId) throw new Error("No user ID");

      const { data: donorData } = await supabase
        .from("donors")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      if (!donorData) {
        return {
          stats: getEmptyStats(),
          recentDonations: [],
          recentBadges: [],
          donor: null,
        };
      }

      const today = new Date();
      const thisMonthStart = new Date(today.getFullYear(), today.getMonth(), 1).toISOString();
      const lastMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1).toISOString();
      const lastMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0).toISOString();

      const [donationsResult, thisMonthResult, lastMonthResult, badgesResult] = await Promise.all([
        supabase
          .from("donations")
          .select("*")
          .eq("donor_id", donorData.id)
          .order("scheduled_date", { ascending: false })
          .limit(5),
        supabase
          .from("donations")
          .select("id", { count: "exact", head: true })
          .eq("donor_id", donorData.id)
          .gte("scheduled_date", thisMonthStart),
        supabase
          .from("donations")
          .select("id", { count: "exact", head: true })
          .eq("donor_id", donorData.id)
          .gte("scheduled_date", lastMonthStart)
          .lte("scheduled_date", lastMonthEnd),
        supabase
          .from("badges")
          .select("*")
          .eq("donor_id", donorData.id)
          .order("earned_at", { ascending: false })
          .limit(3),
      ]);

      const thisMonthCount = thisMonthResult.count || 0;
      const lastMonthCount = lastMonthResult.count || 0;
      const growthRate = lastMonthCount > 0
        ? (((thisMonthCount - lastMonthCount) / lastMonthCount) * 100).toFixed(1)
        : "0";

      return {
        stats: {
          totalDonors: donorData.total_donations,
          totalStock: 0,
          requestsToday: 0,
          criticalAlerts: 0,
          donationsThisMonth: thisMonthCount,
          lowStockAlerts: 0,
          growthRate,
          pendingRequests: 0,
          activeCampaigns: 0,
          criticalStockTypes: [],
          notificationsSentToday: 0,
        },
        recentDonations: donationsResult.data || [],
        recentBadges: badgesResult.data || [],
        donor: {
          total_donations: donorData.total_donations,
          points: donorData.points,
          is_eligible: donorData.is_eligible,
          blood_type: donorData.blood_type,
          last_donation_date: donorData.last_donation_date,
          gender: donorData.gender,
        },
      };
    },
    enabled: enabled && !!userId,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
}

// Hook for manager dashboard with caching and organization filtering
export function useManagerDashboard(enabled: boolean, organizationId?: string | null) {
  return useQuery({
    queryKey: ["manager-dashboard", organizationId],
    queryFn: async (): Promise<ManagerDashboardData> => {
      const today = new Date();
      const todayStr = today.toISOString().split("T")[0];
      const thisMonthStart = new Date(today.getFullYear(), today.getMonth(), 1).toISOString();
      const expiryThreshold = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
      const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const lastMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1).toISOString();
      const lastMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0).toISOString();

      // Build queries with optional organization filter for operational data
      // NOTE: totalDonors remains GLOBAL (no org filter) per business requirement
      let donorsQuery = supabase.from("donors").select("id", { count: "exact", head: true });
      let stockQuery = supabase.from("blood_stock").select("blood_type, quantity_ml, expiry_date").eq("status", "available");
      let requestsQuery = supabase
        .from("hospital_requests")
        .select("id, hospital_name, blood_type, quantity_needed, urgency, status")
        .gte("created_at", todayStr)
        .order("created_at", { ascending: false })
        .limit(5);
      let alertsQuery = supabase.from("hospital_requests").select("id", { count: "exact", head: true }).eq("urgency", "critical");
      let donationsQuery = supabase
        .from("donations")
        .select(`
          id, scheduled_date, status, location, organization_id,
          donors!inner (
            blood_type,
            profiles:user_id (
              full_name
            )
          )
        `)
        .order("scheduled_date", { ascending: false })
        .limit(10);
      let thisMonthDonationsQuery = supabase
        .from("donations")
        .select("id", { count: "exact", head: true })
        .gte("scheduled_date", thisMonthStart);
      let lastMonthDonationsQuery = supabase
        .from("donations")
        .select("id", { count: "exact", head: true })
        .gte("scheduled_date", lastMonthStart)
        .lte("scheduled_date", lastMonthEnd);
      let pendingRequestsQuery = supabase
        .from("hospital_requests")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending");
      let activeCampaignsQuery = supabase
        .from("campaigns")
        .select("id", { count: "exact", head: true })
        .eq("status", "active");
      let bloodTypeDemandQuery = supabase
        .from("hospital_requests")
        .select("blood_type")
        .gte("created_at", thisMonthStart);

      // Apply organization filter if provided (except for donors which remain global)
      if (organizationId) {
        stockQuery = stockQuery.eq("organization_id", organizationId);
        requestsQuery = requestsQuery.eq("organization_id", organizationId);
        alertsQuery = alertsQuery.eq("organization_id", organizationId);
        donationsQuery = donationsQuery.eq("organization_id", organizationId);
        thisMonthDonationsQuery = thisMonthDonationsQuery.eq("organization_id", organizationId);
        lastMonthDonationsQuery = lastMonthDonationsQuery.eq("organization_id", organizationId);
        pendingRequestsQuery = pendingRequestsQuery.eq("organization_id", organizationId);
        activeCampaignsQuery = activeCampaignsQuery.eq("organization_id", organizationId);
        bloodTypeDemandQuery = bloodTypeDemandQuery.eq("organization_id", organizationId);
      }

      // Get organization name if filtering
      let organizationName: string | undefined;
      if (organizationId) {
        const { data: orgData } = await supabase
          .from("organizations")
          .select("name")
          .eq("id", organizationId)
          .single();
        organizationName = orgData?.name;
      }

      const [
        donorsResult,
        stockResult,
        requestsResult,
        alertsResult,
        donationsResult,
        thisMonthDonationsResult,
        lastMonthDonationsResult,
        pendingRequestsResult,
        activeCampaignsResult,
        notificationsTodayResult,
        notificationsWeekResult,
        bloodTypeDemandResult,
      ] = await Promise.all([
        donorsQuery,
        stockQuery,
        requestsQuery,
        alertsQuery,
        donationsQuery,
        thisMonthDonationsQuery,
        lastMonthDonationsQuery,
        pendingRequestsQuery,
        activeCampaignsQuery,
        supabase
          .from("notifications")
          .select("id", { count: "exact", head: true })
          .gte("created_at", todayStr),
        supabase
          .from("notifications")
          .select("id, type")
          .gte("created_at", weekAgo),
        bloodTypeDemandQuery,
      ]);

      // Calculate blood stock by type
      const stockByType: Record<string, { total_ml: number; available_ml: number; expiring_soon: number }> = {};
      
      (stockResult.data || []).forEach((stock) => {
        if (!stockByType[stock.blood_type]) {
          stockByType[stock.blood_type] = { total_ml: 0, available_ml: 0, expiring_soon: 0 };
        }
        stockByType[stock.blood_type].total_ml += stock.quantity_ml;
        stockByType[stock.blood_type].available_ml += stock.quantity_ml;
        
        if (stock.expiry_date <= expiryThreshold) {
          stockByType[stock.blood_type].expiring_soon += 1;
        }
      });

      const bloodStockData = Object.entries(stockByType).map(([blood_type, data]) => ({
        blood_type,
        ...data,
      }));

      const totalStockMl = (stockResult.data || []).reduce((sum, stock) => sum + stock.quantity_ml, 0);
      
      const criticalTypes = Object.entries(stockByType)
        .filter(([, stock]) => stock.available_ml < 2000)
        .map(([type]) => type);

      const thisMonthCount = thisMonthDonationsResult.count || 0;
      const lastMonthCount = lastMonthDonationsResult.count || 0;
      const growthRate = lastMonthCount > 0
        ? (((thisMonthCount - lastMonthCount) / lastMonthCount) * 100).toFixed(1)
        : "0";

      const weekNotifications = notificationsWeekResult.data || [];
      const urgentNotifications = weekNotifications.filter(n => n.type === 'urgent').length;
      const normalNotifications = weekNotifications.length - urgentNotifications;

      const demandMap: Record<string, number> = {};
      (bloodTypeDemandResult.data || []).forEach(req => {
        demandMap[req.blood_type] = (demandMap[req.blood_type] || 0) + 1;
      });
      const bloodTypeDemand = Object.entries(demandMap).map(([type, count]) => ({ type, count }));

      return {
        stats: {
          totalDonors: donorsResult.count || 0,
          totalStock: totalStockMl,
          requestsToday: requestsResult.data?.length || 0,
          criticalAlerts: alertsResult.count || 0,
          donationsThisMonth: thisMonthCount,
          lowStockAlerts: criticalTypes.length,
          growthRate,
          pendingRequests: pendingRequestsResult.count || 0,
          activeCampaigns: activeCampaignsResult.count || 0,
          criticalStockTypes: criticalTypes,
          notificationsSentToday: notificationsTodayResult.count || 0,
          organizationName,
        },
        bloodStock: bloodStockData,
        recentRequests: requestsResult.data || [],
        recentDonations: donationsResult.data || [],
        notificationMetrics: {
          totalSentThisWeek: notificationsWeekResult.count || 0,
          urgentNotifications,
          normalNotifications,
          bloodTypeDemand,
        },
      };
    },
    enabled,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
}

function getEmptyStats(): DashboardStats {
  return {
    totalDonors: 0,
    totalStock: 0,
    requestsToday: 0,
    criticalAlerts: 0,
    donationsThisMonth: 0,
    lowStockAlerts: 0,
    growthRate: "0",
    pendingRequests: 0,
    activeCampaigns: 0,
    criticalStockTypes: [],
    notificationsSentToday: 0,
  };
}
