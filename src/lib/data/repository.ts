import { isSupabaseConfigured } from "../supabase/config";
import type {
  AddSeatInput,
  AssignSeatInput,
  CreateMemberInput,
  DashboardStats,
  Member,
  MembershipPlan,
  MemberWithSeat,
  Payment,
  PaymentStatus,
  PublicAvailability,
  RecordPaymentInput,
  Seat,
  SeatHistoryEntry,
  SeatWithDetails,
  SiteContent,
  UpdatePlanInput,
} from "../types";
import { LocalLibraryRepository } from "./local-repository";
import { SupabaseLibraryRepository } from "./supabase-repository";

export interface LibraryRepository {
  getPublicAvailability(): Promise<PublicAvailability>;
  getDashboardStats(): Promise<DashboardStats>;
  getSeatsWithDetails(): Promise<SeatWithDetails[]>;
  assignSeat(input: AssignSeatInput, adminEmail: string): Promise<SeatWithDetails>;
  convertReservedToOccupied(seatId: string, adminEmail: string): Promise<SeatWithDetails>;
  releaseOccupiedSeat(seatId: string, adminEmail: string): Promise<SeatWithDetails>;
  cancelReservation(seatId: string, adminEmail: string): Promise<SeatWithDetails>;
  transferSeat(
    fromSeatId: string,
    toSeatId: string,
    adminEmail: string
  ): Promise<{ fromSeat: SeatWithDetails; toSeat: SeatWithDetails }>;
  updateSeatMonthlyFee(
    seatId: string,
    monthlyFee: number,
    adminEmail: string
  ): Promise<SeatWithDetails>;
  addSeat(input: AddSeatInput, adminEmail: string): Promise<Seat>;
  addSeats(input: AddSeatInput, adminEmail: string): Promise<Seat[]>;
  removeSeat(seatId: string, adminEmail: string): Promise<void>;
  removeSeats(seatIds: string[], adminEmail: string): Promise<number>;
  updateRowZone(rowLabel: string, zone: string, adminEmail: string): Promise<number>;
  getMembers(): Promise<MemberWithSeat[]>;
  createMember(input: CreateMemberInput): Promise<Member>;
  updateMemberFee(
    memberId: string,
    monthlyFee: number,
    planName?: string
  ): Promise<Member>;
  getPayments(): Promise<Payment[]>;
  recordPayment(input: RecordPaymentInput): Promise<Payment>;
  updatePaymentStatus(paymentId: string, status: PaymentStatus): Promise<Payment>;
  deletePayment(paymentId: string): Promise<void>;
  getSeatHistory(limit?: number): Promise<SeatHistoryEntry[]>;
  deleteHistoryEntry(historyId: string): Promise<void>;
  clearHistory(): Promise<void>;
  getPlans(): Promise<MembershipPlan[]>;
  updatePlans(plans: UpdatePlanInput[]): Promise<MembershipPlan[]>;
  getSiteContent(): Promise<SiteContent>;
  updateSiteContent(content: SiteContent): Promise<SiteContent>;
}

export function getLibraryRepository(): LibraryRepository {
  if (isSupabaseConfigured()) {
    return new SupabaseLibraryRepository();
  }
  return new LocalLibraryRepository();
}
