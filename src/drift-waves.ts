/**
 * <drift-waves>: an animated field of soft points rolling like a sea, drawn on
 * a black canvas. Place it inside a positioned container; it fills its own box.
 *
 * Attributes: duration (seconds per loop), paused, brightness, blur, density,
 * amplitude, focus. Ported from INPUT_FOLDER/Drift-Controls.html.
 *
 * Each numeric setting can also come from CSS as --wave-<name> (for example
 * --wave-density), so media queries can change it; an attribute wins over CSS.
 * The dot color comes from --wave-hue (a hue in degrees). CSS values are read
 * again whenever the element redraws from scratch: on connect, resize (which
 * includes crossing a media query breakpoint), attribute change, scrolling
 * back into view, and when an attribute on <html> changes (a theme switch).
 *
 * With the `interactive` attribute, the pointer disturbs the water: moving the
 * mouse across the waves (or tapping them) sends out rings that spread over
 * the surface and fade, like a finger trailed through water. The element
 * listens on the window, so it works under text and with pointer-events: none.
 * The pointer leaves the water alone over anything marked data-no-ripples.
 * Nothing happens while it is paused.
 */
import type { HTMLAttributes } from "react";

type DriftWavesProps = HTMLAttributes<HTMLElement> & {
  duration?: number | string;
  paused?: "" | undefined;
  brightness?: number | string;
  blur?: number | string;
  density?: number | string;
  amplitude?: number | string;
  focus?: number | string;
  interactive?: "" | undefined;
};

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "drift-waves": DriftWavesProps;
    }
  }
}

const NAME = "drift-waves";
const { sin, cos, abs, sqrt, min, max, ceil, PI } = Math;

const DEFAULT_HUE = 218;
const NUMERIC = [
  "duration",
  "brightness",
  "blur",
  "density",
  "amplitude",
  "focus",
];

// A soft-edged point in the given hue, mid-dark and saturated, so that dots
// piling up (they are drawn additively) stay well below the brightness of
// white text. Cached per hue; projected at varying sizes.
const points = new Map<number, HTMLCanvasElement>();
function makePoint(hue: number) {
  const cached = points.get(hue);
  if (cached) return cached;
  const point = document.createElement("canvas");
  point.width = point.height = 64;
  const brush = point.getContext("2d")!;
  const gradient = brush.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, `hsl(${hue} 75% 55%)`);
  gradient.addColorStop(0.28, `hsl(${hue} 78% 48%)`);
  gradient.addColorStop(0.47, `hsl(${hue} 80% 40% / 0.81)`);
  gradient.addColorStop(0.62, `hsl(${hue} 85% 34% / 0.15)`);
  gradient.addColorStop(1, `hsl(${hue} 85% 30% / 0)`);
  brush.fillStyle = gradient;
  brush.fillRect(0, 0, 64, 64);
  points.set(hue, point);
  return point;
}

// ---- Ripples ----------------------------------------------------------------
// A ripple starts where the pointer meets the water: a point (x, z) on the
// surface. Its ring travels outward, widens and fades, and lifts the dots it
// passes, so perspective and focus blur apply to it like the waves themselves.

const SURFACE = 3.35; // resting height of the water, in the drawing's units
const RIPPLE_LIFE = 4.6; // seconds
const RIPPLE_SPEED = 1.4; // units per second
const RIPPLE_CRESTS = 4.2; // how tightly packed the crests in a ring are
const RIPPLE_STRENGTH = 0.7; // scales how high every ripple lifts the dots
const MAX_RIPPLES = 24;

type Ripple = { x: number; z: number; born: number; strength: number };
// A ripple as it is at one moment: where its ring is and how strong it is.
type Ring = {
  x: number;
  z: number;
  front: number;
  amp: number;
  falloff: number;
  inner2: number;
  outer2: number;
};

function rings(ripples: Ripple[], now: number): Ring[] {
  const out: Ring[] = [];
  for (const r of ripples) {
    const age = (now - r.born) / 1000;
    if (age < 0 || age > RIPPLE_LIFE) continue;
    const front = RIPPLE_SPEED * age;
    const width = 0.45 + 0.35 * age;
    const reach = 2.5 * width;
    out.push({
      x: r.x,
      z: r.z,
      front,
      amp: (r.strength * Math.exp(-1.6 * age)) / (1 + 0.6 * front),
      falloff: 1 / (2 * width * width),
      inner2: max(0, front - reach) ** 2,
      outer2: (front + reach) ** 2,
    });
  }
  return out;
}

