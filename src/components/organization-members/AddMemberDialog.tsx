import { useState, useEffect, useCallback } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UserPlus, XCircle, UserRoundPlus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const roleDescriptions: Record<string, string> = {
  admin: "Pode gerir membros e todas as configurações",
  manager: "Pode aprovar pedidos, criar campanhas e gerir analytics",
  technician: "Pode registar doações, gerir stock e triagem de doadores",
};

interface AddMemberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: any[];
  onAddMember: (userId: string, role: "admin" | "manager" | "technician") => Promise<void>;
  isLoading: boolean;
  showCreateStaffOption?: boolean;
  onCreateStaff?: () => void;
}

export function AddMemberDialog({
  open,
  onOpenChange,
  members,
  onAddMember,
  isLoading,
  showCreateStaffOption = false,
  onCreateStaff,
}: AddMemberDialogProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<{ id: string; full_name: string; email: string; phone: string | null }[]>([]);
  const [selectedUser, setSelectedUser] = useState<{ id: string; full_name: string; email: string; phone: string | null } | null>(null);
  const [selectedRole, setSelectedRole] = useState<"admin" | "manager" | "technician">("technician");

  // Debounced search for users
  const searchUsers = useCallback(async (query: string) => {
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }
    
    setSearching(true);
    try {
      const searchTerm = query.toLowerCase();
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, email, phone")
        .or(`email.ilike.%${searchTerm}%,full_name.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%`)
        .is("deleted_at", null)
        .limit(10);

      if (error) throw error;

      // Filter out users who are already members
      const filteredResults = (data || []).filter(
        user => !members?.some((m: any) => m.user_id === user.id)
      );
      
      setSearchResults(filteredResults);
    } catch (error: any) {
      console.error("Error searching users:", error);
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  }, [members]);

  // Debounce effect for search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery && !selectedUser) {
        searchUsers(searchQuery);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, searchUsers, selectedUser]);

  const handleSelectUser = (user: { id: string; full_name: string; email: string; phone: string | null }) => {
    setSelectedUser(user);
    setSearchQuery(user.email);
    setSearchResults([]);
  };

  const handleClearSelection = () => {
    setSelectedUser(null);
    setSearchQuery("");
    setSearchResults([]);
  };

  const handleClose = () => {
    onOpenChange(false);
    setSelectedUser(null);
    setSearchQuery("");
    setSearchResults([]);
  };

  const handleSubmit = async () => {
    if (!selectedUser) return;
    await onAddMember(selectedUser.id, selectedRole);
    handleClearSelection();
    setSelectedRole("technician");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            Adicionar Membro
          </DialogTitle>
          <DialogDescription>
            Pesquise por email para adicionar um utilizador existente à organização.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Create new staff option */}
          {showCreateStaffOption && onCreateStaff && (
            <Button
              variant="outline"
              className="w-full justify-start gap-2 border-dashed"
              onClick={() => {
                handleClose();
                onCreateStaff();
              }}
            >
              <UserRoundPlus className="h-4 w-4 text-primary" />
              <div className="text-left">
                <p className="font-medium">Criar Novo Funcionário</p>
                <p className="text-xs text-muted-foreground">O utilizador não existe? Crie uma nova conta.</p>
              </div>
            </Button>
          )}

          {showCreateStaffOption && (
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">ou pesquise existente</span>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label>Pesquisar utilizador</Label>
            <div className="relative">
              <Input
                type="text"
                placeholder="Nome, email ou telefone..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (selectedUser) {
                    setSelectedUser(null);
                  }
                }}
                className="pr-10"
              />
              {searching && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Digite pelo menos 2 caracteres para pesquisar
            </p>
          </div>

          {/* Search Results Dropdown */}
          {searchResults.length > 0 && !selectedUser && (
            <div className="border rounded-lg divide-y max-h-48 overflow-y-auto">
              {searchResults.map((user) => (
                <button
                  key={user.id}
                  type="button"
                  className="w-full p-3 flex items-center gap-3 hover:bg-muted/50 transition-colors text-left"
                  onClick={() => handleSelectUser(user)}
                >
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary/10 text-primary text-sm">
                      {user.full_name.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{user.full_name}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {user.email}{user.phone && ` · ${user.phone}`}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* No results message */}
          {searchQuery.length >= 2 && !searching && searchResults.length === 0 && !selectedUser && (
            <div className="text-center py-4 text-muted-foreground text-sm space-y-2">
              <p>Nenhum utilizador encontrado.</p>
              {showCreateStaffOption && onCreateStaff && (
                <Button variant="link" size="sm" onClick={() => {
                  handleClose();
                  onCreateStaff();
                }}>
                  Criar novo funcionário?
                </Button>
              )}
            </div>
          )}

          {/* Selected User */}
          {selectedUser && (
            <div className="p-4 border rounded-lg bg-muted/50 space-y-4">
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="bg-primary/10 text-primary">
                    {selectedUser.full_name.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <p className="font-medium">{selectedUser.full_name}</p>
                  <p className="text-sm text-muted-foreground">
                    {selectedUser.email}{selectedUser.phone && ` · ${selectedUser.phone}`}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={handleClearSelection}
                >
                  <XCircle className="h-4 w-4" />
                </Button>
              </div>

              <div className="space-y-2">
                <Label>Papel na organização</Label>
                <Select value={selectedRole} onValueChange={(v: any) => setSelectedRole(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">
                      <div className="flex flex-col">
                        <span>Administrador</span>
                        <span className="text-xs text-muted-foreground">{roleDescriptions.admin}</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="manager">
                      <div className="flex flex-col">
                        <span>Gestor</span>
                        <span className="text-xs text-muted-foreground">{roleDescriptions.manager}</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="technician">
                      <div className="flex flex-col">
                        <span>Técnico</span>
                        <span className="text-xs text-muted-foreground">{roleDescriptions.technician}</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={!selectedUser || isLoading}>
            {isLoading ? "A adicionar..." : "Adicionar Membro"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
