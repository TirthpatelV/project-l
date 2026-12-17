import { addDays, format, subDays } from "date-fns";
import { MEMBERSHIP_PLANS } from "../library-config";
import type {
  Member,
  MembershipPlan,
  Payment,
  Seat,
  SeatAssignment,
  SeatHistoryEntry,
  SiteContent,
} from "../types";

export interface LocalDatabaseState {
  seats: Seat[];
  members: Member[];
  assignments: SeatAssignment[];
  payments: Payment[];
  history: SeatHistoryEntry[];
  plans?: MembershipPlan[];
  siteContent?: SiteContent;
}

export function createSeedDatabase(): LocalDatabaseState {
  const now = new Date();
  const isoNow = now.toISOString();
  const fmt = (d: Date) => format(d, "yyyy-MM-dd");
  const currentMonth = format(now, "yyyy-MM");

  const rowDefs = [
    { row: "A", zone: "Window Quiet Row" },
    { row: "B", zone: "Central Study Hall" },
    { row: "C", zone: "Power & Lamp Desk" },
    { row: "D", zone: "Focus Cabin Zone" },
  ];

  // Pre-assigned seat map for vibrant, realistic initial state:
  // 16 occupied, 4 reserved, 12 vacant (total 32 seats)
  const occupiedNumbers = new Set([
    "A1", "A2", "A4", "A5", "A7",
    "B1", "B2", "B3", "B6", "B8",
    "C2", "C3", "C5", "C7",
    "D1", "D3",
  ]);
  const reservedNumbers = new Set(["A6", "B5", "C4", "D4"]);

  const seats: Seat[] = [];
  let sortOrder = 1;
  for (const { row, zone } of rowDefs) {
    for (let num = 1; num <= 8; num++) {
      const seatNumber = `${row}${num}`;
      const status = occupiedNumbers.has(seatNumber)
        ? "occupied"
        : reservedNumbers.has(seatNumber)
          ? "reserved"
          : "vacant";
      seats.push({
        id: `seat-${seatNumber.toLowerCase()}`,
        seatNumber,
        rowLabel: row,
        zone,
        sortOrder: sortOrder++,
        status,
        hasPowerOutlet: true,
        notes: row === "D" ? "Private acoustic partition + locker" : null,
        createdAt: isoNow,
        updatedAt: isoNow,
      });
    }
  }

  const samplePeople = [
    { name: "Aarav Mehta", mobile: "+91 98250 11234", plan: "Full-Day Standard Desk", fee: 1500, seat: "A1", type: "occupied" as const, payment: "paid" as const, offsetDays: -18 },
    { name: "Priya Sharma", mobile: "+91 98980 22345", plan: "Full-Day Standard Desk", fee: 1500, seat: "A2", type: "occupied" as const, payment: "paid" as const, offsetDays: -12 },
    { name: "Rohan Desai", mobile: "+91 97240 33456", plan: "Morning / Evening Shift", fee: 900, seat: "A4", type: "occupied" as const, payment: "pending" as const, offsetDays: -25 },
    { name: "Ananya Iyer", mobile: "+91 99090 44567", plan: "Full-Day Standard Desk", fee: 1500, seat: "A5", type: "occupied" as const, payment: "paid" as const, offsetDays: -5 },
    { name: "Kabir Joshi", mobile: "+91 98790 55678", plan: "Full-Day Standard Desk", fee: 1500, seat: "A7", type: "occupied" as const, payment: "overdue" as const, offsetDays: -29 },
    { name: "Sneha Patel", mobile: "+91 98245 66789", plan: "Full-Day Standard Desk", fee: 1500, seat: "B1", type: "occupied" as const, payment: "paid" as const, offsetDays: -10 },
    { name: "Vikram Nair", mobile: "+91 99250 77890", plan: "Full-Day Standard Desk", fee: 1500, seat: "B2", type: "occupied" as const, payment: "paid" as const, offsetDays: -8 },
    { name: "Meera Kulkarni", mobile: "+91 98981 88901", plan: "Morning / Evening Shift", fee: 900, seat: "B3", type: "occupied" as const, payment: "paid" as const, offsetDays: -15 },
    { name: "Devansh Shah", mobile: "+91 97120 99012", plan: "Full-Day Standard Desk", fee: 1500, seat: "B6", type: "occupied" as const, payment: "pending" as const, offsetDays: -22 },
    { name: "Ishita Verma", mobile: "+91 99740 10123", plan: "Full-Day Standard Desk", fee: 1500, seat: "B8", type: "occupied" as const, payment: "paid" as const, offsetDays: -3 },
    { name: "Arjun Rathod", mobile: "+91 98251 21234", plan: "Full-Day Standard Desk", fee: 1500, seat: "C2", type: "occupied" as const, payment: "paid" as const, offsetDays: -14 },
    { name: "Nidhi Bansal", mobile: "+91 98791 32345", plan: "Full-Day Standard Desk", fee: 1500, seat: "C3", type: "occupied" as const, payment: "paid" as const, offsetDays: -6 },
    { name: "Siddharth Rao", mobile: "+91 99091 43456", plan: "Morning / Evening Shift", fee: 900, seat: "C5", type: "occupied" as const, payment: "paid" as const, offsetDays: -20 },
    { name: "Tanvi Agarwal", mobile: "+91 97241 54567", plan: "Full-Day Standard Desk", fee: 1500, seat: "C7", type: "occupied" as const, payment: "pending" as const, offsetDays: -24 },
    { name: "Karan Malhotra", mobile: "+91 98241 65678", plan: "Premium Focus Cabin", fee: 2200, seat: "D1", type: "occupied" as const, payment: "paid" as const, offsetDays: -9 },
    { name: "Pooja Trivedi", mobile: "+91 99251 76789", plan: "Premium Focus Cabin", fee: 2200, seat: "D3", type: "occupied" as const, payment: "paid" as const, offsetDays: -4 },
    // Reserved seats (Yellow)
    { name: "Harshil Parekh", mobile: "+91 98982 87890", plan: "Full-Day Standard Desk", fee: 1500, seat: "A6", type: "reserved" as const, payment: "pending" as const, offsetDays: 2 },
    { name: "Ritika Saxena", mobile: "+91 99742 98901", plan: "Full-Day Standard Desk", fee: 1500, seat: "B5", type: "reserved" as const, payment: "paid" as const, offsetDays: 1 },
    { name: "Yashwant Jadeja", mobile: "+91 98252 19012", plan: "Full-Day Standard Desk", fee: 1500, seat: "C4", type: "reserved" as const, payment: "paid" as const, offsetDays: 3 },
    { name: "Divya Krishnan", mobile: "+91 99092 20123", plan: "Premium Focus Cabin", fee: 2200, seat: "D4", type: "reserved" as const, payment: "pending" as const, offsetDays: 2 },
  ];

  const members: Member[] = [];
  const assignments: SeatAssignment[] = [];
  const payments: Payment[] = [];
  const history: SeatHistoryEntry[] = [];

  samplePeople.forEach((person, idx) => {
    const memberId = `mem-${idx + 1}`;
    const seatId = `seat-${person.seat.toLowerCase()}`;
    const assignmentId = `asg-${idx + 1}`;

    const startDate =
      person.type === "occupied"
        ? subDays(now, Math.abs(person.offsetDays))
        : addDays(now, person.offsetDays);
    const expiryDate = addDays(startDate, 30);
    const resDate = person.type === "reserved" ? fmt(subDays(now, 1)) : null;
    const expectedStart = person.type === "reserved" ? fmt(startDate) : null;

    members.push({
      id: memberId,
      fullName: person.name,
      mobile: person.mobile,
      email: `${person.name.toLowerCase().replace(/\s+/g, ".")}@example.com`,
      planName: person.plan,
      monthlyFee: person.fee,
      status: "active",
      joinedAt: fmt(subDays(now, 30 + idx)),
      notes: null,
      createdAt: isoNow,
      updatedAt: isoNow,
    });

    assignments.push({
      id: assignmentId,
      seatId,
      memberId,
      assignmentType: person.type,
      isActive: true,
      startDate: fmt(startDate),
      expiryDate: fmt(expiryDate),
      reservationDate: resDate,
      expectedStartDate: expectedStart,
      monthlyFee: person.fee,
      paymentStatus: person.payment,
      createdAt: isoNow,
      updatedAt: isoNow,
      endedAt: null,
    });

    payments.push({
      id: `pay-${idx + 1}`,
      memberId,
      memberName: person.name,
      memberMobile: person.mobile,
      seatNumber: person.seat,
      assignmentId,
      amount: person.fee,
      paymentDate: fmt(person.type === "occupied" ? startDate : now),
      billingMonth: currentMonth,
      method: idx % 3 === 0 ? "cash" : idx % 2 === 0 ? "upi" : "card",
      status: person.payment,
      referenceNo: person.payment === "paid" ? `LUM-${202600 + idx}` : null,
      notes: person.type === "reserved" ? "Booking advance / plan fee" : "Monthly seat renewal",
      createdAt: isoNow,
    });

    history.push({
      id: `hist-${idx + 1}`,
      seatId,
      seatNumber: person.seat,
      memberId,
      memberName: person.name,
      action: person.type === "occupied" ? "assigned_occupied" : "reserved",
      previousStatus: "vacant",
      newStatus: person.type,
      details:
        person.type === "occupied"
          ? `Assigned seat ${person.seat} to ${person.name} (${person.plan})`
          : `Reserved seat ${person.seat} for ${person.name} (expected start ${expectedStart})`,
      performedBy: "admin@luminarylibrary.in",
      createdAt: subDays(now, Math.max(0, 10 - (idx % 10))).toISOString(),
    });
  });

  // Add 2 unassigned members so the "Select existing member" dropdown in vacant seat modal is useful right away
  members.push(
    {
      id: "mem-unassigned-1",
      fullName: "Nikhil Deshmukh",
      mobile: "+91 98255 31456",
      email: "nikhil.deshmukh@example.com",
      planName: "Full-Day Standard Desk",
      monthlyFee: 1500,
      status: "active",
      joinedAt: fmt(subDays(now, 2)),
      notes: "Requested quiet window row when available",
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: "mem-unassigned-2",
      fullName: "Rhea Chatterjee",
      mobile: "+91 98795 42567",
      email: "rhea.chatterjee@example.com",
      planName: "Premium Focus Cabin",
      monthlyFee: 2200,
      status: "active",
      joinedAt: fmt(subDays(now, 1)),
      notes: "Preparing for UPSC Mains",
      createdAt: isoNow,
      updatedAt: isoNow,
    }
  );

  history.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return {
    seats,
    members,
    assignments,
    payments,
    history,
    plans: MEMBERSHIP_PLANS.map((p) => ({ ...p, features: [...p.features] })),
  };
}
