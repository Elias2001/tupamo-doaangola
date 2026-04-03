import { useState, useEffect, useRef } from "react";
import { Helmet } from "react-helmet-async";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Gift, Plus, Search, MoreHorizontal, Pencil, Trash2, Power, Building2, ScanLine, Keyboard, Camera, QrCode, CheckCircle2, XCircle, Loader2, User } from "lucide-react";
import { useRewards, useDeleteReward, useUpdateReward, rewardTypeLabels } from "@/hooks/useRewards";
import { usePartners, useDeletePartner, useUpdatePartner, partnerCategoryLabels } from "@/hooks/usePartners";
import { useValidateRedemption } from "@/hooks/useRedemptions";
import { AddRewardDialog } from "@/components/rewards/AddRewardDialog";
import { EditRewardDialog } from "@/components/rewards/EditRewardDialog";
import { DeleteRewardDialog } from "@/components/rewards/DeleteRewardDialog";
import { AddPartnerDialog } from "@/components/partners/AddPartnerDialog";
import { EditPartnerDialog } from "@/components/partners/EditPartnerDialog";
import { DeletePartnerDialog } from "@/components/partners/DeletePartnerDialog";
import { cn } from "@/lib/utils";
import { Html5Qrcode } from "html5-qrcode";
import { toast } from "sonner";
import type { Reward } from "@/hooks/useRewards";
import type { Partner } from "@/hooks/usePartners";

