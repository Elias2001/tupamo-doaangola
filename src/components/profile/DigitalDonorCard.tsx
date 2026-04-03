import { useState, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Heart, RotateCw, Download, Share2, QrCode, CheckCircle2, Clock } from "lucide-react";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { cn } from "@/lib/utils";
import jsPDF from "jspdf";
import { toast } from "sonner";
import { QRCodeSVG } from "qrcode.react";

interface DonorData {
  id: string;
  registration_number: string | null;
  blood_type: string;
  date_of_birth: string;
  gender: string;
  city: string;
  address: string | null;
  profession: string | null;
  total_donations: number;
  points: number;
  is_eligible: boolean;
  blood_type_verified: boolean | null;
  card_issued_at: string | null;
  card_issued_location: string | null;
  created_at: string;
}

interface ProfileData {
  full_name: string;
  phone: string | null;
  email: string;
}

interface Donation {
  id: string;
  scheduled_date: string;
  location: string;
  status: string;
  quantity_ml?: number;
}

interface DigitalDonorCardProps {
  donor: DonorData;
  profile: ProfileData;
  donations?: Donation[];
}

export function DigitalDonorCard({ donor, profile, donations = [] }: DigitalDonorCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [showQRDialog, setShowQRDialog] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  // Generate verification URL for QR code
  const verificationUrl = `${window.location.origin}/verify-donor/${donor.id}`;
  
  // Generate verification data for QR code (JSON with donor info)
  const qrData = JSON.stringify({
    id: donor.id,
    reg: donor.registration_number,
    name: profile.full_name,
    blood: donor.blood_type,
    verified: donor.blood_type_verified,
    donations: donor.total_donations,
    url: verificationUrl,
  });

  const completedDonations = donations.filter(d => d.status === "completed").slice(0, 6);
  const totalQuantity = completedDonations.reduce((sum, d) => sum + (d.quantity_ml || 450), 0);

  const formatDate = (dateStr: string) => {
    try {
      return format(new Date(dateStr), "dd/MM/yyyy", { locale: pt });
    } catch {
      return dateStr;
    }
  };

  const formatGender = (gender: string) => {
    return gender === "male" ? "M" : "F";
  };

  const donorSince = () => {
    try {
      return format(new Date(donor.created_at), "MM/yyyy", { locale: pt });
    } catch {
      return "";
    }
  };

  const handleDownloadPDF = async () => {
    try {
      const pdf = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: [85.6, 53.98], // Credit card size
      });

      // Front side
      pdf.setFillColor(127, 29, 29); // Dark red
      pdf.rect(0, 0, 85.6, 53.98, "F");
      
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(8);
      pdf.text("CARTÃO DE DOADOR BENÉVOLO DE SANGUE", 42.8, 6, { align: "center" });
      
      pdf.setFontSize(6);
      pdf.text(`Nº: ${donor.registration_number || "N/A"}`, 5, 12);
      pdf.text(`GRUPO: ${donor.blood_type}`, 65, 12);
      
      pdf.setDrawColor(255, 255, 255);
      pdf.line(5, 14, 80.6, 14);
      
      pdf.setFontSize(7);
      pdf.text(`Nome: ${profile.full_name}`, 5, 19);
      pdf.text(`Profissão: ${donor.profession || "N/A"}`, 5, 24);
      pdf.text(`Data Nasc.: ${formatDate(donor.date_of_birth)}`, 5, 29);
      pdf.text(`Morada: ${donor.city}${donor.address ? `, ${donor.address}` : ""}`, 5, 34);
      pdf.text(`Tel: ${profile.phone || "N/A"}`, 5, 39);
      pdf.text(`Género: ${formatGender(donor.gender)}`, 65, 39);
      
      pdf.line(5, 41, 80.6, 41);
      
      pdf.setFontSize(6);
      pdf.text(`Doador desde: ${donorSince()}`, 5, 46);
      
      if (donor.blood_type_verified) {
        pdf.text("✓ Verificado pelo Hospital", 5, 50);
      }

      if (donor.card_issued_at) {
        pdf.text(`Emitido em ${donor.card_issued_location || "Luanda"} aos ${formatDate(donor.card_issued_at)}`, 42.8, 50, { align: "center" });
      }

      // Add new page for back side
      pdf.addPage([85.6, 53.98], "landscape");
      pdf.setFillColor(254, 242, 242); // Light red bg
      pdf.rect(0, 0, 85.6, 53.98, "F");
      
      pdf.setTextColor(127, 29, 29);
      pdf.setFontSize(7);
      pdf.text("HISTÓRICO DE COLHEITAS", 42.8, 6, { align: "center" });
      
      pdf.setFontSize(5);
      pdf.setTextColor(0, 0, 0);
      pdf.text("Data", 5, 11);
      pdf.text("Qtd (ml)", 30, 11);
      pdf.text("Local", 50, 11);
      
      pdf.setDrawColor(127, 29, 29);
      pdf.line(5, 12, 80.6, 12);
      
      let yPos = 16;
      completedDonations.slice(0, 5).forEach((donation) => {
        pdf.text(formatDate(donation.scheduled_date), 5, yPos);
        pdf.text(String(donation.quantity_ml || 450), 30, yPos);
        pdf.text(donation.location.substring(0, 25), 50, yPos);
        yPos += 4;
      });
      
      pdf.line(5, 40, 80.6, 40);
      
      pdf.setFontSize(6);
      pdf.text(`Total: ${donor.total_donations} doações • ${totalQuantity}ml`, 5, 46);
      
      pdf.setFontSize(5);
      pdf.text("Sistema DoaAngola", 42.8, 52, { align: "center" });

      pdf.save(`cartao-doador-${donor.registration_number || donor.id}.pdf`);
      toast.success("Cartão PDF gerado com sucesso!");
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast.error("Erro ao gerar PDF");
    }
  };

  const handleShare = async () => {
    const shareData = {
      title: "Meu Cartão de Doador",
      text: `Sou doador de sangue tipo ${donor.blood_type}! Nº de registo: ${donor.registration_number || "N/A"}. Já fiz ${donor.total_donations} doações e ajudei a salvar vidas. Doe sangue você também!`,
      url: window.location.href,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareData.text);
        toast.success("Texto copiado para a área de transferência!");
      }
    } catch (error) {
      console.error("Error sharing:", error);
    }
  };

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-4 space-y-4">
        {/* Card Container with Flip Effect */}
        <div 
          ref={cardRef}
          className="relative w-full aspect-[1.586/1] max-w-md mx-auto cursor-pointer"
          style={{ perspective: "1000px" }}
          onClick={() => setIsFlipped(!isFlipped)}
        >
          <div
            className={cn(
              "relative w-full h-full transition-transform duration-700",
              "preserve-3d"
            )}
            style={{ 
              transformStyle: "preserve-3d",
              transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
            }}
          >
            {/* Front Side */}
            <div
              className="absolute inset-0 w-full h-full rounded-xl p-4 shadow-2xl"
              style={{ 
                backfaceVisibility: "hidden",
                background: "linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(0 72% 25%) 100%)",
              }}
            >
              <div className="h-full flex flex-col text-white">
                {/* Header */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Heart className="h-5 w-5 fill-white" />
                    <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wide">
                      Cartão de Doador Benévolo de Sangue
                    </span>
                  </div>
                  {donor.blood_type_verified && (
                    <CheckCircle2 className="h-4 w-4 text-green-300" />
                  )}
                </div>

                {/* Registration and Blood Type */}
                <div className="flex justify-between items-start mb-2 border-b border-white/20 pb-2">
                  <div>
                    <p className="text-[9px] uppercase opacity-75">Nº Registo</p>
                    <p className="text-sm sm:text-base font-bold">{donor.registration_number || "Pendente"}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[9px] uppercase opacity-75">Grupo</p>
                    <p className="text-xl sm:text-2xl font-bold">{donor.blood_type}</p>
                  </div>
                </div>

                {/* Personal Info */}
                <div className="flex-1 grid grid-cols-2 gap-x-4 gap-y-1 text-[9px] sm:text-[10px]">
                  <div className="col-span-2">
                    <span className="opacity-75">Nome: </span>
                    <span className="font-medium">{profile.full_name}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="opacity-75">Profissão: </span>
                    <span className="font-medium">{donor.profession || "N/A"}</span>
                  </div>
                  <div>
                    <span className="opacity-75">Data Nasc.: </span>
                    <span className="font-medium">{formatDate(donor.date_of_birth)}</span>
                  </div>
                  <div>
                    <span className="opacity-75">Género: </span>
                    <span className="font-medium">{formatGender(donor.gender)}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="opacity-75">Morada: </span>
                    <span className="font-medium">{donor.city}{donor.address ? `, ${donor.address}` : ""}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="opacity-75">Tel: </span>
                    <span className="font-medium">{profile.phone || "N/A"}</span>
                  </div>
                </div>

                {/* Footer */}
                <div className="flex justify-between items-end border-t border-white/20 pt-2 mt-2">
                  <div className="text-[8px] sm:text-[9px]">
                    <p className="opacity-75">Doador desde: {donorSince()}</p>
                    {donor.card_issued_at && (
                      <p className="opacity-75">
                        Emitido em {donor.card_issued_location || "Luanda"} aos {formatDate(donor.card_issued_at)}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    {donor.blood_type_verified ? (
                      <span className="text-[8px] bg-green-500/20 text-green-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" />
                        Verificado
                      </span>
                    ) : (
                      <span className="text-[8px] bg-yellow-500/20 text-yellow-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Pendente
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Back Side */}
            <div
              className="absolute inset-0 w-full h-full rounded-xl p-4 shadow-2xl bg-gradient-to-br from-rose-50 to-rose-100 dark:from-rose-950 dark:to-rose-900"
              style={{ 
                backfaceVisibility: "hidden",
                transform: "rotateY(180deg)",
              }}
            >
              <div className="h-full flex flex-col text-rose-900 dark:text-rose-100">
                {/* Header */}
                <div className="flex items-center justify-center gap-2 mb-2 border-b border-rose-300 dark:border-rose-700 pb-2">
                  <Heart className="h-4 w-4 text-primary" />
                  <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wide">
                    Histórico de Colheitas
                  </span>
                </div>

                {/* Donations and QR Section */}
                <div className="flex-1 flex gap-2 overflow-hidden">
                  {/* Donations List */}
                  <div className="flex-1 overflow-hidden">
                    {completedDonations.length > 0 ? (
                      <>
                        <div className="grid grid-cols-3 gap-1 text-[7px] sm:text-[8px] font-semibold uppercase opacity-75 mb-1 px-1">
                          <span>Data</span>
                          <span>Qtd</span>
                          <span>Local</span>
                        </div>
                        <div className="space-y-0.5">
                          {completedDonations.slice(0, 4).map((donation) => (
                            <div 
                              key={donation.id} 
                              className="grid grid-cols-3 gap-1 text-[7px] sm:text-[8px] bg-white/50 dark:bg-black/20 rounded px-1 py-0.5"
                            >
                              <span>{formatDate(donation.scheduled_date)}</span>
                              <span>{donation.quantity_ml || 450}</span>
                              <span className="truncate">{donation.location}</span>
                            </div>
                          ))}
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center justify-center h-full">
                        <p className="text-[9px] opacity-50">Sem doações</p>
                      </div>
                    )}
                  </div>
                  
                  {/* QR Code */}
                  <div 
                    className="flex flex-col items-center justify-center p-1 bg-white rounded-lg cursor-pointer hover:scale-105 transition-transform"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowQRDialog(true);
                    }}
                  >
                    <QRCodeSVG 
                      value={qrData}
                      size={60}
                      level="M"
                      includeMargin={false}
                    />
                    <span className="text-[6px] text-rose-900 mt-0.5 font-medium">VERIFICAR</span>
                  </div>
                </div>

                {/* Summary */}
                <div className="border-t border-rose-300 dark:border-rose-700 pt-1 mt-1">
                  <div className="flex justify-between items-center text-[8px] sm:text-[9px]">
                    <span className="font-semibold">
                      Total: {donor.total_donations} doações • {totalQuantity}ml
                    </span>
                    <span className="opacity-50">DoaAngola</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* QR Code Dialog */}
        <Dialog open={showQRDialog} onOpenChange={setShowQRDialog}>
          <DialogContent className="max-w-sm" onClick={(e) => e.stopPropagation()}>
            <DialogHeader>
              <DialogTitle className="text-center">QR Code de Verificação</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col items-center gap-4 py-4">
              <div className="bg-white p-4 rounded-xl shadow-lg">
                <QRCodeSVG 
                  value={qrData}
                  size={200}
                  level="H"
                  includeMargin={true}
                />
              </div>
              <div className="text-center space-y-2">
                <p className="text-sm text-muted-foreground">
                  Escaneie este código para verificar a autenticidade do cartão
                </p>
                <div className="bg-muted p-3 rounded-lg text-xs space-y-1">
                  <p><strong>Nº Registo:</strong> {donor.registration_number || "Pendente"}</p>
                  <p><strong>Nome:</strong> {profile.full_name}</p>
                  <p><strong>Tipo Sanguíneo:</strong> {donor.blood_type}</p>
                  <p><strong>Total Doações:</strong> {donor.total_donations}</p>
                  <p className="flex items-center justify-center gap-1">
                    <strong>Status:</strong>
                    {donor.blood_type_verified ? (
                      <span className="text-green-600 flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" /> Verificado
                      </span>
                    ) : (
                      <span className="text-yellow-600 flex items-center gap-1">
                        <Clock className="h-3 w-3" /> Pendente
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Flip Hint */}
        <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <RotateCw className="h-3 w-3" />
          <span>Toque no cartão para virar</span>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-2 justify-center">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleDownloadPDF}
            className="gap-2"
          >
            <Download className="h-4 w-4" />
            Baixar PDF
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => setShowQRDialog(true)}
            className="gap-2"
          >
            <QrCode className="h-4 w-4" />
            QR Code
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleShare}
            className="gap-2"
          >
            <Share2 className="h-4 w-4" />
            Partilhar
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
