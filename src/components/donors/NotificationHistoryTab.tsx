import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { Bell, MessageSquare, Phone, TrendingUp, Users, CheckCircle2, XCircle, Loader2 } from "lucide-react";

type ChannelFilter = "all" | "in-app" | "sms" | "whatsapp";

export function NotificationHistoryTab() {
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>("all");

  const { data: history, isLoading } = useQuery({
    queryKey: ["notification-history", channelFilter],
    queryFn: async () => {
      let query = supabase
        .from("notification_history")
        .select("*, profiles:sent_by(full_name)")
        .order("created_at", { ascending: false })
        .limit(100);

      if (channelFilter !== "all") {
        query = query.eq("channel", channelFilter);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  // Calculate stats
  const stats = {
    total: history?.length || 0,
    byChannel: {
      "in-app": history?.filter((h) => h.channel === "in-app").length || 0,
      sms: history?.filter((h) => h.channel === "sms").length || 0,
      whatsapp: history?.filter((h) => h.channel === "whatsapp").length || 0,
    },
    totalRecipients: history?.reduce((acc, h) => acc + h.recipients_count, 0) || 0,
    totalSuccessful: history?.reduce((acc, h) => acc + h.successful_count, 0) || 0,
    totalFailed: history?.reduce((acc, h) => acc + h.failed_count, 0) || 0,
  };

  const getChannelIcon = (channel: string) => {
    switch (channel) {
      case "sms":
        return <Phone className="h-4 w-4" />;
      case "whatsapp":
        return <MessageSquare className="h-4 w-4" />;
      default:
        return <Bell className="h-4 w-4" />;
    }
  };

  const getChannelBadge = (channel: string) => {
    const variants: Record<string, "default" | "secondary" | "outline"> = {
      "in-app": "default",
      sms: "secondary",
      whatsapp: "outline",
    };
    return (
      <Badge variant={variants[channel]} className="flex items-center gap-1">
        {getChannelIcon(channel)}
        {channel.toUpperCase()}
      </Badge>
    );
  };

  const successRate = stats.totalRecipients > 0 
    ? Math.round((stats.totalSuccessful / stats.totalRecipients) * 100) 
    : 0;

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total de Envios</CardDescription>
            <CardTitle className="text-2xl flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              {stats.total}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total de Destinatários</CardDescription>
            <CardTitle className="text-2xl flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-500" />
              {stats.totalRecipients}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Entregues com Sucesso</CardDescription>
            <CardTitle className="text-2xl flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-500" />
              {stats.totalSuccessful}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Taxa de Sucesso</CardDescription>
            <CardTitle className="text-2xl flex items-center gap-2">
              {successRate >= 90 ? (
                <CheckCircle2 className="h-5 w-5 text-green-500" />
              ) : successRate >= 70 ? (
                <TrendingUp className="h-5 w-5 text-yellow-500" />
              ) : (
                <XCircle className="h-5 w-5 text-red-500" />
              )}
              {successRate}%
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Channel Distribution */}
      <Card>
        <CardHeader>
          <CardTitle>Distribuição por Canal</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 flex-wrap">
            <div className="flex items-center gap-2 p-3 rounded-lg bg-primary/10">
              <Bell className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">In-App</p>
                <p className="text-xl font-bold">{stats.byChannel["in-app"]}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 p-3 rounded-lg bg-blue-500/10">
              <Phone className="h-5 w-5 text-blue-500" />
              <div>
                <p className="text-sm text-muted-foreground">SMS</p>
                <p className="text-xl font-bold">{stats.byChannel.sms}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 p-3 rounded-lg bg-green-500/10">
              <MessageSquare className="h-5 w-5 text-green-500" />
              <div>
                <p className="text-sm text-muted-foreground">WhatsApp</p>
                <p className="text-xl font-bold">{stats.byChannel.whatsapp}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* History Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Histórico de Notificações</CardTitle>
            <CardDescription>Todas as notificações enviadas</CardDescription>
          </div>
          <Select value={channelFilter} onValueChange={(v) => setChannelFilter(v as ChannelFilter)}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os canais</SelectItem>
              <SelectItem value="in-app">In-App</SelectItem>
              <SelectItem value="sms">SMS</SelectItem>
              <SelectItem value="whatsapp">WhatsApp</SelectItem>
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : history && history.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Canal</TableHead>
                  <TableHead>Título/Mensagem</TableHead>
                  <TableHead className="text-center">Dest.</TableHead>
                  <TableHead className="text-center">Sucesso</TableHead>
                  <TableHead className="text-center">Falha</TableHead>
                  <TableHead>Enviado por</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="whitespace-nowrap">
                      {format(new Date(item.created_at), "dd/MM/yyyy HH:mm", { locale: pt })}
                    </TableCell>
                    <TableCell>{getChannelBadge(item.channel)}</TableCell>
                    <TableCell className="max-w-xs truncate">
                      {item.channel === "in-app" ? (
                        <div>
                          <p className="font-medium">{item.title}</p>
                          <p className="text-sm text-muted-foreground truncate">{item.message}</p>
                        </div>
                      ) : (
                        <p className="truncate">{item.message}</p>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline">{item.recipients_count}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="default" className="bg-green-500">
                        {item.successful_count}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      {item.failed_count > 0 ? (
                        <Badge variant="destructive">{item.failed_count}</Badge>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {(item.profiles as any)?.full_name || "-"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              Nenhum histórico de notificações encontrado
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
