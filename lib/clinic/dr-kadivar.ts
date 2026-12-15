import { CLINIC } from "@/lib/clinic/content";

/**
 * Genuine photographs of Dr. Neda Kadivar. Converted from clinic photos
 * already in this repo (crop, resize, WebP/AVIF only — no retouching).
 *
 * portrait: `public/clinic/dr-neda-portrait.jpg` (Canon EOS R5, 7 Sep 2023),
 * the same frame as the original site file Dr-Neda-1-1.jpeg and
 * `public/clinic/about-us/dr-neda.jpg`.
 * secondary / Open Graph: crops of `public/clinic/hero-dr.jpg`.
 */
export const DR_KADIVAR_ALT =
  "Dr. Neda Kadivar, DDS, family dentist at Smile Dental Arts Centre in Markham";

export const DR_KADIVAR_IMAGES = {
  portrait: {
    src: "/clinic/dr-neda-kadivar/portrait.webp",
    width: 700,
    height: 1049,
    alt: DR_KADIVAR_ALT,
  },
  secondary: {
    src: "/clinic/dr-neda-kadivar/treatment-room.webp",
    width: 1087,
    height: 1630,
    alt: "Dr. Neda Kadivar, DDS, in a treatment room at Smile Dental Arts Centre in Markham",
  },
} as const;

export const DR_KADIVAR_OG_IMAGE = {
  src: "/clinic/dr-neda-kadivar/og.webp",
  width: 1200,
  height: 630,
  alt: DR_KADIVAR_ALT,
} as const;

export const DR_KADIVAR_AFFILIATIONS = [
  {
    name: "Ontario Dental Association",
    abbr: "ODA",
    href: CLINIC.external.oda,
  },
  {
    name: "Royal College of Dental Surgeons of Ontario",
    abbr: "RCDSO",
    href: CLINIC.external.rcdso,
  },
  {
    name: "Canadian Dental Association",
    abbr: "CDA",
    href: CLINIC.external.cda,
  },
] as const;

export const DR_KADIVAR_OFFICE_IMAGES = [
  { src: "/clinic/office/office-1.png", alt: "Dental treatment room with chair and wall-mounted TV" },
  { src: "/clinic/office/office-2.png", alt: "Reception and waiting area at Smile Dental Arts Centre" },
  { src: "/clinic/office/office-3.png", alt: "Modern dental treatment room with equipment and cabinets" },
  { src: "/clinic/office/office-4.png", alt: "Bright clinic hallway with treatment rooms" },
  { src: "/clinic/office/office-5.png", alt: "Consultation room with monitor showing dental scans" },
  { src: "/clinic/office/office-6.png", alt: "Sterilization and equipment area" },
  { src: "/clinic/office/office-7.png", alt: "Patient lounge with coffee station" },
  { src: "/clinic/office/office-8.png", alt: "Treatment room with large window and modern equipment" },
] as const;

export const DR_KADIVAR_MAP_EMBED =
  "https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d11510.983419550364!2d-79.3218648!3d43.8403673!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x89d4d46853cf8b83%3A0xdffc1822350e065c!2sSmile%20Dental%20Arts%20Centre!5e0!3m2!1sen!2s!4v1688889447872!5m2!1sen!2s";
