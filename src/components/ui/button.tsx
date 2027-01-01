import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--canvas)] [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-deeprose text-white shadow-soft hover:bg-rose-700 active:scale-[0.985] dark:bg-rose-300 dark:text-midnight dark:hover:bg-rose-200",
        secondary:
          "bg-[var(--elevated)] text-ink border border-[var(--line)] hover:border-rose-300 hover:text-deeprose dark:hover:text-rose-200",
        outline:
          "border border-[var(--line)] bg-transparent text-ink hover:bg-rose-50/60 dark:hover:bg-white/5",
        ghost: "bg-transparent text-ink hover:bg-rose-50/70 dark:hover:bg-white/5",
        soft: "bg-rose-100/80 text-rose-800 hover:bg-rose-200/80 dark:bg-rose-300/15 dark:text-rose-200 dark:hover:bg-rose-300/25",
        destructive: "bg-red-600 text-white hover:bg-red-700",
        link: "text-deeprose underline-offset-4 hover:underline dark:text-rose-200",
      },
      size: {
        sm: "h-9 px-3.5 text-[13px]",
        default: "h-11 px-5",
        lg: "h-12 px-7 text-[15px]",
        icon: "h-10 w-10",
        "icon-sm": "h-8 w-8",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
