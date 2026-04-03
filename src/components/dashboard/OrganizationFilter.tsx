import { Building2, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useRoles } from "@/hooks/useRoles";

interface OrganizationFilterProps {
  selectedOrgId: string | null;
  onSelectOrg: (orgId: string | null) => void;
  userOrgId?: string | null;
}

// Ensure value is always defined to prevent controlled/uncontrolled warning

export function OrganizationFilter({ 
  selectedOrgId, 
  onSelectOrg, 
  userOrgId 
}: OrganizationFilterProps) {
  const { isAdmin } = useRoles();

  const { data: organizations = [] } = useQuery({
    queryKey: ["organizations-filter"],
    queryFn: async () => {
      const { data } = await supabase
        .from("organizations")
        .select("id, name, city")
        .eq("is_active", true)
        .order("name");
      return data || [];
    },
    enabled: isAdmin,
  });

  const selectedOrg = organizations.find(org => org.id === selectedOrgId);

  // If not admin, don't show the filter (they only see their org data)
  if (!isAdmin) {
    return null;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Building2 className="h-4 w-4" />
          {selectedOrgId ? (
            <span className="max-w-[150px] truncate">{selectedOrg?.name}</span>
          ) : (
            <span>Todas Organizações</span>
          )}
          <ChevronDown className="h-4 w-4 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-[250px]">
        <DropdownMenuItem onClick={() => onSelectOrg(null)}>
          <div className="flex items-center justify-between w-full">
            <span>Todas Organizações</span>
            {!selectedOrgId && <Badge variant="secondary" className="ml-2">Ativo</Badge>}
          </div>
        </DropdownMenuItem>
        {organizations.map((org) => (
          <DropdownMenuItem key={org.id} onClick={() => onSelectOrg(org.id)}>
            <div className="flex items-center justify-between w-full">
              <div className="flex flex-col">
                <span>{org.name}</span>
                <span className="text-xs text-muted-foreground">{org.city}</span>
              </div>
              {selectedOrgId === org.id && <Badge variant="secondary" className="ml-2">Ativo</Badge>}
            </div>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
