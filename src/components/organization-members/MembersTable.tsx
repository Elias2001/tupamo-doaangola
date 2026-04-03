import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Users, UserPlus, Trash2, Edit, Heart } from "lucide-react";

const roleLabels: Record<string, string> = {
  admin: "Administrador",
  manager: "Gestor",
  technician: "Técnico",
  staff: "Técnico",
};

interface MembersTableProps {
  members: any[];
  membersLoading: boolean;
  canManageMembers: boolean;
  currentUserId: string | undefined;
  donorUserIds: Set<string>;
  onAddMember: () => void;
  onEditMember: (member: any) => void;
  onRemoveMember: (member: any) => void;
  onMakeDonor: (member: any) => void;
}

export function MembersTable({
  members,
  membersLoading,
  canManageMembers,
  currentUserId,
  donorUserIds,
  onAddMember,
  onEditMember,
  onRemoveMember,
  onMakeDonor,
}: MembersTableProps) {
  const isSelf = (member: any) => member.user_id === currentUserId;
  const isDonor = (member: any) => donorUserIds.has(member.user_id);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Membros da Organização</CardTitle>
        <CardDescription>
          Lista de todos os utilizadores com acesso a esta organização
        </CardDescription>
      </CardHeader>
      <CardContent>
        {membersLoading ? (
          <div className="text-center py-8 text-muted-foreground">
            Carregando membros...
          </div>
        ) : members.length === 0 ? (
          <div className="text-center py-8">
            <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">Nenhum membro encontrado</p>
            {canManageMembers && (
              <Button className="mt-4" onClick={onAddMember}>
                <UserPlus className="mr-2 h-4 w-4" />
                Adicionar Primeiro Membro
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Membro</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Papel</TableHead>
                  <TableHead>Desde</TableHead>
                  {canManageMembers && <TableHead className="text-right">Ações</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((member: any) => (
                  <TableRow key={member.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarFallback className="bg-primary/10 text-primary">
                            {member.profiles?.full_name?.slice(0, 2).toUpperCase() || "??"}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{member.profiles?.full_name || "N/A"}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {member.profiles?.email || "N/A"}
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant={
                          member.role === "admin" ? "destructive" : 
                          member.role === "manager" ? "default" : 
                          "secondary"
                        }
                      >
                        {roleLabels[member.role] || member.role}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(member.created_at).toLocaleDateString("pt-PT")}
                    </TableCell>
                    {canManageMembers && (
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {!isDonor(member) && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="text-primary hover:text-primary"
                                  onClick={() => onMakeDonor(member)}
                                >
                                  <Heart className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Tornar Doador</p>
                              </TooltipContent>
                            </Tooltip>
                          )}
                          {isDonor(member) && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Badge variant="outline" className="gap-1 border-primary/30 bg-primary/5 text-primary mr-1">
                                  <Heart className="h-3 w-3 fill-primary" />
                                  Doador
                                </Badge>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Este membro também é doador</p>
                              </TooltipContent>
                            </Tooltip>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => onEditMember(member)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive disabled:opacity-50"
                            onClick={() => onRemoveMember(member)}
                            disabled={isSelf(member)}
                            title={isSelf(member) ? "Não pode remover-se a si mesmo" : "Remover membro"}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
