import { notFound } from "next/navigation";
import { getAthletes, nameToSlug, normalizeSocials } from "lib/athletes";
import { readMetafield } from "lib/admin/utils";
import AthleteProfilePage from "./athlete-profile-page";
import Footer from "components/layout/footer";
import type { Metadata } from "next";
import type { DiscountCode } from "app/api/admin/codes/route";

export const revalidate = 60;

export async function generateStaticParams() {
  const athletes = await getAthletes();
  return athletes.map((a) => ({ slug: a.slug || nameToSlug(a.name) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const athletes = await getAthletes();
  const athlete = athletes.find((a) => (a.slug || nameToSlug(a.name)) === slug);
  if (!athlete) return {};
  return {
    title: athlete.name.toLowerCase(),
    description: athlete.description?.toLowerCase() || `${athlete.name.toLowerCase()} — ${athlete.role.toLowerCase()} at atheles.`,
  };
}

export default async function AthleteSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [athletes, codesRaw] = await Promise.all([
    getAthletes(),
    readMetafield("discount-codes").catch(() => null),
  ]);
  const athlete = athletes.find((a) => (a.slug || nameToSlug(a.name)) === slug);
  if (!athlete) notFound();

  const codes: DiscountCode[] = Array.isArray(codesRaw) ? codesRaw : [];
  const linked = athlete.showPromoCode !== false ? codes.find((c) => c.active && c.athleteSlug === slug) : undefined;
  const promoCode = linked?.code;
  const promoValue = linked
    ? linked.type === "percentage"
      ? `${linked.value}%`
      : `$${linked.value}`
    : undefined;

  const socials = normalizeSocials(athlete.socials);

  return (
    <>
      <AthleteProfilePage athlete={{ ...athlete, socials, promoCode, promoValue }} />
      <Footer />
    </>
  );
}
