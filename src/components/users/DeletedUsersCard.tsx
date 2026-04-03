import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { UserX, RefreshCw, Undo2, Trash2, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { toast } from "sonner";

interface DeletedUser {
  id: string;
  email: string;
  full_name: string;
  deleted_at: string;
}

export function DeletedUsersCard() {
  const [users, setUsers] = useState<DeletedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [restoreDialogOpen, setRestoreDialogOpen] = useState(false);
  const [permanentDeleteDialogOpen, setPermanentDeleteDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<DeletedUser | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchDeletedUsers();
  }, []);

  const fetchDeletedUsers = async () => {
    setLoading(true);
    try {
      // We need to use the admin client via edge function or RPC
      // For now, we query profiles with deleted_at not null
      const { data, error } = await supabase
        .from("profiles")
        .select("id, email, full_name, deleted_at")
        .not("deleted_at", "is", null)
        .order("deleted_at", { ascending: false });

      if (error) throw error;
      setUsers(data as DeletedUser[] || []);
    } catch (error) {
      console.error("Error fetching deleted users:", error);
      toast.error("Erro ao carregar utilizadores eliminados");
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async () => {
    if (!selectedUser) return;
    setActionLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke("restore-user", {
        body: { userId: selectedUser.id }
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      toast.success(`Utilizador ${selectedUser.full_name} restaurado com sucesso!`);
      fetchDeletedUsers();
      setRestoreDialogOpen(false);
      setSelectedUser(null);
    } catch (error: any) {
      console.error("Error restoring user:", error);
      toast.error("Erro ao restaurar utilizador: " + error.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handlePermanentDelete = async () => {
    if (!selectedUser) return;
    setActionLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke("delete-user", {
        body: { userId: selectedUser.id, permanent: true }
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      toast.success(`Utilizador ${selectedUser.full_name} eliminado permanentemente!`);
      fetchDeletedUsers();
      setPermanentDeleteDialogOpen(false);
      setSelectedUser(null);
    } catch (error: any) {
      console.error("Error permanently deleting user:", error);
      toast.error("Erro ao eliminar utilizador: " + error.message);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <UserX className="h-5 w-5" />
                Utilizadores Desativados
              </CardTitle>
              <CardDescription>
                Utilizadores que foram desativados e podem ser restaurados
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={fetchDeletedUsers} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : users.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
              <AlertCircle className="h-12 w-12 mb-4" />
              <p>Nenhum utilizador desativado</p>
            </div>
          ) : (
            <ScrollArea className="h-[300px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Desativado em</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.full_name}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {format(new Date(user.deleted_at), "dd/MM/yyyy HH:mm", { locale: pt })}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => { setSelectedUser(user); setRestoreDialogOpen(true); }}
                        >
                          <Undo2 className="h-4 w-4 mr-1" />
                          Restaurar
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => { setSelectedUser(user); setPermanentDeleteDialogOpen(true); }}
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          Eliminar
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Restore Dialog */}
      <AlertDialog open={restoreDialogOpen} onOpenChange={setRestoreDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restaurar Utilizador</AlertDialogTitle>
            <AlertDialogDescription>
              Deseja restaurar o utilizador <strong>{selectedUser?.full_name}</strong> ({selectedUser?.email})?
              <br /><br />
              O utilizador poderá voltar a aceder ao sistema normalmente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleRestore} disabled={actionLoading}>
              {actionLoading ? "Restaurando..." : "Restaurar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Permanent Delete Dialog */}
      <AlertDialog open={permanentDeleteDialogOpen} onOpenChange={setPermanentDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar Permanentemente</AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>
                Deseja eliminar <strong>permanentemente</strong> o utilizador{" "}
                <strong>{selectedUser?.full_name}</strong> ({selectedUser?.email})?
              </p>
              <p className="text-destructive font-medium">
                ⚠️ Esta ação é irreversível. Todos os dados serão eliminados definitivamente.
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handlePermanentDelete}
              disabled={actionLoading}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {actionLoading ? "Eliminando..." : "Eliminar Permanentemente"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
