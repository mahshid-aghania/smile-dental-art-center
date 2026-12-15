import bookedSlotsFile from "@/data/booked-slots.json";

/**
 * Bookable hours for this calendar only.
 *
 * Displayed office hours are unchanged. They live in `CLINIC.hours`
 * (`lib/clinic/content.ts`) and in `openingHours` (`lib/implants/schema.ts`):
 * Monday–Friday 9:30 AM – 7:00 PM, Saturday 9:00 AM – 4:00 PM every other week,
 * Sunday closed.
 *
 * Each visit is 60 minutes and starts on the hour. The last start is 60 minutes
 * before closing, so weekday times run 10:00 AM – 6:00 PM (the office opens at
 * 9:30, before the first full hour) and open Saturdays run 9:00 AM – 3:00 PM.
 * Minutes from midnight. `close` is exclusive.
 * Index 0 is Sunday.
 */
export const clinicHoursByWeekday: readonly ({ readonly open: number; readonly close: number } | null)[] =
  [
    null, // Sunday
    { open: 9 * 60 + 30, close: 19 * 60 }, // Monday
    { open: 9 * 60 + 30, close: 19 * 60 }, // Tuesday
    { open: 9 * 60 + 30, close: 19 * 60 }, // Wednesday
    { open: 9 * 60 + 30, close: 19 * 60 }, // Thursday
    { open: 9 * 60 + 30, close: 19 * 60 }, // Friday
    { open: 9 * 60, close: 16 * 60 }, // Saturday, only on open Saturdays
  ];

/**
 * Saturday is "every other week" on the site, which does not name the weeks.
 * Saturdays an exact multiple of 14 days from this anchor are open.
 * Move the anchor by 7 days to switch the rotation.
 * 2026-12-19 is a Saturday.
 */
export const SATURDAY_ANCHOR = "2026-12-19";

/** Each visit is one hour. */
export const SLOT_MINUTES = 60;

/** Same-day starts closer than this are hidden. A start exactly this far out stays. */
export const SAME_DAY_LEAD_MINUTES = 120;

/** Rolling window, including today in America/Toronto. Four weeks. */
export const HORIZON_DAYS = 28;

export const BOOKING_TIME_ZONE = "America/Toronto" as const;

/** One line for the picker. Keep it in step with clinicHoursByWeekday. */
export const CALENDAR_HOURS_SUMMARY =
  "Mon – Fri 9:30 AM – 7:00 PM (visits 10:00 AM – 6:00 PM) · Sat 9:00 AM – 4:00 PM every other week (visits 9:00 AM – 3:00 PM) · Sun closed";

/**
 * Dates the clinic is closed, as YYYY-MM-DD in America/Toronto.
 * Add a date here to close that day.
 */
export const HOLIDAYS: readonly string[] = [];

export const WEEKDAYS_EN = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export const MONTHS_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export type BookedAppointment = {
  date: string;
  start: string;
  minutes: number;
};

export type ClosedReason = "sunday" | "saturday" | "holiday" | null;

export type AppointmentSlot = {
  date: string;
  start: string;
  startMinutes: number;
  startMs: number;
  endMs: number;
  available: boolean;
  timeEn: string;
};

export type AppointmentDay = {
  date: string;
  weekday: number;
  year: number;
  month: number;
  day: number;
  closed: boolean;
  closedReason: ClosedReason;
  slots: AppointmentSlot[];
  openCount: number;
  dateEn: string;
  shortEn: string;
};

export type CalendarCell = { kind: "empty" } | { kind: "day"; day: AppointmentDay };

export type CalendarWeek = {
  id: string;
  cells: CalendarCell[];
};

export type BookingCalendar = {
  timeZone: typeof BOOKING_TIME_ZONE;
  today: string;
  days: AppointmentDay[];
  weeks: CalendarWeek[];
  rangeLabel: string;
};

type ZonedParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekday: number;
};

type BuildOptions = {
  now?: Date;
  booked?: readonly BookedAppointment[];
  holidays?: readonly string[];
  saturdayAnchor?: string;
};

export function zonedParts(instant: Date, timeZone: string = BOOKING_TIME_ZONE): ZonedParts {
  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    weekday: "short",
    hourCycle: "h23",
  }).formatToParts(instant);

  const map: Record<string, string> = {};
  for (const part of formatted) {
    if (part.type !== "literal") map[part.type] = part.value;
  }

  let year = Number(map.year);
  let month = Number(map.month);
  let day = Number(map.day);
  let hour = Number(map.hour);
  const minute = Number(map.minute);
  const second = Number(map.second);

  // Some engines report midnight as 24:00 on the previous civil date.
  if (hour === 24) {
    hour = 0;
    const next = addCalendarDays(year, month, day, 1);
    year = next.year;
    month = next.month;
    day = next.day;
  }

  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    weekday: WEEKDAY_INDEX[map.weekday] ?? 0,
  };
}

