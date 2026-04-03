import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { UserPlus, Trash2, Users, Search, Phone, Mail, User, X, Check, Loader2, Heart } from "lucide-react";
import { Organization, useOrganizationMembers, useAddOrganizationMember, useRemoveOrganizationMember } from "@/hooks/useOrganizations";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface OrganizationMembersDialogProps {
  organization: Organization | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface SearchResult {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
}

const roleLabels: Record<string, string> = {
  admin: "Administrador",
  manager: "Gestor",
  staff: "Funcionário",
};

const roleBadgeColors: Record<string, string> = {
  admin: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
  manager: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
  staff: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300",
};

export function OrganizationMembersDialog({ organization, open, onOpenChange }: OrganizationMembersDialogProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRole, setSelectedRole] = useState<"admin" | "manager" | "staff">("staff");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [selectedUser, setSelectedUser] = useState<SearchResult | null>(null);
  const [searching, setSearching] = useState(false);
  const [donorUserIds, setDonorUserIds] = useState<Set<string>>(new Set());

  const { data: members, isLoading } = useOrganizationMembers(organization?.id);
  const addMember = useAddOrganizationMember();
  const removeMember = useRemoveOrganizationMember();

  // Fetch which members are also donors
  useEffect(() => {
    if (!members || members.length === 0) {
      setDonorUserIds(new Set());
      return;
    }

    const fetchDonorStatus = async () => {
      const userIds = members.map((m: any) => m.user_id);
      const { data: donors } = await supabase
        .from("donors")
        .select("user_id")
        .in("user_id", userIds);

      if (donors) {
        setDonorUserIds(new Set(donors.map(d => d.user_id)));
      }
    };

    fetchDonorStatus();
  }, [members]);

  // Auto-search with debounce
  useEffect(() => {
    if (selectedUser) return; // Don't search if user is already selected
    
    const query = searchQuery.trim();
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    const timeoutId = setTimeout(async () => {
      setSearching(true);
      
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("id, full_name, email, phone")
          .or(`full_name.ilike.%${query}%,email.ilike.%${query}%,phone.ilike.%${query}%`)
          .is("deleted_at", null)
          .limit(10);

        if (error) throw error;

        if (data && data.length > 0) {
          // Filter out users that are already members
          const existingMemberIds = members?.map((m: any) => m.user_id) || [];
          const filteredResults = data.filter(user => !existingMemberIds.includes(user.id));
          setSearchResults(filteredResults);
        } else {
          setSearchResults([]);
        }
      } catch (error: any) {
        console.error("Search error:", error);
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery, members, selectedUser]);

  const handleSelectUser = (user: SearchResult) => {
    setSelectedUser(user);
    setSearchResults([]);
    setSearchQuery("");
  };

  const handleAddMember = async () => {
    if (!selectedUser || !organization) {
      toast.error("Selecione um utilizador primeiro");
      return;
    }

    try {
      // If assigning admin role in organization, use edge function for extra security
      if (selectedRole === "admin") {
        const response = await supabase.functions.invoke("promote-user", {
          body: { targetUserId: selectedUser.id, role: "manager" },
        });

        if (response.error) {
          toast.error("Erro ao promover utilizador: " + response.error.message);
          return;
        }
      }

      await addMember.mutateAsync({
        organization_id: organization.id,
        user_id: selectedUser.id,
        role: selectedRole,
      });

      toast.success("Membro adicionado com sucesso!");
      resetForm();
    } catch (error: any) {
      toast.error("Erro ao adicionar membro: " + error.message);
    }
  };

  const resetForm = () => {
    setSelectedUser(null);
    setSearchQuery("");
    setSearchResults([]);
    setShowAddForm(false);
    setSelectedRole("staff");
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!organization) return;
    
    if (!confirm("Tem certeza que deseja remover este membro?")) return;

    await removeMember.mutateAsync({
      memberId,
      organizationId: organization.id,
    });
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      if (!isOpen) resetForm();
      onOpenChange(isOpen);
    }}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Membros - {organization?.name}
          </DialogTitle>
          <DialogDescription>
            Gerir utilizadores que podem operar nesta organização.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {!showAddForm ? (
            <Button onClick={() => setShowAddForm(true)} className="w-full">
              <UserPlus className="mr-2 h-4 w-4" />
              Adicionar Membro
            </Button>
          ) : (
            <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
              {/* Search Section */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Search className="h-4 w-4" />
                  Pesquisar utilizador
                </Label>
                <p className="text-xs text-muted-foreground">
                  Pesquise por nome, email ou telefone
                </p>
                <div className="relative">
                  <Input
                    type="text"
                    placeholder="Comece a escrever..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pr-10"
                  />
                  {searching && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    </div>
                  )}
                </div>
              </div>

              {/* Search Results */}
              {searchResults.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">
                    {searchResults.length} resultado{searchResults.length > 1 ? "s" : ""} encontrado{searchResults.length > 1 ? "s" : ""}
                  </Label>
                  <ScrollArea className="max-h-[150px]">
                    <div className="space-y-1">
                      {searchResults.map((user) => (
                        <button
                          key={user.id}
                          onClick={() => handleSelectUser(user)}
                          className="w-full flex items-center gap-3 p-2 rounded-md hover:bg-accent text-left transition-colors"
                        >
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="text-xs">
                              {user.full_name.slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">{user.full_name}</p>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <Mail className="h-3 w-3 shrink-0" />
                              <span className="truncate">{user.email}</span>
                            </div>
                            {user.phone && (
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <Phone className="h-3 w-3 shrink-0" />
                                <span>{user.phone}</span>
                              </div>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              )}

              {/* No results message */}
              {searchQuery.length >= 2 && searchResults.length === 0 && !selectedUser && !searching && (
                <div className="text-center py-3 text-sm text-muted-foreground">
                  <User className="h-6 w-6 mx-auto mb-1 opacity-50" />
                  Nenhum utilizador encontrado
                </div>
              )}

              {/* Selected User */}
              {selectedUser && (
                <div className="p-3 bg-background rounded border space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback>
                          {selectedUser.full_name.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{selectedUser.full_name}</p>
                        <p className="text-sm text-muted-foreground">{selectedUser.email}</p>
                        {selectedUser.phone && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {selectedUser.phone}
                          </p>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => setSelectedUser(null)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="space-y-2">
                    <Label>Função na organização</Label>
                    <Select value={selectedRole} onValueChange={(v: any) => setSelectedRole(v)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Administrador</SelectItem>
                        <SelectItem value="manager">Gestor</SelectItem>
                        <SelectItem value="staff">Funcionário</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <Button onClick={handleAddMember} className="w-full" disabled={addMember.isPending}>
                    <Check className="mr-2 h-4 w-4" />
                    {addMember.isPending ? "A adicionar..." : "Adicionar Membro"}
                  </Button>
                </div>
              )}

              <Button variant="outline" onClick={resetForm} className="w-full">
                Cancelar
              </Button>
            </div>
          )}

          <ScrollArea className="h-[300px]">
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">
                A carregar membros...
              </div>
            ) : members?.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
                Nenhum membro adicionado
              </div>
            ) : (
              <div className="space-y-2">
                {members?.map((member: any) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between p-3 rounded-lg border bg-card"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback>
                          {member.profiles?.full_name?.slice(0, 2).toUpperCase() || "??"}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{member.profiles?.full_name}</p>
                        <p className="text-sm text-muted-foreground">{member.profiles?.email}</p>
                        {member.profiles?.phone && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {member.profiles?.phone}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {donorUserIds.has(member.user_id) && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Badge variant="outline" className="gap-1 border-primary/30 bg-primary/5 text-primary">
                              <Heart className="h-3 w-3 fill-primary" />
                              Doador
                            </Badge>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Este membro também é doador registado</p>
                          </TooltipContent>
                        </Tooltip>
                      )}
                      <Badge className={roleBadgeColors[member.role]}>
                        {roleLabels[member.role]}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => handleRemoveMember(member.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
}
