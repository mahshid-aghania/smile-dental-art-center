import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { BookingCalendar } from "@/components/booking/BookingCalendar";
import { CLINIC } from "@/lib/clinic/content";

const TITLE = "Book an Appointment";
const DESCRIPTION =
  "Request an appointment at Smile Dental Arts Centre in Markham. Choose an open time over the next four weeks and send it on WhatsApp. The clinic confirms your visit in the chat.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/book" },
  openGraph: {
    type: "website",
    url: "/book",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/clinic/implants-hero.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/clinic/implants-hero.png"],
  },
};

export default async function BookPage() {
  await connection();
  const nowIso = new Date().toISOString();

  return (
    <article className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
      <nav className="mb-6 text-xs text-[var(--clinic-muted)]" aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1">
          <li>
            <Link href="/" className="clinic-link">
              Home
            </Link>
          </li>
          <li className="flex items-center gap-1">
            <span aria-hidden>/</span>
            <span className="text-[var(--clinic-navy)]">Book</span>
          </li>
        </ol>
      </nav>

      <h1 className="clinic-heading text-3xl font-semibold text-[var(--clinic-navy)] sm:text-4xl">
        Request an appointment
      </h1>
      <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--clinic-muted)]">
        Choose an open hour, add your name and the reason for your visit, then send the request on
        WhatsApp. The clinic confirms the time in the chat. This page does not store your details.
      </p>
      <p className="mt-2 text-sm text-[var(--clinic-muted)]">
        Prefer to call?{" "}
        <a href={CLINIC.phoneHref} className="clinic-link">
          {CLINIC.phone}
        </a>
        . You can also{" "}
        <Link href={CLINIC.pages.appointments} className="clinic-link">
          send a written request
        </Link>
        .
      </p>

      <div className="mt-8">
        <BookingCalendar nowIso={nowIso} />
      </div>
    </article>
  );
}
