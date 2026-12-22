import type { RowColorKey, SiteContent } from "./types";

export const ROW_COLOR_THEMES: Record<
  RowColorKey,
  {
    label: string;
    swatch: string;
    container: string;
    headerBorder: string;
    badge: string;
    zone: string;
    pill: string;
  }
> = {
  green: {
    label: "Green",
    swatch: "bg-emerald-600",
    container: "border-emerald-300/80 bg-emerald-50/30",
    headerBorder: "border-emerald-200/70",
    badge: "bg-emerald-600 text-white",
    zone: "text-emerald-950",
    pill: "bg-emerald-100/90 text-emerald-800",
  },
  red: {
    label: "Red",
    swatch: "bg-rose-600",
    container: "border-rose-300/80 bg-rose-50/30",
    headerBorder: "border-rose-200/70",
    badge: "bg-rose-600 text-white",
    zone: "text-rose-950",
    pill: "bg-rose-100/90 text-rose-800",
  },
  teal: {
    label: "Teal",
    swatch: "bg-teal-700",
    container: "border-teal-200/80 bg-teal-50/25",
    headerBorder: "border-teal-200/60",
    badge: "bg-teal-700 text-white",
    zone: "text-teal-950",
    pill: "bg-teal-100/80 text-teal-800",
  },
  indigo: {
    label: "Indigo",
    swatch: "bg-indigo-600",
    container: "border-indigo-200/80 bg-indigo-50/25",
    headerBorder: "border-indigo-200/60",
    badge: "bg-indigo-600 text-white",
    zone: "text-indigo-950",
    pill: "bg-indigo-100/80 text-indigo-800",
  },
  violet: {
    label: "Violet",
    swatch: "bg-violet-600",
    container: "border-violet-200/80 bg-violet-50/25",
    headerBorder: "border-violet-200/60",
    badge: "bg-violet-600 text-white",
    zone: "text-violet-950",
    pill: "bg-violet-100/80 text-violet-800",
  },
  amber: {
    label: "Gold / Amber",
    swatch: "bg-amber-500",
    container: "border-amber-300/80 bg-amber-50/35",
    headerBorder: "border-amber-200/70",
    badge: "bg-amber-500 text-white",
    zone: "text-amber-950",
    pill: "bg-amber-100/90 text-amber-900",
  },
  sky: {
    label: "Sky Blue",
    swatch: "bg-sky-600",
    container: "border-sky-200/80 bg-sky-50/25",
    headerBorder: "border-sky-200/60",
    badge: "bg-sky-600 text-white",
    zone: "text-sky-950",
    pill: "bg-sky-100/80 text-sky-800",
  },
  orange: {
    label: "Orange",
    swatch: "bg-orange-600",
    container: "border-orange-200/80 bg-orange-50/25",
    headerBorder: "border-orange-200/60",
    badge: "bg-orange-600 text-white",
    zone: "text-orange-950",
    pill: "bg-orange-100/80 text-orange-800",
  },
  fuchsia: {
    label: "Fuchsia",
    swatch: "bg-fuchsia-600",
    container: "border-fuchsia-200/80 bg-fuchsia-50/25",
    headerBorder: "border-fuchsia-200/60",
    badge: "bg-fuchsia-600 text-white",
    zone: "text-fuchsia-950",
    pill: "bg-fuchsia-100/80 text-fuchsia-800",
  },
  slate: {
    label: "Slate",
    swatch: "bg-slate-700",
    container: "border-slate-200 bg-slate-50/60",
    headerBorder: "border-slate-200/80",
    badge: "bg-slate-700 text-white",
    zone: "text-slate-900",
    pill: "bg-slate-200/80 text-slate-800",
  },
};

export const ROW_COLOR_KEYS = Object.keys(ROW_COLOR_THEMES) as RowColorKey[];

export interface MembershipPlan {
  id: string;
  name: string;
  badge?: string;
  price: number;
  period: string;
  hours: string;
  description: string;
  features: string[];
  highlighted?: boolean;
}

