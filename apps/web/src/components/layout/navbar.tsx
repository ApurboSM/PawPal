import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { BottomTabBar } from "@/components/layout/bottom-tab-bar";
import { prefetchRoute } from "@/lib/route-imports";
import { useRouteTransition, shouldHandleClick } from "@/lib/route-transition";
import { isNavItemActive, navHref, useNavIntent, deferNavigation } from "@/lib/nav-state";
import { NavCapsule, useCapsuleRect } from "@/components/layout/nav-capsule";
import { cn } from "@/lib/utils";
import {
  Loader2,
  Menu,
  PawPrint,
  Heart,
  Cat,
  Stethoscope,
  LogOut,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";

type NavItem = { name: string; path: string };

/** Full destination list — desktop only. Small screens get the five primary
 *  destinations from BottomTabBar and the rest from the account drawer. */
const NAV_ITEMS: NavItem[] = [
  { name: "Home", path: "/" },
  { name: "Adopt", path: "/pets" },
  { name: "Resources", path: "/resources" },
  { name: "Emergency", path: "/emergency" },
  { name: "Appointments", path: "/appointments" },
  { name: "Whisker Wall", path: "/whisker-wall" },
  { name: "Contact", path: "/contact" },
];

export function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [location] = useLocation();
  const { user, isLoading, logoutMutation } = useAuth();
  const { navigateTo } = useRouteTransition();
  const prefersReducedMotion = useReducedMotion();

  const navItems =
    user?.role === "admin" ? [...NAV_ITEMS, { name: "Admin", path: "/admin" }] : NAV_ITEMS;

  const search = typeof window === "undefined" ? "" : window.location.search;

  const headerRef = useRef<HTMLElement>(null);
  const navListRef = useRef<HTMLUListElement>(null);
  const navItemRefs = useRef<Array<HTMLElement | null>>([]);
  const navPaths = useMemo(() => navItems.map((item) => item.path), [navItems]);
  const { activePath, setIntent } = useNavIntent(location, search, navPaths);
  const activeIndex = navItems.findIndex((item) => item.path === activePath);
  const activeItem = activeIndex >= 0 ? navItems[activeIndex] : null;
  const capsuleRect = useCapsuleRect(navListRef, navItemRefs, activeIndex, navItems.length);

  // Deepen the bar's shadow once the page scrolls so it reads as a floating pill.
  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Publish the real header height so pages can reserve exactly that much space
  // and full-bleed sections can cancel it out.
  useLayoutEffect(() => {
    const el = headerRef.current;
    if (!el) return;

    const publish = () => {
      const height = Math.round(el.getBoundingClientRect().height);
      if (height > 0) {
        document.documentElement.style.setProperty("--nav-h", `${height}px`);
      }
    };

    publish();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", publish);
      return () => window.removeEventListener("resize", publish);
    }

    const observer = new ResizeObserver(publish);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleLogout = () => {
    logoutMutation.mutate();
    setIsMenuOpen(false);
  };

  return (
    <>
      {/* Fixed, not sticky: a sticky header occupies layout space, which pushed the
          hero down and exposed a strip of page background above it. The shell
          reserves --nav-h for normal pages; full-bleed sections opt out. */}
      <header ref={headerRef} className="site-header fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-4 sm:pt-4">
        <motion.nav
          initial={prefersReducedMotion ? false : { y: -24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          aria-label="Main navigation"
          className={cn(
            "glass-panel container mx-auto rounded-[28px]",
            // Padding stays constant so the bar's height never changes: --nav-h is
            // a layout offset, and animating it would shift the page on scroll.
            "site-nav px-3 py-2.5 transition-shadow duration-300 ease-out sm:px-6 sm:py-3",
            isScrolled && "shadow-[0_16px_40px_-24px_hsl(340_80%_45%/0.5)]",
          )}
        >
          <div className="flex items-center justify-between gap-2">
            {/* Logo */}
            <Link
              href="/"
              className="group flex min-h-[44px] min-w-0 shrink-0 items-center gap-2 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <span className="flex flex-shrink-0 items-center justify-center rounded-full bg-primary/10 p-2 transition-colors duration-200 group-hover:bg-primary/20">
                <PawPrint className="h-5 w-5 text-primary sm:h-6 sm:w-6" aria-hidden="true" />
              </span>
              {/* 1024–1279px: the full desktop menu needs the room, so the logo is
                  just the paw; truncating the wordmark to "P…" read as a bug. */}
              <span className="flex min-w-0 flex-col leading-tight lg:hidden xl:flex">
                <span className="truncate bg-gradient-to-r from-primary to-[hsl(332_72%_40%)] bg-clip-text text-lg font-bold text-transparent sm:text-2xl">
                  Biral Bari
                </span>
                <span className="nav-tagline hidden truncate text-xs text-muted-foreground sm:block">
                  Where Every Tail Finds a Tale
                </span>
              </span>
            </Link>

            {/* Desktop navigation */}
            <ul ref={navListRef} className="relative hidden items-center gap-0.5 lg:flex xl:gap-1">
              <NavCapsule
                rect={capsuleRect}
                radius={9999}
                className={cn(
                  "glass-capsule-nav",
                  activeItem?.path === "/emergency" && "glass-capsule-nav-danger",
                )}
              />

              {navItems.map((item, index) => {
                const isActive = item.path === activePath;
                const isEmergency = item.path === "/emergency";
                const href = navHref(item.path, Boolean(user));
                return (
                  <li
                    key={item.path}
                    ref={(el) => {
                      navItemRefs.current[index] = el;
                    }}
                    className="relative"
                  >
                    <a
                      href={href}
                      aria-current={
                        isNavItemActive(location, search, item.path) ? "page" : undefined
                      }
                      onPointerEnter={() => prefetchRoute(item.path)}
                      onClick={(event) => {
                        if (!shouldHandleClick(event)) return;
                        event.preventDefault();
                        // Move the capsule now, navigate on the next frame so the
                        // indicator paints before the new page's render blocks it.
                        setIntent(item.path);
                        deferNavigation(() => navigateTo(href));
                      }}
                      className={cn(
                        "relative z-10 flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-2 text-sm font-medium xl:px-3",
                        "transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                        isEmergency
                          ? "text-red-600 hover:text-red-700"
                          : isActive
                            ? "text-primary"
                            : "text-foreground hover:text-primary",
                      )}
                    >
                      {isEmergency && <Stethoscope className="h-4 w-4" aria-hidden="true" />}
                      {item.name}
                    </a>
                  </li>
                );
              })}
            </ul>

            {/* Desktop auth actions */}
            <div className="hidden items-center gap-2 lg:flex">
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin text-primary" aria-label="Loading account" />
              ) : user ? (
                <>
                  {/* 1024–1279px: icon only, or a long name pushes the menu over the logo. */}
                  <Link
                    href="/profile"
                    aria-label={`Profile: ${user.name}`}
                    title={user.name}
                    className="flex items-center gap-2 rounded-full bg-white/50 px-3 py-2 text-sm font-medium text-foreground transition-colors duration-200 hover:bg-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                  >
                    <Heart className="h-4 w-4 flex-shrink-0 text-primary" aria-hidden="true" />
                    <span className="hidden max-w-[10rem] truncate xl:inline">{user.name}</span>
                  </Link>
                  <DonateLink />
                  <Button
                    variant="outline"
                    className="rounded-full border-primary bg-transparent text-primary transition-colors duration-200 hover:bg-primary/10 hover:text-primary"
                    onClick={handleLogout}
                    disabled={logoutMutation.isPending}
                  >
                    {logoutMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      "Logout"
                    )}
                  </Button>
                </>
              ) : (
                <>
                  <Link href="/auth?tab=login">
                    <Button
                      variant="outline"
                      className="rounded-full border-primary bg-transparent text-primary transition-colors duration-200 hover:bg-primary/10 hover:text-primary"
                    >
                      Login
                    </Button>
                  </Link>
                  <DonateLink />
                </>
              )}
            </div>

            {/* Small screens: Donate stays one tap away, next to the menu. */}
            <div className="flex items-center gap-1 lg:hidden">
              <DonateLink compact />
            <button
              type="button"
              onClick={() => setIsMenuOpen(true)}
              aria-label="Open account menu"
              aria-expanded={isMenuOpen}
              aria-haspopup="dialog"
              className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full text-primary transition-colors duration-200 hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 lg:hidden"
            >
              <Menu className="h-6 w-6" aria-hidden="true" />
            </button>
            </div>
          </div>
        </motion.nav>
      </header>

      <AccountDrawer
        open={isMenuOpen}
        onOpenChange={setIsMenuOpen}
        location={location}
        onLogout={handleLogout}
      />

      <BottomTabBar />
    </>
  );
}

type AccountDrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  location: string;
  onLogout: () => void;
};

/**
 * Secondary destinations only — the five primary ones live in BottomTabBar, so
 * duplicating them here would just be two navigations for the same thing.
 */
function AccountDrawer({ open, onOpenChange, location, onLogout }: AccountDrawerProps) {
  const { user, isLoading, logoutMutation } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const close = () => onOpenChange(false);

  const links = [
    ...(user ? [{ name: "My Profile", path: "/profile", icon: UserRound }] : []),
    { name: "The Whisker Wall", path: "/whisker-wall", icon: Cat },
    { name: "Contact Us", path: "/contact", icon: Mail },
    ...(user?.role === "admin" ? [{ name: "Admin Dashboard", path: "/admin", icon: ShieldCheck }] : []),
  ];

  // Radix Dialog owns the slide-in, focus trap, Esc and scroll lock;
  // framer only staggers the contents once the panel is in place.
  const listMotion = prefersReducedMotion
    ? {}
    : {
        initial: "hidden" as const,
        animate: "visible" as const,
        variants: { visible: { transition: { staggerChildren: 0.05, delayChildren: 0.12 } } },
      };

  const itemMotion = prefersReducedMotion
    ? {}
    : {
        variants: {
          hidden: { opacity: 0, x: 24 },
          visible: { opacity: 1, x: 0, transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] } },
        },
      };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="glass-panel flex w-[86%] max-w-sm flex-col gap-0 rounded-l-[28px] !bg-transparent p-0"
      >
        <SheetTitle className="sr-only">Account menu</SheetTitle>

        <div className="flex items-center gap-2 border-b border-white/40 px-5 py-5">
          <span className="flex items-center justify-center rounded-full bg-primary/10 p-2">
            <PawPrint className="h-5 w-5 text-primary" aria-hidden="true" />
          </span>
          <span className="bg-gradient-to-r from-primary to-[hsl(332_72%_40%)] bg-clip-text text-xl font-bold text-transparent">
            Biral Bari
          </span>
        </div>

        <AnimatePresence>
          {open && (
            <motion.div className="flex-1 overflow-y-auto px-4 py-5" {...listMotion}>
              {user && (
                <motion.div {...itemMotion} className="mb-4 rounded-2xl bg-white/50 px-4 py-3">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Signed in as</p>
                  <p className="truncate font-semibold text-foreground">{user.name}</p>
                  <p className="truncate text-sm text-muted-foreground">{user.email}</p>
                </motion.div>
              )}

              <nav aria-label="Account">
                <ul className="flex flex-col gap-1">
                  {links.map(({ name, path, icon: Icon }) => {
                    const isActive = location === path;
                    return (
                      <motion.li key={path} {...itemMotion}>
                        <Link
                          href={path}
                          onClick={close}
                          onPointerEnter={() => prefetchRoute(path)}
                          aria-current={isActive ? "page" : undefined}
                          className={cn(
                            "flex min-h-[44px] items-center gap-3 rounded-2xl px-4 py-3 text-base font-medium",
                            "transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                            isActive
                              ? "bg-white/70 text-primary"
                              : "text-foreground hover:bg-white/50 hover:text-primary",
                          )}
                        >
                          <Icon className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                          {name}
                        </Link>
                      </motion.li>
                    );
                  })}
                </ul>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>

        <div
          className="border-t border-white/40 px-4 py-5"
          style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom, 0px))" }}
        >
          {isLoading ? (
            <div className="flex justify-center py-2">
              <Loader2 className="h-5 w-5 animate-spin text-primary" aria-label="Loading account" />
            </div>
          ) : user ? (
            <div className="flex flex-col gap-2.5">
              <DonateLink block onClick={close} />
              <Link href="/pets/register" onClick={close}>
                <Button
                  variant="outline"
                  className="h-11 w-full rounded-full border-primary bg-white/80 text-primary hover:bg-white hover:text-primary"
                >
                  <Cat className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  List a Pet
                </Button>
              </Link>
              <Button
                variant="outline"
                className="h-11 w-full rounded-full border-primary bg-white/80 text-primary hover:bg-white hover:text-primary"
                onClick={onLogout}
                disabled={logoutMutation.isPending}
              >
                {logoutMutation.isPending ? (
                  <>
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
                    Logging out
                  </>
                ) : (
                  <>
                    <LogOut className="mr-1.5 h-4 w-4" aria-hidden="true" />
                    Logout
                  </>
                )}
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              <DonateLink block onClick={close} />
              <Link href="/auth?tab=login" onClick={close}>
                <Button
                  variant="outline"
                  className="h-11 w-full rounded-full border-primary bg-white/80 text-primary hover:bg-white hover:text-primary"
                >
                  Login
                </Button>
              </Link>
              <Link href="/auth?tab=register" onClick={close}>
                <Button
                  variant="outline"
                  className="h-11 w-full rounded-full border-primary bg-white/80 text-primary hover:bg-white hover:text-primary"
                >
                  Sign Up
                </Button>
              </Link>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

/**
 * The site's main call to action. One definition for the desktop bar, the
 * compact pill beside the mobile menu, and the full-width drawer button.
 */
function DonateLink({
  compact = false,
  block = false,
  onClick,
}: {
  compact?: boolean;
  block?: boolean;
  onClick?: () => void;
}) {
  return (
    <Link href="/donate" onClick={onClick} onPointerEnter={() => prefetchRoute("/donate")}>
      <Button
        className={cn(
          "rounded-full bg-gradient-to-r from-primary to-[hsl(350_85%_68%)] font-semibold text-white",
          "shadow-[0_8px_24px_-10px_hsl(340_80%_55%/0.9)] transition-all duration-200 hover:brightness-105 hover:shadow-[0_10px_28px_-8px_hsl(340_80%_55%/0.9)]",
          compact && "h-10 px-3.5 text-sm",
          block && "h-11 w-full",
        )}
      >
        <Heart className={cn("h-4 w-4 fill-current", !compact && "mr-1.5", compact && "mr-1")} aria-hidden="true" />
        Donate
      </Button>
    </Link>
  );
}
