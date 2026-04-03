import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Gift, Search, Tag, Ticket } from "lucide-react";
import { useAvailableRewards, type Reward } from "@/hooks/useRewards";
import { useActivePartners, partnerCategoryLabels, type PartnerCategory } from "@/hooks/usePartners";
import { useRedeemReward } from "@/hooks/useRedemptions";
import { useDonors } from "@/hooks/useDonors";
import { useAuth } from "@/contexts/AuthContext";
import { RewardCard } from "@/components/rewards/RewardCard";
import { RedeemDialog } from "@/components/rewards/RedeemDialog";
import { RedemptionSuccessDialog } from "@/components/rewards/RedemptionSuccessDialog";
import { MyRedemptionsList } from "@/components/rewards/MyRedemptionsList";
import type { Partner } from "@/hooks/usePartners";

// Helper to get donor level
function getDonorLevel(points: number): string {
  if (points >= 5000) return "Diamante";
  if (points >= 2500) return "Ouro";
  if (points >= 1000) return "Prata";
  return "Bronze";
}

export default function Rewards() {
  const { user } = useAuth();
  const { data: rewards, isLoading: loadingRewards } = useAvailableRewards();
  const { data: partners } = useActivePartners();
  const { data: donors } = useDonors();
  const redeemMutation = useRedeemReward();

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("points_asc");

  const [selectedReward, setSelectedReward] = useState<(Reward & { partner: Partner }) | null>(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [lastRedemption, setLastRedemption] = useState<{
    code: string;
    pointsSpent: number;
    newBalance: number;
  } | null>(null);

  // Get current donor data
  const currentDonor = donors?.find(d => d.user_id === user?.id);
  const userPoints = currentDonor?.points || 0;
  const userLevel = getDonorLevel(userPoints);

  // Filter and sort rewards
  const filteredRewards = rewards?.filter(reward => {
    const matchesSearch = reward.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      reward.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      reward.partner.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === "all" || reward.partner.category === categoryFilter;
    return matchesSearch && matchesCategory;
  }).sort((a, b) => {
    switch (sortBy) {
      case "points_asc":
        return a.points_cost - b.points_cost;
      case "points_desc":
        return b.points_cost - a.points_cost;
      case "name":
        return a.title.localeCompare(b.title);
      default:
        return 0;
    }
  });

  const handleRedeem = (reward: Reward & { partner: Partner }) => {
    setSelectedReward(reward);
    setShowConfirmDialog(true);
  };

  const confirmRedeem = async () => {
    if (!selectedReward || !currentDonor) return;

    const result = await redeemMutation.mutateAsync({
      donorId: currentDonor.id,
      rewardId: selectedReward.id,
    });

    if (result.success && result.code) {
      setShowConfirmDialog(false);
      setLastRedemption({
        code: result.code,
        pointsSpent: result.points_spent || selectedReward.points_cost,
        newBalance: result.new_balance || (userPoints - selectedReward.points_cost),
      });
      setShowSuccessDialog(true);
    }
  };

  const uniqueCategories = [...new Set(partners?.map(p => p.category) || [])];

  return (
    <DashboardLayout>
      <Helmet>
        <title>Recompensas | DoaAngola</title>
      </Helmet>

      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Gift className="h-6 w-6 text-primary" />
              Recompensas
            </h1>
            <p className="text-muted-foreground">
              Troque os seus pontos por recompensas exclusivas dos nossos parceiros.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Card className="px-4 py-2">
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4 text-primary" />
                <span className="text-sm text-muted-foreground">Saldo:</span>
                <span className="font-bold text-lg">{userPoints.toLocaleString()}</span>
                <span className="text-sm text-muted-foreground">pts</span>
              </div>
            </Card>
            <Badge variant="outline" className="py-1.5">
              Nível {userLevel}
            </Badge>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="catalog" className="space-y-6">
          <TabsList>
            <TabsTrigger value="catalog" className="flex items-center gap-2">
              <Gift className="h-4 w-4" />
              Catálogo
            </TabsTrigger>
            <TabsTrigger value="my-redemptions" className="flex items-center gap-2">
              <Ticket className="h-4 w-4" />
              Meus Resgates
            </TabsTrigger>
          </TabsList>

          <TabsContent value="catalog" className="space-y-4">
            {/* Filters */}
            <div className="flex flex-col gap-4 md:flex-row md:items-center">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Pesquisar recompensas..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="Categoria" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as categorias</SelectItem>
                  {uniqueCategories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {partnerCategoryLabels[cat as PartnerCategory]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="Ordenar por" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="points_asc">Menor pontuação</SelectItem>
                  <SelectItem value="points_desc">Maior pontuação</SelectItem>
                  <SelectItem value="name">Nome A-Z</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Rewards Grid */}
            {loadingRewards ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <Skeleton key={i} className="h-64 w-full" />
                ))}
              </div>
            ) : filteredRewards && filteredRewards.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredRewards.map((reward) => (
                  <RewardCard
                    key={reward.id}
                    reward={reward}
                    userPoints={userPoints}
                    userLevel={userLevel}
                    onRedeem={handleRedeem}
                    isRedeeming={redeemMutation.isPending && selectedReward?.id === reward.id}
                  />
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                  <Gift className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="font-semibold text-lg">Nenhuma recompensa encontrada</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    {searchQuery || categoryFilter !== "all"
                      ? "Tente ajustar os filtros de pesquisa."
                      : "Ainda não há recompensas disponíveis."}
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="my-redemptions">
            <MyRedemptionsList />
          </TabsContent>
        </Tabs>
      </div>

      {/* Dialogs */}
      <RedeemDialog
        reward={selectedReward}
        open={showConfirmDialog}
        onOpenChange={setShowConfirmDialog}
        onConfirm={confirmRedeem}
        userPoints={userPoints}
        isLoading={redeemMutation.isPending}
      />

      <RedemptionSuccessDialog
        open={showSuccessDialog}
        onOpenChange={setShowSuccessDialog}
        code={lastRedemption?.code || ""}
        reward={selectedReward}
        pointsSpent={lastRedemption?.pointsSpent || 0}
        newBalance={lastRedemption?.newBalance || 0}
      />
    </DashboardLayout>
  );
}
