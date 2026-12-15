/**
 * WhatsApp appointment requests.
 * The number is set only here: +1 437 446 1990.
 */
export const WHATSAPP_NUMBER = "14374461990";

export const WHATSAPP_DISPLAY = "+1 437 446 1990";

export type AppointmentRequestDetails = {
  name: string;
  reason: string;
  phone?: string;
  dateEn: string;
  timeEn: string;
};

/** Prefilled chat text. Nothing is stored; WhatsApp opens with this message. */
export function appointmentRequestMessage(input: AppointmentRequestDetails): string {
  const lines = [
    "Hello, I would like to request an appointment at Smile Dental Arts Centre.",
    "",
    `Name: ${input.name.trim()}`,
  ];
  const phone = input.phone?.trim();
  if (phone) lines.push(`Phone: ${phone}`);
  lines.push(
    `Reason: ${input.reason.trim()}`,
    `Date: ${input.dateEn}`,
    `Time: ${input.timeEn} (America/Toronto)`,
    "",
    "This is a request. Please confirm this time on WhatsApp.",
  );
  return lines.join("\n");
}

/** wa.me link for WHATSAPP_NUMBER with the message encoded in the query string. */
export function whatsAppBookingUrl(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