export const LIBRARY_INFO = {
  name: process.env.NEXT_PUBLIC_LIBRARY_NAME || "Madhuram Library",
  shortName: "Madhuram",
  tagline: "Calm, Sunlit & Distraction-Free Study Spaces",
  description:
    "Designed for focused exam preparation, deep reading, and remote study. Enjoy ergonomic desks, quiet climate-controlled halls, high-speed fiber Wi-Fi, and dedicated monthly seat reservations.",
  address: "2nd Floor, Dabhoi - Waghodia Ring Rd, opp. Nayara Petrol Pump, Uma Nagar, Soma Talav, Vadodara, Gujarat 390025",
  phoneDisplay: "+91 98765 43210",
  phoneHref: `tel:${process.env.NEXT_PUBLIC_LIBRARY_PHONE || "+919876543210"}`,
  whatsappNumber: process.env.NEXT_PUBLIC_LIBRARY_WHATSAPP || "919876543210",
  email: process.env.NEXT_PUBLIC_LIBRARY_EMAIL || "hello@luminarylibrary.in",
  hours: [
    { days: "Monday – Saturday", time: "6:00 AM – 11:00 PM" },
    { days: "Sunday & Holidays", time: "7:00 AM – 10:00 PM" },
  ],
  mapEmbedUrl:
    "https://www.google.com/maps?q=2nd+Floor,+Dabhoi+-+Waghodia+Ring+Rd,+opp.+Nayara+Petrol+Pump,+Uma+Nagar,+Soma+Talav,+Vadodara,+Gujarat+390025&output=embed",
  mapDirectUrl:
    "https://www.google.com/maps/search/?api=1&query=2nd+Floor%2C+Dabhoi+-+Waghodia+Ring+Rd%2C+opp.+Nayara+Petrol+Pump%2C+Uma+Nagar%2C+Soma+Talav%2C+Vadodara%2C+Gujarat+390025",
  socials: [
    { label: "Instagram", href: "https://instagram.com", handle: "@luminarylibrary" },
    { label: "Facebook", href: "https://facebook.com", handle: "LuminaryReadingHall" },
    { label: "YouTube", href: "https://youtube.com", handle: "LuminaryStudy" },
    { label: "LinkedIn", href: "https://linkedin.com", handle: "LuminaryLibrary" },
  ],
};

export function formatWhatsAppNumber(rawPhone: string): string {
  let digits = rawPhone.replace(/[^\d]/g, "");
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  if (digits.length === 10) {
    digits = `91${digits}`;
  }
  return digits;
}

export function getWhatsAppEnquiryUrl(
  customMessage?: string,
  whatsappNumber?: string,
  libraryName?: string
): string {
  const name = libraryName || LIBRARY_INFO.name;
  const num = formatWhatsAppNumber(whatsappNumber || LIBRARY_INFO.whatsappNumber);
  const message =
    customMessage ||
    `Hello ${name}, I would like to enquire about seat availability and monthly membership plans.`;
  return `https://wa.me/${num}?text=${encodeURIComponent(message)}`;
}

export function buildGoogleMapsUrls(addressOrQuery: string): {
  mapEmbedUrl: string;
  mapDirectUrl: string;
} {
  const encoded = encodeURIComponent(addressOrQuery.trim());
  return {
    mapEmbedUrl: `https://www.google.com/maps?q=${encoded}&output=embed`,
    mapDirectUrl: `https://www.google.com/maps/search/?api=1&query=${encoded}`,
  };
}

