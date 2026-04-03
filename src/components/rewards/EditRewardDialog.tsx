import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUpdateReward, rewardTypeLabels, type Reward, type RewardType } from "@/hooks/useRewards";
import { useActivePartners, type Partner } from "@/hooks/usePartners";

const formSchema = z.object({
  partner_id: z.string().uuid("Seleccione um parceiro"),
  title: z.string().min(2, "Título deve ter pelo menos 2 caracteres"),
  description: z.string().min(10, "Descrição deve ter pelo menos 10 caracteres"),
  points_cost: z.coerce.number().min(1, "Custo deve ser pelo menos 1 ponto"),
  reward_type: z.enum(["discount", "free_item", "voucher", "experience"]),
  discount_percentage: z.coerce.number().min(1).max(100).optional().or(z.literal("")),
  quantity_available: z.coerce.number().min(1).optional().or(z.literal("")),
  max_per_donor: z.coerce.number().min(1).default(1),
  min_donor_level: z.string().default("Bronze"),
  valid_until: z.string().optional(),
  image_url: z.string().url("URL inválido").optional().or(z.literal("")),
});

type FormData = z.infer<typeof formSchema>;

interface EditRewardDialogProps {
  reward: (Reward & { partner: Partner }) | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const donorLevels = ["Bronze", "Prata", "Ouro", "Diamante"];

export function EditRewardDialog({ reward, open, onOpenChange }: EditRewardDialogProps) {
  const updateMutation = useUpdateReward();
  const { data: partners } = useActivePartners();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      partner_id: "",
      title: "",
      description: "",
      points_cost: 100,
      reward_type: "discount",
      max_per_donor: 1,
      min_donor_level: "Bronze",
    },
  });

  useEffect(() => {
    if (reward) {
      form.reset({
        partner_id: reward.partner_id,
        title: reward.title,
        description: reward.description,
        points_cost: reward.points_cost,
        reward_type: reward.reward_type,
        discount_percentage: reward.discount_percentage || "",
        quantity_available: reward.quantity_available || "",
        max_per_donor: reward.max_per_donor,
        min_donor_level: reward.min_donor_level,
        valid_until: reward.valid_until || "",
        image_url: reward.image_url || "",
      });
    }
  }, [reward, form]);

  const rewardType = form.watch("reward_type");

  const onSubmit = async (data: FormData) => {
    if (!reward) return;

    await updateMutation.mutateAsync({
      id: reward.id,
      data: {
        partner_id: data.partner_id,
        title: data.title,
        description: data.description,
        points_cost: data.points_cost,
        reward_type: data.reward_type as RewardType,
        discount_percentage: data.discount_percentage ? Number(data.discount_percentage) : undefined,
        quantity_available: data.quantity_available ? Number(data.quantity_available) : undefined,
        max_per_donor: data.max_per_donor,
        min_donor_level: data.min_donor_level,
        valid_until: data.valid_until || undefined,
        image_url: data.image_url || undefined,
      },
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar Recompensa</DialogTitle>
          <DialogDescription>
            Actualizar informações da recompensa.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="partner_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Parceiro *</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccionar parceiro" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {partners?.map((partner) => (
                        <SelectItem key={partner.id} value={partner.id}>
                          {partner.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Título *</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: 20% de desconto em produtos" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descrição *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Descreva os detalhes da recompensa..."
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="reward_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tipo *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Tipo de recompensa" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.entries(rewardTypeLabels).map(([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="points_cost"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Custo em Pontos *</FormLabel>
                    <FormControl>
                      <Input type="number" min={1} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {rewardType === "discount" && (
              <FormField
                control={form.control}
                name="discount_percentage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Percentagem de Desconto</FormLabel>
                    <FormControl>
                      <Input type="number" min={1} max={100} placeholder="Ex: 20" {...field} />
                    </FormControl>
                    <FormDescription>Valor entre 1 e 100%</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="quantity_available"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quantidade Disponível</FormLabel>
                    <FormControl>
                      <Input type="number" min={1} placeholder="Ilimitado" {...field} />
                    </FormControl>
                    <FormDescription>Deixe vazio para ilimitado</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="max_per_donor"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Limite por Doador</FormLabel>
                    <FormControl>
                      <Input type="number" min={1} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="min_donor_level"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nível Mínimo</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {donorLevels.map((level) => (
                          <SelectItem key={level} value={level}>
                            {level}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="valid_until"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Válido Até</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="image_url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>URL da Imagem</FormLabel>
                  <FormControl>
                    <Input placeholder="https://exemplo.com/imagem.jpg" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? "A guardar..." : "Guardar Alterações"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
