import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle2, XCircle, FileText, Heart, Calendar, MapPin, Droplet, ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface VerificationResult {
  valid: boolean;
  donation?: {
    id: string;
    scheduled_date: string;
    location: string;
    quantity_ml?: number;
  };
  donor?: {
    full_name: string;
    blood_type: string;
    registration_number: string;
    total_donations: number;
  };
  error?: string;
}

// Generate verification code (must match the one in DonationCertificate)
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

export default function VerifyCertificate() {
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<VerificationResult | null>(null);

  const code = searchParams.get("code");
  const id = searchParams.get("id");

  useEffect(() => {
    async function verifyCertificate() {
      if (!code || !id) {
        setResult({ valid: false, error: "Parâmetros de verificação inválidos" });
        setLoading(false);
        return;
      }

      try {
        // Find donation by partial ID
        const { data: donations, error } = await supabase
          .from("donations")
          .select(`
            id,
            scheduled_date,
            location,
            quantity_ml,
            donor_id,
            status,
            donors!inner (
              id,
              blood_type,
              registration_number,
              total_donations,
              user_id,
              profiles:user_id (
                full_name
              )
            )
          `)
          .eq("status", "completed")
          .ilike("id", `${id}%`)
          .limit(1);

        if (error) throw error;

        if (!donations || donations.length === 0) {
          setResult({ valid: false, error: "Certificado não encontrado" });
          setLoading(false);
          return;
        }

        const donation = donations[0];
        const donor = donation.donors as any;
        
        // Verify the code matches
        const expectedCode = generateVerificationCode(
          donation.id,
          donor.id,
          donation.scheduled_date
        );

        if (code !== expectedCode) {
          setResult({ valid: false, error: "Código de verificação inválido" });
          setLoading(false);
          return;
        }

        setResult({
          valid: true,
          donation: {
            id: donation.id,
            scheduled_date: donation.scheduled_date,
            location: donation.location,
            quantity_ml: donation.quantity_ml || undefined,
          },
          donor: {
            full_name: donor.profiles?.full_name || "Doador",
            blood_type: donor.blood_type,
            registration_number: donor.registration_number || "N/A",
            total_donations: donor.total_donations,
          },
        });
      } catch (error) {
        console.error("Verification error:", error);
        setResult({ valid: false, error: "Erro ao verificar certificado" });
      } finally {
        setLoading(false);
      }
    }

    verifyCertificate();
  }, [code, id]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Heart className="h-8 w-8 text-primary fill-primary" />
            <h1 className="text-3xl font-bold text-primary">DoaAngola</h1>
          </div>
          <p className="text-muted-foreground">Verificação de Certificado de Doação</p>
        </div>

        <Card className="shadow-lg">
          <CardHeader className="text-center pb-2">
            <CardTitle className="flex items-center justify-center gap-2">
              <FileText className="h-5 w-5" />
              Resultado da Verificação
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
                <p className="text-muted-foreground">Verificando certificado...</p>
              </div>
            ) : result?.valid ? (
              <div className="space-y-6">
                {/* Success badge */}
                <div className="flex justify-center">
                  <Badge className="bg-green-500 text-white px-4 py-2 text-base gap-2">
                    <CheckCircle2 className="h-5 w-5" />
                    Certificado Válido
                  </Badge>
                </div>

                {/* Donor info */}
                <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground">Doador</p>
                    <p className="text-xl font-bold text-primary">{result.donor?.full_name}</p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className="text-center p-2 bg-background rounded-md">
                      <Droplet className="h-4 w-4 mx-auto text-primary mb-1" />
                      <p className="text-xs text-muted-foreground">Tipo Sanguíneo</p>
                      <p className="font-semibold">{result.donor?.blood_type}</p>
                    </div>
                    <div className="text-center p-2 bg-background rounded-md">
                      <Heart className="h-4 w-4 mx-auto text-primary mb-1" />
                      <p className="text-xs text-muted-foreground">Total Doações</p>
                      <p className="font-semibold">{result.donor?.total_donations}</p>
                    </div>
                  </div>

                  <div className="text-center text-sm text-muted-foreground">
                    Registo: {result.donor?.registration_number}
                  </div>
                </div>

                {/* Donation details */}
                <div className="space-y-2">
                  <h3 className="font-semibold text-center">Detalhes da Doação</h3>
                  
                  <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-md">
                    <Calendar className="h-5 w-5 text-primary flex-shrink-0" />
                    <div>
                      <p className="text-sm text-muted-foreground">Data</p>
                      <p className="font-medium">
                        {result.donation?.scheduled_date && 
                          format(new Date(result.donation.scheduled_date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-md">
                    <MapPin className="h-5 w-5 text-primary flex-shrink-0" />
                    <div>
                      <p className="text-sm text-muted-foreground">Local</p>
                      <p className="font-medium">{result.donation?.location}</p>
                    </div>
                  </div>

                  {result.donation?.quantity_ml && (
                    <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-md">
                      <Droplet className="h-5 w-5 text-primary flex-shrink-0" />
                      <div>
                        <p className="text-sm text-muted-foreground">Quantidade</p>
                        <p className="font-medium">{result.donation.quantity_ml}ml</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Certificate ID */}
                <div className="text-center pt-2 border-t">
                  <p className="text-xs text-muted-foreground">
                    ID do Certificado: <span className="font-mono">{result.donation?.id.slice(0, 8).toUpperCase()}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Código: <span className="font-mono">{code}</span>
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 space-y-4">
                <div className="p-4 bg-destructive/10 rounded-full">
                  <XCircle className="h-12 w-12 text-destructive" />
                </div>
                <div className="text-center">
                  <h3 className="font-semibold text-lg text-destructive">Certificado Inválido</h3>
                  <p className="text-muted-foreground mt-1">{result?.error}</p>
                </div>
                <p className="text-sm text-muted-foreground text-center max-w-xs">
                  Se você acredita que isto é um erro, por favor entre em contacto com o hospital onde realizou a doação.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Back link */}
        <div className="text-center mt-6">
          <Button variant="ghost" asChild>
            <Link to="/" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Voltar ao início
            </Link>
          </Button>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-muted-foreground mt-8">
          © {new Date().getFullYear()} DoaAngola - Sistema de Gestão de Doação de Sangue
        </p>
      </div>
    </div>
  );
}
