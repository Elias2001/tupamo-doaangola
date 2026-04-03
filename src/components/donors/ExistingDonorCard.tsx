import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2, AlertCircle, User, Building2, Calendar } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { SearchedDonor } from "@/hooks/useDonorSearch";

interface ExistingDonorCardProps {
  donor: SearchedDonor;
  onRegisterVisit: () => void;
  onCreateNew: () => void;
  loading?: boolean;
}

export function ExistingDonorCard({
  donor,
  onRegisterVisit,
  onCreateNew,
  loading,
}: ExistingDonorCardProps) {
  return (
    <Card className="border-primary/20 bg-primary/5">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <AlertCircle className="h-5 w-5 text-primary" />
          <CardTitle className="text-base">Doador encontrado no sistema!</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-start gap-4 p-3 bg-background rounded-lg border">
          <div className="p-2 rounded-full bg-primary/10">
            <User className="h-6 w-6 text-primary" />
          </div>
          <div className="flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-semibold">{donor.full_name}</span>
              <Badge variant="outline" className="text-xs">
                {donor.blood_type}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">{donor.email}</p>
            {donor.phone && (
              <p className="text-sm text-muted-foreground">{donor.phone}</p>
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              {donor.is_eligible ? (
                <Badge className="bg-success/10 text-success border-success/20">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  Elegível para doar
                </Badge>
              ) : (
                <Badge variant="destructive">
                  <AlertCircle className="h-3 w-3 mr-1" />
                  Temporariamente inapto
                </Badge>
              )}
              <Badge variant="secondary">
                {donor.total_donations} doação{donor.total_donations !== 1 ? "ões" : ""}
              </Badge>
            </div>

            {donor.registered_org_name && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground pt-1">
                <Building2 className="h-3 w-3" />
                Registado em: {donor.registered_org_name}
              </div>
            )}

            {donor.last_donation_date && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Calendar className="h-3 w-3" />
                Última doação:{" "}
                {format(new Date(donor.last_donation_date), "dd/MM/yyyy", {
                  locale: ptBR,
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <Button
            onClick={onRegisterVisit}
            disabled={loading}
            className="flex-1"
          >
            Registar Visita neste Hospital
          </Button>
          <Button variant="outline" onClick={onCreateNew} className="flex-1">
            Não é este doador
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