// How far the rings lift the water at (x, z).
function lift(list: Ring[], x: number, z: number) {
  let d = 0;
  for (const ring of list) {
    const dx = x - ring.x,
      dz = z - ring.z,
      d2 = dx * dx + dz * dz;
    if (d2 > ring.outer2 || d2 < ring.inner2) continue;
    const off = sqrt(d2) - ring.front;
    d +=
      ring.amp * Math.exp(-off * off * ring.falloff) * cos(RIPPLE_CRESTS * off);
  }
  return d;
}

// The point on the resting surface under canvas pixel (u, v), or null above
// the horizon or outside the field. The inverse of the projection in draw().
function toSurface(u: number, v: number, w: number, h: number, t: number) {
  const tilt = 0.222 + 0.014 * sin(t),
    c = cos(tilt),
    s = sin(tilt);
  const k = (1510 * h) / 1080;
  const q = (v - h / 2) / k;
  const den = q * c + s;
  if (den <= 0) return null;
  const z = (SURFACE * (c - q * s)) / den;
  if (z < 2 || z > 28) return null;
  const depth = z * c + SURFACE * s;
  return { x: ((u - w / 2) * depth) / k, z };
}

function draw(
  ctx: CanvasRenderingContext2D,
  point: HTMLCanvasElement,
  w: number,
  h: number,
  t: number,
  blur: number,
  brightness: number,
  density: number,
  amplitude: number,
  focus: number,
  ripples: Ring[],
) {
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = "lighter";
  const tilt = 0.222 + 0.014 * sin(t),
    c = cos(tilt),
    s = sin(tilt);
  const scale = h / 1080;
  const spacing = max(0.13, 0.15 * sqrt(w / h));
  const step = spacing / sqrt(density);
  for (let z = 2; z < 29; z += step) {
    const offset = 0.18 * sin(0.7 * z + t);
    const columns = ceil(((((z + 1) * w) / h) * 0.36) / step) + 3;
    for (let i = -columns; i <= columns; i++) {
      const x = step * i + offset;
      const a =
        0.98 * z + 0.46 * x + 2 * t + 0.82 * sin(0.68 * x - t + 0.21 * z);
      const wave =
        0.79 * sin(a) +
        0.32 * sin(1.43 * z - 0.74 * x + 3 * t) +
        0.46 * sin(0.64 * x + 0.38 * z - t) +
        0.11 * sin(1.56 * x + 0.37 * z + t);
      const d = ripples.length ? lift(ripples, x, z) : 0;
      const y = SURFACE - amplitude * wave - d,
        depth = z * c + y * s,
        lens = (1510 * scale) / depth;
      const u = w / 2 + x * lens,
        v = h / 2 + (y * c - z * s) * lens;
      if (u < -50 || u > w + 50 || v < -50 || v > h + 50) continue;
      const b = 12 * scale * blur * abs(focus / depth - 1);
      const r = lens * spacing * 0.089;
      const radius = sqrt(b * b + r * r + 0.28);
      const light =
        (0.79 + 0.24 * wave + 0.12 * cos(x * 2 + z) + 0.7 * d) *
        min(1, (29 - z) / 10) *
        min(1, 12 / depth);
      const alpha = brightness * light * 1.95 * (r / radius) ** 1.48;
      if (alpha < 0.004) continue;
      ctx.globalAlpha = min(1, alpha);
      const size = radius * 2.15;
      ctx.drawImage(point, u - size, v - size, 2 * size, 2 * size);
    }
  }
}

class DriftWaves extends HTMLElement {
  static get observedAttributes() {
    return [
      "duration",
      "paused",
      "brightness",
      "blur",
      "density",
      "amplitude",
      "focus",
      "interactive",
    ];
  }

  private refresh: (() => void) | null = null;
  private update: (() => void) | null = null;
  private cleanup: (() => void) | null = null;

