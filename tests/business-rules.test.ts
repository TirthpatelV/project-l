import assert from "node:assert/strict";
import test from "node:test";
import {
  BusinessRuleError,
  computeDashboardStats,
  computePublicAvailability,
  validateSeatAssignmentInput,
  validateSeatRemoval,
  validateSeatTransfer,
} from "../src/lib/business-rules.ts";
import type { Seat } from "../src/lib/types.ts";

function makeSeat(id: string, seatNumber: string, status: Seat["status"]): Seat {
  const now = "2026-12-14T00:00:00.000Z";
  return {
    id,
    seatNumber,
    rowLabel: seatNumber[0],
    zone: "Quiet Zone",
    sortOrder: 1,
    status,
    hasPowerOutlet: true,
    createdAt: now,
    updatedAt: now,
  };
}

test("computeDashboardStats calculates occupancy strictly from occupied seats and separates reserved", () => {
  const seats = [
    makeSeat("1", "A1", "occupied"),
    makeSeat("2", "A2", "occupied"),
    makeSeat("3", "A3", "reserved"),
    makeSeat("4", "A4", "vacant"),
  ];
  const stats = computeDashboardStats(seats);
  assert.equal(stats.totalSeats, 4);
  assert.equal(stats.vacantSeats, 1);
  assert.equal(stats.occupiedSeats, 2);
  assert.equal(stats.reservedSeats, 1);
  assert.equal(stats.occupancyPercentage, 50); // 2/4 = 50%, reserved NOT counted
});

test("computePublicAvailability never counts reserved seats as available", () => {
  const seats = [
    makeSeat("1", "A1", "vacant"),
    makeSeat("2", "A2", "reserved"),
    makeSeat("3", "A3", "occupied"),
  ];
  const availability = computePublicAvailability(seats);
  assert.equal(availability.totalSeats, 3);
  assert.equal(availability.availableSeats, 1);
  assert.equal(availability.occupiedSeats, 1);
  assert.equal(availability.reservedSeats, 1);
});

test("validateSeatAssignmentInput prevents double-assigning a seat or member", () => {
  const occupiedSeat = makeSeat("seat-1", "A1", "occupied");
  const vacantSeat = makeSeat("seat-2", "A2", "vacant");

  assert.throws(
    () =>
      validateSeatAssignmentInput(
        {
          seatId: occupiedSeat.id,
          assignmentType: "occupied",
          memberName: "Test Reader",
          mobile: "+91 9876543210",
          startDate: "2026-12-14",
          expiryDate: "2027-01-14",
          monthlyFee: 1500,
          paymentStatus: "paid",
        },
        occupiedSeat,
        []
      ),
    BusinessRuleError
  );

  assert.throws(
    () =>
      validateSeatAssignmentInput(
        {
          seatId: vacantSeat.id,
          assignmentType: "reserved",
          memberId: "mem-1",
          memberName: "Test Reader",
          mobile: "+91 9876543210",
          startDate: "2026-12-14",
          expiryDate: "2027-01-14",
          monthlyFee: 1500,
          paymentStatus: "paid",
        },
        vacantSeat,
        [{ seatId: "seat-99", memberId: "mem-1", isActive: true }]
      ),
    BusinessRuleError
  );
});

test("validateSeatTransfer allows occupied -> vacant and blocks non-vacant targets", () => {
  const occupied = makeSeat("1", "A1", "occupied");
  const vacant = makeSeat("2", "A2", "vacant");
  const reserved = makeSeat("3", "A3", "reserved");

  assert.doesNotThrow(() => validateSeatTransfer(occupied, vacant));
  assert.throws(() => validateSeatTransfer(occupied, reserved), BusinessRuleError);
  assert.throws(() => validateSeatTransfer(vacant, occupied), BusinessRuleError);
});

test("validateSeatRemoval blocks deleting occupied or reserved seats", () => {
  assert.doesNotThrow(() => validateSeatRemoval(makeSeat("1", "A1", "vacant")));
  assert.throws(
    () => validateSeatRemoval(makeSeat("2", "A2", "occupied")),
    BusinessRuleError
  );
  assert.throws(
    () => validateSeatRemoval(makeSeat("3", "A3", "reserved")),
    BusinessRuleError
  );
});
