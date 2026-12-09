import { useId } from "react";
import { cn } from "@/lib/utils";

/** Brand inks, colour-corrected from photos of the trust's printed sign. */
export const ANIRBAN_NAVY = "#1e1b4b";
export const ANIRBAN_GREEN = "#3d9a47";
const SLOGAN_GREEN = "#1f7a4c";

/**
 * AniRBan Trust's logo, redrawn as vector from its sign at the sanctuary: a
 * navy paw whose pad is a heart, cradled by two green hands, over the
 * "AniRBan / TRUST" wordmark. Coordinates are the sign photo's own pixels, so
 * every proportion is the measured one; the right hand is the left mirrored
 * about the paw's centre line (x = 503.5).
 *
 * The wordmark is live text pinned to its measured width with `textLength`,
 * so it keeps the sign's proportions even before Montserrat has loaded.
 * `slogan` adds the dashed "Adopt a Cat · Save a Life" lozenge from the sign.
 */
export function AnirbanLogo({
  slogan = false,
  markOnly = false,
  className,
  title = "AniRBan Trust",
}: {
  slogan?: boolean;
  markOnly?: boolean;
  className?: string;
  title?: string;
}) {
  // Several logos can share a page; per-instance ids keep <use> references valid.
  const uid = useId().replace(/:/g, "");
  const hand = `anirban-hand-${uid}`;
  const smallPaw = `anirban-paw-${uid}`;
  const viewBox = markOnly ? "318 118 371 342" : slogan ? "36 118 940 912" : "160 118 686 572";

  return (
    <svg
      viewBox={viewBox}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
      className={cn("h-auto w-full", className)}
      xmlns="http://www.w3.org/2000/svg"
    >
      {title && <title>{title}</title>}
      <defs>
        <path
          id={hand}
          d="M331 211C327 213 325 220 325 232L325 290C326 310 333 330 345 346C358 362 380 378 404 392C420 402 430 418 433 436L436 453L495 453C497 430 495 405 484 388C470 368 445 352 418 337C410 332 403 326 398 319C393 309 386 299 379 297C374 296 371 302 372 309L371 318C368 312 364 300 362 288L361 244C358 228 348 215 338 211C335 210 333 210 331 211Z"
        />
        <g id={smallPaw}>
          <ellipse cx="-11" cy="-9" rx="4.5" ry="6" />
          <ellipse cx="-3.5" cy="-15" rx="4.5" ry="6.5" />
          <ellipse cx="5" cy="-15" rx="4.5" ry="6.5" />
          <ellipse cx="12" cy="-9" rx="4.5" ry="6" />
          <path d="M0.5 -6C-6 -6 -12 1 -11 6C-10 10 -4 9 0.5 9C5 9 11 10 12 6C13 1 7 -6 0.5 -6Z" />
        </g>
      </defs>

      {/* Hands */}
      <g fill={ANIRBAN_GREEN}>
        <use href={`#${hand}`} />
        <use href={`#${hand}`} transform="translate(1007 0) scale(-1 1)" />
      </g>

      {/* Paw: four toes and a heart-shaped pad */}
      <g fill={ANIRBAN_NAVY}>
        <ellipse cx="420.5" cy="205.5" rx="19.5" ry="26" transform="rotate(-30 420.5 205.5)" />
        <ellipse cx="468.5" cy="166.5" rx="25.5" ry="40" transform="rotate(-6 468.5 166.5)" />
        <ellipse cx="538.5" cy="166.5" rx="25.5" ry="40" transform="rotate(6 538.5 166.5)" />
        <ellipse cx="586.5" cy="205.5" rx="19.5" ry="26" transform="rotate(30 586.5 205.5)" />
        <path d="M503.5 244C498 234 486 229 472 229C451 229 430 245 430 268C430 296 470 318 503.5 336C537 318 577 296 577 268C577 245 556 229 535 229C521 229 509 234 503.5 244Z" />
      </g>

      {!markOnly && (
        <g fill={ANIRBAN_NAVY} fontFamily="Montserrat, Poppins, 'Segoe UI', system-ui, sans-serif">
          <text x="503" y="605" textAnchor="middle" fontSize="164" fontWeight="600" textLength="670" lengthAdjust="spacingAndGlyphs">
            AniRBan
          </text>
          <text x="503" y="680" textAnchor="middle" fontSize="56" fontWeight="500" textLength="285" lengthAdjust="spacing">
            TRUST
          </text>
        </g>
      )}

      {slogan && !markOnly && (
        <g>
          <rect
            x="44"
            y="748"
            width="924"
            height="276"
            rx="138"
            fill="none"
            stroke={ANIRBAN_NAVY}
            strokeWidth="3.5"
            strokeDasharray="9 7"
          />
          <g fill={ANIRBAN_NAVY}>
            <use href={`#${smallPaw}`} transform="translate(120 845) scale(2.4)" />
            <use href={`#${smallPaw}`} transform="translate(882 845) scale(2.4)" />
          </g>
          <text
            x="503"
            y="882"
            textAnchor="middle"
            fontSize="112"
            fill={ANIRBAN_NAVY}
            fontFamily="Lobster, 'Brush Script MT', cursive"
            textLength="600"
            lengthAdjust="spacingAndGlyphs"
          >
            Adopt a Cat
          </text>
          <text
            x="503"
            y="982"
            textAnchor="middle"
            fontSize="70"
            fill={SLOGAN_GREEN}
            fontFamily="Lobster, 'Brush Script MT', cursive"
            textLength="395"
            lengthAdjust="spacingAndGlyphs"
          >
            Save a Life
          </text>
        </g>
      )}
    </svg>
  );
}
