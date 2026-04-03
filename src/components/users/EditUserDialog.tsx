import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Mail, KeyRound, Eye, EyeOff } from "lucide-react";
import { PhoneInput } from "@/components/ui/phone-input";

interface UserWithRoles {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  roles: Array<{ role: string }>;
}

interface EditUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: UserWithRoles | null;
  onSuccess: () => void;
}

export function EditUserDialog({ open, onOpenChange, user, onSuccess }: EditUserDialogProps) {
  const [loading, setLoading] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [settingPassword, setSettingPassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordData, setPasswordData] = useState({
    newPassword: "",
    confirmPassword: "",
  });
  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
    roles: {
      admin: false,
      donor: false,
    },
  });

  useEffect(() => {
    if (user) {
      setFormData({
        full_name: user.full_name || "",
        phone: user.phone || "",
        roles: {
          admin: user.roles.some((r) => r.role === "admin"),
          donor: user.roles.some((r) => r.role === "donor"),
        },
      });
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);

    try {
      // Update profile
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          full_name: formData.full_name,
          phone: formData.phone || null,
        })
        .eq("id", user.id);

      if (profileError) throw profileError;

      // Delete existing roles
      await supabase.from("user_roles").delete().eq("user_id", user.id);

      // Add new roles - only admin and donor are valid system roles now
      const rolesToAdd = Object.entries(formData.roles)
        .filter(([_, enabled]) => enabled)
        .map(([role]) => ({
          user_id: user.id,
          role: role as "admin" | "donor",
        }));

      if (rolesToAdd.length > 0) {
        const { error: rolesError } = await supabase
          .from("user_roles")
          .insert(rolesToAdd);

        if (rolesError) throw rolesError;
      }

      toast.success("Utilizador atualizado com sucesso!");
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error updating user:", error);
      toast.error("Erro ao atualizar utilizador: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSendPasswordReset = async () => {
    if (!user) return;
    setSendingReset(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
        redirectTo: `${window.location.origin}/reset-password`
      });
      if (error) throw error;
      toast.success(`Email de redefinição enviado para ${user.email}`);
    } catch (error: any) {
      console.error("Password reset error:", error);
      toast.error("Erro ao enviar email de redefinição");
    } finally {
      setSendingReset(false);
    }
  };

  const handleSetPassword = async () => {
    if (!user) return;

    // Validate passwords
    if (passwordData.newPassword.length < 6) {
      toast.error("A senha deve ter pelo menos 6 caracteres");
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error("As senhas não coincidem");
      return;
    }

    setSettingPassword(true);
    try {
      const { data, error } = await supabase.functions.invoke("set-user-password", {
        body: { 
          userId: user.id, 
          newPassword: passwordData.newPassword 
        }
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      toast.success("Senha definida com sucesso!");
      setPasswordData({ newPassword: "", confirmPassword: "" });
    } catch (error: any) {
      console.error("Set password error:", error);
      toast.error(error.message || "Erro ao definir senha");
    } finally {
      setSettingPassword(false);
    }
  };

  if (!user) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Editar Utilizador</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input id="email" value={user.email} disabled className="bg-muted" />
            <p className="text-xs text-muted-foreground">O e-mail não pode ser alterado</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="full_name">Nome Completo *</Label>
            <Input
              id="full_name"
              value={formData.full_name}
              onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Telefone</Label>
            <PhoneInput
              value={formData.phone}
              onChange={(value) => setFormData({ ...formData, phone: value })}
            />
          </div>

          <div className="space-y-2">
            <Label>Roles de Sistema</Label>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="role-admin"
                  checked={formData.roles.admin}
                  onCheckedChange={(checked) =>
                    setFormData({
                      ...formData,
                      roles: { ...formData.roles, admin: checked as boolean },
                    })
                  }
                />
                <label htmlFor="role-admin" className="text-sm cursor-pointer">
                  Administrador - Acesso global ao sistema
                </label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="role-donor"
                  checked={formData.roles.donor}
                  onCheckedChange={(checked) =>
                    setFormData({
                      ...formData,
                      roles: { ...formData.roles, donor: checked as boolean },
                    })
                  }
                />
                <label htmlFor="role-donor" className="text-sm cursor-pointer">
                  Doador - Acesso às suas doações e recompensas
                </label>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Roles de organização (Admin/Gestor/Técnico) são geridos na secção "Associação a Organização" abaixo.
            </p>
          </div>

          <Separator />

          <div className="space-y-3">
            <Label className="flex items-center gap-2">
              <KeyRound className="h-4 w-4" />
              Definir Senha Manualmente
            </Label>
            <div className="space-y-2">
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="Nova senha (mín. 6 caracteres)"
                  value={passwordData.newPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              <div className="relative">
                <Input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirmar senha"
                  value={passwordData.confirmPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              <Button 
                type="button" 
                variant="secondary" 
                onClick={handleSetPassword}
                disabled={settingPassword || !passwordData.newPassword || !passwordData.confirmPassword}
                className="w-full"
              >
                <KeyRound className="h-4 w-4 mr-2" />
                {settingPassword ? "Definindo..." : "Definir Nova Senha"}
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2 text-muted-foreground">
              <Mail className="h-4 w-4" />
              Ou enviar email de redefinição
            </Label>
            <Button 
              type="button" 
              variant="outline" 
              onClick={handleSendPasswordReset}
              disabled={sendingReset}
              className="w-full"
            >
              <Mail className="h-4 w-4 mr-2" />
              {sendingReset ? "Enviando..." : "Enviar Email de Redefinição"}
            </Button>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading} className="bg-red-600 hover:bg-red-700">
              {loading ? "Salvando..." : "Salvar Alterações"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
