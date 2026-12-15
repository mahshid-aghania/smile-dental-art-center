"use client";

import { useEffect, useMemo, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";

import {
  CALENDAR_HOURS_SUMMARY,
  WEEKDAYS_EN,
  buildBookingCalendar,
  type AppointmentDay,
  type CalendarWeek,
} from "@/lib/booking-slots";
import { appointmentRequestMessage, whatsAppBookingUrl } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

const inputClass =
  "w-full rounded-md border border-[var(--clinic-border)] bg-white px-3 py-2 text-sm text-[var(--clinic-text)] outline-none placeholder:text-slate-400 focus:border-[var(--clinic-gold)] focus:ring-1 focus:ring-[var(--clinic-gold)]";

function dayOn(weeks: CalendarWeek[], weekIndex: number, column: number): string | null {
  const cell = weeks[weekIndex]?.cells[column];
  return cell && cell.kind === "day" ? cell.day.date : null;
}

function neighbor(weeks: CalendarWeek[], date: string, key: string): string | null {
  let weekIndex = -1;
  let column = -1;
  for (let week = 0; week < weeks.length; week += 1) {
    const found = weeks[week].cells.findIndex((cell) => cell.kind === "day" && cell.day.date === date);
    if (found >= 0) {
      weekIndex = week;
      column = found;
      break;
    }
  }
  if (weekIndex < 0) return null;

  if (key === "Home") {
    for (let index = 0; index < 7; index += 1) {
      const dateAt = dayOn(weeks, weekIndex, index);
      if (dateAt) return dateAt;
    }
    return null;
  }
  if (key === "End") {
    for (let index = 6; index >= 0; index -= 1) {
      const dateAt = dayOn(weeks, weekIndex, index);
      if (dateAt) return dateAt;
    }
    return null;
  }

  const steps: Record<string, [number, number]> = {
    ArrowLeft: [0, -1],
    ArrowRight: [0, 1],
    ArrowUp: [-1, 0],
    ArrowDown: [1, 0],
  };
  const step = steps[key];
  if (!step) return null;
  if (key === "ArrowLeft" || key === "ArrowRight") {
    let nextColumn = column + step[1];
    while (nextColumn >= 0 && nextColumn < 7 && !dayOn(weeks, weekIndex, nextColumn)) {
      nextColumn += step[1];
    }
    return dayOn(weeks, weekIndex, nextColumn);
  }
  return dayOn(weeks, weekIndex + step[0], column);
}

function dayLabel(day: AppointmentDay, today: string): string {
  const when = day.date === today ? `${day.dateEn}, today` : day.dateEn;
  if (day.closedReason === "saturday") return `${when}, closed Saturday`;
  if (day.closed) return `${when}, closed`;
  if (day.openCount === 0) return `${when}, no open times`;
  const noun = day.openCount === 1 ? "time" : "times";
  return `${when}, ${day.openCount} open ${noun}`;
}

function dayMessage(day: AppointmentDay): string | null {
  if (day.closedReason === "saturday") {
    return "Saturday is open every other week. This Saturday is closed.";
  }
  if (day.closed) return "The clinic is closed this day.";
  if (day.slots.length === 0) return "No remaining times on this day. Times within the next 2 hours stay hidden.";
  if (day.openCount === 0) return "Every remaining time on this day is already held.";
  return null;
}

function WhatsAppGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M12.04 2C6.58 2 2.15 6.4 2.15 11.83c0 1.74.46 3.44 1.34 4.94L2 22l5.39-1.4a10 10 0 0 0 4.65 1.14h.01c5.46 0 9.89-4.4 9.89-9.83C21.94 6.4 17.5 2 12.04 2zm5.76 13.9c-.24.68-1.4 1.3-1.94 1.38-.5.07-1.12.1-1.81-.11-.41-.13-.95-.31-1.63-.6-2.87-1.24-4.74-4.13-4.88-4.32-.14-.19-1.16-1.54-1.16-2.94s.73-2.08 1-2.37c.24-.26.64-.38 1.02-.38.12 0 .23 0 .33.01.3.01.45.03.65.5.24.58.82 2 .89 2.15.07.14.12.32.02.51-.1.19-.14.31-.28.48-.14.16-.29.37-.42.49-.14.13-.28.28-.12.54.16.26.7 1.16 1.51 1.88 1.04.92 1.91 1.21 2.18 1.34.27.14.43.12.59-.07.16-.19.68-.79.86-1.06.18-.27.36-.22.6-.13.24.1 1.54.73 1.8.86.27.13.44.19.51.3.06.11.06.64-.18 1.32z"
      />
    </svg>
  );
}

