import * as React from "react";

import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          // aria-invalid: rot umrandet, auch im Fokus (aria-Varianten stehen im CSS hinter focus:).
          "w-full rounded-md border-0 bg-paper px-3.5 py-2.5 text-base text-ink shadow-inner ring-1 ring-rule placeholder:text-inkmute focus:outline-none focus:ring-2 focus:ring-accent aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-red-500",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
