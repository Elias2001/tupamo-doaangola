import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { MapPin, Loader2, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";

interface HospitalLocationCaptureProps {
  location: { latitude: number | null; longitude: number | null; city: string };
  onLocationChange: (location: { latitude: number | null; longitude: number | null; city: string }) => void;
}

export function HospitalLocationCapture({ location, onLocationChange }: HospitalLocationCaptureProps) {
  const [loading, setLoading] = useState(false);

  const hasLocation = location.latitude !== null && location.longitude !== null;

  const captureLocation = async () => {
    if (!("geolocation" in navigator)) {
      toast.error("Geolocalização não suportada pelo navegador");
      return;
    }

    setLoading(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        onLocationChange({
          ...location,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setLoading(false);
        toast.success("Localização capturada!");
      },
      (error) => {
        setLoading(false);
        
        switch (error.code) {
          case error.PERMISSION_DENIED:
            toast.error("Permissão de localização negada");
            break;
          case error.POSITION_UNAVAILABLE:
            toast.error("Localização indisponível");
            break;
          case error.TIMEOUT:
            toast.error("Tempo esgotado");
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

  const clearLocation = () => {
    onLocationChange({
      ...location,
      latitude: null,
      longitude: null,
    });
  };

  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-2">
        <MapPin className="h-4 w-4" />
        Localização do Hospital
      </Label>
      
      {hasLocation ? (
        <div className="flex items-center gap-2 p-3 bg-success/10 border border-success/20 rounded-lg">
          <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-success">Localização definida</p>
            <p className="text-xs text-muted-foreground truncate">
              {location.city ? `${location.city} • ` : ""}
              {location.latitude?.toFixed(4)}, {location.longitude?.toFixed(4)}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={clearLocation}
            className="text-muted-foreground hover:text-destructive shrink-0"
          >
            <XCircle className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="secondary"
          onClick={captureLocation}
          disabled={loading}
          className="w-full"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Obtendo localização...
            </>
          ) : (
            <>
              <MapPin className="mr-2 h-4 w-4" />
              Capturar localização manualmente
            </>
          )}
        </Button>
      )}
      
      <p className="text-xs text-muted-foreground">
        {hasLocation 
          ? "Doadores próximos serão priorizados nas notificações"
          : "Selecione uma organização acima ou capture manualmente"
        }
      </p>
    </div>
  );
}