/** Offset of `timeZone` at `instant`, in minutes. Toronto is -300 in winter and -240 in summer. */
function timeZoneOffsetMinutes(instant: Date, timeZone: string): number {
  const parts = zonedParts(instant, timeZone);
  const zonedAsUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  return Math.round((zonedAsUtc - instant.getTime()) / 60_000);
}

/** A Toronto wall-clock time as a UTC instant. */
export function zonedDateTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timeZone: string = BOOKING_TIME_ZONE,
): Date {
  const desiredUtc = Date.UTC(year, month - 1, day, hour, minute, 0);
  let utc = desiredUtc;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const offset = timeZoneOffsetMinutes(new Date(utc), timeZone);
    const adjusted = desiredUtc - offset * 60_000;
    if (adjusted === utc) return new Date(adjusted);
    utc = adjusted;
  }
  return new Date(utc);
}

export function addCalendarDays(
  year: number,
  month: number,
  day: number,
  amount: number,
): { year: number; month: number; day: number } {
  const shifted = new Date(Date.UTC(year, month - 1, day + amount));
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}

export function isoDate(parts: { year: number; month: number; day: number }): string {
  const month = String(parts.month).padStart(2, "0");
  const day = String(parts.day).padStart(2, "0");
  return `${parts.year}-${month}-${day}`;
}

