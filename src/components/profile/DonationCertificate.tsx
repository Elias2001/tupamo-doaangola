import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FileText, Download, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import jsPDF from "jspdf";
import { toast } from "sonner";
import { QRCodeCanvas } from "qrcode.react";

interface Donation {
  id: string;
  scheduled_date: string;
  location: string;
  status: string;
  quantity_ml?: number;
}

interface DonationCertificateProps {
  donorId: string;
  donorName: string;
  bloodType: string;
  registrationNumber: string;
}

// Generate a verification code from donation details
function generateVerificationCode(donationId: string, donorId: string, date: string): string {
  const data = `${donationId}-${donorId}-${date}`;
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    const char = data.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return `BL-${Math.abs(hash).toString(36).toUpperCase().substring(0, 8)}`;
}

export function DonationCertificate({ 
  donorId, 
  donorName, 
  bloodType, 
  registrationNumber 
}: DonationCertificateProps) {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState<string | null>(null);
  const qrRef = useRef<HTMLDivElement>(null);

  const fetchCompletedDonations = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("donations")
        .select("id, scheduled_date, location, status, quantity_ml")
        .eq("donor_id", donorId)
        .eq("status", "completed")
        .order("scheduled_date", { ascending: false });

      if (error) throw error;
      setDonations(data || []);
    } catch (error) {
      console.error("Error fetching donations:", error);
      toast.error("Erro ao carregar doações");
    } finally {
      setLoading(false);
    }
  };

  const generateCertificate = async (donation: Donation) => {
    setGenerating(donation.id);
    try {
      const verificationCode = generateVerificationCode(donation.id, donorId, donation.scheduled_date);
      const verificationUrl = `${window.location.origin}/verify-certificate?code=${verificationCode}&id=${donation.id.slice(0, 8)}`;
      
      // Create a temporary QR code canvas
      const tempDiv = document.createElement('div');
      tempDiv.style.position = 'absolute';
      tempDiv.style.left = '-9999px';
      document.body.appendChild(tempDiv);
      
      // Render QR code
      const { createRoot } = await import('react-dom/client');
      const root = createRoot(tempDiv);
      
      await new Promise<void>((resolve) => {
        root.render(
          <QRCodeCanvas 
            value={verificationUrl} 
            size={150}
            level="M"
            includeMargin={true}
            id="temp-qr-code"
          />
        );
        setTimeout(resolve, 100);
      });

      const qrCanvas = tempDiv.querySelector('canvas') as HTMLCanvasElement;
      const qrDataUrl = qrCanvas?.toDataURL('image/png') || '';
      
      // Clean up
      root.unmount();
      document.body.removeChild(tempDiv);

      const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4"
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      // Background
      doc.setFillColor(255, 255, 255);
      doc.rect(0, 0, pageWidth, pageHeight, "F");

      // Decorative border
      doc.setDrawColor(185, 28, 28);
      doc.setLineWidth(3);
      doc.rect(10, 10, pageWidth - 20, pageHeight - 20);
      
      // Inner border with pattern
      doc.setLineWidth(0.5);
      doc.rect(15, 15, pageWidth - 30, pageHeight - 30);
      
      // Corner decorations
      const cornerSize = 15;
      doc.setLineWidth(2);
      // Top-left
      doc.line(15, 25, 15 + cornerSize, 25);
      doc.line(25, 15, 25, 15 + cornerSize);
      // Top-right
      doc.line(pageWidth - 15 - cornerSize, 25, pageWidth - 15, 25);
      doc.line(pageWidth - 25, 15, pageWidth - 25, 15 + cornerSize);
      // Bottom-left
      doc.line(15, pageHeight - 25, 15 + cornerSize, pageHeight - 25);
      doc.line(25, pageHeight - 15 - cornerSize, 25, pageHeight - 15);
      // Bottom-right
      doc.line(pageWidth - 15 - cornerSize, pageHeight - 25, pageWidth - 15, pageHeight - 25);
      doc.line(pageWidth - 25, pageHeight - 15 - cornerSize, pageWidth - 25, pageHeight - 15);

      // Header ribbon
      doc.setFillColor(185, 28, 28);
      doc.rect(20, 20, pageWidth - 40, 22, "F");

      // Title
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(22);
      doc.setFont("helvetica", "bold");
      doc.text("CERTIFICADO DE DOAÇÃO DE SANGUE", pageWidth / 2, 34, { align: "center" });

      // DoaAngola logo text
      doc.setTextColor(185, 28, 28);
      doc.setFontSize(28);
      doc.setFont("helvetica", "bold");
      doc.text("DoaAngola", pageWidth / 2, 58, { align: "center" });

      // Subtitle
      doc.setTextColor(102, 102, 102);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text("Programa Nacional de Doação de Sangue", pageWidth / 2, 66, { align: "center" });

      // Certificate text
      doc.setTextColor(51, 51, 51);
      doc.setFontSize(13);
      doc.setFont("helvetica", "normal");
      doc.text("Certificamos que", pageWidth / 2, 82, { align: "center" });

      // Donor name
      doc.setFontSize(24);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(185, 28, 28);
      doc.text(donorName.toUpperCase(), pageWidth / 2, 95, { align: "center" });

      // Line under name
      const nameWidth = doc.getTextWidth(donorName.toUpperCase());
      doc.setLineWidth(0.5);
      doc.setDrawColor(185, 28, 28);
      doc.line((pageWidth - nameWidth) / 2, 98, (pageWidth + nameWidth) / 2, 98);

      // Details row
      doc.setFontSize(11);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(51, 51, 51);
      doc.text(`Registo: ${registrationNumber}  •  Tipo Sanguíneo: ${bloodType}`, pageWidth / 2, 108, { align: "center" });
      
      // Donation details
      const donationDate = format(new Date(donation.scheduled_date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR });
      
      doc.setFontSize(13);
      doc.text("realizou uma doação voluntária de sangue no dia", pageWidth / 2, 122, { align: "center" });
      
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(185, 28, 28);
      doc.text(donationDate, pageWidth / 2, 133, { align: "center" });
      
      doc.setFontSize(12);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(51, 51, 51);
      doc.text(`Local: ${donation.location}`, pageWidth / 2, 144, { align: "center" });

      // QR Code section (right side)
      if (qrDataUrl) {
        const qrSize = 35;
        const qrX = pageWidth - 60;
        const qrY = pageHeight - 70;
        
        // QR code background
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(qrX - 3, qrY - 3, qrSize + 6, qrSize + 14, 2, 2, "F");
        doc.setDrawColor(200, 200, 200);
        doc.setLineWidth(0.3);
        doc.roundedRect(qrX - 3, qrY - 3, qrSize + 6, qrSize + 14, 2, 2, "S");
        
        doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
        
        doc.setFontSize(6);
        doc.setTextColor(102, 102, 102);
        doc.text("Verifique este", qrX + qrSize / 2, qrY + qrSize + 4, { align: "center" });
        doc.text("certificado", qrX + qrSize / 2, qrY + qrSize + 7.5, { align: "center" });
      }

      // Impact message box
      doc.setFillColor(254, 242, 242);
      doc.roundedRect(40, 152, pageWidth - 80, 18, 3, 3, "F");
      doc.setFontSize(11);
      doc.setFont("helvetica", "italic");
      doc.setTextColor(185, 28, 28);
      doc.text("❤️ Sua doação pode salvar até 3 vidas. Obrigado por fazer a diferença!", pageWidth / 2, 163, { align: "center" });

      // Footer info
      const today = format(new Date(), "dd/MM/yyyy 'às' HH:mm");
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(128, 128, 128);
      
      // Verification code
      doc.text(`Código de verificação: ${verificationCode}`, 25, pageHeight - 22);
      doc.text(`ID do Certificado: ${donation.id.slice(0, 8).toUpperCase()}`, 25, pageHeight - 17);
      
      // Issue date
      doc.text(`Emitido em ${today}`, pageWidth - 25, pageHeight - 22, { align: "right" });
      doc.text("Este certificado pode ser verificado em doaangola.ao/verify", pageWidth - 25, pageHeight - 17, { align: "right" });

      // Save
      const fileName = `certificado_doacao_${format(new Date(donation.scheduled_date), "yyyy-MM-dd")}_${verificationCode}.pdf`;
      doc.save(fileName);
      
      toast.success("Certificado gerado com sucesso!");
    } catch (error) {
      console.error("Error generating certificate:", error);
      toast.error("Erro ao gerar certificado");
    } finally {
      setGenerating(null);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Certificados de Doação
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" onClick={fetchCompletedDonations} className="w-full">
              <FileText className="mr-2 h-4 w-4" />
              Ver Certificados Disponíveis
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Certificados de Doação</DialogTitle>
            </DialogHeader>
            
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : donations.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>Nenhuma doação completa encontrada.</p>
                <p className="text-sm">Complete uma doação para receber seu certificado.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[400px] overflow-y-auto">
                {donations.map((donation) => (
                  <div
                    key={donation.id}
                    className="flex items-center justify-between p-3 rounded-lg border bg-card"
                  >
                    <div>
                      <p className="font-medium">
                        {format(new Date(donation.scheduled_date), "dd/MM/yyyy")}
                      </p>
                      <p className="text-sm text-muted-foreground">{donation.location}</p>
                      {donation.quantity_ml && (
                        <p className="text-xs text-muted-foreground">{donation.quantity_ml}ml doados</p>
                      )}
                    </div>
                    <Button
                      size="sm"
                      onClick={() => generateCertificate(donation)}
                      disabled={generating === donation.id}
                    >
                      {generating === donation.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <Download className="h-4 w-4 mr-1" />
                          PDF
                        </>
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </DialogContent>
        </Dialog>
        
        {/* Hidden container for QR code generation */}
        <div ref={qrRef} style={{ position: 'absolute', left: '-9999px' }} />
      </CardContent>
    </Card>
  );
}
