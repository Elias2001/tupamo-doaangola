import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { QRCodeSVG } from "qrcode.react";
import { Ticket, Copy, ChevronDown, ChevronUp, QrCode, Maximize2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { format, isPast } from "date-fns";
import { pt } from "date-fns/locale";
import { useMyRedemptions, redemptionStatusLabels, redemptionStatusColors, type Redemption } from "@/hooks/useRedemptions";
import { cn } from "@/lib/utils";

function QRCodeDialog({ redemption }: { redemption: Redemption }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Maximize2 className="h-4 w-4" />
          Ampliar QR Code
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-center">Apresente este código</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center space-y-4 py-4">
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <QRCodeSVG
              value={redemption.redemption_code}
              size={250}
              level="H"
              includeMargin
            />
          </div>
          <div className="text-center space-y-2">
            <p className="font-mono text-2xl font-bold tracking-wider">
              {redemption.redemption_code}
            </p>
            <p className="text-lg font-medium">{redemption.reward?.title}</p>
            <p className="text-muted-foreground">{redemption.reward?.partner?.name}</p>
          </div>
          <p className="text-sm text-muted-foreground text-center">
            Válido até {format(new Date(redemption.expires_at), "dd/MM/yyyy", { locale: pt })}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function MyRedemptionsList() {
  const { data: redemptions, isLoading } = useMyRedemptions();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success("Código copiado!");
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>
    );
  }

  if (!redemptions || redemptions.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <Ticket className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="font-semibold text-lg">Nenhum resgate encontrado</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Os seus resgates de recompensas aparecerão aqui.
          </p>
        </CardContent>
      </Card>
    );
  }

  // Separate pending from other redemptions
  const pendingRedemptions = redemptions.filter(
    (r) => r.status === "pending" && !isPast(new Date(r.expires_at))
  );
  const otherRedemptions = redemptions.filter(
    (r) => r.status !== "pending" || isPast(new Date(r.expires_at))
  );

  return (
    <div className="space-y-6">
      {/* Pending Redemptions - Show QR codes prominently */}
      {pendingRedemptions.length > 0 && (
        <div className="space-y-4">
          <h3 className="font-semibold flex items-center gap-2">
            <QrCode className="h-5 w-5 text-primary" />
            Prontos para usar ({pendingRedemptions.length})
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {pendingRedemptions.map((redemption) => (
              <Card key={redemption.id} className="overflow-hidden border-primary/20 bg-primary/5">
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    {/* QR Code - Always visible */}
                    <div className="shrink-0 bg-white p-2 rounded-lg shadow-sm">
                      <QRCodeSVG
                        value={redemption.redemption_code}
                        size={80}
                        level="H"
                      />
                    </div>
                    
                    {/* Details */}
                    <div className="flex-1 min-w-0 space-y-2">
                      <div>
                        <h4 className="font-semibold truncate">
                          {redemption.reward?.title}
                        </h4>
                        <p className="text-sm text-muted-foreground truncate">
                          {redemption.reward?.partner?.name}
                        </p>
                      </div>
                      
                      <div className="flex items-center gap-1">
                        <code className="font-mono text-sm font-bold">
                          {redemption.redemption_code}
                        </code>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-6 w-6"
                          onClick={() => copyCode(redemption.redemption_code)}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">
                          Expira: {format(new Date(redemption.expires_at), "dd/MM/yyyy", { locale: pt })}
                        </span>
                        <QRCodeDialog redemption={redemption} />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Other Redemptions - Collapsible */}
      {otherRedemptions.length > 0 && (
        <div className="space-y-4">
          <h3 className="font-semibold text-muted-foreground">
            Histórico ({otherRedemptions.length})
          </h3>
          {otherRedemptions.map((redemption) => {
            const isExpanded = expandedId === redemption.id;
            const isExpired = redemption.status === "pending" && isPast(new Date(redemption.expires_at));
            const displayStatus = isExpired ? "expired" : redemption.status;

            return (
              <Card key={redemption.id} className="overflow-hidden opacity-75">
                <CardHeader 
                  className="cursor-pointer hover:bg-muted/50 transition-colors py-3"
                  onClick={() => setExpandedId(isExpanded ? null : redemption.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-muted">
                        <Ticket className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div>
                        <CardTitle className="text-sm">
                          {redemption.reward?.title || "Recompensa"}
                        </CardTitle>
                        <p className="text-xs text-muted-foreground">
                          {redemption.reward?.partner?.name}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={cn("text-xs", redemptionStatusColors[displayStatus])}>
                        {redemptionStatusLabels[displayStatus]}
                      </Badge>
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                  </div>
                </CardHeader>

                {isExpanded && (
                  <CardContent className="border-t pt-4 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Código:</span>
                      <code className="font-mono">{redemption.redemption_code}</code>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Pontos gastos:</span>
                      <span className="font-medium">{redemption.points_spent.toLocaleString()} pts</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Resgatado em:</span>
                      <span>{format(new Date(redemption.redeemed_at), "dd/MM/yyyy HH:mm", { locale: pt })}</span>
                    </div>
                    {redemption.used_at && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Utilizado em:</span>
                        <span>{format(new Date(redemption.used_at), "dd/MM/yyyy HH:mm", { locale: pt })}</span>
                      </div>
                    )}
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