  connectedCallback() {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;
    // Settings from CSS custom properties, refreshed by readStyles().
    const fromCss = new Map<string, number>();
    const readStyles = () => {
      const style = getComputedStyle(this);
      for (const key of ["hue", ...NUMERIC]) {
        const n = parseFloat(style.getPropertyValue(`--wave-${key}`));
        if (Number.isFinite(n)) fromCss.set(key, n);
        else fromCss.delete(key);
      }
      return makePoint(fromCss.get("hue") ?? DEFAULT_HUE);
    };
    let point = readStyles();
    canvas.style.cssText =
      "display:block;width:100%;height:100%;position:absolute;inset:0;pointer-events:none";
    canvas.setAttribute("aria-hidden", "true");
    let frame = 0,
      last: number | null = null,
      phase = 0,
      visible = true;
    // The latest pointer position over the element (CSS pixels), not yet
    // turned into a ripple, and where the last ripple started.
    let pointer: { u: number; v: number; tap: boolean } | null = null;
    let lastDrop: { x: number; z: number } | null = null;
    const ripples: Ripple[] = [];
    const number = (
      key: string,
      fallback: number,
      low: number,
      high: number,
    ) => {
      let n = parseFloat(this.getAttribute(key) ?? "");
      if (!Number.isFinite(n)) n = fromCss.get(key) ?? NaN;
      return Number.isFinite(n) ? min(high, max(low, n)) : fallback;
    };
    const tick = (now: number) => {
      if (!visible || document.hidden) return;
      const w = this.clientWidth,
        h = this.clientHeight;
      if (!w || !h) return;
      const ratio = min(
        window.devicePixelRatio || 1,
        2,
        sqrt(1600000 / (w * h)),
      );
      const width = max(1, Math.round(w * ratio)),
        height = max(1, Math.round(h * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const play = !this.hasAttribute("paused");
      if (play) frame = requestAnimationFrame(tick);
      if (last !== null && now - last < 1000 / 30 - 1) return;
      if (play && last !== null)
        phase =
          (phase +
            min(100, now - last) / 1000 / number("duration", 12, 1, 600)) %
          1;
      last = now;
      if (pointer && play && this.hasAttribute("interactive")) {
        const hit = toSurface(
          pointer.u * ratio,
          pointer.v * ratio,
          width,
          height,
          phase * 2 * PI,
        );
        if (hit) {
          const moved = lastDrop
            ? Math.hypot(hit.x - lastDrop.x, hit.z - lastDrop.z)
            : 1;
          if (pointer.tap || moved > 0.3) {
            const strength =
              RIPPLE_STRENGTH * (pointer.tap ? 0.6 : min(0.55, 0.2 + 0.4 * moved));
            ripples.push({ ...hit, born: now, strength });
            if (ripples.length > MAX_RIPPLES) ripples.shift();
            lastDrop = hit;
          }
        } else lastDrop = null;
        pointer = null;
      }
      while (ripples.length && now - ripples[0].born > RIPPLE_LIFE * 1000)
        ripples.shift();
      draw(
        ctx,
        point,
        width,
        height,
        phase * 2 * PI,
        number("blur", 1, 0, 3),
        number("brightness", 1, 0, 3),
        number("density", 1, 0.2, 2.5),
        number("amplitude", 1, 0, 1.8),
        number("focus", 9.6, 5, 21),
        ripples.length ? rings(ripples, now) : [],
      );
      if (!canvas.parentNode) {
        this.appendChild(canvas);
        this.setAttribute("data-ready", "");
      }
    };
    const refresh = (this.refresh = () => {
      point = readStyles();
      cancelAnimationFrame(frame);
      last = null;
      frame = requestAnimationFrame(tick);
    });
    this.update = () => {
      if (this.hasAttribute("paused") || last === null) refresh();
    };
    refresh();
    const resize = new ResizeObserver(refresh);
    resize.observe(this);
    const observer = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      refresh();
    });
    observer.observe(this);
    const theme = new MutationObserver(refresh);
    theme.observe(document.documentElement, { attributes: true });
    window.addEventListener("resize", refresh);
    document.addEventListener("visibilitychange", refresh);
    const onPointer = (e: PointerEvent) => {
      if (!this.hasAttribute("interactive") || !visible) return;
      const box = this.getBoundingClientRect();
      const u = e.clientX - box.left,
        v = e.clientY - box.top;
      if (u < 0 || v < 0 || u > box.width || v > box.height) return;
      if (e.target instanceof Element && e.target.closest("[data-no-ripples]")) {
        pointer = null;
        lastDrop = null;
        return;
      }
      // A tap stays a tap until the next frame takes it, even if moves follow.
      pointer = {
        u,
        v,
        tap: e.type === "pointerdown" || (pointer?.tap ?? false),
      };
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPointer, { passive: true });
    this.cleanup = () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      theme.disconnect();
      resize.disconnect();
      window.removeEventListener("resize", refresh);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPointer);
      canvas.remove();
      this.removeAttribute("data-ready");
      this.update = this.refresh = null;
    };
  }

  attributeChangedCallback(key: string) {
    if (key === "paused") this.refresh?.();
    else this.update?.();
  }

  disconnectedCallback() {
    this.cleanup?.();
    this.cleanup = null;
  }
}

if (!customElements.get(NAME)) customElements.define(NAME, DriftWaves);
