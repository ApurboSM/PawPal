import { useState, type KeyboardEvent } from "react";
import { Helmet } from "react-helmet";
import { Link } from "wouter";
import { ChevronLeft, ChevronRight, Heart, PawPrint } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ANIRBAN } from "@/lib/anirban";
import { BIRAL_BARI_PHOTOS } from "@/lib/biral-bari-photos";

const PHOTOS = BIRAL_BARI_PHOTOS;

/**
 * The Whisker Wall — every resident of Biral Bari we have a photo of, as a
 * masonry wall. Click any photo to open it full size; arrow keys step through.
 */
export default function WhiskerWallPage() {
  const [open, setOpen] = useState<number | null>(null);
  const current = open === null ? null : PHOTOS[open];

  const step = (delta: number) =>
    setOpen((index) => (index === null ? null : (index + delta + PHOTOS.length) % PHOTOS.length));

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowRight") step(1);
    if (event.key === "ArrowLeft") step(-1);
  };

  return (
    <>
      <Helmet>
        <title>The Whisker Wall | Biral Bari</title>
        <meta
          name="description"
          content="Meet the rescued cats of Biral Bari, AniRBan Trust's sanctuary in Bashundhara, Dhaka."
        />
      </Helmet>

      <main className="bg-background">
        <header className="relative overflow-hidden bg-gradient-to-b from-primary/10 to-background py-14 sm:py-20">
          <PawPrint
            className="pointer-events-none absolute -right-6 top-6 h-40 w-40 rotate-12 text-primary/10"
            aria-hidden="true"
          />
          <div className="container mx-auto px-4 text-center">
            <p lang="bn" className="text-lg font-semibold text-primary">
              {ANIRBAN.sanctuaryNameBn}
            </p>
            <h1 className="mt-2 text-4xl font-bold text-foreground sm:text-5xl">The Whisker Wall</h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
              The residents of {ANIRBAN.sanctuaryName}. Every one of them was rescued — some still healing,
              all of them safe now.
            </p>
          </div>
        </header>

        <section className="container mx-auto px-4 pb-16" aria-label="Cat photos">
          <ul className="columns-2 gap-3 sm:gap-4 lg:columns-3 2xl:columns-4">
            {PHOTOS.map((photo, index) => (
              <li key={photo.src} className="mb-3 break-inside-avoid sm:mb-4">
                <button
                  type="button"
                  onClick={() => setOpen(index)}
                  className="group relative block w-full overflow-hidden rounded-xl bg-muted sm:rounded-2xl shadow-sm ring-1 ring-border transition hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  aria-label={`Open photo: ${photo.alt}`}
                >
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    width={photo.width}
                    height={photo.height}
                    loading={index < 3 ? "eager" : "lazy"}
                    decoding="async"
                    className="h-auto w-full transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-3 text-left text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                    Photo: {photo.credit}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-center text-xs text-muted-foreground">
            Photos from {ANIRBAN.trustName} and visitors on Google Maps, credited on each image.
          </p>
        </section>

        <section className="bg-primary/5 py-14">
          <div className="container mx-auto flex flex-col items-center gap-5 px-4 text-center">
            <h2 className="text-2xl font-bold text-foreground sm:text-3xl">
              Every whisker here was rescued. Help the next one.
            </h2>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/donate">
                <Button size="lg" className="min-h-12 w-full rounded-2xl px-7 sm:w-auto">
                  <Heart className="mr-2 h-5 w-5" aria-hidden="true" />
                  Donate
                </Button>
              </Link>
              <Link href="/pets">
                <Button size="lg" variant="outline" className="min-h-12 w-full rounded-2xl px-7 sm:w-auto">
                  <PawPrint className="mr-2 h-5 w-5" aria-hidden="true" />
                  Adopt a cat
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Dialog open={open !== null} onOpenChange={(next) => !next && setOpen(null)}>
        <DialogContent
          onKeyDown={onKeyDown}
          className="max-w-4xl border-0 bg-black/95 p-2 text-white sm:p-4"
        >
          {current && (
            <>
              <DialogTitle className="sr-only">{current.alt}</DialogTitle>
              <div className="relative">
                <img
                  src={current.src}
                  alt={current.alt}
                  width={current.width}
                  height={current.height}
                  className="mx-auto max-h-[78vh] w-auto rounded-lg object-contain"
                />
                <button
                  type="button"
                  onClick={() => step(-1)}
                  className="absolute left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  aria-label="Previous photo"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  aria-label="Next photo"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </div>
              <DialogDescription className="flex flex-wrap items-center justify-between gap-2 px-1 pt-2 text-sm text-white/80">
                <span>{current.alt}</span>
                <span className="text-white/60">
                  Photo: {current.credit} · {(open ?? 0) + 1} / {PHOTOS.length}
                </span>
              </DialogDescription>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
