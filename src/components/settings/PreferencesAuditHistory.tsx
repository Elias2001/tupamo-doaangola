import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { History, Mail, Smartphone, AlertTriangle, MapPin, ChevronDown, ChevronUp, Shield, Download } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { jsPDF } from "jspdf";
import { toast } from "sonner";

interface AuditRecord {
  id: string;
  action: string;
  old_values: unknown;
  new_values: unknown;
  changed_fields: string[] | null;
  created_at: string;
}

const FIELD_LABELS: Record<string, { label: string; icon: any }> = {
  email_enabled: { label: "Email", icon: Mail },
  push_enabled: { label: "Push", icon: Smartphone },
  urgency_filter: { label: "Filtro de urgência", icon: AlertTriangle },
  max_distance_km: { label: "Distância máxima", icon: MapPin },
};

const formatValue = (field: string, value: any): string => {
  if (value === null || value === undefined) return "Não definido";
  
  if (field === "email_enabled" || field === "push_enabled") {
    return value ? "Ativado" : "Desativado";
  }
  
  if (field === "urgency_filter") {
    const labels: Record<string, string> = {
      all: "Todos os pedidos",
      high: "Apenas urgentes e críticos",
      critical: "Apenas críticos",
    };
    return labels[value] || value;
  }
  
  if (field === "max_distance_km") {
    return value === null ? "Sem limite" : `${value} km`;
  }
  
  return String(value);
};

const getActionBadge = (action: string) => {
  switch (action) {
    case "insert":
      return <Badge variant="default" className="bg-green-500">Criação</Badge>;
    case "update":
      return <Badge variant="default" className="bg-blue-500">Alteração</Badge>;
    case "delete":
      return <Badge variant="destructive">Remoção</Badge>;
    default:
      return <Badge variant="secondary">{action}</Badge>;
  }
};

const getActionText = (action: string): string => {
  switch (action) {
    case "insert": return "Criação";
    case "update": return "Alteração";
    case "delete": return "Remoção";
    default: return action;
  }
};

