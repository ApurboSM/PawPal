import { Link } from "wouter";
import { ArrowRight, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ANIRBAN } from "@/lib/anirban";
import { SIGN_PHOTO } from "@/lib/biral-bari-photos";

/**
 * Home-page band introducing the sanctuary. The lit sign sits behind a deep
 * plum veil so the amber letters glow through without fighting the copy.
 */
export function BiralBariBand() {
  return (
    <section className="relative isolate overflow-hidden bg-[#1a0a12] py-16 text-white sm:py-20">
      <img
        src={SIGN_PHOTO.src}
        alt=""
        aria-hidden="true"
        loading="lazy"
        // From md up the photo keeps to the right so the lit letters glow beside
        // the copy rather than behind the headline.
        className="absolute inset-y-0 right-0 -z-20 h-full w-full object-cover object-[35%_40%] opacity-45 md:w-[60%] md:opacity-70"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#1a0a12] via-[#1a0a12]/85 to-[#1a0a12]/10 md:via-[#1a0a12]/60" />

      <div className="container mx-auto px-4">
        <div className="max-w-xl">
          <p lang="bn" className="sign-glow text-4xl font-bold text-[#ffd59a] sm:text-5xl">
            {ANIRBAN.sanctuaryNameBn}
          </p>
          <p className="mt-2 text-xs font-semibold uppercase tracking-[0.3em] text-[#ffd59a]/80">
            A project of {ANIRBAN.trustName}
          </p>
          <h2 className="mt-6 text-2xl font-bold sm:text-3xl">A sanctuary just upstairs.</h2>
          <p className="mt-3 text-white/80">
            Above {ANIRBAN.cafe.name} in Bashundhara, {ANIRBAN.sanctuaryName} gives abandoned, injured and
            vulnerable cats a safe place to heal. A rabies vaccine costs {ANIRBAN.impact[0].display}; a spay
            surgery, {ANIRBAN.impact[3].display}.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link href="/donate">
              <Button
                size="lg"
                className="min-h-12 w-full rounded-2xl bg-[#ffb547] px-6 font-semibold text-[#2a0f1c] hover:bg-[#ffc56e] sm:w-auto"
              >
                <Heart className="mr-2 h-5 w-5 fill-current" aria-hidden="true" />
                Keep the light on
              </Button>
            </Link>
            <Link href="/whisker-wall">
              <Button
                size="lg"
                variant="outline"
                className="min-h-12 w-full rounded-2xl border-white/30 bg-white/10 px-6 font-semibold text-white hover:bg-white/20 hover:text-white sm:w-auto"
              >
                Meet the cats <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
      <p className="absolute bottom-3 right-4 text-[10px] text-white/45">Photo: {SIGN_PHOTO.credit}</p>
    </section>
  );
}