export function BookingCalendar({ nowIso }: { nowIso: string }) {
  const [now, setNow] = useState(() => new Date(nowIso));
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [focusDate, setFocusDate] = useState<string | null>(null);
  const [selectedStart, setSelectedStart] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [reason, setReason] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const calendar = useMemo(() => buildBookingCalendar({ now }), [now]);
  const fallbackDate = calendar.days.find((day) => day.openCount > 0)?.date ?? calendar.days[0]?.date ?? null;
  const activeDate = selectedDate ?? fallbackDate;
  const day = calendar.days.find((item) => item.date === activeDate) ?? null;
  const slot = day?.slots.find((item) => item.start === selectedStart && item.available) ?? null;
  const focused = focusDate ?? day?.date ?? null;
  const nameOk = name.trim().length > 0;
  const reasonOk = reason.trim().length > 0;
  const message =
    day && slot && nameOk && reasonOk
      ? appointmentRequestMessage({
          name,
          reason,
          phone,
          dateEn: day.dateEn,
          timeEn: slot.timeEn,
        })
      : null;
  const requestUrl = message ? whatsAppBookingUrl(message) : null;
  const status = day ? dayMessage(day) : null;

  const chooseDay = (next: AppointmentDay) => {
    setFocusDate(next.date);
    if (next.date !== activeDate) setSelectedStart(null);
    setSelectedDate(next.date);
  };

  const onDayKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, date: string) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next = neighbor(calendar.weeks, date, event.key);
    if (!next) return;
    const nextDay = calendar.days.find((item) => item.date === next);
    if (!nextDay) return;
    chooseDay(nextDay);
    document.getElementById(`book-day-${next}`)?.focus();
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-start">
      <section
        className="rounded-xl border border-[var(--clinic-border)] bg-white p-4 shadow-sm sm:p-6"
        aria-labelledby="book-calendar-title"
      >
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="book-calendar-title" className="clinic-heading text-2xl font-semibold text-[var(--clinic-navy)]">
            {calendar.rangeLabel}
          </h2>
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--clinic-muted)]">
            Next 4 weeks · Toronto time
          </p>
        </div>
        <p className="mt-2 text-sm text-[var(--clinic-muted)]">{CALENDAR_HOURS_SUMMARY}</p>

        <div role="grid" aria-label={`Choose a date. ${calendar.rangeLabel}.`} className="mt-5">
          <div role="row" className="grid grid-cols-7 gap-1">
            {WEEKDAYS_EN.map((label) => (
              <span
                key={label}
                role="columnheader"
                aria-label={label}
                className="py-1 text-center text-[11px] font-semibold uppercase tracking-wide text-[var(--clinic-muted)]"
              >
                {label.slice(0, 3)}
              </span>
            ))}
          </div>
          {calendar.weeks.map((week) => (
            <div key={week.id} role="row" className="mt-1 grid grid-cols-7 gap-1">
              {week.cells.map((cell, index) => {
                if (cell.kind === "empty") {
                  return <span key={`${week.id}-empty-${index}`} role="gridcell" />;
                }
                const item = cell.day;
                const selected = item.date === day?.date;
                return (
                  <button
                    key={item.date}
                    id={`book-day-${item.date}`}
                    type="button"
                    role="gridcell"
                    aria-selected={selected}
                    aria-label={dayLabel(item, calendar.today)}
                    tabIndex={focused === item.date ? 0 : -1}
                    onClick={() => chooseDay(item)}
                    onKeyDown={(event) => onDayKeyDown(event, item.date)}
                    className={cn(
                      "flex min-h-11 flex-col items-center justify-center rounded-md text-sm transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--clinic-gold)]",
                      selected
                        ? "bg-[var(--clinic-gold)] font-semibold text-white"
                        : "hover:bg-[var(--clinic-surface)]",
                      !selected && item.closed && "text-slate-300",
                      !selected && !item.closed && "text-[var(--clinic-navy)]",
                      item.date === calendar.today && !selected && "ring-1 ring-[var(--clinic-gold)]",
                    )}
                  >
                    <span>{item.day}</span>
                    {!item.closed && item.openCount > 0 ? (
                      <span
                        className={cn(
                          "mt-0.5 size-1.5 rounded-full",
                          selected ? "bg-white" : "bg-[var(--clinic-gold)]",
                        )}
                        aria-hidden
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-[var(--clinic-border)] bg-white p-4 shadow-sm sm:p-6">
        {day ? (
          <div>
            <h2 className="clinic-heading text-2xl font-semibold text-[var(--clinic-navy)]">{day.shortEn}</h2>
            <p className="mt-1 text-sm text-[var(--clinic-muted)]">
              {day.closed ? "Closed" : "60-minute visits"}
            </p>
            {status ? (
              <p className="mt-3 text-sm text-[var(--clinic-navy)]" role="status">
                {status}
              </p>
            ) : null}
            {day.slots.length > 0 ? (
              <div role="radiogroup" aria-label={`Times on ${day.dateEn}`} className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {day.slots.map((item) => {
                  const checked = item.available && item.start === slot?.start;
                  return (
                    <button
                      key={item.start}
                      id={`book-slot-${item.start}`}
                      type="button"
                      role="radio"
                      aria-checked={checked}
                      aria-disabled={item.available ? undefined : true}
                      disabled={!item.available}
                      aria-label={item.available ? item.timeEn : `${item.timeEn}, unavailable`}
                      onClick={() => {
                        if (item.available) setSelectedStart(item.start);
                      }}
                      className={cn(
                        "min-h-11 rounded-md border px-2 text-sm font-medium transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--clinic-gold)]",
                        checked
                          ? "border-[var(--clinic-gold)] bg-[var(--clinic-gold)] text-white"
                          : "border-[var(--clinic-border)] text-[var(--clinic-navy)] hover:border-[var(--clinic-gold)]",
                        !item.available && "cursor-not-allowed text-slate-400 line-through hover:border-[var(--clinic-border)]",
                      )}
                    >
                      {item.timeEn}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        ) : null}

        <form className="mt-6 space-y-4" onSubmit={(event) => event.preventDefault()}>
          <label className="block space-y-1.5" htmlFor="book-name">
            <span className="text-sm font-medium text-[var(--clinic-navy)]">
              Name <span className="text-red-500">*</span>
            </span>
            <input
              id="book-name"
              name="name"
              required
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Your name"
              className={inputClass}
            />
          </label>
          <label className="block space-y-1.5" htmlFor="book-reason">
            <span className="text-sm font-medium text-[var(--clinic-navy)]">
              Reason for your visit <span className="text-red-500">*</span>
            </span>
            <input
              id="book-reason"
              name="reason"
              required
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Check-up, cleaning, tooth pain…"
              className={inputClass}
            />
          </label>
          <label className="block space-y-1.5" htmlFor="book-phone">
            <span className="text-sm font-medium text-[var(--clinic-navy)]">Phone <span className="font-normal text-[var(--clinic-muted)]">(optional)</span></span>
            <input
              id="book-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="Mobile number"
              className={inputClass}
            />
          </label>

          <p className="text-sm text-[var(--clinic-navy)]" aria-live="polite">
            {day && slot ? `${day.dateEn} at ${slot.timeEn}.` : "Choose an open time."}
            {day && slot && (!nameOk || !reasonOk) ? " Add your name and reason to continue." : ""}
          </p>

          {requestUrl ? (
            <a
              id="book-whatsapp"
              href={requestUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="clinic-btn-primary inline-flex min-h-11 items-center justify-center gap-2 px-6 py-3 text-sm"
            >
              <WhatsAppGlyph />
              Request on WhatsApp
            </a>
          ) : (
            <button type="button" disabled className="clinic-btn-primary inline-flex min-h-11 items-center gap-2 px-6 py-3 text-sm opacity-60">
              <WhatsAppGlyph />
              Request on WhatsApp
            </button>
          )}
          <p className="text-xs text-[var(--clinic-muted)]">
            WhatsApp opens with your request. The clinic confirms the time in the chat. Nothing is saved on this site.
          </p>
        </form>
      </section>
    </div>
  );
}
