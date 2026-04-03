import React, { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Users, AlertTriangle, Loader2 } from 'lucide-react';
import { sanitizeString } from '@/lib/validations';

interface HospitalRequest {
  id: string;
  hospital_name: string;
  blood_type: string;
  urgency: string;
  latitude: number | null;
  longitude: number | null;
  quantity_needed: number;
  status: string;
}

interface Donor {
  id: string;
  blood_type: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
  is_eligible: boolean;
}

const URGENCY_COLORS: Record<string, string> = {
  critical: '#ef4444',
  high: '#f97316',
  medium: '#eab308',
  low: '#22c55e',
};

const URGENCY_LABELS: Record<string, string> = {
  critical: 'Crítico',
  high: 'Alta',
  medium: 'Média',
  low: 'Baixa',
};

export function UrgentRequestsMap() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  
  const [requests, setRequests] = useState<HospitalRequest[]>([]);
  const [donors, setDonors] = useState<Donor[]>([]);
  const [loading, setLoading] = useState(true);
  const [mapboxToken, setMapboxToken] = useState<string | null>(null);
  const [stats, setStats] = useState({
    urgentRequests: 0,
    nearbyDonors: 0,
    hospitalsWithRequests: 0,
  });

  // Fetch Mapbox token from edge function
  useEffect(() => {
    const fetchToken = async () => {
      try {
        const { data, error } = await supabase.functions.invoke('get-mapbox-token');
        if (error) throw error;
        setMapboxToken(data.token);
      } catch (error) {
        console.error('Error fetching Mapbox token:', error);
      }
    };
    fetchToken();
  }, []);

  // Fetch data
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch urgent hospital requests with location
        const { data: requestsData, error: requestsError } = await supabase
          .from('hospital_requests')
          .select('id, hospital_name, blood_type, urgency, latitude, longitude, quantity_needed, status')
          .in('status', ['pending', 'in_progress', 'approved'])
          .in('urgency', ['critical', 'high', 'medium'])
          .not('latitude', 'is', null)
          .not('longitude', 'is', null);

        if (requestsError) throw requestsError;

        // Fetch eligible donors with location
        const { data: donorsData, error: donorsError } = await supabase
          .from('donors')
          .select('id, blood_type, city, latitude, longitude, is_eligible')
          .eq('is_eligible', true)
          .not('latitude', 'is', null)
          .not('longitude', 'is', null);

        if (donorsError) throw donorsError;

        setRequests(requestsData || []);
        setDonors(donorsData || []);

        // Calculate stats
        const urgentCount = (requestsData || []).filter(r => 
          r.urgency === 'critical' || r.urgency === 'high'
        ).length;
        
        const uniqueHospitals = new Set((requestsData || []).map(r => r.hospital_name)).size;

        setStats({
          urgentRequests: urgentCount,
          nearbyDonors: donorsData?.length || 0,
          hospitalsWithRequests: uniqueHospitals,
        });

      } catch (error) {
        console.error('Error fetching map data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Initialize map
  useEffect(() => {
    if (!mapContainer.current || !mapboxToken || map.current) return;

    mapboxgl.accessToken = mapboxToken;

    // Center on Angola
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/light-v11',
      center: [17.8739, -11.2027], // Luanda, Angola
      zoom: 5,
    });

    map.current.addControl(
      new mapboxgl.NavigationControl({
        visualizePitch: true,
      }),
      'top-right'
    );

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, [mapboxToken]);

  // Add markers when data is loaded
  useEffect(() => {
    if (!map.current || loading) return;

    // Clear existing markers
    markersRef.current.forEach(marker => marker.remove());
    markersRef.current = [];

    // Add hospital request markers
    requests.forEach(request => {
      if (request.latitude && request.longitude) {
        const el = document.createElement('div');
        el.className = 'hospital-marker';
        el.style.cssText = `
          width: 32px;
          height: 32px;
          background: ${URGENCY_COLORS[request.urgency] || '#ef4444'};
          border: 3px solid white;
          border-radius: 50%;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
        `;
        
        const inner = document.createElement('span');
        inner.style.cssText = 'color: white; font-weight: bold; font-size: 12px;';
        inner.textContent = request.blood_type;
        el.appendChild(inner);

        // Sanitize user-generated content to prevent XSS
        const safeHospitalName = sanitizeString(request.hospital_name);
        const safeBloodType = sanitizeString(request.blood_type);
        const safeUrgencyLabel = URGENCY_LABELS[request.urgency] || 'Desconhecido';
        
        const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(`
          <div style="padding: 8px;">
            <h3 style="font-weight: bold; margin-bottom: 4px;">${safeHospitalName}</h3>
            <p style="margin: 2px 0;"><strong>Tipo:</strong> ${safeBloodType}</p>
            <p style="margin: 2px 0;"><strong>Urgência:</strong> ${safeUrgencyLabel}</p>
            <p style="margin: 2px 0;"><strong>Quantidade:</strong> ${Number(request.quantity_needed) || 0} unidades</p>
          </div>
        `);

        const marker = new mapboxgl.Marker(el)
          .setLngLat([request.longitude, request.latitude])
          .setPopup(popup)
          .addTo(map.current!);

        markersRef.current.push(marker);
      }
    });

    // Add donor markers (smaller, blue)
    donors.forEach(donor => {
      if (donor.latitude && donor.longitude) {
        const el = document.createElement('div');
        el.className = 'donor-marker';
        el.style.cssText = `
          width: 16px;
          height: 16px;
          background: #3b82f6;
          border: 2px solid white;
          border-radius: 50%;
          box-shadow: 0 1px 4px rgba(0,0,0,0.2);
          cursor: pointer;
        `;

        // Sanitize donor data to prevent XSS
        const safeBloodType = sanitizeString(donor.blood_type);
        const safeCity = sanitizeString(donor.city);
        
        const popup = new mapboxgl.Popup({ offset: 15 }).setHTML(`
          <div style="padding: 6px;">
            <p style="margin: 0;"><strong>Doador</strong></p>
            <p style="margin: 2px 0;">Tipo: ${safeBloodType}</p>
            <p style="margin: 2px 0;">Cidade: ${safeCity}</p>
          </div>
        `);

        const marker = new mapboxgl.Marker(el)
          .setLngLat([donor.longitude, donor.latitude])
          .setPopup(popup)
          .addTo(map.current!);

        markersRef.current.push(marker);
      }
    });

    // Fit bounds to show all markers
    if (requests.length > 0 || donors.length > 0) {
      const bounds = new mapboxgl.LngLatBounds();
      
      requests.forEach(r => {
        if (r.latitude && r.longitude) {
          bounds.extend([r.longitude, r.latitude]);
        }
      });
      
      donors.forEach(d => {
        if (d.latitude && d.longitude) {
          bounds.extend([d.longitude, d.latitude]);
        }
      });

      if (!bounds.isEmpty()) {
        map.current.fitBounds(bounds, { padding: 50, maxZoom: 10 });
      }
    }
  }, [requests, donors, loading]);

  if (!mapboxToken && !loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" />
            Mapa de Pedidos Urgentes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-64 bg-muted rounded-lg">
            <p className="text-muted-foreground">
              Configure o token do Mapbox para visualizar o mapa
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-primary" />
          Mapa de Pedidos Urgentes e Doadores
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="flex items-center gap-2 p-3 bg-destructive/10 rounded-lg">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            <div>
              <p className="text-2xl font-bold">{stats.urgentRequests}</p>
              <p className="text-xs text-muted-foreground">Pedidos Urgentes</p>
            </div>
          </div>
          <div className="flex items-center gap-2 p-3 bg-primary/10 rounded-lg">
            <Users className="h-5 w-5 text-primary" />
            <div>
              <p className="text-2xl font-bold">{stats.nearbyDonors}</p>
              <p className="text-xs text-muted-foreground">Doadores Elegíveis</p>
            </div>
          </div>
          <div className="flex items-center gap-2 p-3 bg-orange-500/10 rounded-lg">
            <MapPin className="h-5 w-5 text-orange-500" />
            <div>
              <p className="text-2xl font-bold">{stats.hospitalsWithRequests}</p>
              <p className="text-xs text-muted-foreground">Hospitais</p>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-3 text-sm">
          <span className="text-muted-foreground">Legenda:</span>
          {Object.entries(URGENCY_LABELS).map(([key, label]) => (
            <Badge 
              key={key} 
              variant="outline" 
              className="gap-1"
              style={{ borderColor: URGENCY_COLORS[key] }}
            >
              <span 
                className="w-2 h-2 rounded-full" 
                style={{ backgroundColor: URGENCY_COLORS[key] }}
              />
              {label}
            </Badge>
          ))}
          <Badge variant="outline" className="gap-1" style={{ borderColor: '#3b82f6' }}>
            <span className="w-2 h-2 rounded-full bg-blue-500" />
            Doador
          </Badge>
        </div>

        {/* Map */}
        <div className="relative w-full h-[400px] rounded-lg overflow-hidden border">
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/80 z-10">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          )}
          <div ref={mapContainer} className="absolute inset-0" />
        </div>

        {/* No data message */}
        {!loading && requests.length === 0 && (
          <p className="text-center text-muted-foreground text-sm">
            Nenhum pedido urgente com localização disponível no momento.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
