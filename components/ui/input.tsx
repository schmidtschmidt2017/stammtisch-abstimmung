import * as React from "react";

import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "w-full rounded-md border-0 bg-paper px-3.5 py-2.5 text-[15px] text-ink shadow-inner ring-1 ring-rule placeholder:text-inkmute/60 focus:outline-none focus:ring-2 focus:ring-accent/50",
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