export function formatTimeEn(hour: number, minute: number): string {
  const suffix = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${hour12}:${String(minute).padStart(2, "0")} ${suffix}`;
}

function isValidCivilDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const probe = new Date(Date.UTC(year, month - 1, day));
  return probe.getUTCFullYear() === year && probe.getUTCMonth() === month - 1 && probe.getUTCDate() === day;
}

function parseClock(value: string): { hour: number; minute: number } | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return { hour, minute };
}

function loadBooked(raw: unknown): BookedAppointment[] {
  if (!raw || typeof raw !== "object" || !("bookings" in raw)) return [];
  const bookings = (raw as { bookings?: unknown }).bookings;
  if (!Array.isArray(bookings)) return [];

  const loaded: BookedAppointment[] = [];
  for (const item of bookings) {
    if (!item || typeof item !== "object") continue;
    const row = item as { date?: unknown; start?: unknown; minutes?: unknown };
    if (typeof row.date !== "string" || typeof row.start !== "string") continue;
    const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(row.date);
    if (!dateMatch) continue;
    const year = Number(dateMatch[1]);
    const month = Number(dateMatch[2]);
    const day = Number(dateMatch[3]);
    if (!isValidCivilDate(year, month, day) || !parseClock(row.start)) continue;
    const minutes = typeof row.minutes === "number" ? row.minutes : SLOT_MINUTES;
    if (!Number.isFinite(minutes) || minutes <= 0) continue;
    loaded.push({ date: row.date, start: row.start, minutes });
  }
  return loaded;
}

export const bookedAppointments: readonly BookedAppointment[] = loadBooked(bookedSlotsFile);

type Interval = { start: number; end: number };

function bookedInterval(item: BookedAppointment): Interval | null {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(item.date);
  const clock = parseClock(item.start);
  if (!dateMatch || !clock) return null;
  const start = zonedDateTimeToUtc(
    Number(dateMatch[1]),
    Number(dateMatch[2]),
    Number(dateMatch[3]),
    clock.hour,
    clock.minute,
  ).getTime();
  return { start, end: start + item.minutes * 60_000 };
}

/** Half-open intervals. A visit that ends as the next one starts does not overlap. */
export function intervalsOverlap(a: Interval, b: Interval): boolean {
  return a.start < b.end && b.start < a.end;
}

function weekdayOf(year: number, month: number, day: number): number {
  return zonedParts(zonedDateTimeToUtc(year, month, day, 12, 0)).weekday;
}

/** True when `date` (YYYY-MM-DD) is an open Saturday in the every-other-week rotation. */
export function isOpenSaturday(date: string, anchor: string = SATURDAY_ANCHOR): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const anchorMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(anchor);
  if (!match || !anchorMatch) return false;
  const targetUtc = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const anchorUtc = Date.UTC(Number(anchorMatch[1]), Number(anchorMatch[2]) - 1, Number(anchorMatch[3]));
  const days = Math.round((targetUtc - anchorUtc) / 86_400_000);
  return days % 14 === 0;
}

function buildWeeks(days: AppointmentDay[]): CalendarWeek[] {
  const cells: CalendarCell[] = [];
  const leading = days[0]?.weekday ?? 0;
  for (let index = 0; index < leading; index += 1) cells.push({ kind: "empty" });
  for (const day of days) cells.push({ kind: "day", day });
  while (cells.length % 7 !== 0) cells.push({ kind: "empty" });

  const weeks: CalendarWeek[] = [];
  for (let index = 0; index < cells.length; index += 7) {
    const slice = cells.slice(index, index + 7);
    const firstDay = slice.find((cell) => cell.kind === "day");
    weeks.push({
      id: firstDay && firstDay.kind === "day" ? firstDay.day.date : `pad-${index}`,
      cells: slice,
    });
  }
  return weeks;
}

function rangeLabel(days: AppointmentDay[]): string {
  const first = days[0];
  const last = days[days.length - 1];
  if (!first || !last) return "";
  const start = `${MONTHS_EN[first.month - 1].slice(0, 3)} ${first.day}, ${first.year}`;
  const end = `${MONTHS_EN[last.month - 1].slice(0, 3)} ${last.day}, ${last.year}`;
  return `${start} – ${end}`;
}

/**
 * Open 60-minute starts for the next four weeks in America/Toronto.
 * Sunday is closed. Saturday is open every other week from SATURDAY_ANCHOR.
 * Past slots, and slots less than two hours away, are omitted.
 * A slot that overlaps a booked hold is unavailable.
 */
export function buildBookingCalendar(options: BuildOptions = {}): BookingCalendar {
  const now = options.now ?? new Date();
  const holidays = new Set(options.holidays ?? HOLIDAYS);
  const saturdayAnchor = options.saturdayAnchor ?? SATURDAY_ANCHOR;
  const booked = (options.booked ?? bookedAppointments)
    .map(bookedInterval)
    .filter((interval): interval is Interval => interval !== null);

  const todayParts = zonedParts(now);
  const today = isoDate(todayParts);
  const leadCutoff = now.getTime() + SAME_DAY_LEAD_MINUTES * 60_000;
  const days: AppointmentDay[] = [];

  for (let offset = 0; offset < HORIZON_DAYS; offset += 1) {
    const civil = addCalendarDays(todayParts.year, todayParts.month, todayParts.day, offset);
    const date = isoDate(civil);
    const weekday = weekdayOf(civil.year, civil.month, civil.day);
    const hours = clinicHoursByWeekday[weekday];
    const holiday = holidays.has(date);
    const saturdayClosed = weekday === 6 && !isOpenSaturday(date, saturdayAnchor);
    let closedReason: ClosedReason = null;
    if (holiday) closedReason = "holiday";
    else if (!hours) closedReason = "sunday";
    else if (saturdayClosed) closedReason = "saturday";
    const closed = closedReason !== null;
    const slots: AppointmentSlot[] = [];

    if (hours && !closed) {
      const lastStart = hours.close - SLOT_MINUTES;
      let minuteOfDay = hours.open;
      if (minuteOfDay % 60 !== 0) minuteOfDay += 60 - (minuteOfDay % 60);
      for (; minuteOfDay <= lastStart; minuteOfDay += SLOT_MINUTES) {
        const hour = Math.floor(minuteOfDay / 60);
        const minute = minuteOfDay % 60;
        const startMs = zonedDateTimeToUtc(civil.year, civil.month, civil.day, hour, minute).getTime();
        const endMs = startMs + SLOT_MINUTES * 60_000;
        if (startMs <= now.getTime()) continue;
        if (startMs < leadCutoff) continue;

        const taken = booked.some((hold) => intervalsOverlap({ start: startMs, end: endMs }, hold));
        slots.push({
          date,
          start: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
          startMinutes: minuteOfDay,
          startMs,
          endMs,
          available: !taken,
          timeEn: formatTimeEn(hour, minute),
        });
      }
    }

    days.push({
      date,
      weekday,
      year: civil.year,
      month: civil.month,
      day: civil.day,
      closed,
      closedReason,
      slots,
      openCount: slots.filter((slot) => slot.available).length,
      dateEn: `${WEEKDAYS_EN[weekday]}, ${MONTHS_EN[civil.month - 1]} ${civil.day}, ${civil.year}`,
      shortEn: `${WEEKDAYS_EN[weekday].slice(0, 3)}, ${MONTHS_EN[civil.month - 1].slice(0, 3)} ${civil.day}`,
    });
  }

  return {
    timeZone: BOOKING_TIME_ZONE,
    today,
    days,
    weeks: buildWeeks(days),
    rangeLabel: rangeLabel(days),
  };
}
