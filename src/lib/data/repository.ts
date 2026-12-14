import { isSupabaseConfigured } from "../supabase/config";
import type {
  AddSeatInput,
  AssignSeatInput,
  CreateMemberInput,
  DashboardStats,
  Member,
  MemberWithSeat,
  Payment,
  PaymentStatus,
  PublicAvailability,
  RecordPaymentInput,
  Seat,
  SeatHistoryEntry,
  SeatWithDetails,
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
  addSeat(input: AddSeatInput, adminEmail: string): Promise<Seat>;
  removeSeat(seatId: string, adminEmail: string): Promise<void>;
  getMembers(): Promise<MemberWithSeat[]>;
  createMember(input: CreateMemberInput): Promise<Member>;
  getPayments(): Promise<Payment[]>;
  recordPayment(input: RecordPaymentInput): Promise<Payment>;
  updatePaymentStatus(paymentId: string, status: PaymentStatus): Promise<Payment>;
  getSeatHistory(limit?: number): Promise<SeatHistoryEntry[]>;
}

export function getLibraryRepository(): LibraryRepository {
  if (isSupabaseConfigured()) {
    return new SupabaseLibraryRepository();
  }
  return new LocalLibraryRepository();
}
