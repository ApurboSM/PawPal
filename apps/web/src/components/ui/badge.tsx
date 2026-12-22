import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        // Blush tint is the default: a status label is supporting information,
        // so it belongs to the 30% pink, not a solid fill competing with CTAs.
        default:
          "border-transparent bg-secondary text-secondary-foreground",
        solid:
          "border-transparent bg-primary text-primary-foreground",
        highlight:
          "border-transparent bg-cta text-cta-foreground",
        success:
          "border-transparent bg-success text-success-foreground",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80",
        outline: "border-primary/30 bg-card/60 text-primary",
        // Over photos: frosted white keeps the label readable on any image.
        glass:
          "border-white/70 bg-white/85 text-primary shadow-sm backdrop-blur-sm",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