export default function RewardsManagement() {
  const [activeTab, setActiveTab] = useState("rewards");

  return (
    <DashboardLayout>
      <Helmet>
        <title>Programa de Recompensas | DoaAngola</title>
      </Helmet>

      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Gift className="h-6 w-6 text-primary" />
            Programa de Recompensas
          </h1>
          <p className="text-muted-foreground">
            Gerir recompensas, parceiros e validar códigos de resgate.
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:inline-flex">
            <TabsTrigger value="rewards" className="flex items-center gap-2">
              <Gift className="h-4 w-4" />
              <span className="hidden sm:inline">Recompensas</span>
            </TabsTrigger>
            <TabsTrigger value="partners" className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              <span className="hidden sm:inline">Parceiros</span>
            </TabsTrigger>
            <TabsTrigger value="validate" className="flex items-center gap-2">
              <ScanLine className="h-4 w-4" />
              <span className="hidden sm:inline">Validar</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="rewards" className="mt-6">
            <RewardsTab />
          </TabsContent>

          <TabsContent value="partners" className="mt-6">
            <PartnersTab />
          </TabsContent>

          <TabsContent value="validate" className="mt-6">
            <ValidateTab />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}

function RewardsTab() {
  const { data: rewards, isLoading } = useRewards();
  const deleteMutation = useDeleteReward();
  const updateMutation = useUpdateReward();

  const [searchQuery, setSearchQuery] = useState("");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingReward, setEditingReward] = useState<(Reward & { partner: Partner }) | null>(null);
  const [deletingReward, setDeletingReward] = useState<Reward | null>(null);

  const filteredRewards = rewards?.filter(r =>
    r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.partner.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleActive = async (reward: Reward) => {
    await updateMutation.mutateAsync({
      id: reward.id,
      data: { is_active: !reward.is_active },
    });
  };

  return (
    <>
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-4">
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Pesquisar recompensas..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Nova Recompensa
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recompensas ({rewards?.length || 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : filteredRewards && filteredRewards.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Recompensa</TableHead>
                    <TableHead>Parceiro</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Pontos</TableHead>
                    <TableHead>Resgatados</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRewards.map((reward) => (
                    <TableRow key={reward.id}>
                      <TableCell>
                        <div>
                          <span className="font-medium">{reward.title}</span>
                          {reward.discount_percentage && (
                            <Badge variant="secondary" className="ml-2">
                              {reward.discount_percentage}% OFF
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{reward.partner.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {rewardTypeLabels[reward.reward_type]}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium">
                        {reward.points_cost.toLocaleString()} pts
                      </TableCell>
                      <TableCell>
                        {reward.quantity_available !== null ? (
                          <span>
                            {reward.quantity_redeemed}/{reward.quantity_available}
                          </span>
                        ) : (
                          <span>{reward.quantity_redeemed} (∞)</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={reward.is_active ? "default" : "secondary"}>
                          {reward.is_active ? "Activo" : "Inactivo"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setEditingReward(reward)}>
                              <Pencil className="h-4 w-4 mr-2" />
                              Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => toggleActive(reward)}>
                              <Power className="h-4 w-4 mr-2" />
                              {reward.is_active ? "Desactivar" : "Activar"}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={() => setDeletingReward(reward)}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Eliminar
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12">
              <Gift className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold text-lg">Nenhuma recompensa encontrada</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Comece por criar a primeira recompensa.
              </p>
              <Button className="mt-4" onClick={() => setShowAddDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Criar Recompensa
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <AddRewardDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
      />

      <EditRewardDialog
        reward={editingReward}
        open={!!editingReward}
        onOpenChange={(open) => !open && setEditingReward(null)}
      />

      <DeleteRewardDialog
        reward={deletingReward}
        open={!!deletingReward}
        onOpenChange={(open) => !open && setDeletingReward(null)}
        onConfirm={() => {
          if (deletingReward) {
            deleteMutation.mutate(deletingReward.id);
            setDeletingReward(null);
          }
        }}
        isLoading={deleteMutation.isPending}
      />
    </>
  );
}

function PartnersTab() {
  const { data: partners, isLoading } = usePartners();
  const deleteMutation = useDeletePartner();
  const updateMutation = useUpdatePartner();

  const [searchQuery, setSearchQuery] = useState("");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingPartner, setEditingPartner] = useState<Partner | null>(null);
  const [deletingPartner, setDeletingPartner] = useState<Partner | null>(null);

  const filteredPartners = partners?.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.city.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleActive = async (partner: Partner) => {
    await updateMutation.mutateAsync({
      id: partner.id,
      data: { is_active: !partner.is_active },
    });
  };

  return (
    <>
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-4">
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Pesquisar parceiros..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Novo Parceiro
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Parceiros ({partners?.length || 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : filteredPartners && filteredPartners.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead>Cidade</TableHead>
                    <TableHead>Contacto</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPartners.map((partner) => (
                    <TableRow key={partner.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {partner.logo_url ? (
                            <img
                              src={partner.logo_url}
                              alt={partner.name}
                              className="h-8 w-8 rounded object-cover"
                            />
                          ) : (
                            <div className="h-8 w-8 rounded bg-muted flex items-center justify-center">
                              <Building2 className="h-4 w-4 text-muted-foreground" />
                            </div>
                          )}
                          <span className="font-medium">{partner.name}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {partnerCategoryLabels[partner.category]}
                        </Badge>
                      </TableCell>
                      <TableCell>{partner.city}</TableCell>
                      <TableCell>
                        {partner.contact_email || partner.contact_phone || "-"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={partner.is_active ? "default" : "secondary"}>
                          {partner.is_active ? "Activo" : "Inactivo"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setEditingPartner(partner)}>
                              <Pencil className="h-4 w-4 mr-2" />
                              Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => toggleActive(partner)}>
                              <Power className="h-4 w-4 mr-2" />
                              {partner.is_active ? "Desactivar" : "Activar"}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={() => setDeletingPartner(partner)}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Eliminar
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12">
              <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold text-lg">Nenhum parceiro encontrado</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Comece por adicionar o primeiro parceiro.
              </p>
              <Button className="mt-4" onClick={() => setShowAddDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Parceiro
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <AddPartnerDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
      />

      <EditPartnerDialog
        partner={editingPartner}
        open={!!editingPartner}
        onOpenChange={(open) => !open && setEditingPartner(null)}
      />

      <DeletePartnerDialog
        partner={deletingPartner}
        open={!!deletingPartner}
        onOpenChange={(open) => !open && setDeletingPartner(null)}
        onConfirm={() => {
          if (deletingPartner) {
            deleteMutation.mutate(deletingPartner.id);
            setDeletingPartner(null);
          }
        }}
        isLoading={deleteMutation.isPending}
      />
    </>
  );
}

function ValidateTab() {
  const [code, setCode] = useState("");
  const [validationResult, setValidationResult] = useState<{
    success: boolean;
    error?: string;
    reward_title?: string;
    partner_name?: string;
    donor_name?: string;
    points_spent?: number;
  } | null>(null);
  const [scannerActive, setScannerActive] = useState(false);
  const [inputMode, setInputMode] = useState<"manual" | "camera">("manual");
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const scannerContainerId = "qr-reader-validate";

  const validateMutation = useValidateRedemption();

  useEffect(() => {
    return () => {
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  const startScanner = async () => {
    try {
      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode(scannerContainerId);
      }

      await scannerRef.current.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        async (decodedText) => {
          await stopScanner();
          
          let extractedCode = decodedText;
          
          if (decodedText.includes("BL-")) {
            const match = decodedText.match(/BL-[A-Z0-9]{8}/i);
            if (match) {
              extractedCode = match[0].toUpperCase();
            }
          }
          
          setCode(extractedCode.toUpperCase());
          toast.success("Código lido com sucesso!");
          
          const result = await validateMutation.mutateAsync({ code: extractedCode.toUpperCase() });
          setValidationResult(result);
          
          if (result.success) {
            setCode("");
          }
        },
        () => {}
      );
      
      setScannerActive(true);
    } catch (error) {
      console.error("Error starting scanner:", error);
      toast.error("Não foi possível aceder à câmara. Verifique as permissões.");
      setInputMode("manual");
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current?.isScanning) {
      await scannerRef.current.stop();
    }
    setScannerActive(false);
  };

  const handleModeChange = async (mode: "manual" | "camera") => {
    if (mode === "camera") {
      setInputMode("camera");
      setTimeout(() => startScanner(), 100);
    } else {
      await stopScanner();
      setInputMode("manual");
    }
  };

  const handleValidate = async () => {
    if (!code.trim()) return;

    const result = await validateMutation.mutateAsync({ code: code.trim().toUpperCase() });
    setValidationResult(result);
    
    if (result.success) {
      setCode("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleValidate();
    }
  };

  const resetValidation = async () => {
    setValidationResult(null);
    setCode("");
    if (inputMode === "camera") {
      setTimeout(() => startScanner(), 100);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        <Button
          variant={inputMode === "manual" ? "default" : "outline"}
          onClick={() => handleModeChange("manual")}
          className="flex-1 sm:flex-none"
        >
          <Keyboard className="h-4 w-4 mr-2" />
          Digitar Código
        </Button>
        <Button
          variant={inputMode === "camera" ? "default" : "outline"}
          onClick={() => handleModeChange("camera")}
          className="flex-1 sm:flex-none"
        >
          <Camera className="h-4 w-4 mr-2" />
          Ler QR Code
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {inputMode === "manual" ? (
                <>
                  <Keyboard className="h-5 w-5" />
                  Inserir Código
                </>
              ) : (
                <>
                  <Camera className="h-5 w-5" />
                  Scanner QR Code
                </>
              )}
            </CardTitle>
            <CardDescription>
              {inputMode === "manual" 
                ? "Digite o código de 10 caracteres (ex: BL-A1B2C3D4)"
                : "Aponte a câmara para o código QR do doador"
              }
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {inputMode === "manual" ? (
              <>
                <div className="flex gap-2">
                  <Input
                    placeholder="BL-XXXXXXXX"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    onKeyDown={handleKeyDown}
                    className="font-mono text-lg tracking-wider"
                    maxLength={11}
                  />
                  <Button 
                    onClick={handleValidate} 
                    disabled={!code.trim() || validateMutation.isPending}
                  >
                    {validateMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      "Validar"
                    )}
                  </Button>
                </div>

                <Button 
                  variant="ghost" 
                  className="w-full text-muted-foreground"
                  onClick={() => handleModeChange("camera")}
                >
                  <QrCode className="h-4 w-4 mr-2" />
                  Ou utilize a câmara para ler QR Code
                </Button>
              </>
            ) : (
              <div className="space-y-4">
                <div 
                  id={scannerContainerId} 
                  className="w-full aspect-square max-w-[300px] mx-auto rounded-lg overflow-hidden bg-muted"
                />
                
                {scannerActive && (
                  <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                    <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse" />
                    <span>Câmara activa - aponte para o QR Code</span>
                  </div>
                )}

                {validateMutation.isPending && (
                  <div className="flex items-center justify-center gap-2 text-sm">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>A validar código...</span>
                  </div>
                )}

                <Button 
                  variant="ghost" 
                  className="w-full text-muted-foreground"
                  onClick={() => handleModeChange("manual")}
                >
                  <Keyboard className="h-4 w-4 mr-2" />
                  Ou digite o código manualmente
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className={cn(
          "transition-all duration-300",
          validationResult?.success && "border-green-500 bg-green-50 dark:bg-green-950/20",
          validationResult && !validationResult.success && "border-destructive bg-destructive/10"
        )}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {validationResult?.success ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  <span className="text-green-600">Código Válido!</span>
                </>
              ) : validationResult && !validationResult.success ? (
                <>
                  <XCircle className="h-5 w-5 text-destructive" />
                  <span className="text-destructive">Código Inválido</span>
                </>
              ) : (
                <>
                  <Gift className="h-5 w-5" />
                  <span>Resultado</span>
                </>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!validationResult ? (
              <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
                <QrCode className="h-12 w-12 mb-4 opacity-30" />
                <p>
                  {inputMode === "camera" 
                    ? "A aguardar leitura do QR Code..."
                    : "Insira um código para validar"
                  }
                </p>
              </div>
            ) : validationResult.success ? (
              <div className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Gift className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">Recompensa:</span>
                    <span className="font-medium">{validationResult.reward_title}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">Doador:</span>
                    <span className="font-medium">{validationResult.donor_name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">Parceiro:</span>
                    <span className="font-medium">{validationResult.partner_name}</span>
                  </div>
                </div>
                
                <Badge variant="default" className="bg-green-600">
                  ✓ Marcado como utilizado
                </Badge>

                <Button onClick={resetValidation} variant="outline" className="w-full mt-4">
                  Validar Outro Código
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-destructive">{validationResult.error}</p>
                <Button onClick={resetValidation} variant="outline" className="w-full">
                  Tentar Novamente
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Como funciona?</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
            <li>O doador apresenta o código de resgate (QR Code no ecrã do telemóvel)</li>
            <li>Utilize a câmara para ler o QR Code ou digite o código manualmente</li>
            <li>O sistema valida automaticamente se o código é válido</li>
            <li>Se válido, o código será automaticamente marcado como utilizado</li>
            <li>Conceda o benefício ao doador conforme a recompensa indicada</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
