import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Edit } from "lucide-react";

const roleDescriptions: Record<string, string> = {
  admin: "Pode gerir membros e todas as configurações",
  manager: "Pode aprovar pedidos, criar campanhas e gerir analytics",
  technician: "Pode registar doações, gerir stock e triagem de doadores",
};

interface EditRoleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  member: any | null;
  currentRole: "admin" | "manager" | "technician";
  onRoleChange: (role: "admin" | "manager" | "technician") => void;
  onSubmit: () => Promise<void>;
  isLoading: boolean;
}

export function EditRoleDialog({
  open,
  onOpenChange,
  member,
  currentRole,
  onRoleChange,
  onSubmit,
  isLoading,
}: EditRoleDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Edit className="h-5 w-5" />
            Alterar Papel
          </DialogTitle>
          <DialogDescription>
            Alterar o papel de {member?.profiles?.full_name} na organização.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          <div className="space-y-2">
            <Label>Novo papel</Label>
            <Select value={currentRole} onValueChange={(v: any) => onRoleChange(v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Administrador</SelectItem>
                <SelectItem value="manager">Gestor</SelectItem>
                <SelectItem value="technician">Técnico</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">
              {roleDescriptions[currentRole]}
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={onSubmit} disabled={isLoading}>
            {isLoading ? "A guardar..." : "Guardar Alteração"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
