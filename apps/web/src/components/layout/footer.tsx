import { Link } from "wouter";
import { PawPrint, MapPin, Phone, Clock, Facebook, Instagram, Heart, Cat } from "lucide-react";
import { ANIRBAN } from "@/lib/anirban";
import { AnirbanLogo } from "@/components/brand/anirban-logo";

export function Footer() {
  return (
    <footer className="bg-gradient-to-b from-primary/5 to-primary/20 pt-16 pb-8 relative">
      {/* Top curved border */}
      <div className="absolute -top-6 left-0 right-0 h-12 bg-background rounded-b-[50%] z-10"></div>
      
      {/* Paw print decorations */}
      <div className="absolute top-12 left-6 opacity-10">
        <PawPrint className="h-24 w-24 text-primary rotate-12" />
      </div>
      <div className="absolute bottom-24 right-6 opacity-10">
        <PawPrint className="h-16 w-16 text-primary -rotate-12" />
      </div>
      
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
          {/* About */}
          <div>
            <div className="flex items-center space-x-2 mb-4">
              <div className="flex items-center justify-center bg-primary/20 rounded-full p-2">
                <PawPrint className="h-6 w-6 text-primary" />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">Biral Bari</span>
                <span className="text-xs text-muted-foreground -mt-1">Where Every Tail Finds a Tale</span>
              </div>
            </div>
            <p className="text-foreground mb-4">
              {ANIRBAN.sanctuaryName} is {ANIRBAN.trustName}'s cat sanctuary in Dhaka. We rescue,
              rehabilitate and give lifelong care to abandoned, injured and vulnerable cats.
            </p>
            <div className="mb-4 inline-flex flex-col items-start rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-primary/10">
              <span className="mb-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                A project of
              </span>
              <AnirbanLogo className="w-32" />
            </div>
            <div className="flex space-x-4">
              <a
                href={ANIRBAN.cafe.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Robbie Bobbie Cat Café on Facebook"
                className="text-primary/70 hover:text-primary transition-all-ease p-2 bg-primary/5 rounded-full hover:bg-primary/10"
              >
                <Facebook className="h-5 w-5" />
              </a>
              <a
                href={ANIRBAN.cafe.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Robbie Bobbie Cat Café on Instagram"
                className="text-primary/70 hover:text-primary transition-all-ease p-2 bg-primary/5 rounded-full hover:bg-primary/10"
              >
                <Instagram className="h-5 w-5" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-lg font-semibold mb-4 text-foreground relative inline-block">
              <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">Quick Links</span>
              <span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-gradient-to-r from-primary to-secondary"></span>
            </h3>
            <ul className="space-y-3">
              <li>
                <Link href="/" className="text-foreground hover:text-primary transition-all-ease flex items-center group">
                  <PawPrint className="h-4 w-4 mr-2 text-primary/70 group-hover:text-primary transition-all-ease" />
                  <span>Home</span>
                </Link>
              </li>
              <li>
                <Link href="/donate" className="text-foreground hover:text-primary transition-all-ease flex items-center group">
                  <Heart className="h-4 w-4 mr-2 text-primary/70 group-hover:text-primary transition-all-ease" />
                  <span>Donate</span>
                </Link>
              </li>
              <li>
                <Link href="/pets" className="text-foreground hover:text-primary transition-all-ease flex items-center group">
                  <PawPrint className="h-4 w-4 mr-2 text-primary/70 group-hover:text-primary transition-all-ease" />
                  <span>Adopt a Pet</span>
                </Link>
              </li>
              <li>
                <Link href="/whisker-wall" className="text-foreground hover:text-primary transition-all-ease flex items-center group">
                  <Cat className="h-4 w-4 mr-2 text-primary/70 group-hover:text-primary transition-all-ease" />
                  <span>The Whisker Wall</span>
                </Link>
              </li>
              <li>
                <Link href="/resources" className="text-foreground hover:text-primary transition-all-ease flex items-center group">
                  <PawPrint className="h-4 w-4 mr-2 text-primary/70 group-hover:text-primary transition-all-ease" />
                  <span>Pet Care Resources</span>
                </Link>
              </li>
              <li>
                <Link href="/appointments" className="text-foreground hover:text-primary transition-all-ease flex items-center group">
                  <PawPrint className="h-4 w-4 mr-2 text-primary/70 group-hover:text-primary transition-all-ease" />
                  <span>Book Appointment</span>
                </Link>
              </li>
              <li>
                <Link href="/payments" className="text-foreground hover:text-primary transition-all-ease flex items-center group">
                  <PawPrint className="h-4 w-4 mr-2 text-primary/70 group-hover:text-primary transition-all-ease" />
                  <span>Payments</span>
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-foreground hover:text-primary transition-all-ease flex items-center group">
                  <PawPrint className="h-4 w-4 mr-2 text-primary/70 group-hover:text-primary transition-all-ease" />
                  <span>Contact</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="text-lg font-semibold mb-4 text-foreground relative inline-block">
              <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">Contact Us</span>
              <span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-gradient-to-r from-primary to-secondary"></span>
            </h3>
            <ul className="space-y-3">
              <li className="flex items-start group">
                <div className="p-2 bg-primary/10 rounded-full mr-3 group-hover:bg-primary/20 transition-all-ease">
                  <MapPin className="h-4 w-4 text-primary" />
                </div>
                <span className="text-foreground pt-1">
                  {ANIRBAN.addressLines[0]}
                  <br />
                  {ANIRBAN.addressLines[1]}
                </span>
              </li>
              <li className="flex items-start group">
                <div className="p-2 bg-primary/10 rounded-full mr-3 group-hover:bg-primary/20 transition-all-ease">
                  <Phone className="h-4 w-4 text-primary" />
                </div>
                <span className="text-foreground pt-1">
                  Trust:{" "}
                  <a href={ANIRBAN.sanctuary.phoneHref} className="hover:text-primary">
                    {ANIRBAN.sanctuary.phone}
                  </a>
                  <br />
                  Café:{" "}
                  <a href={ANIRBAN.cafe.phoneHref} className="hover:text-primary">
                    {ANIRBAN.cafe.phone}
                  </a>
                </span>
              </li>
              <li className="flex items-start group">
                <div className="p-2 bg-primary/10 rounded-full mr-3 group-hover:bg-primary/20 transition-all-ease">
                  <Clock className="h-4 w-4 text-primary" />
                </div>
                <span className="text-foreground pt-1">
                  Sanctuary: {ANIRBAN.sanctuary.hours}
                  <br />
                  Café: {ANIRBAN.cafe.hours}
                </span>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="text-lg font-semibold mb-4 text-foreground relative inline-block">
              <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">Keep the Light On</span>
              <span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-gradient-to-r from-primary to-secondary"></span>
            </h3>
            <p className="text-foreground mb-4">
              Every gift goes to food, medicine, vet care and shelter for the cats upstairs at {ANIRBAN.sanctuaryName}.
              A rabies vaccine costs just {ANIRBAN.impact[0].display}.
            </p>
            <Link
              href="/donate"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 font-semibold text-white shadow-md transition-all duration-300 hover:bg-primary/90 hover:shadow-lg"
            >
              <Heart className="h-5 w-5" aria-hidden="true" />
              Donate to {ANIRBAN.trustName}
            </Link>
          </div>
        </div>

        <div className="border-t border-primary/10 pt-6 mt-6">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <p className="text-muted-foreground text-sm flex flex-wrap items-center gap-x-1 gap-y-1">
              <Heart className="h-3 w-3 shrink-0 text-primary" />
              <span className="flex flex-wrap items-center gap-x-1">
                &copy; {new Date().getFullYear()} Biral Bari. All rights reserved to
                <a
                  href="https://smapurbo.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-sign-link"
                  aria-label="S. M. Apurbo — smapurbo.com"
                >
                  <span
                    className="footer-sign"
                    role="img"
                    aria-label="S. M. Apurbo signature"
                  />
                </a>
              </span>
              .
            </p>
            <div className="flex space-x-6 mt-4 md:mt-0">
              <Link href="/privacy-policy" className="text-muted-foreground text-sm hover:text-primary transition-all-ease">
                Privacy Policy
              </Link>
              <Link href="/terms-of-service" className="text-muted-foreground text-sm hover:text-primary transition-all-ease">
                Terms of Service
              </Link>
              <Link href="/cookie-policy" className="text-muted-foreground text-sm hover:text-primary transition-all-ease">
                Cookie Policy
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
