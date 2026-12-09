import { Suspense, lazy, useRef, useState } from "react";
import { Helmet } from "react-helmet";
import { Link } from "wouter";
import {
  ArrowRight,
  Bone,
  Cat,
  Check,
  Clock,
  Coffee,
  Copy,
  HandHeart,
  Heart,
  Home,
  Landmark,
  MapPin,
  Phone,
  Scissors,
  Share2,
  ShieldPlus,
  Soup,
  Syringe,
  type LucideIcon,
} from "lucide-react";
import { AnirbanLogo } from "@/components/brand/anirban-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { ANIRBAN, BIRAL_BARI_LOCATION } from "@/lib/anirban";
import { BIRAL_BARI_PHOTOS, CAFE_PHOTOS, SIGN_PHOTO } from "@/lib/biral-bari-photos";
import { AVAILABLE_PAYMENT_METHODS } from "@/lib/payment-methods";
import { cn } from "@/lib/utils";

// Leaflet is heavy and sits at the very bottom of the page.
const LocationMapView = lazy(() =>
  import("@/components/map/location-map-view").then((m) => ({ default: m.LocationMapView })),
);

const IMPACT_ICONS: LucideIcon[] = [Syringe, ShieldPlus, Scissors, HandHeart, Bone, Soup];

const taka = (amount: number) => `৳${amount.toLocaleString("en-IN")}`;

const SANCTUARY_PHOTO = BIRAL_BARI_PHOTOS.find((p) => p.kind === "sanctuary")!;
const CAFE_PHOTO = CAFE_PHOTOS[0];
const FACES = BIRAL_BARI_PHOTOS.filter((p) => p.kind === "cat").slice(0, 5);

/**
 * "Keep the light on at Biral Bari."
 *
 * The sanctuary's sign glows amber over the street at night; the page borrows
 * that glow as its whole palette and metaphor — your gift is what keeps the
 * light on for the cats upstairs. Giving needs no account: the trust's numbers
 * are public (they are printed on a poster in the café). Logging the gift
 * afterwards goes through the normal payment form so an admin can verify it.
 */
