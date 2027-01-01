// shadcn/ui Button, adapted to the site's border and focus tokens.
import type { ComponentProps } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { twMerge } from "tailwind-merge";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap disabled:pointer-events-none disabled:opacity-50 h-10 px-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-canvas hover:opacity-90",
        outline: "border border-control bg-canvas hover:bg-muted",
        ghost: "hover:bg-muted text-secondary hover:text-ink",
      },
    },
    defaultVariants: { variant: "outline" },
  },
);
export function Button({
  className,
  variant,
  asChild = false,
  ...props
}: ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="button"
      className={twMerge(buttonVariants({ variant }), className)}
      {...props}
    />
  );
}
