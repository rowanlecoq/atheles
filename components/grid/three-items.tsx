import { SplitText } from "components/animations";
import { HomepageProductCard } from "components/homepage-product-card";
import { getHomepageContent } from "lib/homepage-content";
import { getCollectionProducts } from "lib/shopify";
import type { Product } from "lib/shopify/types";

function ThreeItemGridItem({
  item,
  size,
  priority,
  index,
}: {
  item: Product;
  size: "full" | "half";
  priority?: boolean;
  index: number;
}) {
  return (
    <div
      className={
        size === "full"
          ? "md:col-span-4 md:row-span-2"
          : "md:col-span-2 md:row-span-1"
      }
    >
      <HomepageProductCard product={item} size={size} priority={priority} index={index} />
    </div>
  );
}

export async function ThreeItemGrid() {
  const [homepageItems, content] = await Promise.all([
    getCollectionProducts({ collection: "hidden-homepage-featured-items" }),
    getHomepageContent(),
  ]);

  if (!homepageItems[0] || !homepageItems[1] || !homepageItems[2]) return null;

  const [firstProduct, secondProduct, thirdProduct] = homepageItems;

  return (
    <section className="content-surface grad-surface-b py-10 sm:py-12">
      <div className="mb-8 px-4 sm:px-6">
        <p className="mb-2 text-[10px] uppercase tracking-[0.3em] text-brand-dark-gold/60">featured</p>
        <SplitText
          as="h2"
          text={content.featuredTitle}
          className="font-heading text-3xl font-light text-white sm:text-4xl md:text-5xl"
        />
      </div>

      <div className="mx-auto grid max-w-(--breakpoint-2xl) gap-3 px-4 pb-10 sm:gap-4 sm:pb-12 md:grid-cols-6 md:grid-rows-2 md:min-h-[520px] lg:min-h-[640px]">
        <ThreeItemGridItem size="full" item={firstProduct} priority={true} index={0} />
        <ThreeItemGridItem size="half" item={secondProduct} priority={true} index={1} />
        <ThreeItemGridItem size="half" item={thirdProduct} index={2} />
      </div>
    </section>
  );
}
