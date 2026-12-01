import type { CSSProperties } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Heart, PawPrint } from "lucide-react";
import { useHeroParallax } from "@/hooks/use-hero-parallax";
import petHeroImage from "../../../../../assets/pet.png";

interface HeroBannerProps {
  title: string;
  subtitle: string;
  backgroundImage?: string;
}

export function HeroBanner({ title, subtitle, backgroundImage }: HeroBannerProps) {
  // Publishes the pointer offset and the scroll progress as CSS variables that
  // every layer below reads at its own strength.
  const stageRef = useHeroParallax<HTMLElement>();

  return (
    <section
      ref={stageRef}
      className="hero-stage bleed-under-nav relative overflow-hidden bg-primary/10 text-white hero-hover-effect transition-all-ease"
      style={{
        ...(backgroundImage
          ? {
              backgroundImage: `url(${backgroundImage})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              backgroundBlendMode: "soft-light",
            }
          : {}),
      }}
    >
      {/* Color overlay with gradient */}
      <div className="absolute inset-0 bg-gradient-to-r from-primary/75 to-secondary/70 opacity-65 transition-all-ease"></div>

      {/* Backdrop: blurred blobs that drift against the cursor. Furthest layer
          back, so they move most and give the flat gradient some depth. */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="hero-orb -left-24 top-[-10%] h-72 w-72 bg-accent/40 sm:h-96 sm:w-96"></div>
        <div className="hero-orb bottom-[-20%] right-[-6%] h-80 w-80 bg-white/25 sm:h-[26rem] sm:w-[26rem]"></div>
        <div className="hero-orb left-1/3 top-1/4 hidden h-64 w-64 bg-secondary/35 lg:block"></div>
      </div>

      {/* Pets cutout. `contain` at every breakpoint: the artwork is a single
          composition, so cropping it (the old lg:bg-cover on a half-width box)
          sliced the animals off as soon as the viewport got short and wide.
          Pinned bottom-right, top offset by the nav so it never tucks under the
          bar. From md up it is capped to a right-hand column so the artwork
          keeps clear of the headline instead of sliding under it.

          Two nested layers: the outer one carries the parallax transform, the
          inner one the idle float, because a single element cannot run both. */}
      <div
        className="hero-art pointer-events-none absolute inset-x-0 bottom-5 top-[var(--nav-h)] sm:bottom-6 md:left-auto md:right-0 md:w-[62%] lg:w-[64%] lg:max-w-[880px]"
        aria-hidden="true"
      >
        <div
          className="hero-art__float h-full w-full bg-contain bg-right-bottom bg-no-repeat"
          style={{
            backgroundImage: `url(${petHeroImage})`,
          }}
        ></div>

        {/* Light that trails the cursor over the animals. */}
        <div className="hero-spotlight absolute inset-[12%] rounded-full"></div>

        {/* Paw confetti, each riding the pointer at its own depth. */}
        <PawPrint
          className="hero-paw absolute left-[8%] top-[18%] h-6 w-6 text-white/70"
          style={
            { "--paw-depth": "34px", "--paw-tilt": "18deg", animationDelay: "0s" } as CSSProperties
          }
        />
        <PawPrint
          className="hero-paw absolute left-[26%] top-[8%] h-4 w-4 text-accent/80"
          style={
            {
              "--paw-depth": "22px",
              "--paw-tilt": "-12deg",
              animationDelay: "1.6s",
            } as CSSProperties
          }
        />
        <PawPrint
          className="hero-paw absolute right-[14%] top-[26%] h-5 w-5 text-white/60"
          style={
            { "--paw-depth": "46px", "--paw-tilt": "35deg", animationDelay: "3.1s" } as CSSProperties
          }
        />
      </div>

      {/* Readability scrim above the pets: the copy now sits on top of the
          artwork, so it needs its own backing. Runs top-down while the layout is
          stacked and left-to-right once the copy and the artwork sit side by
          side, fading out before it dulls the animals. */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-primary/70 via-primary/25 to-transparent md:bg-gradient-to-r md:from-primary/70 md:via-primary/25 md:to-transparent"
        aria-hidden="true"
      ></div>

      {/* Main content. min-h keeps a floor under the contained artwork on short,
          wide viewports so the pets never shrink to a sliver. */}
      <div className="container relative z-10 mx-auto flex min-h-[26rem] items-center px-4 py-14 sm:py-18 md:py-24 lg:min-h-[30rem] lg:py-32">
        <div className="hero-copy max-w-xl lg:max-w-2xl">
          <div className="mb-5 inline-flex items-center rounded-full bg-white/20 px-3 py-2 backdrop-blur-sm transition-all-ease hover:bg-white/30 sm:px-4">
            <Heart className="mr-2 h-4 w-4 text-accent sm:h-5 sm:w-5" />
            <span className="text-xs font-medium sm:text-sm">Find your furry soulmate today</span>
          </div>
          
          {/* The pink drop shadow is what keeps the cream half of the gradient
              legible on the frames where a line reaches over the artwork. */}
          <h1 className="mb-4 bg-gradient-to-r from-white to-accent bg-clip-text text-4xl font-bold leading-tight text-transparent drop-shadow-[0_2px_14px_hsl(var(--primary)/0.8)] sm:text-5xl lg:text-6xl">{title}</h1>
          
          <p className="mb-7 max-w-lg text-lg text-white/90 drop-shadow-[0_1px_10px_hsl(var(--primary)/0.85)] sm:mb-8 sm:text-xl">{subtitle}</p>
          
          <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
            <Link href="/donate" className="w-full sm:w-auto">
              <Button
                className="group min-h-12 w-full rounded-2xl bg-primary px-6 py-3 text-center font-semibold text-white shadow-lg transition-all duration-300 ease-in-out hover:-translate-y-[3px] hover:bg-primary/90 hover:shadow-xl sm:w-auto"
                size="lg"
              >
                <Heart className="mr-2 h-5 w-5 fill-current group-hover:animate-bounce" />
                Donate
              </Button>
            </Link>
            <Link href="/pets" className="w-full sm:w-auto">
              <Button
                variant="outline"
                className="min-h-12 w-full rounded-2xl bg-white/80 px-6 py-3 text-center font-semibold text-primary shadow-lg transition-all duration-300 ease-in-out hover:-translate-y-[3px] hover:bg-white hover:shadow-xl sm:w-auto"
                size="lg"
              >
                <PawPrint className="mr-2 h-5 w-5" />
                Adopt a Pet
              </Button>
            </Link>
          </div>
        </div>

        {/* Decorative paw prints. Outside .hero-copy on purpose: that layer is
            transformed, which would make it the containing block for anything
            absolute inside it and drag these into the copy column. */}
        <div className="hidden md:block absolute bottom-10 right-10 opacity-70">
          <div className="flex space-x-4">
            <PawPrint className="h-6 w-6 text-white transform rotate-45" />
            <PawPrint className="h-4 w-4 text-white transform -rotate-12" />
            <PawPrint className="h-5 w-5 text-white transform rotate-[30deg]" />
          </div>
        </div>
      </div>
      
      {/* Rounded bottom corners for a cute look */}
      <div className="absolute -bottom-6 left-0 right-0 h-12 bg-background rounded-t-[50%] z-10"></div>
    </section>
  );
}
