import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Settings2 } from "lucide-react";

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

interface StockThresholdSettingsProps {
  getThreshold: (bt: string) => number;
  onSave: (params: { bloodType: string; minMl: number }) => void;
}

export function StockThresholdSettings({ getThreshold, onSave }: StockThresholdSettingsProps) {
  const [editing, setEditing] = useState<string | null>(null);
  const [value, setValue] = useState("");

  const handleSave = (bt: string) => {
    const parsed = parseInt(value);
    if (!isNaN(parsed) && parsed > 0) {
      onSave({ bloodType: bt, minMl: parsed });
      setEditing(null);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Settings2 className="h-4 w-4" />
          Limiares de Alerta por Tipo
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {BLOOD_TYPES.map(bt => {
            const threshold = getThreshold(bt);
            const isEditing = editing === bt;
            return (
              <div key={bt} className="border rounded-lg p-3 text-center space-y-1">
                <div className="font-mono font-bold text-lg">{bt}</div>
                {isEditing ? (
                  <div className="space-y-1">
                    <Input
                      type="number"
                      value={value}
                      onChange={e => setValue(e.target.value)}
                      className="h-8 text-center text-sm"
                      min="100"
                      autoFocus
                    />
                    <div className="flex gap-1">
                      <Button size="sm" variant="outline" className="flex-1 h-7 text-xs" onClick={() => setEditing(null)}>✕</Button>
                      <Button size="sm" className="flex-1 h-7 text-xs" onClick={() => handleSave(bt)}>✓</Button>
                    </div>
                  </div>
                ) : (
                  <div
                    className="text-sm text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                    onClick={() => { setEditing(bt); setValue(String(threshold)); }}
                  >
                    Mín: {(threshold / 1000).toFixed(1)}L
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
