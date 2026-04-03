import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Building2, Plus, Search, MapPin, Phone, Mail, Users } from "lucide-react";
import { useOrganizations, Organization } from "@/hooks/useOrganizations";
import { AddOrganizationDialog } from "@/components/organizations/AddOrganizationDialog";
import { EditOrganizationDialog } from "@/components/organizations/EditOrganizationDialog";
import { OrganizationMembersDialog } from "@/components/organizations/OrganizationMembersDialog";
import { Skeleton } from "@/components/ui/skeleton";

const organizationTypeLabels: Record<string, string> = {
  hospital: "Hospital",
  hemocenter: "Hemocentro",
  clinic: "Clínica",
  blood_bank: "Banco de Sangue",
};

const organizationTypeColors: Record<string, string> = {
  hospital: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
  hemocenter: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
  clinic: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
  blood_bank: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300",
};

export default function Organizations() {
  const [search, setSearch] = useState("");
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editingOrg, setEditingOrg] = useState<Organization | null>(null);
  const [membersOrg, setMembersOrg] = useState<Organization | null>(null);

  const { data: organizations, isLoading } = useOrganizations();

  const filteredOrganizations = organizations?.filter(
    (org) =>
      org.name.toLowerCase().includes(search.toLowerCase()) ||
      org.city.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <DashboardLayout>
      <Helmet>
        <title>Organizações | DoaAngola</title>
      </Helmet>

      <div className="space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Organizações</h1>
            <p className="text-muted-foreground">
              Gerir hospitais, hemocentros e clínicas do sistema
            </p>
          </div>
          <Button onClick={() => setAddDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Nova Organização
          </Button>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Pesquisar por nome ou cidade..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-20 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredOrganizations?.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Building2 className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium">Nenhuma organização encontrada</h3>
              <p className="text-muted-foreground text-center mt-2">
                {search
                  ? "Tente ajustar os termos de pesquisa"
                  : "Clique em 'Nova Organização' para adicionar a primeira"}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredOrganizations?.map((org) => (
              <Card key={org.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle className="text-lg">{org.name}</CardTitle>
                      <CardDescription className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {org.city}
                      </CardDescription>
                    </div>
                    <Badge className={organizationTypeColors[org.type]}>
                      {organizationTypeLabels[org.type]}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {org.address && (
                    <p className="text-sm text-muted-foreground">{org.address}</p>
                  )}

                  <div className="space-y-2 text-sm">
                    {org.contact_phone && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Phone className="h-3 w-3" />
                        {org.contact_phone}
                      </div>
                    )}
                    {org.contact_email && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Mail className="h-3 w-3" />
                        {org.contact_email}
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2 pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => setEditingOrg(org)}
                    >
                      Editar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => setMembersOrg(org)}
                    >
                      <Users className="h-4 w-4 mr-1" />
                      Membros
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <AddOrganizationDialog open={addDialogOpen} onOpenChange={setAddDialogOpen} />
      
      <EditOrganizationDialog
        organization={editingOrg}
        open={!!editingOrg}
        onOpenChange={(open) => !open && setEditingOrg(null)}
      />

      <OrganizationMembersDialog
        organization={membersOrg}
        open={!!membersOrg}
        onOpenChange={(open) => !open && setMembersOrg(null)}
      />
    </DashboardLayout>
  );
}
