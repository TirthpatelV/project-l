import { isAfter, isValid, parseISO } from "date-fns";
import type {
  AssignSeatInput,
  DashboardStats,
  PublicAvailability,
  Seat,
  SeatAssignment,
} from "./types";

export class BusinessRuleError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "BusinessRuleError";
    this.statusCode = statusCode;
  }
}

/**
 * Computes dashboard statistics from seats.
 * Business rules:
 * - Reserved seats are NOT counted as vacant.
 * - Occupied and reserved seats are counted and displayed separately.
 * - Occupancy percentage uses ONLY occupied seats over total seats.
 */
export function computeDashboardStats(seats: Pick<Seat, "status">[]): DashboardStats {
  const totalSeats = seats.length;
  const vacantSeats = seats.filter((s) => s.status === "vacant").length;
  const occupiedSeats = seats.filter((s) => s.status === "occupied").length;
  const reservedSeats = seats.filter((s) => s.status === "reserved").length;

  const occupancyPercentage =
    totalSeats > 0 ? Math.round((occupiedSeats / totalSeats) * 1000) / 10 : 0;

  return {
    totalSeats,
    vacantSeats,
    occupiedSeats,
    reservedSeats,
    occupancyPercentage,
  };
}

/**
 * Computes public seat availability counts.
 * Reserved seats are excluded from availableSeats.
 */
export function computePublicAvailability(
  seats: Pick<Seat, "status">[]
): PublicAvailability {
  const stats = computeDashboardStats(seats);
  return {
    totalSeats: stats.totalSeats,
    availableSeats: stats.vacantSeats,
    occupiedSeats: stats.occupiedSeats,
    reservedSeats: stats.reservedSeats,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Validates seat assignment / reservation rules before persistence.
 */
export function validateSeatAssignmentInput(
  input: AssignSeatInput,
  targetSeat: Seat | undefined,
  activeAssignments: Pick<SeatAssignment, "seatId" | "memberId" | "isActive">[]
): void {
  if (!targetSeat) {
    throw new BusinessRuleError("Selected seat does not exist.", 404);
  }

  if (targetSeat.status !== "vacant") {
    throw new BusinessRuleError(
      `Seat ${targetSeat.seatNumber} is currently ${targetSeat.status} and cannot be assigned.`,
      409
    );
  }

  const existingSeatAssignment = activeAssignments.find(
    (a) => a.isActive && a.seatId === targetSeat.id
  );
  if (existingSeatAssignment) {
    throw new BusinessRuleError(
      `Seat ${targetSeat.seatNumber} already has an active member assignment.`,
      409
    );
  }

  if (input.memberId) {
    const existingMemberAssignment = activeAssignments.find(
      (a) => a.isActive && a.memberId === input.memberId
    );
    if (existingMemberAssignment) {
      throw new BusinessRuleError(
        "This member already has an active seat assignment or reservation. Release or transfer their current seat first.",
        409
      );
    }
  }

  if (!input.memberName.trim()) {
    throw new BusinessRuleError("Member name is required.");
  }

  if (!input.mobile.trim() || input.mobile.replace(/\D/g, "").length < 8) {
    throw new BusinessRuleError("A valid mobile number is required.");
  }

  if (input.monthlyFee <= 0 || Number.isNaN(input.monthlyFee)) {
    throw new BusinessRuleError("Monthly fee must be greater than zero.");
  }

  const start = parseISO(input.startDate);
  const expiry = parseISO(input.expiryDate);

  if (!isValid(start) || !isValid(expiry)) {
    throw new BusinessRuleError("Start date and expiry date must be valid dates.");
  }

  if (!isAfter(expiry, start)) {
    throw new BusinessRuleError("Membership expiry date must be after the start date.");
  }

  if (input.assignmentType === "reserved") {
    const resDate = input.reservationDate ? parseISO(input.reservationDate) : start;
    const expectedStart = input.expectedStartDate
      ? parseISO(input.expectedStartDate)
      : start;
    if (!isValid(resDate) || !isValid(expectedStart)) {
      throw new BusinessRuleError("Reservation dates must be valid.");
    }
  }
}

export function validateSeatTransfer(
  fromSeat: Seat | undefined,
  toSeat: Seat | undefined
): void {
  if (!fromSeat) {
    throw new BusinessRuleError("Source seat not found.", 404);
  }
  if (!toSeat) {
    throw new BusinessRuleError("Destination seat not found.", 404);
  }
  if (fromSeat.id === toSeat.id) {
    throw new BusinessRuleError("Cannot transfer a member to the same seat.");
  }
  if (fromSeat.status !== "occupied") {
    throw new BusinessRuleError(
      `Seat ${fromSeat.seatNumber} is ${fromSeat.status}. Only occupied seats can be transferred.`,
      409
    );
  }
  if (toSeat.status !== "vacant") {
    throw new BusinessRuleError(
      `Target seat ${toSeat.seatNumber} is ${toSeat.status}. Please select a vacant seat.`,
      409
    );
  }
}

export function validateSeatRemoval(seat: Seat | undefined): void {
  if (!seat) {
    throw new BusinessRuleError("Seat not found.", 404);
  }
  if (seat.status !== "vacant") {
    throw new BusinessRuleError(
      `Cannot remove seat ${seat.seatNumber} while it is ${seat.status}. Release or cancel it first.`,
      409
    );
  }
}

export function generateSeatNumbers(startInput: string, rawCount = 1): string[] {
  const normalized = startInput.trim().toUpperCase();
  if (!normalized) return [];

  const count = Math.min(50, Math.max(1, Math.floor(rawCount || 1)));
  if (count === 1) return [normalized];

  const match = normalized.match(/^(.*?)(\d+)$/);
  if (match) {
    const prefix = match[1];
    const startNum = parseInt(match[2], 10);
    return Array.from({ length: count }, (_, idx) => `${prefix}${startNum + idx}`);
  }

  return Array.from({ length: count }, (_, idx) => `${normalized}${idx + 1}`);
}
