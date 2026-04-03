import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useAuth } from "@/contexts/AuthContext";
import { useRoles } from "@/hooks/useRoles";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Heart, User, MapPin, Droplet, Calendar, Award, Briefcase, Bell } from "lucide-react";
import { BadgesList } from "@/components/profile/BadgesList";
import { LocationCapture } from "@/components/profile/LocationCapture";
import { ResetOnboardingCard } from "@/components/settings/ResetOnboardingCard";
import { MyVolunteersList } from "@/components/volunteers/MyVolunteersList";
import { DonorPointsCard } from "@/components/profile/DonorPointsCard";
import { DonationCertificate } from "@/components/profile/DonationCertificate";
import { DonorRankingCard } from "@/components/profile/DonorRankingCard";
import { DigitalDonorCard } from "@/components/profile/DigitalDonorCard";
import { PhoneInput } from "@/components/ui/phone-input";
import { DateOfBirthPicker } from "@/components/ui/date-of-birth-picker";
import { toISODateString, parseDate } from "@/lib/dateUtils";
import { NotificationPreferencesCard } from "@/components/settings/NotificationPreferencesCard";
import { PreferencesAuditHistory } from "@/components/settings/PreferencesAuditHistory";

export default function Profile() {
  const { profile } = useAuth();
  const { isDonor } = useRoles();
  const [loading, setLoading] = useState(false);
  const [donorData, setDonorData] = useState<any>(null);
  const [donations, setDonations] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    full_name: profile?.full_name || "",
    phone: profile?.phone || "",
    blood_type: "",
    gender: "",
    date_of_birth: "",
    address: "",
    city: "",
    profession: "",
  });

  useEffect(() => {
    if (isDonor) {
      fetchDonorData();
    }
  }, [isDonor, profile]);

  const fetchDonorData = async () => {
    try {
      const { data, error } = await supabase
        .from("donors")
        .select("*")
        .eq("user_id", profile?.id)
        .single();

      if (error && error.code !== "PGRST116") throw error;
      
      if (data) {
        setDonorData(data);
        setFormData(prev => ({
          ...prev,
          blood_type: data.blood_type,
          gender: data.gender,
          date_of_birth: data.date_of_birth,
          address: data.address || "",
          city: data.city,
          profession: data.profession || "",
        }));

        // Fetch donations for the card
        const { data: donationsData } = await supabase
          .from("donations")
          .select("id, scheduled_date, location, status, quantity_ml")
          .eq("donor_id", data.id)
          .order("scheduled_date", { ascending: false });
        
        if (donationsData) {
          setDonations(donationsData);
        }
      }
    } catch (error) {
      console.error("Error fetching donor data:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Update profile
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          full_name: formData.full_name,
          phone: formData.phone,
        })
        .eq("id", profile?.id);

      if (profileError) throw profileError;

      // Update or create donor data if role is donor
      if (isDonor) {
        if (donorData) {
          const { error } = await supabase
            .from("donors")
            .update({
              blood_type: formData.blood_type as any,
              gender: formData.gender,
              date_of_birth: formData.date_of_birth,
              address: formData.address,
              city: formData.city,
              profession: formData.profession || null,
            })
            .eq("id", donorData.id);

          if (error) throw error;
        } else {
          const { error } = await supabase
            .from("donors")
            .insert({
              user_id: profile?.id,
              blood_type: formData.blood_type,
              gender: formData.gender,
              date_of_birth: formData.date_of_birth,
              address: formData.address,
              city: formData.city,
            } as any);

          if (error) throw error;
        }
      }

      toast.success("Perfil atualizado com sucesso!");
      fetchDonorData();
    } catch (error: any) {
      console.error("Error updating profile:", error);
      toast.error(error.message || "Erro ao atualizar perfil");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-4 sm:space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Meu Perfil</h1>
          <p className="text-sm sm:text-base text-muted-foreground">Gerencie suas informações pessoais</p>
        </div>

        <div className="grid gap-3 sm:gap-4 md:gap-6 grid-cols-2 lg:grid-cols-4">
          {isDonor && donorData && (
            <>
              <Card>
                <CardContent className="p-3 sm:p-4 md:pt-6">
                  <div className="flex items-center gap-3 sm:gap-4">
                    <div className="p-2 sm:p-3 rounded-lg bg-primary/10">
                      <Droplet className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
                    </div>
                    <div>
                      <p className="text-xs sm:text-sm text-muted-foreground">Tipo Sanguíneo</p>
                      <p className="text-xl sm:text-2xl font-bold">{donorData.blood_type}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-3 sm:p-4 md:pt-6">
                  <div className="flex items-center gap-3 sm:gap-4">
                    <div className="p-2 sm:p-3 rounded-lg bg-success/10">
                      <Heart className="h-5 w-5 sm:h-6 sm:w-6 text-success" />
                    </div>
                    <div>
                      <p className="text-xs sm:text-sm text-muted-foreground">Total de Doações</p>
                      <p className="text-xl sm:text-2xl font-bold">{donorData.total_donations}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-3 sm:p-4 md:pt-6">
                  <div className="flex items-center gap-3 sm:gap-4">
                    <div className={`p-2 sm:p-3 rounded-lg ${donorData.is_eligible ? 'bg-success/10' : 'bg-warning/10'}`}>
                      <Award className={`h-5 w-5 sm:h-6 sm:w-6 ${donorData.is_eligible ? 'text-success' : 'text-warning'}`} />
                    </div>
                    <div>
                      <p className="text-xs sm:text-sm text-muted-foreground">Status</p>
                      <p className="text-base sm:text-lg font-bold">
                        {donorData.is_eligible ? "Elegível" : "Aguardando"}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-3 sm:p-4 md:pt-6">
                  <div className="flex items-center gap-3 sm:gap-4">
                    <div className="p-2 sm:p-3 rounded-lg bg-info/10">
                      <Award className="h-5 w-5 sm:h-6 sm:w-6 text-info" />
                    </div>
                    <div>
                      <p className="text-xs sm:text-sm text-muted-foreground">Pontos</p>
                      <p className="text-xl sm:text-2xl font-bold">{donorData.points || 0}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        {/* Points Card and Ranking for Donors */}
        {isDonor && donorData && (
          <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
            <div className="space-y-4 sm:space-y-6">
              <DonorPointsCard
                points={donorData.points || 0} 
                totalDonations={donorData.total_donations} 
              />
              <DonationCertificate
                donorId={donorData.id}
                donorName={profile.full_name}
                bloodType={donorData.blood_type}
                registrationNumber={donorData.registration_number || "N/A"}
              />
            </div>
            <DonorRankingCard donorId={donorData.id} />
          </div>
        )}

        <Card>
          <CardHeader className="p-4 sm:p-6">
            <CardTitle className="text-lg sm:text-xl">Informações Pessoais</CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 pt-0 sm:pt-0">
            <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
              <div className="grid gap-3 sm:gap-4 grid-cols-1 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="full_name">
                    <User className="h-4 w-4 inline mr-2" />
                    Nome Completo
                  </Label>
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

                {isDonor && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="blood_type">
                        <Droplet className="h-4 w-4 inline mr-2" />
                        Tipo Sanguíneo
                      </Label>
                      <Select
                        value={formData.blood_type}
                        onValueChange={(value) => setFormData({ ...formData, blood_type: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent className="bg-popover">
                          {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map(type => (
                            <SelectItem key={type} value={type}>{type}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="gender">Sexo</Label>
                      <Select
                        value={formData.gender}
                        onValueChange={(value) => setFormData({ ...formData, gender: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent className="bg-popover">
                          <SelectItem value="male">Masculino</SelectItem>
                          <SelectItem value="female">Feminino</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="date_of_birth">
                        <Calendar className="h-4 w-4 inline mr-2" />
                        Data de Nascimento
                      </Label>
                      <DateOfBirthPicker
                        value={parseDate(formData.date_of_birth) || undefined}
                        onChange={(date) => setFormData({ ...formData, date_of_birth: date ? toISODateString(date) : "" })}
                        minAge={18}
                        maxAge={100}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="city">
                        <MapPin className="h-4 w-4 inline mr-2" />
                        Cidade
                      </Label>
                      <Input
                        id="city"
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        required={isDonor}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="profession">
                        <Briefcase className="h-4 w-4 inline mr-2" />
                        Profissão
                      </Label>
                      <Input
                        id="profession"
                        value={formData.profession}
                        onChange={(e) => setFormData({ ...formData, profession: e.target.value })}
                        placeholder="Ex: Engenheiro, Professor..."
                      />
                    </div>

                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="address">Endereço</Label>
                      <Input
                        id="address"
                        value={formData.address}
                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      />
                    </div>
                  </>
                )}
              </div>

              <Button type="submit" disabled={loading} className="w-full md:w-auto">
                {loading ? "Salvando..." : "Salvar Alterações"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Notification Preferences - for all users */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Preferências de Notificação
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <NotificationPreferencesCard />
          </CardContent>
        </Card>
        <PreferencesAuditHistory />

        {isDonor && donorData && (
          <>
            {/* Location Capture */}
            <LocationCapture
              donorId={donorData.id}
              currentLocation={{
                latitude: donorData.latitude,
                longitude: donorData.longitude,
              }}
              onLocationUpdated={fetchDonorData}
            />

            {/* Digital Donor Card */}
            <Card>
              <CardHeader>
                <CardTitle>Cartão Digital do Doador</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <DigitalDonorCard 
                  donor={donorData} 
                  profile={{
                    full_name: profile.full_name,
                    phone: profile.phone,
                    email: profile.email,
                  }}
                  donations={donations}
                />
              </CardContent>
            </Card>

            <BadgesList donorId={donorData.id} />

            {/* My Volunteers */}
            <MyVolunteersList donorId={donorData.id} />
            
            {/* Reset Onboarding */}
            <ResetOnboardingCard />
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
