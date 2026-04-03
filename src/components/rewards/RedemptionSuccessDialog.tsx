import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle, Copy, Download } from "lucide-react";
import { toast } from "sonner";
import type { Reward } from "@/hooks/useRewards";
import type { Partner } from "@/hooks/usePartners";

interface RedemptionSuccessDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  code: string;
  reward: (Reward & { partner: Partner }) | null;
  pointsSpent: number;
  newBalance: number;
}

export function RedemptionSuccessDialog({
  open,
  onOpenChange,
  code,
  reward,
  pointsSpent,
  newBalance,
}: RedemptionSuccessDialogProps) {
  const copyCode = () => {
    navigator.clipboard.writeText(code);
    toast.success("Código copiado!");
  };

  const downloadQR = () => {
    const svg = document.getElementById("redemption-qr");
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.drawImage(img, 0, 0);
      const pngFile = canvas.toDataURL("image/png");
      const downloadLink = document.createElement("a");
      downloadLink.download = `resgate-${code}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };

    img.src = "data:image/svg+xml;base64," + btoa(svgData);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-green-600">
            <CheckCircle className="h-6 w-6" />
            Resgate Confirmado!
          </DialogTitle>
          <DialogDescription>
            Apresente este código QR no parceiro para utilizar a sua recompensa.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {reward && (
            <div className="text-center space-y-1">
              <p className="font-semibold">{reward.title}</p>
              <p className="text-sm text-muted-foreground">{reward.partner.name}</p>
            </div>
          )}

          <div className="flex justify-center">
            <div className="bg-white p-4 rounded-lg">
              <QRCodeSVG
                id="redemption-qr"
                value={code}
                size={200}
                level="H"
                includeMargin
              />
            </div>
          </div>

          <div className="text-center space-y-2">
            <p className="text-sm text-muted-foreground">Código de Resgate</p>
            <div className="flex items-center justify-center gap-2">
              <code className="text-2xl font-mono font-bold tracking-wider">
                {code}
              </code>
              <Button variant="ghost" size="icon" onClick={copyCode}>
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="flex justify-center gap-4 text-sm">
            <div className="text-center">
              <p className="text-muted-foreground">Pontos gastos</p>
              <Badge variant="secondary">{pointsSpent.toLocaleString()}</Badge>
            </div>
            <div className="text-center">
              <p className="text-muted-foreground">Novo saldo</p>
              <Badge variant="default">{newBalance.toLocaleString()}</Badge>
            </div>
          </div>

          <p className="text-xs text-center text-muted-foreground">
            Válido por 30 dias a partir de hoje
          </p>

          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={downloadQR}>
              <Download className="h-4 w-4 mr-2" />
              Guardar QR
            </Button>
            <Button className="flex-1" onClick={() => onOpenChange(false)}>
              Fechar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
