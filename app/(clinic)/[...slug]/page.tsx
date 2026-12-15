import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ClinicPageView } from "@/components/clinic/ClinicPageView";
import { SchemaJsonLd } from "@/components/implants/SchemaJsonLd";
import { DR_KADIVAR_IMAGES, DR_KADIVAR_OG_IMAGE } from "@/lib/clinic/dr-kadivar";
import {
  getAllClinicSlugs,
  getClinicPage,
  slugArrayToPath,
  stripBrandSuffix,
} from "@/lib/clinic/pages";
import { SITE_URL } from "@/lib/implants/data";
import { breadcrumbSchema, doctorPersonSchema, graph, type Crumb } from "@/lib/implants/schema";

const DOCTOR_PATH = "about-us/dr-neda-kadivar";

type PageProps = {
  params: Promise<{ slug: string[] }>;
};

export function generateStaticParams() {
  return getAllClinicSlugs().map((path) => ({
    slug: path.split("/"),
  }));
}

/** Turn a slug segment into a readable breadcrumb label. */
function humanize(segment: string): string {
  return segment
    .split("-")
    .map((w) => (w.length <= 3 ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

/** Build a Home → … → current breadcrumb trail from the slug array. */
function buildCrumbs(slug: string[]): Crumb[] {
  const crumbs: Crumb[] = [{ name: "Home", path: "/" }];
  let acc = "";
  for (const segment of slug) {
    acc += `/${segment}`;
    crumbs.push({ name: humanize(segment), path: acc });
  }
  return crumbs;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const path = slugArrayToPath(slug);
  const page = getClinicPage(path);
  if (!page) return { title: "Page not found" };

  const description = page.paragraphs[0]?.slice(0, 160) ?? page.heading;
  const canonical = `/${path}`;
  const title = stripBrandSuffix(page.title);
  const socialImages =
    path === DOCTOR_PATH
      ? [
          {
            url: DR_KADIVAR_OG_IMAGE.src,
            width: DR_KADIVAR_OG_IMAGE.width,
            height: DR_KADIVAR_OG_IMAGE.height,
            alt: DR_KADIVAR_OG_IMAGE.alt,
          },
        ]
      : ["/clinic/implants-hero.png"];

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      url: canonical,
      title,
      description,
      images: socialImages,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: socialImages,
    },
  };
}

export default async function ClinicSlugPage({ params }: PageProps) {
  const { slug } = await params;
  const path = slugArrayToPath(slug);
  const page = getClinicPage(path);
  if (!page) notFound();

  const canonical = `/${path}`;
  const description = page.paragraphs[0]?.slice(0, 200) ?? page.heading;
  const isService = path.startsWith("dental-services");

  const isDoctor = path === DOCTOR_PATH;
  const doctorPortrait = `${SITE_URL}${DR_KADIVAR_IMAGES.portrait.src}`;

  const webPage = {
    "@type": "WebPage",
    "@id": `${SITE_URL}${canonical}#webpage`,
    url: `${SITE_URL}${canonical}`,
    name: page.title,
    description,
    inLanguage: "en-CA",
    isPartOf: { "@id": `${SITE_URL}/#website` },
    about: { "@id": `${SITE_URL}/#clinic` },
    publisher: { "@id": `${SITE_URL}/#clinic` },
    ...(isDoctor ? { image: doctorPortrait } : {}),
  };

  const serviceNode = isService
    ? {
        "@type": "Service",
        "@id": `${SITE_URL}${canonical}#service`,
        serviceType: page.heading,
        name: page.title,
        description,
        url: `${SITE_URL}${canonical}`,
        provider: { "@id": `${SITE_URL}/#clinic` },
        areaServed: {
          "@type": "City",
          name: "Markham",
        },
      }
    : null;

  const nodes: object[] = [webPage, breadcrumbSchema(buildCrumbs(slug))];
  if (serviceNode) nodes.push(serviceNode);
  if (isDoctor) {
    nodes.push({
      ...doctorPersonSchema(),
      image: doctorPortrait,
    });
  }

  return (
    <>
      <SchemaJsonLd schema={graph(nodes)} />
      <ClinicPageView path={path} page={page} />
    </>
  );
}
