import Link from "next/link";
import LogoSquare from "components/logo-square";

export function FooterLogoBlock() {
  return (
    <div className="space-y-4">
      <Link href="/" className="flex w-full flex-col items-start">
        <LogoSquare size="sm" />
      </Link>
      <p className="text-xs uppercase tracking-[0.14em] text-brand-pale-gold sm:tracking-[0.2em]">
        AUTHENTIC SUPERIORITY.
      </p>
    </div>
  );
}
