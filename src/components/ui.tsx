import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";

export function Button({
  className,
  variant = "primary",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" | "amber" }) {
  const styles = {
    primary: "bg-[var(--cyan)] text-[#04110e] hover:brightness-110",
    ghost: "bg-transparent border border-[var(--line)] text-[var(--text)] hover:border-[var(--cyan)]",
    danger: "bg-[var(--rose)] text-white",
    amber: "bg-[var(--amber)] text-[#1a1303]",
  }[variant];
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-semibold disabled:opacity-50",
        styles,
        className,
      )}
      {...props}
    />
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        "w-full rounded-md border border-[var(--line)] bg-[#0b1017] px-3 py-2 text-sm text-[var(--text)] outline-none focus:border-[var(--cyan)]",
        props.className,
      )}
    />
  );
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(
        "w-full rounded-md border border-[var(--line)] bg-[#0b1017] px-3 py-2 text-sm text-[var(--text)] outline-none focus:border-[var(--cyan)]",
        props.className,
      )}
    />
  );
}

export function Panel({
  title,
  kicker,
  children,
  className,
}: {
  title?: string;
  kicker?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("panel rounded-xl p-4", className)}>
      {kicker ? <div className="sys-label mb-1">{kicker}</div> : null}
      {title ? <h2 className="mb-3 text-lg font-semibold">{title}</h2> : null}
      {children}
    </section>
  );
}
