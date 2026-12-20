import type { ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function GlassCard({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div data-glow="card" className={cn("glass-card", className)} {...props} />;
}

export function GlassButton({
  className,
  type = "button",
  variant = "primary",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary";
}) {
  return (
    <button
      type={type}
      data-glow="button"
      className={cn("glass-button", `glass-button-${variant}`, className)}
      {...props}
    />
  );
}

export function GlassNavbar({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return <header className={cn("glass-navbar", className)} {...props} />;
}

export function GlassSidebar({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return <aside className={cn("glass-sidebar", className)} {...props} />;
}

export function GlassModal({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return <section className={cn("glass-modal", className)} {...props} />;
}

export function GlassInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn("glass-input", props.className)} {...props} />;
}
