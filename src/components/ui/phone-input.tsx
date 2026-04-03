import * as React from "react";
import { Input } from "@/components/ui/input";
import { formatAngolaPhone } from "@/lib/validations";
import { cn } from "@/lib/utils";

interface PhoneInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  value?: string;
  onChange?: (value: string) => void;
}

const PhoneInput = React.forwardRef<HTMLInputElement, PhoneInputProps>(
  ({ className, value, onChange, ...props }, ref) => {
    // Remove +244 prefix for display
    const displayValue = value?.replace(/^\+244/, "").replace(/^244/, "") || "";

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const formatted = formatAngolaPhone(e.target.value);
      onChange?.(formatted);
    };

    return (
      <div className={cn("flex", className)}>
        <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-input bg-muted text-muted-foreground text-sm">
          +244
        </span>
        <Input
          ref={ref}
          type="tel"
          className="rounded-l-none"
          value={displayValue}
          onChange={handleChange}
          placeholder="923 456 789"
          {...props}
        />
      </div>
    );
  }
);

PhoneInput.displayName = "PhoneInput";

export { PhoneInput };