export function PreferencesAuditHistory() {
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState<AuditRecord[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const exportToPDF = async () => {
    if (records.length === 0) {
      toast.error("Não há registros para exportar");
      return;
    }

    setExporting(true);
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 20;
      let yPosition = 20;

      // Header
      doc.setFontSize(18);
      doc.setFont("helvetica", "bold");
      doc.text("Histórico de Preferências de Notificação", margin, yPosition);
      yPosition += 10;
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text("Relatório de Auditoria LGPD", margin, yPosition);
      yPosition += 15;

      // User info
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.text("Informações do Titular:", margin, yPosition);
      yPosition += 6;
      
      doc.setFont("helvetica", "normal");
      doc.text(`Nome: ${profile?.full_name || "Não informado"}`, margin, yPosition);
      yPosition += 5;
      doc.text(`Email: ${profile?.email || "Não informado"}`, margin, yPosition);
      yPosition += 5;
      doc.text(`Data de geração: ${format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}`, margin, yPosition);
      yPosition += 15;

      // Records
      doc.setFont("helvetica", "bold");
      doc.text(`Total de registros: ${records.length}`, margin, yPosition);
      yPosition += 10;

      // Table header
      doc.setFillColor(240, 240, 240);
      doc.rect(margin, yPosition - 4, pageWidth - margin * 2, 8, "F");
      doc.setFontSize(9);
      doc.text("Data/Hora", margin + 2, yPosition);
      doc.text("Ação", margin + 45, yPosition);
      doc.text("Campo", margin + 70, yPosition);
      doc.text("Valor Anterior", margin + 100, yPosition);
      doc.text("Novo Valor", margin + 140, yPosition);
      yPosition += 8;

      doc.setFont("helvetica", "normal");

      for (const record of records) {
        const dateStr = format(new Date(record.created_at), "dd/MM/yy HH:mm");
        const actionStr = getActionText(record.action);
        
        if (record.changed_fields && record.changed_fields.length > 0) {
          for (const field of record.changed_fields) {
            const fieldInfo = FIELD_LABELS[field];
            if (!fieldInfo) continue;

            const oldValues = record.old_values as Record<string, unknown> | null;
            const newValues = record.new_values as Record<string, unknown> | null;
            const oldValue = formatValue(field, oldValues?.[field]);
            const newValue = formatValue(field, newValues?.[field]);

            // Check if we need a new page
            if (yPosition > 270) {
              doc.addPage();
              yPosition = 20;
            }

            doc.text(dateStr, margin + 2, yPosition);
            doc.text(actionStr, margin + 45, yPosition);
            doc.text(fieldInfo.label, margin + 70, yPosition);
            doc.text(oldValue.substring(0, 18), margin + 100, yPosition);
            doc.text(newValue.substring(0, 18), margin + 140, yPosition);
            yPosition += 6;
          }
        }
        yPosition += 2;
      }

      // Footer
      yPosition += 10;
      if (yPosition > 260) {
        doc.addPage();
        yPosition = 20;
      }

      doc.setFontSize(8);
      doc.setFont("helvetica", "italic");
      const lgpdText = [
        "LGPD - Lei Geral de Proteção de Dados (Lei nº 13.709/2018)",
        "Este documento contém o histórico completo de alterações das preferências de comunicação do titular.",
        "Os dados são mantidos para fins de auditoria e transparência, conforme exigido pela legislação.",
        "Este relatório foi gerado automaticamente pelo sistema DoaAngola."
      ];
      
      for (const line of lgpdText) {
        doc.text(line, margin, yPosition);
        yPosition += 4;
      }

      // Save PDF
      const fileName = `historico-preferencias-lgpd-${format(new Date(), "yyyy-MM-dd-HHmm")}.pdf`;
      doc.save(fileName);
      
      toast.success("PDF exportado com sucesso!");
    } catch (error) {
      console.error("Error exporting PDF:", error);
      toast.error("Erro ao exportar PDF");
    } finally {
      setExporting(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchAuditHistory();
    }
  }, [user]);

  const fetchAuditHistory = async () => {
    try {
      const { data, error } = await supabase
        .from('notification_preferences_audit')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setRecords(data || []);
    } catch (error) {
      console.error('Error fetching audit history:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="text-center text-muted-foreground">Carregando histórico...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                <div>
                  <CardTitle className="text-base">Histórico de Alterações (LGPD)</CardTitle>
                  <CardDescription className="text-sm">
                    Registro de todas as alterações nas suas preferências de notificação
                  </CardDescription>
                </div>
              </div>
              <Button variant="ghost" size="sm">
                {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
            </div>
          </CardHeader>
        </CollapsibleTrigger>
        
        <CollapsibleContent>
          <CardContent className="pt-0">
            {records.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                <History className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>Nenhuma alteração registrada ainda.</p>
                <p className="text-sm">O histórico será preenchido conforme você alterar suas preferências.</p>
              </div>
            ) : (
              <ScrollArea className="h-[300px] pr-4">
                <div className="space-y-4">
                  {records.map((record) => (
                    <div
                      key={record.id}
                      className="border rounded-lg p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        {getActionBadge(record.action)}
                        <span className="text-sm text-muted-foreground">
                          {format(new Date(record.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                        </span>
                      </div>

                      {record.changed_fields && record.changed_fields.length > 0 && (
                        <div className="space-y-2">
                          {record.changed_fields.map((field) => {
                            const fieldInfo = FIELD_LABELS[field];
                            if (!fieldInfo) return null;
                            
                            const Icon = fieldInfo.icon;
                            const oldValues = record.old_values as Record<string, unknown> | null;
                            const newValues = record.new_values as Record<string, unknown> | null;
                            const oldValue = oldValues?.[field];
                            const newValue = newValues?.[field];

                            return (
                              <div key={field} className="flex items-start gap-2 text-sm">
                                <Icon className="h-4 w-4 text-muted-foreground mt-0.5" />
                                <div className="flex-1">
                                  <span className="font-medium">{fieldInfo.label}: </span>
                                  {record.action === "insert" ? (
                                    <span className="text-green-600 dark:text-green-400">
                                      {formatValue(field, newValue)}
                                    </span>
                                  ) : record.action === "delete" ? (
                                    <span className="text-red-600 dark:text-red-400 line-through">
                                      {formatValue(field, oldValue)}
                                    </span>
                                  ) : (
                                    <>
                                      <span className="text-red-600 dark:text-red-400 line-through">
                                        {formatValue(field, oldValue)}
                                      </span>
                                      <span className="mx-1">→</span>
                                      <span className="text-green-600 dark:text-green-400">
                                        {formatValue(field, newValue)}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}

            <div className="mt-4 pt-4 border-t space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground flex-1">
                  <strong>Lei Geral de Proteção de Dados (LGPD):</strong> Este histórico é mantido para fins de auditoria 
                  e transparência, permitindo que você acompanhe todas as alterações feitas nas suas preferências de 
                  comunicação. Os registros são armazenados de forma segura e só podem ser acessados por você.
                </p>
                {records.length > 0 && (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={exportToPDF}
                    disabled={exporting}
                    className="ml-4 shrink-0"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    {exporting ? "Exportando..." : "Exportar PDF"}
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}
