import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search } from "lucide-react";

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

interface DonorFiltersProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  bloodTypeFilter: string;
  onBloodTypeChange: (value: string) => void;
  eligibilityFilter: string;
  onEligibilityChange: (value: string) => void;
}

export function DonorFilters({
  searchTerm,
  onSearchChange,
  bloodTypeFilter,
  onBloodTypeChange,
  eligibilityFilter,
  onEligibilityChange,
}: DonorFiltersProps) {
  return (
    <div className="flex flex-col gap-4 md:flex-row">
      <div className="flex-1 relative">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar por nome, e-mail ou registro..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9"
        />
      </div>
      <Select value={bloodTypeFilter} onValueChange={onBloodTypeChange}>
        <SelectTrigger className="w-full md:w-40">
          <SelectValue placeholder="Tipo Sanguíneo" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos os tipos</SelectItem>
          {BLOOD_TYPES.map((type) => (
            <SelectItem key={type} value={type}>{type}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={eligibilityFilter} onValueChange={onEligibilityChange}>
        <SelectTrigger className="w-full md:w-40">
          <SelectValue placeholder="Elegibilidade" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos</SelectItem>
          <SelectItem value="eligible">Elegíveis</SelectItem>
          <SelectItem value="ineligible">Inelegíveis</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
