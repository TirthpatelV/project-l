export type SeatStatus = "vacant" | "occupied" | "reserved";

export type PaymentStatus = "paid" | "pending" | "overdue";

export type PaymentMethod = "cash" | "upi" | "card" | "bank_transfer";

export type SeatHistoryAction =
  | "assigned_occupied"
  | "reserved"
  | "converted_to_occupied"
  | "released_to_vacant"
  | "reservation_cancelled"
  | "transferred_from"
  | "transferred_to"
  | "seat_added"
  | "seat_removed";

export interface Seat {
  id: string;
  seatNumber: string;
  rowLabel: string;
  zone: string;
  sortOrder: number;
  status: SeatStatus;
  hasPowerOutlet: boolean;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Member {
  id: string;
  fullName: string;
  mobile: string;
  email?: string | null;
  planName: string;
  monthlyFee: number;
  status: "active" | "inactive";
  joinedAt: string;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SeatAssignment {
  id: string;
  seatId: string;
  memberId: string;
  assignmentType: "occupied" | "reserved";
  isActive: boolean;
  startDate: string;
  expiryDate: string;
  reservationDate?: string | null;
  expectedStartDate?: string | null;
  monthlyFee: number;
  paymentStatus: PaymentStatus;
  createdAt: string;
  updatedAt: string;
  endedAt?: string | null;
}

export interface Payment {
  id: string;
  memberId: string;
  memberName?: string;
  memberMobile?: string;
  seatNumber?: string | null;
  assignmentId?: string | null;
  amount: number;
  paymentDate: string;
  billingMonth: string;
  method: PaymentMethod;
  status: PaymentStatus;
  referenceNo?: string | null;
  notes?: string | null;
  createdAt: string;
}

export interface SeatHistoryEntry {
  id: string;
  seatId?: string | null;
  seatNumber: string;
  memberId?: string | null;
  memberName?: string | null;
  action: SeatHistoryAction;
  previousStatus?: SeatStatus | null;
  newStatus?: SeatStatus | null;
  details: string;
  performedBy?: string | null;
  createdAt: string;
}

export interface SeatWithDetails extends Seat {
  assignment: SeatAssignment | null;
  member: Member | null;
}

export interface MemberWithSeat extends Member {
  activeSeat: Seat | null;
  activeAssignment: SeatAssignment | null;
}

export interface DashboardStats {
  totalSeats: number;
  vacantSeats: number;
  occupiedSeats: number;
  reservedSeats: number;
  occupancyPercentage: number;
}

export interface PublicAvailability {
  totalSeats: number;
  availableSeats: number;
  occupiedSeats: number;
  reservedSeats: number;
  updatedAt: string;
}

export interface AssignSeatInput {
  seatId: string;
  assignmentType: "occupied" | "reserved";
  memberId?: string;
  memberName: string;
  mobile: string;
  email?: string;
  planName?: string;
  startDate: string;
  expiryDate: string;
  reservationDate?: string;
  expectedStartDate?: string;
  monthlyFee: number;
  paymentStatus: PaymentStatus;
  paymentMethod?: PaymentMethod;
}

export type RowColorKey =
  | "green"
  | "red"
  | "teal"
  | "indigo"
  | "violet"
  | "amber"
  | "sky"
  | "orange"
  | "fuchsia"
  | "slate";

export interface AddSeatInput {
  seatNumber: string;
  rowLabel: string;
  zone: string;
  hasPowerOutlet?: boolean;
  notes?: string;
  count?: number;
  rowColor?: RowColorKey;
  status?: SeatStatus;
}

export interface CreateMemberInput {
  fullName: string;
  mobile: string;
  email?: string;
  planName: string;
  monthlyFee: number;
  joinedAt: string;
  notes?: string;
}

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

export interface UpdatePlanInput {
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

export type FacilityIconKey =
  | "wifi"
  | "ac"
  | "seating"
  | "peaceful"
  | "charging"
  | "lockers"
  | "water"
  | "security"
  | "book"
  | "clock";

export interface FacilityItem {
  id: string;
  icon: FacilityIconKey;
  title: string;
  description: string;
}

export interface LibraryHourSlot {
  days: string;
  time: string;
}

export interface AboutStatItem {
  value: string;
  label: string;
}

export interface SocialLinkItem {
  label: string;
  href: string;
  handle?: string;
}

export interface SiteContent {
  brand: {
    name: string;
    shortName: string;
    subtitle: string;
    logoUrl: string;
  };
  hero: {
    tagline: string;
    titlePrefix: string;
    titleHighlight: string;
    titleSuffix: string;
    description: string;
    imageUrl: string;
    images?: string[];
    imageCaption: string;
    imageLocationLabel: string;
    highlights: string[];
  };
  about: {
    eyebrow: string;
    title: string;
    description: string;
    stats: AboutStatItem[];
    hoursTitle: string;
    hours: LibraryHourSlot[];
    hoursNote: string;
  };
  facilities: {
    eyebrow: string;
    title: string;
    subtitle: string;
    items: FacilityItem[];
  };
  plansSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
  };
  contact: {
    eyebrow: string;
    title: string;
    subtitle: string;
    address: string;
    phoneDisplay: string;
    phoneHref: string;
    whatsappNumber: string;
    email: string;
    mapEmbedUrl: string;
    mapDirectUrl: string;
    mapCaption: string;
    footerTagline: string;
    socials: SocialLinkItem[];
  };
  rowColors?: Record<string, RowColorKey>;
}

export interface RecordPaymentInput {
  memberId: string;
  amount: number;
  paymentDate: string;
  billingMonth: string;
  method: PaymentMethod;
  status: PaymentStatus;
  referenceNo?: string;
  notes?: string;
}