export const MEMBERSHIP_PLANS: MembershipPlan[] = [
  {
    id: "half-day",
    name: "Morning / Evening Shift",
    price: 900,
    period: "month",
    hours: "6 Hours Daily (6 AM–12 PM or 4 PM–10 PM)",
    description:
      "Ideal for college students and working professionals who study in structured 6-hour blocks.",
    features: [
      "Dedicated reading zone seating",
      "Dual-band high-speed Wi-Fi",
      "Individual power socket & reading lamp",
      "RO chilled & normal drinking water",
    ],
  },
  {
    id: "full-day",
    name: "Full-Day Standard Desk",
    badge: "Most Popular",
    price: 1500,
    period: "month",
    hours: "Full Access (6:00 AM – 11:00 PM)",
    description:
      "Our flagship plan for competitive exam aspirants and full-time learners seeking uninterrupted focus.",
    features: [
      "Fixed reserved seat for the entire month",
      "Ergonomic cushioned chair & wide oak desk",
      "Air-conditioned silent hall with acoustic baffling",
      "24/7 CCTV security & biometric entry",
      "Daily newspapers & current affairs magazines",
    ],
    highlighted: true,
  },
  {
    id: "premium-cabin",
    name: "Premium Focus Cabin",
    badge: "Private Partition",
    price: 2200,
    period: "month",
    hours: "Full Access + Personal Locker",
    description:
      "Extra-wide private study cabin with high acoustic partitions and personal lockable storage.",
    features: [
      "Private partitioned study cabin (Zone D)",
      "Personal lockable book & laptop locker",
      "Priority power + USB-C fast charging port",
      "Complimentary tea/coffee dispenser access",
      "Flexible seat hold & priority renewal",
    ],
  },
];

export const FACILITIES = [
  {
    key: "wifi",
    title: "High-Speed Fiber Wi-Fi",
    description: "Dual-ISP 300 Mbps symmetrical fiber network for seamless online lectures and downloads.",
  },
  {
    key: "ac",
    title: "Central Air Conditioning",
    description: "Maintained at a comfortable 23°C year-round with fresh air circulation.",
  },
  {
    key: "seating",
    title: "Ergonomic Chairs & Wide Desks",
    description: "Posture-friendly cushioned seating and spacious oak desks built for 10+ hour study sessions.",
  },
  {
    key: "peaceful",
    title: "Pin-Drop Silent Zone",
    description: "Strict zero-distraction etiquette, acoustic wall panels, and separate discussion lobby.",
  },
  {
    key: "charging",
    title: "Individual Charging Points",
    description: "Dedicated power socket and warm eye-care LED desk lamp at every single seat.",
  },
  {
    key: "lockers",
    title: "Personal Storage Lockers",
    description: "Keep heavy textbooks and study material safely at your desk or personal locker.",
  },
  {
    key: "water",
    title: "Purified Water & Refreshments",
    description: "UV+RO drinking water station and a quiet break lounge for quick meals and coffee.",
  },
  {
    key: "security",
    title: "Biometric & CCTV Security",
    description: "Smart attendance check-in and 24x7 HD CCTV coverage for complete peace of mind.",
  },
] as const;

