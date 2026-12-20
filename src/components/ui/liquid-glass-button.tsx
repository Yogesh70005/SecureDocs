import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type LiquidButtonProps = ButtonHTMLAttributes<HTMLButtonElement>;

export function LiquidButton({
  className,
  type = "button",
  ...props
}: LiquidButtonProps) {
  return (
    <button
      type={type}
      data-glow="button"
      className={cn("liquid-button", className)}
      {...props}
    />
  );
}
