import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Bell, Mail, Smartphone, AlertTriangle, MapPin, CheckCircle, XCircle, Loader2, TestTube, Heart } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { Badge } from "@/components/ui/badge";

interface NotificationPreferences {
  email_enabled: boolean;
  push_enabled: boolean;
  urgency_filter: 'all' | 'high' | 'critical';
  max_distance_km: number | null;
  notify_all_critical: boolean;
}

const DISTANCE_OPTIONS = [
  { value: null, label: "Sem limite" },
  { value: 5, label: "5 km" },
  { value: 10, label: "10 km" },
  { value: 25, label: "25 km" },
  { value: 50, label: "50 km" },
  { value: 100, label: "100 km" },
  { value: 200, label: "200 km" },
];

export function NotificationPreferencesCard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [donorBloodType, setDonorBloodType] = useState<string | null>(null);
  const [preferences, setPreferences] = useState<NotificationPreferences>({
    email_enabled: true,
    push_enabled: true,
    urgency_filter: 'all',
    max_distance_km: null,
    notify_all_critical: false,
  });

  const {
    isSupported: pushSupported,
    permission: pushPermission,
    isSubscribed: pushSubscribed,
    isLoading: pushLoading,
    subscribe: subscribeToPush,
    unsubscribe: unsubscribeFromPush,
    sendTestNotification,
  } = usePushNotifications();

  useEffect(() => {
    if (user) {
      fetchPreferences();
      fetchDonorBloodType();
    }
  }, [user]);

  const fetchDonorBloodType = async () => {
    try {
      const { data } = await supabase
        .from('donors')
        .select('blood_type')
        .eq('user_id', user?.id)
        .maybeSingle();
      
      if (data) {
        setDonorBloodType(data.blood_type);
      }
    } catch (error) {
      console.error('Error fetching donor blood type:', error);
    }
  };

  const fetchPreferences = async () => {
    try {
      const { data, error } = await supabase
        .from('notification_preferences')
        .select('*')
        .eq('user_id', user?.id)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setPreferences({
          email_enabled: data.email_enabled,
          push_enabled: data.push_enabled,
          urgency_filter: data.urgency_filter as 'all' | 'high' | 'critical',
          max_distance_km: data.max_distance_km,
          notify_all_critical: data.notify_all_critical ?? false,
        });
      }
    } catch (error) {
      console.error('Error fetching preferences:', error);
    } finally {
      setLoading(false);
    }
  };

  const savePreferences = async () => {
    if (!user) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('notification_preferences')
        .upsert({
          user_id: user.id,
          email_enabled: preferences.email_enabled,
          push_enabled: preferences.push_enabled,
          urgency_filter: preferences.urgency_filter,
          max_distance_km: preferences.max_distance_km,
          notify_all_critical: preferences.notify_all_critical,
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'user_id',
        });

      if (error) throw error;

      toast.success("Preferências de notificação salvas!");
    } catch (error: any) {
      console.error('Error saving preferences:', error);
      toast.error("Erro ao salvar preferências");
    } finally {
      setSaving(false);
    }
  };

  const handlePushToggle = async (enabled: boolean) => {
    if (enabled) {
      if (!pushSupported) {
        toast.error("Seu navegador não suporta notificações push");
        return;
      }
      const success = await subscribeToPush();
      if (success) {
        setPreferences(prev => ({ ...prev, push_enabled: true }));
      }
    } else {
      await unsubscribeFromPush();
      setPreferences(prev => ({ ...prev, push_enabled: false }));
    }
  };

  const getPushStatusInfo = () => {
    if (!pushSupported) {
      return { icon: XCircle, text: "Não suportado", color: "text-muted-foreground" };
    }
    if (pushLoading) {
      return { icon: Loader2, text: "Verificando...", color: "text-muted-foreground", animate: true };
    }
    if (pushSubscribed) {
      return { icon: CheckCircle, text: "Ativo", color: "text-green-500" };
    }
    if (pushPermission === "denied") {
      return { icon: XCircle, text: "Bloqueado", color: "text-destructive" };
    }
    return { icon: Bell, text: "Inativo", color: "text-muted-foreground" };
  };

  const getDistanceLabel = (value: number | null) => {
    if (value === null) return "Sem limite";
    return `${value} km`;
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="text-center text-muted-foreground">Carregando preferências...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5" />
          Preferências de Notificação
        </CardTitle>
        <CardDescription>
          Configure como você deseja receber notificações sobre pedidos de doação
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Email Notifications */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Mail className="h-5 w-5 text-muted-foreground" />
            <div className="space-y-0.5">
              <Label>Notificações por Email</Label>
              <p className="text-sm text-muted-foreground">
                Receber emails sobre pedidos urgentes de doação
              </p>
            </div>
          </div>
          <Switch
            checked={preferences.email_enabled}
            onCheckedChange={(checked) =>
              setPreferences(prev => ({ ...prev, email_enabled: checked }))
            }
          />
        </div>

        {/* Push Notifications */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Smartphone className="h-5 w-5 text-muted-foreground" />
              <div className="space-y-0.5">
                <Label>Notificações Push</Label>
                <p className="text-sm text-muted-foreground">
                  Receber notificações no navegador em tempo real
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {(() => {
                const status = getPushStatusInfo();
                const StatusIcon = status.icon;
                return (
                  <div className={`flex items-center gap-1 text-xs ${status.color}`}>
                    <StatusIcon className={`h-3 w-3 ${status.animate ? 'animate-spin' : ''}`} />
                    {status.text}
                  </div>
                );
              })()}
              <Switch
                checked={pushSubscribed}
                onCheckedChange={handlePushToggle}
                disabled={pushLoading || !pushSupported}
              />
            </div>
          </div>
          
          {pushSubscribed && (
            <div className="ml-8">
              <Button 
                variant="outline" 
                size="sm"
                onClick={sendTestNotification}
                className="gap-2"
              >
                <TestTube className="h-3 w-3" />
                Enviar Notificação de Teste
              </Button>
            </div>
          )}

          {pushPermission === "denied" && (
            <p className="text-xs text-destructive ml-8">
              As notificações foram bloqueadas. Reative-as nas configurações do navegador.
            </p>
          )}
        </div>

        {/* Universal Donor O- Special Notifications - Only show for O- donors */}
        {donorBloodType === 'O-' && (
          <div className="space-y-3 rounded-lg border border-primary/20 bg-primary/5 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Heart className="h-5 w-5 text-primary" />
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Label>Doador Universal</Label>
                    <Badge variant="secondary" className="text-xs">O-</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Ser notificado para <strong>todos</strong> os pedidos críticos, independentemente do tipo sanguíneo solicitado
                  </p>
                </div>
              </div>
              <Switch
                checked={preferences.notify_all_critical}
                onCheckedChange={(checked) =>
                  setPreferences(prev => ({ ...prev, notify_all_critical: checked }))
                }
              />
            </div>
            <p className="text-xs text-muted-foreground pl-8">
              Como doador O-, você pode doar para qualquer pessoa. Ative esta opção para ajudar em emergências críticas.
            </p>
          </div>
        )}

        {/* Urgency Filter */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-muted-foreground" />
            <div className="space-y-0.5">
              <Label>Filtro de Urgência</Label>
              <p className="text-sm text-muted-foreground">
                Escolha quais tipos de pedidos você deseja ser notificado
              </p>
            </div>
          </div>
          <Select
            value={preferences.urgency_filter}
            onValueChange={(value: 'all' | 'high' | 'critical') =>
              setPreferences(prev => ({ ...prev, urgency_filter: value }))
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-popover">
              <SelectItem value="all">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-green-500" />
                  Todos os pedidos
                </div>
              </SelectItem>
              <SelectItem value="high">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-yellow-500" />
                  Apenas urgentes e críticos
                </div>
              </SelectItem>
              <SelectItem value="critical">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-red-500" />
                  Apenas críticos
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Distance Filter */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <MapPin className="h-5 w-5 text-muted-foreground" />
            <div className="space-y-0.5">
              <Label>Distância Máxima</Label>
              <p className="text-sm text-muted-foreground">
                Receber notificações apenas de hospitais próximos
              </p>
            </div>
          </div>
          <Select
            value={preferences.max_distance_km?.toString() ?? "null"}
            onValueChange={(value) =>
              setPreferences(prev => ({ 
                ...prev, 
                max_distance_km: value === "null" ? null : parseInt(value) 
              }))
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue>
                {getDistanceLabel(preferences.max_distance_km)}
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="bg-popover">
              {DISTANCE_OPTIONS.map((option) => (
                <SelectItem 
                  key={option.value?.toString() ?? "null"} 
                  value={option.value?.toString() ?? "null"}
                >
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3 w-3" />
                    {option.label}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {preferences.max_distance_km !== null && (
            <p className="text-xs text-muted-foreground">
              Você só receberá notificações de hospitais a até {preferences.max_distance_km}km de distância.
              {" "}Para isso funcionar, ative sua localização no perfil.
            </p>
          )}
        </div>

        {/* Info Box */}
        <div className="rounded-lg border border-border/50 bg-muted/30 p-4">
          <p className="text-sm text-muted-foreground">
            <strong>Nota:</strong> Você só receberá notificações de pedidos compatíveis com seu tipo sanguíneo. 
            Pedidos críticos podem salvar vidas - considere manter as notificações ativas.
          </p>
        </div>

        {/* Save Button */}
        <Button 
          onClick={savePreferences} 
          disabled={saving} 
          className="w-full bg-primary hover:bg-primary/90"
        >
          {saving ? "Salvando..." : "Salvar Preferências"}
        </Button>
      </CardContent>
    </Card>
  );
}
