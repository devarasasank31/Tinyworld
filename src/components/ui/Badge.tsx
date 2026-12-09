import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "secondary";
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  const base = "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium";
  const variants: Record<string, string> = {
    default: "bg-charcoal-800 border-charcoal-700 text-slate-300",
    secondary: "bg-blue-500/20 border-blue-500/30 text-blue-300",
  };
  return <span className={cn(base, variants[variant], className)} {...props} />;
}
