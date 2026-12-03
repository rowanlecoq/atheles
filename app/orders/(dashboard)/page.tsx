"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { CustomerOrder } from "lib/auth/shopify-customer";
import { FadeIn } from "components/animations";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatPrice(amount: string, currencyCode: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currencyCode,
  }).format(parseFloat(amount));
}

type StatusVariant = "fulfilled" | "unfulfilled" | "partial" | "cancelled" | "refunded";

function getStatus(order: CustomerOrder): { label: string; variant: StatusVariant } {
  const fin = order.financialStatus.toUpperCase();
  const ful = order.fulfillmentStatus.toUpperCase();

  if (fin === "REFUNDED") return { label: "refunded", variant: "refunded" };
  if (fin === "PARTIALLY_REFUNDED") return { label: "partially refunded", variant: "partial" };
  if (ful === "FULFILLED") return { label: "fulfilled", variant: "fulfilled" };
  if (ful === "PARTIALLY_FULFILLED") return { label: "partially fulfilled", variant: "partial" };
  return { label: "processing", variant: "unfulfilled" };
}

const statusStyles: Record<StatusVariant, string> = {
  fulfilled: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  unfulfilled: "bg-brand-gold/10 text-brand-pale-gold border-brand-gold/20",
  partial: "bg-blue-500/10 text-blue-300 border-blue-500/20",
  cancelled: "bg-red-500/10 text-red-400 border-red-500/20",
  refunded: "bg-red-500/10 text-red-400 border-red-500/20",
};

function OrderCard({ order }: { order: CustomerOrder }) {
  const { label, variant } = getStatus(order);
  const firstItem = order.lineItems[0];
  const extraCount = order.lineItems.length - 1;

  return (
    <div className="rounded-lg border border-brand-dark-gold/20 bg-brand-dark overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-dark-gold/10 px-5 py-4">
        <div className="flex items-center gap-4">
          <span className="font-heading text-base text-brand-light-gold">{order.name}</span>
          <span className="text-xs text-brand-grey">{formatDate(order.processedAt)}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className={`rounded-full border px-2.5 py-0.5 text-[10px] uppercase tracking-wider ${statusStyles[variant]}`}>
            {label}
          </span>
          <span className="text-sm font-medium text-white">
            {formatPrice(order.currentTotalPrice.amount, order.currentTotalPrice.currencyCode)}
          </span>
        </div>
      </div>

      {/* Items */}
      <div className="px-5 py-4">
        <div className="flex items-center gap-4">
          {firstItem?.variant?.image && (
            <div className="relative h-14 w-14 flex-none overflow-hidden rounded bg-brand-dark-gold/10">
              <Image
                src={firstItem.variant.image.url}
                alt={firstItem.variant.image.altText ?? firstItem.title}
                fill
                className="object-cover"
                sizes="56px"
              />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-white">{firstItem?.title}</p>
            {firstItem?.variant?.title && firstItem.variant.title !== "Default Title" && (
              <p className="text-xs text-brand-grey">{firstItem.variant.title}</p>
            )}
            {extraCount > 0 && (
              <p className="text-xs text-brand-grey">+{extraCount} more item{extraCount > 1 ? "s" : ""}</p>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-brand-dark-gold/10 px-5 py-3">
        {order.trackingUrl ? (
          <a
            href={order.trackingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs uppercase tracking-wider text-brand-gold transition-colors hover:text-brand-pale-gold"
          >
            track order →
          </a>
        ) : (
          <span />
        )}
        <a
          href={order.statusUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs uppercase tracking-wider text-brand-grey transition-colors hover:text-brand-gold"
        >
          view details →
        </a>
      </div>
    </div>
  );
}

function OrderSkeleton() {
  return (
    <div className="rounded-lg border border-brand-dark-gold/20 bg-brand-dark overflow-hidden animate-pulse">
      <div className="flex items-center justify-between border-b border-brand-dark-gold/10 px-5 py-4">
        <div className="h-4 w-24 rounded bg-brand-dark-gold/10" />
        <div className="h-4 w-16 rounded bg-brand-dark-gold/10" />
      </div>
      <div className="flex items-center gap-4 px-5 py-4">
        <div className="h-14 w-14 flex-none rounded bg-brand-dark-gold/10" />
        <div className="flex-1 space-y-2">
          <div className="h-3.5 w-48 rounded bg-brand-dark-gold/10" />
          <div className="h-3 w-24 rounded bg-brand-dark-gold/10" />
        </div>
      </div>
      <div className="border-t border-brand-dark-gold/10 px-5 py-3" />
    </div>
  );
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<CustomerOrder[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/auth/orders")
      .then((r) => r.json())
      .then((data) => setOrders(data.orders ?? []))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <FadeIn direction="up">
        <h2 className="mb-6 font-heading text-2xl text-brand-light-gold">my orders</h2>

        {loading ? (
          <div className="mb-8 space-y-4">
            <OrderSkeleton />
            <OrderSkeleton />
          </div>
        ) : orders === null || orders.length === 0 ? (
          <div className="mb-8 rounded-lg border border-brand-dark-gold/20 bg-brand-dark p-8 text-center">
            <div className="mb-4 flex justify-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-dark-gold/10">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-7 w-7 text-brand-grey/60">
                  <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
              </div>
            </div>
            <p className="mb-1 text-sm text-brand-pale-gold">no orders yet.</p>
            <p className="mb-5 text-xs text-brand-grey">
              your order history will appear here once you make a purchase.
            </p>
            <a
              href="/search"
              className="inline-block rounded-full bg-brand-gold px-6 py-2.5 text-sm uppercase tracking-wider text-brand-dark transition-opacity hover:opacity-90"
            >
              start shopping
            </a>
          </div>
        ) : (
          <div className="mb-8 space-y-4">
            {orders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        )}

        {/* Delivery info */}
        <div className="mb-6">
          <h3 className="mb-4 font-heading text-lg text-brand-pale-gold">delivery information</h3>
          <div className="space-y-3">
            <InfoCard
              title="expected delivery"
              description="standard shipping takes 5–10 business days. express options available at checkout depending on your region."
            />
            <InfoCard
              title="how do i track my order?"
              description="once your order ships, you'll receive a confirmation email with a tracking link. you can also use the track order button above."
              link={{ href: "/orders/order-help", label: "order help" }}
            />
            <InfoCard
              title="i want to change my order or address"
              description="contact us as soon as possible at athelesbrand@gmail.com. we can only make changes before the order has been dispatched."
            />
            <InfoCard
              title="customs and import fees"
              description="international orders may be subject to customs duties and taxes. these are determined by your local customs office and are the responsibility of the recipient."
            />
          </div>
        </div>
      </FadeIn>
    </div>
  );
}

function InfoCard({
  title,
  description,
  link,
}: {
  title: string;
  description: string;
  link?: { href: string; label: string };
}) {
  return (
    <div className="rounded-lg border border-brand-dark-gold/20 bg-brand-dark px-5 py-4">
      <h4 className="mb-1.5 text-sm font-medium text-white">{title}</h4>
      <p className="text-xs leading-relaxed text-brand-grey">{description}</p>
      {link && (
        <Link
          href={link.href}
          className="mt-2 inline-block text-xs uppercase tracking-wider text-brand-gold transition-colors hover:text-brand-pale-gold"
        >
          {link.label} →
        </Link>
      )}
    </div>
  );
}