export const DEFAULT_SITE_CONTENT: SiteContent = {
  brand: {
    name: LIBRARY_INFO.name,
    shortName: LIBRARY_INFO.shortName,
    subtitle: "Smart Reading Hall",
    logoUrl: "",
  },
  hero: {
    tagline: LIBRARY_INFO.tagline,
    titlePrefix: "Your Quiet Sanctuary for",
    titleHighlight: "Deep Focus",
    titleSuffix: "& Exam Success",
    description: LIBRARY_INFO.description,
    imageUrl: "/images/hero-library.jpg",
    images: ["/images/hero-library.jpg"],
    imageCaption: "4 Dedicated Study Zones • Acoustic Quiet Hall",
    imageLocationLabel: "Soma Talav, Vadodara",
    highlights: [
      "Open 6:00 AM – 11:00 PM",
      "300 Mbps Fiber Wi-Fi",
      "Individual Power & Desk Lamp",
    ],
  },
  about: {
    eyebrow: "About Our Reading Library",
    title: "Built for Uninterrupted Concentration & Daily Discipline",
    description: `Studying at home often comes with household noise, unstable internet, and ergonomic fatigue. At ${LIBRARY_INFO.name}, every detail—from warm eye-care desk lamps and silent acoustic panels to fixed monthly seating—is crafted to help UPSC, CA, NEET, JEE, GATE, and remote learners achieve peak focus every day.`,
    stats: [
      { value: "17 hrs", label: "Daily Open Hours" },
      { value: "100%", label: "Power Backup & Wi-Fi" },
      { value: "4 Zones", label: "Window, Hall & Cabins" },
    ],
    hoursTitle: "Library Opening & Closing Hours",
    hours: LIBRARY_INFO.hours.map((h) => ({ ...h })),
    hoursNote:
      "Reception & seat allocation desk operates 8:00 AM – 8:00 PM daily. Biometric entry remains active throughout all library hours.",
  },
  facilities: {
    eyebrow: "Amenities & Infrastructure",
    title: "Everything You Need for Marathon Study Sessions",
    subtitle:
      "Thoughtfully equipped desks, climate control, and quiet zones tailored for long hours without discomfort.",
    items: FACILITIES.map((f) => ({
      id: f.key,
      icon: f.key,
      title: f.title,
      description: f.description,
    })),
  },
  plansSection: {
    eyebrow: "Monthly Membership Pricing",
    title: "Transparent Monthly Plans, Zero Hidden Fees",
    subtitle:
      "Choose a flexible shift or reserve your own dedicated study seat for the entire month.",
  },
  contact: {
    eyebrow: "Visit or Reach Out",
    title: `Contact ${LIBRARY_INFO.name}`,
    subtitle:
      "Drop by for a free guided tour of our reading hall, or message us on WhatsApp to reserve your preferred desk.",
    address: LIBRARY_INFO.address,
    phoneDisplay: LIBRARY_INFO.phoneDisplay,
    phoneHref: LIBRARY_INFO.phoneHref,
    whatsappNumber: LIBRARY_INFO.whatsappNumber,
    email: LIBRARY_INFO.email,
    mapEmbedUrl: LIBRARY_INFO.mapEmbedUrl,
    mapDirectUrl: LIBRARY_INFO.mapDirectUrl,
    mapCaption: "Dabhoi - Waghodia Ring Rd, Soma Talav, Vadodara",
    footerTagline:
      "Calm, sunlit reading hall & smart seat management for focused study.",
    socials: LIBRARY_INFO.socials.map((s) => ({ ...s })),
  },
};

export function mergeSiteContent(partial?: Partial<SiteContent> | null): SiteContent {
  if (!partial) return structuredClone(DEFAULT_SITE_CONTENT);
  return {
    brand: { ...DEFAULT_SITE_CONTENT.brand, ...partial.brand },
    hero: {
      ...DEFAULT_SITE_CONTENT.hero,
      ...partial.hero,
      images:
        partial.hero?.images && partial.hero.images.length > 0
          ? partial.hero.images.filter(Boolean)
          : [partial.hero?.imageUrl || DEFAULT_SITE_CONTENT.hero.imageUrl],
      highlights:
        partial.hero?.highlights && partial.hero.highlights.length > 0
          ? partial.hero.highlights
          : [...DEFAULT_SITE_CONTENT.hero.highlights],
    },
    about: {
      ...DEFAULT_SITE_CONTENT.about,
      ...partial.about,
      stats:
        partial.about?.stats && partial.about.stats.length > 0
          ? partial.about.stats
          : DEFAULT_SITE_CONTENT.about.stats.map((s) => ({ ...s })),
      hours:
        partial.about?.hours && partial.about.hours.length > 0
          ? partial.about.hours
          : DEFAULT_SITE_CONTENT.about.hours.map((h) => ({ ...h })),
    },
    facilities: {
      ...DEFAULT_SITE_CONTENT.facilities,
      ...partial.facilities,
      items:
        partial.facilities?.items && partial.facilities.items.length > 0
          ? partial.facilities.items
          : DEFAULT_SITE_CONTENT.facilities.items.map((item) => ({ ...item })),
    },
    plansSection: {
      ...DEFAULT_SITE_CONTENT.plansSection,
      ...partial.plansSection,
    },
    contact: {
      ...DEFAULT_SITE_CONTENT.contact,
      ...partial.contact,
      socials:
        partial.contact?.socials && partial.contact.socials.length > 0
          ? partial.contact.socials
          : DEFAULT_SITE_CONTENT.contact.socials.map((s) => ({ ...s })),
    },
    rowColors: partial.rowColors ? { ...partial.rowColors } : {},
  };
}
