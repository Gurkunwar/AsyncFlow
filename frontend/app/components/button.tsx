import type { ButtonHTMLAttributes } from "react";

const base =
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55";

const variants = {
  primary: "bg-primary text-primary-foreground hover:bg-brand-hover",
  secondary: "border border-border bg-transparent text-foreground hover:bg-hover",
  ghost: "text-muted-foreground hover:bg-hover hover:text-foreground",
  danger: "border border-destructive text-danger-text hover:bg-destructive hover:text-primary-foreground",
};

const sizes = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-9 px-4 text-sm pointer-coarse:h-11",
  lg: "h-12 px-6 text-base",
  icon: "size-9 pointer-coarse:size-11",
};

type Look = { variant?: keyof typeof variants; size?: keyof typeof sizes };

/** For links that look like buttons. */
export const buttonClass = ({ variant = "primary", size = "md" }: Look = {}) =>
  `${base} ${variants[variant]} ${sizes[size]}`;

export function Button({ variant, size, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & Look) {
  return <button type="button" className={`${buttonClass({ variant, size })} ${className}`} {...props} />;
}
