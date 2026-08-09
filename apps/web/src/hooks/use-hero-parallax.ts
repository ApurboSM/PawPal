import { useEffect, useRef } from "react";

/** Pointer easing per frame. Low enough that the artwork trails the cursor. */
const SMOOTHING = 0.14;

const clamp = (value: number, min = -1, max = 1) => Math.min(max, Math.max(min, value));

/**
 * Drives the hero's depth layers from the pointer and from the page scroll.
 *
 * The numbers are published as CSS custom properties on a single element and
 * read by transforms further down the tree, so a mouse move never re-renders
 * React — it writes three values and the compositor does the rest.
 *
 *   --hero-px / --hero-py   pointer offset from the hero's centre, -1 … 1
 *   --hero-scroll           how far the hero has travelled out of view, 0 … 1
 *
 * Scroll is applied raw so the artwork tracks a finger exactly; the pointer is
 * eased, because a cursor that drags the whole scene with it one-for-one reads
 * as jittery rather than deep.
 */
export function useHeroParallax<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    // Reduced motion keeps the CSS defaults, which are the resting positions.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const target = { px: 0, py: 0, scroll: 0 };
    const current = { px: 0, py: 0, scroll: 0 };
    let frame = 0;

    const tick = () => {
      current.scroll = target.scroll;
      current.px += (target.px - current.px) * SMOOTHING;
      current.py += (target.py - current.py) * SMOOTHING;

      const settled =
        Math.abs(target.px - current.px) < 0.001 && Math.abs(target.py - current.py) < 0.001;
      if (settled) {
        current.px = target.px;
        current.py = target.py;
      }

      node.style.setProperty("--hero-px", current.px.toFixed(4));
      node.style.setProperty("--hero-py", current.py.toFixed(4));
      node.style.setProperty("--hero-scroll", current.scroll.toFixed(4));

      // Stop the loop once nothing is moving; scroll and pointer events wake it.
      frame = settled ? 0 : requestAnimationFrame(tick);
    };

    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const onPointerMove = (event: PointerEvent) => {
      // A finger already moves the scene by scrolling, and letting it also set
      // the pointer offset leaves the artwork stuck wherever the touch ended.
      if (event.pointerType === "touch") return;
      const rect = node.getBoundingClientRect();
      target.px = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1);
      target.py = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1);
      wake();
    };

    const onPointerLeave = () => {
      target.px = 0;
      target.py = 0;
      wake();
    };

    const onScroll = () => {
      const rect = node.getBoundingClientRect();
      target.scroll = clamp(-rect.top / Math.max(rect.height, 1), 0, 1);
      wake();
    };

    onScroll();
    node.addEventListener("pointermove", onPointerMove);
    node.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      node.removeEventListener("pointermove", onPointerMove);
      node.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return ref;
}
