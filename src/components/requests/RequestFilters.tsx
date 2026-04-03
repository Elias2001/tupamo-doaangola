import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search } from "lucide-react";

interface RequestFiltersProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  filterUrgency: string;
  onUrgencyChange: (value: string) => void;
  filterSource: string;
  onSourceChange: (value: string) => void;
}

export function RequestFilters({
  searchTerm,
  onSearchChange,
  filterUrgency,
  onUrgencyChange,
  filterSource,
  onSourceChange,
}: RequestFiltersProps) {
  return (
    <div className="flex flex-col md:flex-row gap-4">
      <div className="flex-1 relative">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar por hospital, paciente ou tipo sanguíneo..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9"
        />
      </div>
      <Select value={filterUrgency} onValueChange={onUrgencyChange}>
        <SelectTrigger className="w-full md:w-[180px]">
          <SelectValue placeholder="Urgência" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todas urgências</SelectItem>
          <SelectItem value="low">Baixa</SelectItem>
          <SelectItem value="medium">Média</SelectItem>
          <SelectItem value="high">Alta</SelectItem>
          <SelectItem value="critical">Crítica</SelectItem>
        </SelectContent>
      </Select>
      <Select value={filterSource} onValueChange={onSourceChange}>
        <SelectTrigger className="w-full md:w-[180px]">
          <SelectValue placeholder="Origem" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todas origens</SelectItem>
          <SelectItem value="hospital">Hospital</SelectItem>
          <SelectItem value="family">Familiar</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
