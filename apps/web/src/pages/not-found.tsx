import { Helmet } from "react-helmet";
import { Link, useLocation } from "wouter";
import { ArrowLeft, Home, PawPrint, Search, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Where a lost visitor most likely meant to go. */
const RESCUE_LINKS = [
  { href: "/donate", label: "Donate" },
  { href: "/whisker-wall", label: "The Whisker Wall" },
  { href: "/pets", label: "Adoptable pets" },
  { href: "/appointments", label: "Book a visit" },
  { href: "/resources", label: "Care guides" },
  { href: "/emergency", label: "Emergency help" },
  { href: "/contact", label: "Contact us" },
];

/**
 * The catch-all route. Anything the router cannot match lands here, inside the
 * normal shell, so the navbar, footer and chat widget all stay put — a wrong URL
 * should feel like a room of the site, not like falling out of it.
 */
export default function NotFound() {
  const [location] = useLocation();

  return (
    <>
      <Helmet>
        <title>Page Not Found | Biral Bari</title>
        <meta
          name="description"
          content="This Biral Bari page could not be found. Head back home or browse pets waiting for adoption."
        />
        {/* A missing page has nothing worth indexing. */}
        <meta name="robots" content="noindex" />
      </Helmet>

      <main>
        {/* Page tint stays on --background, the same near-white pink every other
            page sits on. The earlier wash ran several shades hotter and made the
            404 look like it came from a different site. */}
        <div className="relative overflow-hidden bg-background">
          {/* A single soft halo behind the cat — enough to lift it off the flat
              background, not enough to read as a coloured panel. */}
          <div
            className="pointer-events-none absolute right-0 top-1/2 h-[28rem] w-[28rem] -translate-y-1/2 translate-x-1/4 rounded-full bg-primary/10 blur-3xl lg:right-[12%]"
            aria-hidden="true"
          ></div>

          {/* Columns are content-width, not two equal halves: at 1600px an even
              split parked the cat a third of the screen away from the copy. */}
          <div className="container relative mx-auto grid max-w-5xl items-center gap-8 px-4 py-14 sm:py-20 lg:grid-cols-[1fr_auto] lg:gap-12 lg:py-20">
            {/* Copy */}
            <div className="order-2 text-center lg:order-1 lg:text-left">
              <span className="inline-flex items-center gap-2 rounded-full bg-primary/15 px-4 py-2 text-sm font-medium text-primary">
                <Search className="h-4 w-4" />
                We sniffed everywhere
              </span>

              {/* The zero is a paw print — the one place a 404 gets to be cute. */}
              <div
                className="mt-6 flex items-center justify-center gap-1 text-7xl font-extrabold leading-none text-primary sm:text-8xl lg:justify-start"
                aria-hidden="true"
              >
                <span>4</span>
                <PawPrint className="h-16 w-16 -rotate-12 text-accent sm:h-20 sm:w-20" />
                <span>4</span>
              </div>
              <p className="sr-only">Error 404: page not found.</p>

              <h1 className="mt-5 text-3xl font-bold text-foreground sm:text-4xl">
                This page ran off the leash
              </h1>

              <p className="mx-auto mt-3 max-w-md text-base text-muted-foreground lg:mx-0 sm:text-lg">
                We could not find anything at{" "}
                {/* The address they tried, so a typo is obvious at a glance.
                    break-all: a long nonsense URL must not widen the layout. */}
                <code className="break-all rounded-md bg-primary/10 px-2 py-1 text-sm font-semibold text-primary">
                  {location}
                </code>
                . It may have been moved, renamed, or adopted by another page.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center lg:justify-start">
                <Link href="/" className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    className="min-h-12 w-full rounded-2xl px-6 font-semibold shadow-lg hover:shadow-xl sm:w-auto"
                  >
                    <Home className="mr-2 h-5 w-5" />
                    Take me home
                  </Button>
                </Link>
                <Link href="/pets" className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    variant="outline"
                    className="min-h-12 w-full rounded-2xl border-primary/30 bg-white/70 px-6 font-semibold text-primary shadow-lg hover:bg-white hover:shadow-xl sm:w-auto"
                  >
                    <PawPrint className="mr-2 h-5 w-5" />
                    Meet the pets
                  </Button>
                </Link>
                <Button
                  size="lg"
                  variant="ghost"
                  className="min-h-12 w-full rounded-2xl px-6 font-semibold text-muted-foreground hover:text-primary sm:w-auto"
                  onClick={() => window.history.back()}
                >
                  <ArrowLeft className="mr-2 h-5 w-5" />
                  Go back
                </Button>
              </div>

              <div className="mt-10 border-t border-border pt-6">
                <p className="flex items-center justify-center gap-2 text-sm font-medium text-foreground lg:justify-start">
                  <Stethoscope className="h-4 w-4 text-primary" />
                  Were you looking for one of these?
                </p>
                <ul className="mt-3 flex flex-wrap justify-center gap-2 lg:justify-start">
                  {RESCUE_LINKS.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="inline-block rounded-full border border-primary/20 bg-white/70 px-4 py-2 text-sm font-medium text-primary hover:border-primary/40 hover:bg-white hover:shadow-md"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Artwork. Decorative, so it carries an empty alt: the heading and
                the copy already say everything this cat is reacting to.
                Served from /public, and sized up front so the text beside it
                never shifts while the image loads. */}
            <div className="order-1 lg:order-2">
              <img
                src="/notfound.png"
                alt=""
                aria-hidden="true"
                width={1000}
                height={1000}
                className="mx-auto h-64 w-auto max-w-full object-contain drop-shadow-xl sm:h-80 lg:h-[26rem]"
              />
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
