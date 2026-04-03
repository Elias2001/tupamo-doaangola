import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Send, Users, Filter, Loader2, Bell, MessageSquare, Phone } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useQueryClient } from "@tanstack/react-query";

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

interface DonorNotificationsTabProps {
  donors: any[];
}

type NotificationChannel = "in-app" | "sms" | "whatsapp";

export function DonorNotificationsTab({ donors }: DonorNotificationsTabProps) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [bloodTypeFilter, setBloodTypeFilter] = useState("all");
  const [eligibleOnly, setEligibleOnly] = useState(false);
  const [sending, setSending] = useState(false);
  const [channel, setChannel] = useState<NotificationChannel>("in-app");
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const filteredDonors = donors.filter((donor) => {
    const matchesBloodType = bloodTypeFilter === "all" || donor.blood_type === bloodTypeFilter;
    const matchesEligibility = !eligibleOnly || donor.is_eligible;
    return matchesBloodType && matchesEligibility && donor.user_id;
  });

  // Filter donors with phone numbers for SMS/WhatsApp
  const donorsWithPhone = filteredDonors.filter((d) => d.profiles?.phone);

  const getRecipientsCount = () => {
    if (channel === "in-app") return filteredDonors.length;
    return donorsWithPhone.length;
  };

  const saveNotificationHistory = async (
    recipientsCount: number,
    successfulCount: number,
    failedCount: number
  ) => {
    try {
      await supabase.from("notification_history").insert({
        channel,
        title: channel === "in-app" ? title.trim() : "",
        message: message.trim(),
        recipients_count: recipientsCount,
        successful_count: successfulCount,
        failed_count: failedCount,
        filters: {
          blood_type: bloodTypeFilter,
          eligible_only: eligibleOnly,
        },
        sent_by: user?.id,
      });
      // Invalidate history query to refresh data
      queryClient.invalidateQueries({ queryKey: ["notification-history"] });
    } catch (error) {
      console.error("Error saving notification history:", error);
    }
  };

  const handleSendNotifications = async () => {
    if (channel === "in-app" && !title.trim()) {
      toast.error("Preencha o título da notificação");
      return;
    }
    if (!message.trim()) {
      toast.error("Preencha a mensagem");
      return;
    }

    const recipientsCount = getRecipientsCount();
    if (recipientsCount === 0) {
      toast.error("Nenhum destinatário disponível para o canal selecionado");
      return;
    }

    setSending(true);
    try {
      let successfulCount = 0;
      let failedCount = 0;

      if (channel === "in-app") {
        // In-app notifications
        const notifications = filteredDonors.map((donor) => ({
          user_id: donor.user_id,
          title: title.trim(),
          message: message.trim(),
          type: "info",
        }));

        const { error } = await supabase.from("notifications").insert(notifications);
        if (error) throw error;

        successfulCount = filteredDonors.length;
        toast.success(`${filteredDonors.length} notificação(ões) enviada(s) com sucesso!`);
      } else {
        // SMS or WhatsApp
        const recipients = donorsWithPhone.map((donor) => ({
          phone: donor.profiles?.phone,
          name: donor.profiles?.full_name,
        }));

        const { data, error } = await supabase.functions.invoke("send-sms", {
          body: {
            recipients,
            message: message.trim(),
            channel: channel,
          },
        });

        if (error) throw error;

        successfulCount = data.sent || 0;
        failedCount = data.failed || 0;

        if (data.mode === "simulated") {
          toast.success(`${data.sent} ${channel.toUpperCase()} simulado(s) - Configure Twilio para envio real`, {
            duration: 5000,
          });
        } else {
          toast.success(`${data.sent} ${channel.toUpperCase()} enviado(s) com sucesso!`);
        }

        if (data.failed > 0) {
          toast.warning(`${data.failed} mensagem(ns) falharam`);
        }
      }

      // Save to history
      await saveNotificationHistory(recipientsCount, successfulCount, failedCount);

      setTitle("");
      setMessage("");
    } catch (error: any) {
      console.error("Error sending notifications:", error);
      toast.error("Erro ao enviar: " + error.message);
    } finally {
      setSending(false);
    }
  };

  const getChannelIcon = () => {
    switch (channel) {
      case "sms": return <Phone className="h-4 w-4" />;
      case "whatsapp": return <MessageSquare className="h-4 w-4" />;
      default: return <Bell className="h-4 w-4" />;
    }
  };

  const getMaxLength = () => {
    return channel === "in-app" ? 500 : 160;
  };

  return (
    <div className="space-y-6">
      {/* Channel Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Canal de Notificação</CardTitle>
          <CardDescription>Escolha como deseja contactar os doadores</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={channel} onValueChange={(v) => setChannel(v as NotificationChannel)}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="in-app" className="flex items-center gap-2">
                <Bell className="h-4 w-4" />
                In-App
              </TabsTrigger>
              <TabsTrigger value="sms" className="flex items-center gap-2">
                <Phone className="h-4 w-4" />
                SMS
              </TabsTrigger>
              <TabsTrigger value="whatsapp" className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                WhatsApp
              </TabsTrigger>
            </TabsList>

            <TabsContent value="in-app" className="mt-4">
              <p className="text-sm text-muted-foreground">
                Notificações aparecerão no sino do app. Todos os {filteredDonors.length} doadores filtrados receberão.
              </p>
            </TabsContent>

            <TabsContent value="sms" className="mt-4">
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  SMS será enviado para doadores com número de telefone cadastrado.
                </p>
                <Badge variant={donorsWithPhone.length > 0 ? "default" : "destructive"}>
                  {donorsWithPhone.length} de {filteredDonors.length} têm telefone
                </Badge>
                <p className="text-xs text-amber-600">
                  ⚠️ Modo simulado ativo. Configure Twilio para envio real.
                </p>
              </div>
            </TabsContent>

            <TabsContent value="whatsapp" className="mt-4">
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  WhatsApp será enviado para doadores com número cadastrado.
                </p>
                <Badge variant={donorsWithPhone.length > 0 ? "default" : "destructive"}>
                  {donorsWithPhone.length} de {filteredDonors.length} têm telefone
                </Badge>
                <p className="text-xs text-amber-600">
                  ⚠️ Modo simulado ativo. Configure Twilio para envio real.
                </p>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Filters Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filtrar Destinatários
            </CardTitle>
            <CardDescription>
              Selecione quais doadores receberão a notificação
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Tipo Sanguíneo</Label>
              <Select value={bloodTypeFilter} onValueChange={setBloodTypeFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os tipos</SelectItem>
                  {BLOOD_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="eligible"
                checked={eligibleOnly}
                onCheckedChange={(checked) => setEligibleOnly(checked === true)}
              />
              <Label htmlFor="eligible" className="cursor-pointer">
                Apenas doadores elegíveis
              </Label>
            </div>

            <div className="pt-4 border-t">
              <div className="flex items-center gap-2 text-sm">
                <Users className="h-4 w-4 text-muted-foreground" />
                <span>
                  <strong>{getRecipientsCount()}</strong> destinatário(s) para {channel.toUpperCase()}
                </span>
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {bloodTypeFilter !== "all" && (
                  <Badge variant="secondary">Tipo: {bloodTypeFilter}</Badge>
                )}
                {eligibleOnly && (
                  <Badge variant="secondary">Apenas elegíveis</Badge>
                )}
                <Badge variant="outline" className="flex items-center gap-1">
                  {getChannelIcon()}
                  {channel.toUpperCase()}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Message Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Send className="h-5 w-5" />
              Compor Mensagem
            </CardTitle>
            <CardDescription>
              {channel === "in-app" 
                ? "Escreva a notificação que será enviada"
                : `Máximo ${getMaxLength()} caracteres para ${channel.toUpperCase()}`}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {channel === "in-app" && (
              <div className="space-y-2">
                <Label htmlFor="title">Título</Label>
                <Input
                  id="title"
                  placeholder="Ex: Campanha de doação urgente"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={100}
                />
              </div>
            )}

            <div className="space-y-2">
              <div className="flex justify-between">
                <Label htmlFor="message">Mensagem</Label>
                <span className={`text-xs ${message.length > getMaxLength() ? "text-destructive" : "text-muted-foreground"}`}>
                  {message.length}/{getMaxLength()}
                </span>
              </div>
              <Textarea
                id="message"
                placeholder={channel === "in-app" 
                  ? "Escreva sua mensagem aqui..." 
                  : "Mensagem curta para SMS/WhatsApp..."}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={channel === "in-app" ? 5 : 3}
                maxLength={getMaxLength()}
              />
            </div>

            <Button
              onClick={handleSendNotifications}
              disabled={
                sending || 
                !message.trim() || 
                (channel === "in-app" && !title.trim()) ||
                getRecipientsCount() === 0
              }
              className="w-full"
            >
              {sending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Enviando...
                </>
              ) : (
                <>
                  {getChannelIcon()}
                  <span className="ml-2">
                    Enviar {channel.toUpperCase()} para {getRecipientsCount()} doador(es)
                  </span>
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Preview Card */}
      <Card>
        <CardHeader>
          <CardTitle>Pré-visualização</CardTitle>
        </CardHeader>
        <CardContent>
          {(channel === "in-app" ? title || message : message) ? (
            <div className={`p-4 rounded-lg ${
              channel === "whatsapp" 
                ? "bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800" 
                : channel === "sms"
                ? "bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800"
                : "bg-muted"
            }`}>
              {channel === "in-app" && (
                <p className="font-semibold">{title || "Título da notificação"}</p>
              )}
              {channel === "whatsapp" && (
                <div className="flex items-center gap-2 mb-2">
                  <MessageSquare className="h-4 w-4 text-green-600" />
                  <span className="text-xs text-green-600 font-medium">WhatsApp</span>
                </div>
              )}
              {channel === "sms" && (
                <div className="flex items-center gap-2 mb-2">
                  <Phone className="h-4 w-4 text-blue-600" />
                  <span className="text-xs text-blue-600 font-medium">SMS</span>
                </div>
              )}
              <p className={`text-sm ${channel === "in-app" ? "text-muted-foreground mt-1" : ""}`}>
                {message || "Mensagem..."}
              </p>
            </div>
          ) : (
            <p className="text-muted-foreground text-center py-4">
              Preencha a mensagem para ver a pré-visualização
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
