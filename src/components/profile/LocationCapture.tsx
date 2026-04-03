import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MapPin, Loader2, CheckCircle2, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface LocationCaptureProps {
  donorId: string;
  currentLocation?: { latitude: number | null; longitude: number | null };
  onLocationUpdated?: () => void;
}

export function LocationCapture({ donorId, currentLocation, onLocationUpdated }: LocationCaptureProps) {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");

  const hasLocation = currentLocation?.latitude && currentLocation?.longitude;

  const requestLocation = async () => {
    if (!("geolocation" in navigator)) {
      toast.error("Geolocalização não suportada pelo navegador");
      return;
    }

    setLoading(true);
    setStatus("idle");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { error } = await supabase
            .from("donors")
            .update({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            })
            .eq("id", donorId);

          if (error) throw error;

          setStatus("success");
          toast.success("Localização salva com sucesso!");
          onLocationUpdated?.();
        } catch (error) {
          console.error("Error saving location:", error);
          setStatus("error");
          toast.error("Erro ao salvar localização");
        } finally {
          setLoading(false);
        }
      },
      (error) => {
        setLoading(false);
        setStatus("error");
        
        switch (error.code) {
          case error.PERMISSION_DENIED:
            toast.error("Permissão de localização negada. Ative nas configurações do navegador.");
            break;
          case error.POSITION_UNAVAILABLE:
            toast.error("Localização indisponível no momento");
            break;
          case error.TIMEOUT:
            toast.error("Tempo esgotado ao obter localização");
            break;
          default:
            toast.error("Erro ao obter localização");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  const removeLocation = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from("donors")
        .update({
          latitude: null,
          longitude: null,
        })
        .eq("id", donorId);

      if (error) throw error;

      setStatus("idle");
      toast.success("Localização removida");
      onLocationUpdated?.();
    } catch (error) {
      console.error("Error removing location:", error);
      toast.error("Erro ao remover localização");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          Localização para Notificações
        </CardTitle>
        <CardDescription>
          Compartilhe sua localização para receber alertas de pedidos urgentes de hospitais próximos a você.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {hasLocation ? (
          <div className="flex items-center gap-3 p-3 rounded-lg bg-success/10 border border-success/20">
            <CheckCircle2 className="h-5 w-5 text-success" />
            <div className="flex-1">
              <p className="font-medium text-success">Localização ativa</p>
              <p className="text-sm text-muted-foreground">
                Você receberá alertas de hospitais próximos
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 p-3 rounded-lg bg-muted border">
            <XCircle className="h-5 w-5 text-muted-foreground" />
            <div className="flex-1">
              <p className="font-medium">Localização não configurada</p>
              <p className="text-sm text-muted-foreground">
                Ative para receber alertas mais relevantes
              </p>
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <Button
            onClick={requestLocation}
            disabled={loading}
            variant={hasLocation ? "outline" : "default"}
            className="flex-1"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Obtendo...
              </>
            ) : (
              <>
                <MapPin className="mr-2 h-4 w-4" />
                {hasLocation ? "Atualizar Localização" : "Ativar Localização"}
              </>
            )}
          </Button>
          
          {hasLocation && (
            <Button
              onClick={removeLocation}
              disabled={loading}
              variant="ghost"
              className="text-muted-foreground"
            >
              Remover
            </Button>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          Sua localização é usada apenas para calcular a distância até hospitais com pedidos urgentes. 
          Ela não é compartilhada com terceiros.
        </p>
      </CardContent>
    </Card>
  );
}
