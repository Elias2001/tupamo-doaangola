import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MapPin, Navigation, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { sanitizeString } from "@/lib/validations";

interface Location {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  type: "hospital" | "donor";
  bloodType?: string;
  urgency?: string;
}

interface RequestsMapProps {
  hospitalLocation?: { latitude: number; longitude: number; name: string };
  showDonors?: boolean;
  className?: string;
}

export function RequestsMap({ hospitalLocation, showDonors = false, className }: RequestsMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [loading, setLoading] = useState(true);
  const [mapboxToken, setMapboxToken] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    const fetchToken = async () => {
      try {
        const { data, error } = await supabase.functions.invoke("get-mapbox-token");
        if (error) throw error;
        setMapboxToken(data.token);
      } catch (error) {
        console.error("Error fetching Mapbox token:", error);
        toast.error("Erro ao carregar mapa");
      }
    };

    fetchToken();
  }, []);

  useEffect(() => {
    if (!mapContainer.current || !mapboxToken) return;

    mapboxgl.accessToken = mapboxToken;

    // Default center (Angola - Luanda)
    const defaultCenter: [number, number] = [13.2343, -8.8383];
    const center = hospitalLocation 
      ? [hospitalLocation.longitude, hospitalLocation.latitude] as [number, number]
      : defaultCenter;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: "mapbox://styles/mapbox/light-v11",
      center,
      zoom: hospitalLocation ? 12 : 6,
    });

    map.current.addControl(new mapboxgl.NavigationControl(), "top-right");

    // Add hospital marker if provided
    if (hospitalLocation) {
      const el = document.createElement("div");
      el.className = "hospital-marker";
      el.innerHTML = `
        <div class="w-10 h-10 rounded-full bg-primary flex items-center justify-center shadow-lg border-2 border-white">
          <svg class="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
            <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-1 11h-4v4h-4v-4H6v-4h4V6h4v4h4v4z"/>
          </svg>
        </div>
      `;

      // Sanitize hospital name to prevent XSS
      const safeName = sanitizeString(hospitalLocation.name);
      
      new mapboxgl.Marker(el)
        .setLngLat([hospitalLocation.longitude, hospitalLocation.latitude])
        .setPopup(
          new mapboxgl.Popup({ offset: 25 }).setHTML(`
            <div class="p-2">
              <h3 class="font-bold">${safeName}</h3>
              <p class="text-sm text-gray-600">Hospital/Centro de Coleta</p>
            </div>
          `)
        )
        .addTo(map.current);
    }

    map.current.on("load", () => {
      setLoading(false);
    });

    return () => {
      map.current?.remove();
    };
  }, [mapboxToken, hospitalLocation]);

  const getUserLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation({ lat: latitude, lng: longitude });
          
          if (map.current) {
            // Add user marker
            const el = document.createElement("div");
            el.className = "user-marker";
            el.innerHTML = `
              <div class="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center shadow-lg border-2 border-white animate-pulse">
                <svg class="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="4"/>
                </svg>
              </div>
            `;

            new mapboxgl.Marker(el)
              .setLngLat([longitude, latitude])
              .setPopup(
                new mapboxgl.Popup({ offset: 25 }).setHTML(`
                  <div class="p-2">
                    <h3 class="font-bold">Sua Localização</h3>
                  </div>
                `)
              )
              .addTo(map.current);

            map.current.flyTo({
              center: [longitude, latitude],
              zoom: 14,
              essential: true,
            });
          }
          
          toast.success("Localização obtida!");
        },
        (error) => {
          console.error("Geolocation error:", error);
          toast.error("Não foi possível obter sua localização");
        }
      );
    } else {
      toast.error("Geolocalização não suportada pelo navegador");
    }
  };

  const getDirections = () => {
    if (!userLocation || !hospitalLocation) {
      toast.error("Localização não disponível");
      return;
    }

    const url = `https://www.google.com/maps/dir/?api=1&origin=${userLocation.lat},${userLocation.lng}&destination=${hospitalLocation.latitude},${hospitalLocation.longitude}&travelmode=driving`;
    window.open(url, "_blank");
  };

  if (!mapboxToken) {
    return (
      <Card className={className}>
        <CardContent className="flex items-center justify-center h-[300px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Mapa
          </CardTitle>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={getUserLocation}>
              <MapPin className="h-4 w-4 mr-1" />
              Minha Localização
            </Button>
            {hospitalLocation && userLocation && (
              <Button variant="outline" size="sm" onClick={getDirections}>
                <Navigation className="h-4 w-4 mr-1" />
                Rotas
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0 pt-2">
        <div className="relative">
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-muted/50 z-10">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          )}
          <div ref={mapContainer} className="h-[300px] rounded-b-lg" />
        </div>
      </CardContent>
    </Card>
  );
}
