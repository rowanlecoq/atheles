"use client";

import { FavoriteCardButton } from "components/favorite-card-button";
import { useAnimateInView } from "lib/hooks/use-animate-in-view";
import Image from "next/image";
import Link from "next/link";
import Price from "components/price";
import type { Product } from "lib/shopify/types";
const CARD_ANIM_STR = "fi-up 0.28s cubic-bezier(0.22,1,0.36,1) 0s both";

export function HomepageProductCard({
  product,
  size = "half",
  priority = false,
}: {
  product: Product;
  size?: "full" | "half";
  priority?: boolean;
  index?: number;
}) {
  const ref = useAnimateInView<HTMLDivElement>(CARD_ANIM_STR);
  const secondImage = product.images?.[1]?.url;

  return (
    <div ref={ref} className="fi-anim group h-full">
      <div
        className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-brand-dark transition-all duration-700 hover:shadow-[0_16px_60px_rgba(127,111,76,0.12)] md:aspect-auto md:h-full"
        style={{
          maskImage: "linear-gradient(to bottom, transparent, black 14%, black 82%, transparent), linear-gradient(to right, transparent, black 12%, black 88%, transparent)",
          WebkitMaskImage: "linear-gradient(to bottom, transparent, black 14%, black 82%, transparent), linear-gradient(to right, transparent, black 12%, black 88%, transparent)",
          maskComposite: "intersect",
          WebkitMaskComposite: "destination-in",
        }}
      >

        {!product.availableForSale && (
          <div className="absolute right-3 top-3 z-20">
            <span className="text-[9px] uppercase tracking-[0.2em] text-white/30">sold out</span>
          </div>
        )}

        <Link
          href={`/product/${product.handle}`}
          prefetch={true}
          className="relative block h-full"
        >
          {/* Primary image */}
          {product.featuredImage?.url && (
            <Image
              src={product.featuredImage.url}
              alt={product.title}
              fill
              sizes={size === "full" ? "(min-width: 768px) 66vw, 100vw" : "(min-width: 768px) 33vw, 100vw"}
              priority={priority}
              className={`h-full w-full object-cover transition-opacity duration-500 ${
                secondImage ? "group-hover:opacity-0" : ""
              }`}
            />
          )}
          {/* Second image on hover */}
          {secondImage && (
            <Image
              src={secondImage}
              alt={`${product.title} - alternate`}
              fill
              sizes={size === "full" ? "(min-width: 768px) 66vw, 100vw" : "(min-width: 768px) 33vw, 100vw"}
              loading="lazy"
              className="h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            />
          )}
        </Link>

        <FavoriteCardButton handle={product.handle} />

        {/* Product info overlay at bottom */}
        <div className="absolute bottom-0 left-0 right-0 z-20 bg-gradient-to-t from-brand-dark via-brand-dark/85 to-transparent p-5 pt-20">
          <h3 className="font-heading text-base font-light leading-snug text-white">{product.title}</h3>
          <Price
            className="mt-0.5 text-xs tracking-wider bg-gradient-to-r from-brand-dark-gold to-brand-pale-gold bg-clip-text text-transparent"
            amount={product.priceRange.maxVariantPrice.amount}
            currencyCode={product.priceRange.maxVariantPrice.currencyCode}
          />
        </div>
      </div>
    </div>
  );
}
