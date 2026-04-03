import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Building2 } from "lucide-react";

interface BloodStockItem {
  id: string;
  blood_type: string;
  quantity_ml: number;
  status: string;
  organization_id?: string;
  location: string;
}

interface Organization {
  id: string;
  name: string;
}

interface StockByOrganizationProps {
  stockItems: BloodStockItem[];
  organizations: Organization[];
}

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export function StockByOrganization({ stockItems, organizations }: StockByOrganizationProps) {
  const orgMap = new Map(organizations.map(o => [o.id, o.name]));

  // Group stock by org
  const grouped = new Map<string, { name: string; items: BloodStockItem[] }>();
  
  stockItems.forEach(item => {
    const orgId = item.organization_id || "sem-org";
    const orgName = item.organization_id ? (orgMap.get(item.organization_id) || item.location) : "Sem organização";
    if (!grouped.has(orgId)) {
      grouped.set(orgId, { name: orgName, items: [] });
    }
    grouped.get(orgId)!.items.push(item);
  });

  if (grouped.size <= 1) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building2 className="h-5 w-5" />
          Estoque por Organização
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from(grouped.entries()).map(([orgId, { name, items }]) => {
            const available = items.filter(i => i.status === "available");
            const totalMl = available.reduce((s, i) => s + i.quantity_ml, 0);
            return (
              <div key={orgId} className="border rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-sm truncate">{name}</h4>
                  <Badge variant="outline">{(totalMl / 1000).toFixed(1)}L</Badge>
                </div>
                <div className="flex flex-wrap gap-1">
                  {BLOOD_TYPES.map(bt => {
                    const qty = available.filter(i => i.blood_type === bt).reduce((s, i) => s + i.quantity_ml, 0);
                    if (qty === 0) return null;
                    return (
                      <Badge key={bt} variant="secondary" className="text-xs font-mono">
                        {bt}: {qty}ml
                      </Badge>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
