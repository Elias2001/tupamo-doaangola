import { useState } from "react";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface UserWithRoles {
  id: string;
  email: string;
  full_name: string;
}

interface DeleteUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: UserWithRoles | null;
  onSuccess: () => void;
}

export function DeleteUserDialog({ open, onOpenChange, user, onSuccess }: DeleteUserDialogProps) {
  const [loading, setLoading] = useState(false);
  const [permanent, setPermanent] = useState(false);

  const handleDelete = async () => {
    if (!user) return;

    setLoading(true);

    try {
      // First, get the current session to ensure we have a valid token
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError || !sessionData.session) {
        console.error("Session error:", sessionError);
        throw new Error("Sessão expirada. Por favor, faça login novamente.");
      }

      

      // Call the edge function to delete the user
      const { data, error } = await supabase.functions.invoke("delete-user", {
        body: { userId: user.id, permanent }
      });

      if (error) {
        console.error("Edge function error:", error);
        throw new Error(error.message || "Erro ao eliminar utilizador");
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      if (permanent) {
        toast.success("Utilizador eliminado permanentemente do sistema!");
      } else {
        toast.success("Utilizador desativado. Pode ser restaurado mais tarde.");
      }
      
      setPermanent(false);
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error deleting user:", error);
      toast.error("Erro ao eliminar utilizador: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <AlertDialog open={open} onOpenChange={(open) => { onOpenChange(open); if (!open) setPermanent(false); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Eliminar Utilizador</AlertDialogTitle>
          <AlertDialogDescription className="space-y-3">
            <p>
              Deseja eliminar o utilizador <strong>{user.full_name}</strong> ({user.email})?
            </p>
            <div className="flex items-center space-x-2 pt-2">
              <Checkbox 
                id="permanent" 
                checked={permanent} 
                onCheckedChange={(checked) => setPermanent(checked as boolean)}
              />
              <Label htmlFor="permanent" className="text-sm font-normal cursor-pointer">
                Eliminar permanentemente (não poderá ser restaurado)
              </Label>
            </div>
            {permanent && (
              <p className="text-destructive font-medium text-sm">
                ⚠️ Atenção: Esta ação é irreversível. Todos os dados serão eliminados.
              </p>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={loading}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {loading ? "Processando..." : permanent ? "Eliminar Permanentemente" : "Desativar Utilizador"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
