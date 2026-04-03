import { useState, useEffect } from "react";
import { Check, ChevronsUpDown, Plus, Building2, ListChecks, PenLine } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";

interface Organization {
  id: string;
  name: string;
  city: string;
  type: string;
  latitude: number | null;
  longitude: number | null;
}

interface HospitalSelectorProps {
  value: string;
  onChange: (value: string, organizationData?: { city?: string; latitude?: number | null; longitude?: number | null; isFromList?: boolean }) => void;
  placeholder?: string;
  disabled?: boolean;
  showSourceBadge?: boolean;
  isFromList?: boolean;
}

export function HospitalSelector({ value, onChange, placeholder = "Selecione ou digite o hospital", disabled, showSourceBadge = false, isFromList }: HospitalSelectorProps) {
  const [open, setOpen] = useState(false);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [customMode, setCustomMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const fetchOrganizations = async () => {
      const { data, error } = await supabase
        .from("organizations")
        .select("id, name, city, type, latitude, longitude")
        .eq("is_active", true)
        .order("name");

      if (!error && data) {
        setOrganizations(data);
      }
      setLoading(false);
    };

    fetchOrganizations();
  }, []);

  const handleSelectOrganization = (org: Organization) => {
    onChange(org.name, { 
      city: org.city, 
      latitude: org.latitude, 
      longitude: org.longitude,
      isFromList: true
    });
    setOpen(false);
    setCustomMode(false);
  };

  const handleCustomInput = (inputValue: string) => {
    onChange(inputValue, { isFromList: false });
  };

  const handleEnterCustomMode = () => {
    setCustomMode(true);
    setOpen(false);
  };

  const filteredOrganizations = organizations.filter(org =>
    org.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    org.city.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const SourceBadge = () => {
    if (!showSourceBadge || !value) return null;
    
    if (isFromList) {
      return (
        <Badge variant="success" className="gap-1 text-xs">
          <ListChecks className="h-3 w-3" />
          Registado
        </Badge>
      );
    }
    
    return (
      <Badge variant="warning" className="gap-1 text-xs">
        <PenLine className="h-3 w-3" />
        Manual
      </Badge>
    );
  };

  if (customMode) {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Input
            placeholder="Digite o nome do hospital"
            value={value}
            onChange={(e) => handleCustomInput(e.target.value)}
            disabled={disabled}
            className="flex-1"
          />
          <SourceBadge />
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setCustomMode(false)}
          className="text-xs"
        >
          ← Voltar à lista
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between font-normal flex-1"
            disabled={disabled}
          >
            {value ? (
              <span className="truncate">{value}</span>
            ) : (
              <span className="text-muted-foreground">{placeholder}</span>
            )}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <Command>
          <CommandInput 
            placeholder="Pesquisar hospital..." 
            value={searchQuery}
            onValueChange={setSearchQuery}
          />
          <CommandList>
            {loading ? (
              <div className="p-4 text-sm text-muted-foreground text-center">
                A carregar...
              </div>
            ) : (
              <>
                <CommandEmpty>
                  <div className="p-2 space-y-2">
                    <p className="text-sm text-muted-foreground">Nenhum hospital encontrado.</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleEnterCustomMode}
                      className="w-full"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Digitar manualmente
                    </Button>
                  </div>
                </CommandEmpty>
                
                {filteredOrganizations.length > 0 && (
                  <CommandGroup heading="Hospitais e Centros Registados">
                    {filteredOrganizations.map((org) => (
                      <CommandItem
                        key={org.id}
                        value={org.name}
                        onSelect={() => handleSelectOrganization(org)}
                        className="cursor-pointer"
                      >
                        <Check
                          className={cn(
                            "mr-2 h-4 w-4",
                            value === org.name ? "opacity-100" : "opacity-0"
                          )}
                        />
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />
                          <div className="truncate">
                            <span className="font-medium">{org.name}</span>
                            <span className="text-muted-foreground text-xs ml-2">
                              {org.city}
                            </span>
                          </div>
                        </div>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}

                <CommandGroup>
                  <CommandItem
                    onSelect={handleEnterCustomMode}
                    className="cursor-pointer text-primary"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Outro hospital (digitar manualmente)
                  </CommandItem>
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
    <SourceBadge />
  </div>
  );
}
