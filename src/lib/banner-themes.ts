import type { AdBannerTheme } from "@/types";

export const AD_BANNER_THEMES: Record<
  AdBannerTheme,
  {
    label: string;
    surfaceClass: string;
    badgeClass: string;
    ctaClass: string;
    glowClass: string;
  }
> = {
  navy: {
    label: "Midnight Navy",
    surfaceClass:
      "bg-linear-to-br from-[#010313] via-[#0B1931] to-[#1E3C65] text-white ring-1 ring-blush/20",
    badgeClass: "bg-crimson text-white",
    ctaClass:
      "bg-white text-ink hover:bg-blush focus-visible:ring-blush focus-visible:ring-offset-ink",
    glowClass: "bg-crimson/25",
  },
  crimson: {
    label: "Crimson Velvet",
    surfaceClass:
      "bg-linear-to-br from-[#4A0514] via-[#8F0A1E] to-[#D90019] text-white ring-1 ring-white/20",
    badgeClass: "bg-white/18 text-white ring-1 ring-white/25 backdrop-blur-xs",
    ctaClass:
      "bg-ink text-white hover:bg-royal focus-visible:ring-white focus-visible:ring-offset-[#8F0A1E]",
    glowClass: "bg-blush/25",
  },
  royal: {
    label: "Royal Blue",
    surfaceClass:
      "bg-linear-to-br from-[#13294B] via-[#1E3C65] to-[#2B5797] text-white ring-1 ring-blush/20",
    badgeClass: "bg-white/18 text-blush ring-1 ring-white/20",
    ctaClass:
      "bg-crimson text-white hover:bg-crimson-hover focus-visible:ring-blush focus-visible:ring-offset-royal",
    glowClass: "bg-blush/20",
  },
  ink: {
    label: "Obsidian Ink",
    surfaceClass:
      "bg-linear-to-br from-[#010313] via-[#0D1326] to-[#1A2035] text-white ring-1 ring-white/15",
    badgeClass: "bg-blush text-ink",
    ctaClass:
      "bg-crimson text-white hover:bg-crimson-hover focus-visible:ring-blush focus-visible:ring-offset-ink",
    glowClass: "bg-royal/35",
  },
};
