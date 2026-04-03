import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileText, FileSpreadsheet, Download, Droplet, Heart, Users, Building2 } from "lucide-react";
import { toast } from "sonner";
import { useOrganizations } from "@/hooks/useOrganizations";
import {
  exportDonationsPDF, exportDonationsXLS,
  exportStockPDF, exportStockXLS,
  exportRequestsPDF, exportRequestsXLS,
  exportDonorsPDF, exportDonorsXLS,
  type ReportFilters,
} from "@/lib/reportGenerators";

const reportTypes = [
  { id: "donations", label: "Doações", icon: Heart, description: "Relatório completo de doações realizadas", color: "text-red-500" },
  { id: "stock", label: "Estoque de Sangue", icon: Droplet, description: "Estado atual do estoque por tipo sanguíneo", color: "text-blue-500" },
  { id: "requests", label: "Pedidos Hospitalares", icon: Building2, description: "Pedidos de sangue por hospitais e urgência", color: "text-amber-500" },
  { id: "donors", label: "Doadores", icon: Users, description: "Lista de doadores com dados completos", color: "text-emerald-500" },
] as const;

export default function Reports() {
  const [loading, setLoading] = useState<string | null>(null);
  const [filters, setFilters] = useState<ReportFilters>({});
  const orgsQuery = useOrganizations();
  const organizations = orgsQuery.data || [];

  const handleExport = async (reportId: string, format: "pdf" | "xls") => {
    const key = `${reportId}-${format}`;
    setLoading(key);
    try {
      const exportMap: Record<string, Record<string, (f: ReportFilters) => Promise<void>>> = {
        donations: { pdf: exportDonationsPDF, xls: exportDonationsXLS },
        stock: { pdf: exportStockPDF, xls: exportStockXLS },
        requests: { pdf: exportRequestsPDF, xls: exportRequestsXLS },
        donors: { pdf: exportDonorsPDF, xls: exportDonorsXLS },
      };
      await exportMap[reportId][format](filters);
      toast.success(`Relatório exportado com sucesso em ${format.toUpperCase()}!`);
    } catch (err: any) {
      console.error(err);
      toast.error("Erro ao gerar relatório: " + (err.message || "Erro desconhecido"));
    } finally {
      setLoading(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Relatórios</h1>
          <p className="text-muted-foreground">Gere relatórios em PDF ou Excel para análise estatística</p>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Filtros</CardTitle>
            <CardDescription>Aplique filtros antes de gerar os relatórios</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label>Data Início</Label>
                <Input
                  type="date"
                  value={filters.startDate || ""}
                  onChange={(e) => setFilters({ ...filters, startDate: e.target.value || undefined })}
                />
              </div>
              <div className="space-y-2">
                <Label>Data Fim</Label>
                <Input
                  type="date"
                  value={filters.endDate || ""}
                  onChange={(e) => setFilters({ ...filters, endDate: e.target.value || undefined })}
                />
              </div>
              <div className="space-y-2">
                <Label>Organização</Label>
                <Select
                  value={filters.organizationId || "all"}
                  onValueChange={(v) => setFilters({ ...filters, organizationId: v === "all" ? undefined : v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Todas" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover">
                    <SelectItem value="all">Todas</SelectItem>
                    {(organizations || []).map((org) => (
                      <SelectItem key={org.id} value={org.id}>{org.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Report Cards */}
        <div className="grid gap-4 md:grid-cols-2">
          {reportTypes.map((report) => (
            <Card key={report.id} className="flex flex-col">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <report.icon className={`h-5 w-5 ${report.color}`} />
                  {report.label}
                </CardTitle>
                <CardDescription>{report.description}</CardDescription>
              </CardHeader>
              <CardContent className="mt-auto flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  disabled={loading !== null}
                  onClick={() => handleExport(report.id, "pdf")}
                >
                  {loading === `${report.id}-pdf` ? (
                    <Download className="h-4 w-4 mr-2 animate-bounce" />
                  ) : (
                    <FileText className="h-4 w-4 mr-2" />
                  )}
                  PDF
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  disabled={loading !== null}
                  onClick={() => handleExport(report.id, "xls")}
                >
                  {loading === `${report.id}-xls` ? (
                    <Download className="h-4 w-4 mr-2 animate-bounce" />
                  ) : (
                    <FileSpreadsheet className="h-4 w-4 mr-2" />
                  )}
                  Excel
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