export default function DonatePage() {
  const { toast } = useToast();
  const giveRef = useRef<HTMLElement>(null);
  const [tier, setTier] = useState(0);
  const [custom, setCustom] = useState("");
  const [copied, setCopied] = useState<string | null>(null);

  const customAmount = Number(custom);
  const amount = custom && customAmount > 0 ? customAmount : ANIRBAN.impact[tier].amount;

  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied((current) => (current === key ? null : current)), 2000);
    } catch {
      toast({
        title: "Couldn't copy",
        description: `Please copy it by hand: ${text}`,
        variant: "destructive",
      });
    }
  };

  const share = async () => {
    const data = {
      title: `Help ${ANIRBAN.sanctuaryName} keep the light on`,
      text: `${ANIRBAN.trustName} rescues and cares for abandoned and injured cats in Dhaka.`,
      url: window.location.href,
    };
    if (navigator.share) {
      // A dismissed share sheet rejects; that is not an error worth reporting.
      await navigator.share(data).catch(() => undefined);
      return;
    }
    await copy("share", data.url);
    toast({ title: "Link copied", description: "Paste it anywhere to spread the word." });
  };

  const scrollToGive = () =>
    giveRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <>
      <Helmet>
        <title>Donate to Biral Bari | AniRBan Trust</title>
        <meta
          name="description"
          content="Help AniRBan Trust keep the light on at Biral Bari, a cat sanctuary in Bashundhara, Dhaka. Donate by bKash, Nagad or BRAC Bank."
        />
      </Helmet>

      <main>
        {/* ── Hero: the lit sign ───────────────────────────────────────── */}
        <section className="bleed-under-nav relative isolate overflow-hidden bg-[#1a0a12] text-white">
          {/* Backdrop: the same photo, blurred into a warm haze. */}
          <img
            src={SIGN_PHOTO.src}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 -z-20 h-full w-full scale-110 object-cover opacity-40 blur-2xl"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#1a0a12] via-[#1a0a12]/85 to-[#3b1424]/70" />
          <div
            className="pointer-events-none absolute right-[8%] top-1/4 -z-10 h-[30rem] w-[30rem] rounded-full bg-[#ffb547]/25 blur-3xl"
            aria-hidden="true"
          />

          <div className="container mx-auto grid items-center gap-12 px-4 py-14 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
            <div className="max-w-2xl">
              <p lang="bn" className="sign-glow text-5xl font-bold leading-tight text-[#ffd59a] sm:text-6xl lg:text-7xl">
                {ANIRBAN.sanctuaryNameBn}
              </p>
              <p className="mt-3 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.3em] text-[#ffd59a]/80 sm:text-sm">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white p-1.5 shadow-[0_0_20px_rgba(255,181,71,0.35)]">
                  <AnirbanLogo markOnly title="" />
                </span>
                A project of {ANIRBAN.trustName}
              </p>

              <h1 className="mt-8 text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">
                Help us keep the light on.
              </h1>
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-white/80">
                A sanctuary just upstairs — powered by love (and coffee). We rescue, rehabilitate and give
                lifelong care to Dhaka&apos;s abandoned, injured and vulnerable cats. Every taka goes to food,
                medicine, vet care and shelter.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button
                  size="lg"
                  onClick={scrollToGive}
                  className="min-h-12 rounded-2xl bg-[#ffb547] px-7 text-base font-semibold text-[#2a0f1c] shadow-[0_10px_40px_-10px_rgba(255,181,71,0.8)] hover:bg-[#ffc56e]"
                >
                  <Heart className="mr-2 h-5 w-5" aria-hidden="true" />
                  Donate now
                </Button>
                <Link href="/whisker-wall">
                  <Button
                    size="lg"
                    variant="outline"
                    className="min-h-12 w-full rounded-2xl border-white/30 bg-white/10 px-7 text-base font-semibold text-white backdrop-blur hover:bg-white/20 hover:text-white sm:w-auto"
                  >
                    <Cat className="mr-2 h-5 w-5" aria-hidden="true" />
                    Meet the cats
                  </Button>
                </Link>
              </div>
            </div>

            {/* The sign itself, framed like a lit window. */}
            <figure className="relative mx-auto w-full max-w-sm lg:max-w-md">
              <div
                className="absolute -inset-6 rounded-[2.5rem] bg-[#ffb547]/30 blur-2xl"
                aria-hidden="true"
              />
              <img
                src={SIGN_PHOTO.src}
                alt={SIGN_PHOTO.alt}
                width={SIGN_PHOTO.width}
                height={SIGN_PHOTO.height}
                className="relative aspect-[4/5] w-full rounded-[2rem] object-cover object-[35%_40%] ring-1 ring-[#ffd59a]/40"
              />
              <figcaption className="relative mt-3 text-center text-xs text-white/55">
                Photo: {SIGN_PHOTO.credit}, via Google Maps
              </figcaption>
            </figure>
          </div>
        </section>

        {/* ── Faces strip ─────────────────────────────────────────────── */}
        <section className="bg-background py-10">
          {/* Stacked until lg: side by side at tablet width the three parts
              squeezed the avatar row until the photos slid under the text. */}
          <div className="container mx-auto flex flex-col items-center gap-5 px-4 text-center lg:flex-row lg:justify-between lg:gap-8 lg:text-left">
            <div className="flex shrink-0 -space-x-4">
              {FACES.map((face) => (
                <img
                  key={face.src}
                  src={face.src}
                  alt={face.alt}
                  width={face.width}
                  height={face.height}
                  loading="lazy"
                  className="h-16 w-16 shrink-0 rounded-full border-4 border-background object-cover shadow-md sm:h-20 sm:w-20"
                />
              ))}
            </div>
            <p className="max-w-md text-foreground lg:flex-1">
              <span className="font-semibold">These are the faces you&apos;re feeding.</span> Every one of them came in
              hurt, hungry or abandoned.
            </p>
            <Link
              href="/whisker-wall"
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-semibold text-primary hover:underline"
            >
              See them all on the Whisker Wall <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* ── What a gift buys ────────────────────────────────────────── */}
        <section className="bg-primary/5 py-16 sm:py-20" aria-labelledby="impact-heading">
          <div className="container mx-auto px-4">
            <div className="mx-auto max-w-2xl text-center">
              <h2 id="impact-heading" className="text-3xl font-bold text-foreground sm:text-4xl">
                What does my donation pay for?
              </h2>
              <p className="mt-3 text-muted-foreground">
                Real costs from the sanctuary. Pick one to see where your gift goes — or give any amount.
              </p>
            </div>

            <div
              role="radiogroup"
              aria-label="Choose what your donation pays for"
              className="mx-auto mt-10 grid max-w-5xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              {ANIRBAN.impact.map((item, index) => {
                const Icon = IMPACT_ICONS[index];
                const selected = !custom && tier === index;
                return (
                  <button
                    key={item.label}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      setTier(index);
                      setCustom("");
                    }}
                    className={cn(
                      "group flex items-start gap-4 rounded-2xl border bg-white p-5 text-left shadow-sm transition-all duration-200",
                      "hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                      selected ? "border-primary ring-2 ring-primary/40" : "border-border",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-colors",
                        selected ? "bg-primary text-white" : "bg-primary/10 text-primary",
                      )}
                    >
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <span className="flex-1">
                      <span className="block text-2xl font-bold text-foreground">{item.display}</span>
                      <span className="mt-1 block text-sm text-muted-foreground">{item.label}</span>
                    </span>
                    <Check
                      className={cn("h-5 w-5 text-primary transition-opacity", selected ? "opacity-100" : "opacity-0")}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>

            <div className="mx-auto mt-6 flex max-w-md flex-col items-center gap-2">
              <label htmlFor="custom-amount" className="text-sm font-medium text-foreground">
                Or give any amount
              </label>
              <div className="relative w-full">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-muted-foreground">
                  ৳
                </span>
                <Input
                  id="custom-amount"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  placeholder="e.g. 1000"
                  value={custom}
                  onChange={(event) => setCustom(event.target.value.replace(/[^\d]/g, ""))}
                  className="h-12 rounded-2xl pl-9 text-lg"
                />
              </div>
            </div>
          </div>
        </section>

        {/* ── Give: the accounts, over a faint বিড়াল বাড়ি watermark ─── */}
        <section
          id="give"
          ref={giveRef}
          className="relative isolate scroll-mt-24 overflow-hidden bg-[#fff5f7] py-16 sm:py-20"
          aria-labelledby="give-heading"
        >
          <p
            lang="bn"
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 -z-10 -translate-y-1/2 select-none whitespace-nowrap text-center text-[22vw] font-bold leading-none text-primary/[0.06]"
          >
            {ANIRBAN.sanctuaryNameBn}
          </p>

          <div className="container mx-auto px-4">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-primary">Send it your way</p>
              <h2 id="give-heading" className="mt-2 text-3xl font-bold text-foreground sm:text-4xl">
                Send {taka(amount)} to any account below
              </h2>
              <p className="mt-3 text-muted-foreground">
                No account needed. Use your own app, and write{" "}
                <button
                  type="button"
                  onClick={() => copy("reference", ANIRBAN.donationReference)}
                  className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 font-semibold text-foreground shadow-sm ring-1 ring-border hover:ring-primary"
                >
                  {ANIRBAN.donationReference}
                  {copied === "reference" ? (
                    <Check className="h-3.5 w-3.5 text-green-600" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                  )}
                </button>{" "}
                as the reference so the trust knows who to thank.
              </p>
            </div>

            <div className="mx-auto mt-10 grid max-w-5xl grid-cols-1 gap-5 md:grid-cols-3">
              {AVAILABLE_PAYMENT_METHODS.map((method) => (
                <div
                  key={method.id}
                  className="flex flex-col rounded-3xl border border-white/60 bg-white/80 p-6 shadow-lg backdrop-blur-md"
                  style={{ boxShadow: `0 24px 50px -30px ${method.accent}` }}
                >
                  <div className="flex h-12 items-center">
                    {method.logo ? (
                      <img src={method.logo} alt="" className="h-10 w-auto max-w-[110px] object-contain" />
                    ) : (
                      <span
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
                        style={{ background: method.accent }}
                      >
                        <Landmark className="h-5 w-5" aria-hidden="true" />
                      </span>
                    )}
                  </div>
                  <h3 className="mt-4 font-semibold text-foreground">{method.name}</h3>
                  <p className="text-xs text-muted-foreground">{method.accountLabel}</p>
                  <p className="mt-3 break-all font-mono text-xl font-bold tracking-wide text-foreground">
                    {method.account}
                  </p>
                  {method.accountType && (
                    <p className="mt-1 text-xs text-muted-foreground">{method.accountType}</p>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => copy(method.id, method.account)}
                    className="mt-5 rounded-xl"
                    aria-label={`Copy the ${method.name} number`}
                  >
                    {copied === method.id ? (
                      <>
                        <Check className="mr-2 h-4 w-4 text-green-600" aria-hidden="true" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="mr-2 h-4 w-4" aria-hidden="true" /> Copy number
                      </>
                    )}
                  </Button>
                </div>
              ))}
            </div>

            <div className="mx-auto mt-10 flex max-w-2xl flex-col items-center gap-3 rounded-3xl bg-white/85 p-6 text-center shadow-sm ring-1 ring-border backdrop-blur">
              <p className="font-semibold text-foreground">Already sent it?</p>
              <p className="text-sm text-muted-foreground">
                Tell us the transaction ID and we&apos;ll confirm your gift once it reaches the trust&apos;s account.
              </p>
              <Link href={`/payments/new?purpose=donation&amount=${amount}`}>
                <Button className="rounded-2xl px-6">
                  Tell us about your donation <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* ── Two floors, one mission ──────────────────────────────────── */}
        <section className="bg-background py-16 sm:py-20" aria-labelledby="floors-heading">
          <div className="container mx-auto px-4">
            <h2 id="floors-heading" className="text-center text-3xl font-bold text-foreground sm:text-4xl">
              Two floors, one mission
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-center text-muted-foreground">
              Same building, same people. The café downstairs helps fund the sanctuary upstairs.
            </p>

            <div className="mx-auto mt-10 grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-2">
              {[
                {
                  floor: "2",
                  name: `${ANIRBAN.sanctuaryName} sanctuary`,
                  photo: SANCTUARY_PHOTO,
                  icon: Cat,
                  body: "A peaceful, healing space where rescued cats are safe, loved and free.",
                  hours: ANIRBAN.sanctuary.hours,
                  phone: ANIRBAN.sanctuary.phone,
                  phoneHref: ANIRBAN.sanctuary.phoneHref,
                },
                {
                  floor: "1",
                  name: ANIRBAN.cafe.name,
                  photo: CAFE_PHOTO,
                  icon: Coffee,
                  body: `A cosy café where your coffee feeds the cats. ${ANIRBAN.cafe.perk}`,
                  hours: ANIRBAN.cafe.hours,
                  phone: ANIRBAN.cafe.phone,
                  phoneHref: ANIRBAN.cafe.phoneHref,
                },
              ].map((place) => (
                <article key={place.floor} className="overflow-hidden rounded-3xl bg-white shadow-md ring-1 ring-border">
                  <div className="relative">
                    <img
                      src={place.photo.src}
                      alt={place.photo.alt}
                      width={place.photo.width}
                      height={place.photo.height}
                      loading="lazy"
                      className="aspect-[16/10] w-full object-cover"
                    />
                    <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-foreground shadow">
                      {place.floor === "1" ? "1st" : "2nd"} floor
                    </span>
                    <span className="absolute bottom-2 right-3 text-[10px] text-white/80 drop-shadow">
                      Photo: {place.photo.credit}
                    </span>
                  </div>
                  <div className="p-6">
                    <h3 className="flex items-center gap-2 text-xl font-bold text-foreground">
                      <place.icon className="h-5 w-5 text-primary" aria-hidden="true" />
                      {place.name}
                    </h3>
                    <p className="mt-2 text-muted-foreground">{place.body}</p>
                    <ul className="mt-4 space-y-1 text-sm text-foreground">
                      <li className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
                        {place.hours}
                      </li>
                      <li className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-primary" aria-hidden="true" />
                        <a href={place.phoneHref} className="hover:text-primary hover:underline">
                          {place.phone}
                        </a>
                      </li>
                    </ul>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ── More ways to help ───────────────────────────────────────── */}
        <section
          className="relative isolate overflow-hidden bg-primary/5 py-16 sm:py-20"
          aria-labelledby="help-heading"
        >
          {/* The trust's sign as a faint backdrop behind its logo. */}
          <img
            src={SIGN_PHOTO.src}
            alt=""
            aria-hidden="true"
            loading="lazy"
            className="absolute inset-0 -z-20 h-full w-full object-cover opacity-[0.12] grayscale"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#fff5f7]/70 via-[#fff5f7]/40 to-[#fff5f7]/80" />
          <div className="container mx-auto px-4">
            {/* The trust's own sign, redrawn — its slogan is the section's thesis. */}
            <div className="mx-auto mb-8 w-full max-w-xs rounded-3xl bg-white p-6 shadow-md ring-1 ring-border">
              <AnirbanLogo slogan title="AniRBan Trust — Adopt a Cat, Save a Life" />
            </div>
            <h2 id="help-heading" className="text-center text-3xl font-bold text-foreground sm:text-4xl">
              How you can help
            </h2>
            <div className="mx-auto mt-10 grid max-w-5xl grid-cols-1 gap-5 md:grid-cols-3">
              <Link
                href="/pets"
                className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-border transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <Home className="h-8 w-8 text-primary" aria-hidden="true" />
                <h3 className="mt-4 text-lg font-bold text-foreground">Adopt</h3>
                <p className="mt-1 text-muted-foreground">Give a rescued cat a forever home.</p>
              </Link>
              <button
                type="button"
                onClick={scrollToGive}
                className="rounded-3xl bg-white p-6 text-left shadow-sm ring-1 ring-border transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <Heart className="h-8 w-8 text-primary" aria-hidden="true" />
                <h3 className="mt-4 text-lg font-bold text-foreground">Donate</h3>
                <p className="mt-1 text-muted-foreground">
                  Every bit goes toward food, medicine, vet care and shelter.
                </p>
              </button>
              <button
                type="button"
                onClick={share}
                className="rounded-3xl bg-white p-6 text-left shadow-sm ring-1 ring-border transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <Share2 className="h-8 w-8 text-primary" aria-hidden="true" />
                <h3 className="mt-4 text-lg font-bold text-foreground">Spread the word</h3>
                <p className="mt-1 text-muted-foreground">Share our story and bring a friend.</p>
              </button>
            </div>
          </div>
        </section>

        {/* ── Visit ───────────────────────────────────────────────────── */}
        <section className="bg-background py-16 sm:py-20" aria-labelledby="visit-heading">
          <div className="container mx-auto grid max-w-5xl gap-8 px-4 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
            <div>
              <h2 id="visit-heading" className="text-3xl font-bold text-foreground">
                Come say hello
              </h2>
              <p className="mt-3 flex items-start gap-2 text-foreground">
                <MapPin className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                <span>
                  {ANIRBAN.addressLines[0]}
                  <br />
                  {ANIRBAN.addressLines[1]}
                </span>
              </p>
              <p className="mt-4 text-muted-foreground">
                Grab a coffee at the café on the {ANIRBAN.cafe.floor}, then call the trust on{" "}
                <a href={ANIRBAN.sanctuary.phoneHref} className="font-medium text-primary hover:underline">
                  {ANIRBAN.sanctuary.phone}
                </a>{" "}
                to visit the cats upstairs.
              </p>
            </div>
            <Suspense fallback={<Skeleton className="h-80 w-full rounded-xl" />}>
              <LocationMapView location={BIRAL_BARI_LOCATION} heightClass="h-80" />
            </Suspense>
          </div>
        </section>
      </main>
    </>
  );
}
