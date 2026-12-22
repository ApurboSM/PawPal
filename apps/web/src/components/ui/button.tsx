import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

/**
 * Variants carry the colour roles, so callers should pick a variant rather than
 * pass a background in className. Before this, half the site's buttons did the
 * latter and the variants governed nothing.
 *
 *   default      the orange CTA - the 10% highlight. One per view, ideally.
 *   soft         blush pink tint - the everyday secondary action (the 30%).
 *   outline      glass with a rose rim.
 *   glass        frosted white, for use over photos and dark heroes.
 *   ghost, link  rose text, no surface.
 *   success      approve / verify.
 *   destructive  delete, and emergency actions.
 */
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold ring-offset-background transition-[background-color,border-color,color,box-shadow,transform] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-cta text-cta-foreground shadow-[0_6px_18px_-8px_hsl(var(--cta)/0.7)] hover:bg-cta-hover hover:shadow-[0_10px_24px_-10px_hsl(var(--cta)/0.8)]",
        soft: "bg-secondary text-secondary-foreground hover:bg-secondary/70",
        // Kept as an alias of soft so existing variant="secondary" calls hold.
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/70",
        outline:
          "glass-subtle text-primary hover:border-primary/50 hover:bg-accent",
        glass:
          "border border-white/70 bg-white/70 text-foreground backdrop-blur-md hover:bg-white/90",
        ghost: "text-primary hover:bg-accent",
        link: "text-primary underline-offset-4 hover:underline",
        success:
          "bg-success text-success-foreground hover:bg-success/90",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
      },
      // Touch targets stay >=44px on phones and tablets, tightening to the
      // desktop scale only once a pointer is likely (lg+).
      size: {
        default: "h-11 px-5 py-2 lg:h-10",
        sm: "h-11 px-4 lg:h-9",
        lg: "h-12 px-8 lg:h-11",
        icon: "h-11 w-11 lg:h-10 lg:w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
