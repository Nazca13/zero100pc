// Derives every design token from a tenant's brand settings, so one form re-skins the whole app.

export const MODE_SEEDS = {
  light: { canvas: "#F2F3F5", surface: "#FFFFFF", text: "#16171A" },
  dark: { canvas: "#0B0B0D", surface: "#141417", text: "#F4F4F5" },
};

export const FONTS = {
  jakarta: { label: "Plus Jakarta Sans", css: "var(--font-jakarta)" },
  grotesk: { label: "Space Grotesk", css: "var(--font-grotesk)" },
  manrope: { label: "Manrope", css: "var(--font-manrope)" },
};

export const RADII = {
  sharp: { label: "Tegas", sm: 2, md: 4, lg: 6, xl: 8, pill: 4 },
  soft: { label: "Lembut", sm: 4, md: 8, lg: 12, xl: 16, pill: 999 },
  round: { label: "Bulat", sm: 8, md: 12, lg: 18, xl: 24, pill: 999 },
};

const THEME_CACHE = "zero100.theme.v1";

export function parseHex(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec((hex || "").trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex(rgb) {
  return "#" + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
}

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rgba = ([r, g, b], a) => `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${a})`;

function luminance(rgb) {
  const f = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
}

export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

// Walk the color toward the text color until it reads on the background.
function readable(color, bg, text, min) {
  let c = color;
  for (let i = 0; i < 20 && contrast(c, bg) < min; i++) c = mix(c, text, 0.12);
  return c;
}

export function resolveMode(mode) {
  if (mode === "auto" && typeof window !== "undefined") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return mode === "dark" ? "dark" : "light";
}

export function themeVars(brand) {
  const mode = resolveMode(brand.mode);
  const seed = { ...MODE_SEEDS[mode], ...(brand.palette?.[mode] || {}) };
  const canvas = parseHex(seed.canvas) || parseHex(MODE_SEEDS[mode].canvas);
  const surface = parseHex(seed.surface) || parseHex(MODE_SEEDS[mode].surface);
  const text = parseHex(seed.text) || parseHex(MODE_SEEDS[mode].text);
  const primary = parseHex(brand.primary) || parseHex("#FACC15");
  const dark = mode === "dark";

  const onPrimary = contrast(primary, [17, 17, 19]) >= contrast(primary, [255, 255, 255]) ? "#111113" : "#FFFFFF";
  const ink = readable(primary, canvas, text, 4.5);
  const secondary = readable(mix(text, canvas, 0.3), surface, text, 4.5);
  const muted = readable(mix(text, canvas, 0.45), surface, text, 4.5);
  const status = dark
    ? { success: [34, 197, 94], warning: [245, 158, 11], danger: [239, 68, 68], info: [56, 189, 248], dangerText: [252, 165, 165] }
    : { success: [21, 128, 61], warning: [180, 83, 9], danger: [185, 28, 28], info: [3, 105, 161], dangerText: [185, 28, 28] };
  const r = RADII[brand.radius] || RADII.round;

  return {
    mode,
    vars: {
      "--brand-primary": toHex(primary),
      "--brand-primary-hover": toHex(mix(primary, dark ? [255, 255, 255] : [0, 0, 0], 0.1)),
      "--brand-primary-soft": rgba(primary, dark ? 0.14 : 0.16),
      "--brand-primary-border": rgba(primary, 0.45),
      "--brand-on-primary": onPrimary,
      "--brand-ink": toHex(ink),
      "--bg-canvas": toHex(canvas),
      "--bg-surface": toHex(surface),
      "--bg-elevated": toHex(dark ? mix(surface, text, 0.06) : mix(canvas, surface, 0.35)),
      "--bg-input": toHex(dark ? mix(canvas, surface, 0.5) : mix(canvas, surface, 0.55)),
      "--hover-tint": rgba(text, 0.03),
      "--border-subtle": rgba(text, dark ? 0.09 : 0.09),
      "--border-strong": rgba(text, dark ? 0.17 : 0.18),
      "--glass-bg": rgba(canvas, 0.9),
      "--text-primary": toHex(text),
      "--text-secondary": toHex(secondary),
      "--text-muted": toHex(muted),
      "--status-success": toHex(status.success),
      "--status-success-soft": rgba(status.success, 0.12),
      "--status-warning": toHex(status.warning),
      "--status-warning-soft": rgba(status.warning, 0.12),
      "--status-danger": toHex(status.danger),
      "--status-danger-soft": rgba(status.danger, dark ? 0.14 : 0.08),
      "--status-danger-text": toHex(status.dangerText),
      "--status-info": toHex(status.info),
      "--status-info-soft": rgba(status.info, 0.12),
      "--radius-sm": `${r.sm}px`,
      "--radius-md": `${r.md}px`,
      "--radius-lg": `${r.lg}px`,
      "--radius-xl": `${r.xl}px`,
      "--radius-pill": `${r.pill}px`,
      "--font-choice": (FONTS[brand.font] || FONTS.jakarta).css,
    },
  };
}

export function applyBrandTheme(brand) {
  const { mode, vars } = themeVars(brand);
  const root = document.documentElement;
  root.dataset.theme = mode;
  for (const key of Object.keys(vars)) root.style.setProperty(key, vars[key]);
  try {
    window.localStorage.setItem(THEME_CACHE, JSON.stringify({ mode, vars }));
  } catch {
    // ignore
  }
}

// Inline script for <head>: re-applies the last theme before first paint (no light/dark flash).
export const THEME_BOOT = `try{var t=JSON.parse(localStorage.getItem("${THEME_CACHE}"));if(t){var r=document.documentElement;r.dataset.theme=t.mode;for(var k in t.vars)r.style.setProperty(k,t.vars[k]);}}catch(e){}`;
