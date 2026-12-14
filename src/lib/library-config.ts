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
  name: process.env.NEXT_PUBLIC_LIBRARY_NAME || "Luminary Reading Library",
  shortName: "Luminary",
  tagline: "Calm, Sunlit & Distraction-Free Study Spaces",
  description:
    "Designed for focused exam preparation, deep reading, and remote study. Enjoy ergonomic desks, quiet climate-controlled halls, high-speed fiber Wi-Fi, and dedicated monthly seat reservations.",
  address: "2nd Floor, Vidya Arcade, University Road, Navrangpura, Ahmedabad 380009",
  phoneDisplay: "+91 98765 43210",
  phoneHref: `tel:${process.env.NEXT_PUBLIC_LIBRARY_PHONE || "+919876543210"}`,
  whatsappNumber: process.env.NEXT_PUBLIC_LIBRARY_WHATSAPP || "919876543210",
  email: process.env.NEXT_PUBLIC_LIBRARY_EMAIL || "hello@luminarylibrary.in",
  hours: [
    { days: "Monday – Saturday", time: "6:00 AM – 11:00 PM" },
    { days: "Sunday & Holidays", time: "7:00 AM – 10:00 PM" },
  ],
  mapEmbedUrl:
    "https://www.google.com/maps?q=University+Road,+Navrangpura,+Ahmedabad,+Gujarat&output=embed",
  mapDirectUrl:
    "https://www.google.com/maps/search/?api=1&query=University+Road+Navrangpura+Ahmedabad+Gujarat",
  socials: [
    { label: "Instagram", href: "https://instagram.com", handle: "@luminarylibrary" },
    { label: "Facebook", href: "https://facebook.com", handle: "LuminaryReadingHall" },
    { label: "YouTube", href: "https://youtube.com", handle: "LuminaryStudy" },
    { label: "LinkedIn", href: "https://linkedin.com", handle: "LuminaryLibrary" },
  ],
};

export function getWhatsAppEnquiryUrl(customMessage?: string): string {
  const message =
    customMessage ||
    `Hello ${LIBRARY_INFO.name}, I would like to enquire about seat availability and monthly membership plans.`;
  return `https://wa.me/${LIBRARY_INFO.whatsappNumber}?text=${encodeURIComponent(message)}`;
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
