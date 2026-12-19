"use client";

import { XMarkIcon, PencilIcon, MapPinIcon } from "@heroicons/react/24/outline";
import { useEffect, useState } from "react";
import { AddressSearch } from "components/address-search";
import { CountrySelect } from "components/country-select";

type Address = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  address1: string | null;
  address2: string | null;
  city: string | null;
  province: string | null;
  zip: string | null;
  country: string | null;
  phone: string | null;
};

type FormState = {
  firstName: string;
  lastName: string;
  address1: string;
  address2: string;
  city: string;
  province: string;
  zip: string;
  country: string;
};

const EMPTY: FormState = {
  firstName: "", lastName: "", address1: "", address2: "",
  city: "", province: "", zip: "", country: "",
};

const inputCls = "w-full rounded-lg border border-brand-dark-gold/15 bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-white/20 focus:border-brand-gold/30 focus:outline-none transition-colors";
const labelCls = "mb-1 block text-[10px] uppercase tracking-[0.2em] text-brand-grey/50";

function AddressForm({ initial, onSave, onCancel, saving }: {
  initial: FormState; onSave: (f: FormState) => void; onCancel: () => void; saving: boolean;
}) {
  const [form, setForm] = useState<FormState>(initial);
  const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((p) => ({ ...p, [k]: e.target.value }));

  return (
    <div className="space-y-4">
      <AddressSearch
        onSelect={(place) =>
          setForm((p) => ({
            ...p,
            address1: place.address1 || p.address1,
            city: place.city || p.city,
            province: place.province || p.province,
            zip: place.zip || p.zip,
            country: place.country || p.country,
          }))
        }
      />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>first name</label>
          <input className={inputCls} autoComplete="given-name" placeholder="first name" value={form.firstName} onChange={set("firstName")} />
        </div>
        <div>
          <label className={labelCls}>last name</label>
          <input className={inputCls} autoComplete="family-name" placeholder="last name" value={form.lastName} onChange={set("lastName")} />
        </div>
      </div>
      <div>
        <label className={labelCls}>address</label>
        <input className={inputCls} autoComplete="address-line1" placeholder="street address" value={form.address1} onChange={set("address1")} />
      </div>
      <div>
        <label className={`${labelCls} flex items-baseline gap-1.5`}>
          apt / unit <span className="normal-case tracking-normal text-brand-grey/40">optional</span>
        </label>
        <input className={inputCls} autoComplete="address-line2" placeholder="apartment, suite, unit…" value={form.address2} onChange={set("address2")} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>city</label>
          <input className={inputCls} autoComplete="address-level2" placeholder="city" value={form.city} onChange={set("city")} />
        </div>
        <div>
          <label className={labelCls}>state / province</label>
          <input className={inputCls} autoComplete="address-level1" placeholder="state" value={form.province} onChange={set("province")} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>zip / postal</label>
          <input className={inputCls} autoComplete="postal-code" placeholder="zip" value={form.zip} onChange={set("zip")} />
        </div>
        <div>
          <label className={labelCls}>country</label>
          <CountrySelect value={form.country} onChange={(v) => setForm((p) => ({ ...p, country: v }))} inputClassName={inputCls} />
        </div>
      </div>
      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={() => onSave(form)}
          disabled={saving || !form.address1.trim() || !form.city.trim()}
          className="rounded-full bg-brand-gold px-5 py-2 text-xs uppercase tracking-wider text-brand-dark transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {saving ? "saving..." : "save address"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs text-brand-grey/50 transition-colors hover:text-brand-grey"
        >
          cancel
        </button>
      </div>
    </div>
  );
}

export function ProfileAddressBook({ triggerAdd }: { triggerAdd?: number }) {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [defaultId, setDefaultId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!triggerAdd) return;
    setShowAdd(true); setEditId(null); setError("");
  }, [triggerAdd]);

  useEffect(() => {
    fetch("/api/auth/addresses")
      .then((r) => r.ok ? r.json() : null)
      .then((d) => {
        if (d) {
          setAddresses(d.addresses);
          const apiDefault = d.defaultAddressId as string | null;
          let cached: string | null = null;
          try { cached = typeof window !== "undefined" ? localStorage.getItem("atheles-default-address-id") : null; } catch {}
          const ids = (d.addresses as Array<{ id: string }>).map((a) => a.id);
          // Prefer the user's explicit localStorage choice; fall back to Shopify's answer.
          // This keeps the UI stable even when the mutation is slow or fails.
          const resolved =
            (cached && ids.includes(cached) ? cached : null) ??
            (apiDefault && ids.includes(apiDefault) ? apiDefault : null);
          setDefaultId(resolved);
          if (resolved) {
            try { if (typeof window !== "undefined") localStorage.setItem("atheles-default-address-id", resolved); } catch {}
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const toPayload = (form: FormState, existing?: Address) => ({
    ...form,
    phone: existing?.phone ?? "",
  });

  const handleAdd = async (form: FormState) => {
    setSaving(true); setError("");
    const r = await fetch("/api/auth/addresses", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toPayload(form)),
    });
    const data = await r.json();
    if (!r.ok) { setError(data.error || "failed to save"); setSaving(false); return; }
    const newAddr: Address = { id: data.id, ...form, phone: null };
    setAddresses((prev) => {
      const next = [...prev, newAddr];
      if (prev.length === 0) setDefaultId(data.id);
      return next;
    });
    setShowAdd(false); setSaving(false);
  };

  const handleUpdate = async (id: string, form: FormState, existing: Address) => {
    setSaving(true); setError("");
    const r = await fetch(`/api/auth/addresses/${encodeURIComponent(id)}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toPayload(form, existing)),
    });
    if (!r.ok) { const d = await r.json(); setError(d.error || "failed to update"); setSaving(false); return; }
    setAddresses((prev) => prev.map((a) => a.id === id ? { ...a, ...form } : a));
    setEditId(null); setSaving(false);
  };

  const handleDelete = async (id: string) => {
    const r = await fetch(`/api/auth/addresses/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!r.ok) return;
    setAddresses((prev) => {
      const next = prev.filter((a) => a.id !== id);
      if (defaultId === id) setDefaultId(next[0]?.id ?? null);
      return next;
    });
  };

  const handleSetDefault = async (id: string) => {
    const prev = defaultId;
    setDefaultId(id);
    if (typeof window !== "undefined") localStorage.setItem("atheles-default-address-id", id);
    const r = await fetch("/api/auth/addresses/default", {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ addressId: id }),
    });
    if (!r.ok) {
      setDefaultId(prev);
      // Keep localStorage intact so the choice survives refresh even when Shopify sync fails
    }
  };

  if (loading) return null;

  const sorted = addresses;

  return (
    <div className="space-y-3">
      {showAdd && (
        <div className="border-b border-brand-dark-gold/10 pb-6">
          <p className="mb-4 text-[10px] uppercase tracking-[0.2em] text-brand-grey/50">new address</p>
          <AddressForm
            initial={EMPTY}
            onSave={handleAdd}
            onCancel={() => { setShowAdd(false); setError(""); }}
            saving={saving}
          />
        </div>
      )}

      {/* Saved address cards */}
      {sorted.map((addr) => {
        const isDefault = addr.id === defaultId;
        const isEditing = editId === addr.id;
        const name = [addr.firstName, addr.lastName].filter(Boolean).join(" ");
        const line2 = [addr.city, addr.province, addr.zip].filter(Boolean).join(", ");
        const formInitial: FormState = {
          firstName: addr.firstName ?? "",
          lastName: addr.lastName ?? "",
          address1: addr.address1 ?? "",
          address2: addr.address2 ?? "",
          city: addr.city ?? "",
          province: addr.province ?? "",
          zip: addr.zip ?? "",
          country: addr.country ?? "",
        };

        const mapsUrl = `https://maps.google.com/maps?q=${encodeURIComponent([addr.address1, addr.address2, addr.city, addr.province, addr.zip, addr.country].filter(Boolean).join(", "))}`;

        return (
          <div
            key={addr.id}
            className={`py-4 pl-3 border-b transition-colors ${isDefault ? "border-brand-dark-gold/20 bg-brand-gold/[0.06]" : "border-brand-dark-gold/10"}`}
            style={{ borderLeft: `2px solid ${isDefault ? "color-mix(in srgb, var(--color-brand-gold) 50%, transparent)" : "transparent"}` }}
          >
            {isEditing ? (
              <>
                <p className="mb-4 text-[10px] uppercase tracking-[0.2em] text-brand-grey/50">edit address</p>
                <AddressForm
                  initial={formInitial}
                  onSave={(form) => handleUpdate(addr.id, form, addr)}
                  onCancel={() => { setEditId(null); setError(""); }}
                  saving={saving}
                />
              </>
            ) : (
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  {/* Pin/check circle — tapping sets as default for non-default addresses */}
                  <div className="shrink-0 pt-0.5">
                    {isDefault ? (
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-gold/25 text-brand-gold ring-1 ring-brand-gold/40">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                          <polyline points="20 6 9 17 4 12"/>
                        </svg>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(addr.id)}
                        title="Set as default address"
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.04] text-white/20 transition-all hover:scale-110 hover:bg-brand-gold/15 hover:text-brand-gold active:scale-95"
                      >
                        <MapPinIcon className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  {/* Address text — tap to open in maps */}
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group min-w-0 space-y-0.5"
                  >
                    {name && (
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm text-white">{name}</p>
                        <span className={`rounded-full bg-brand-gold/20 px-2.5 py-0.5 text-[9px] font-medium uppercase tracking-wider text-brand-gold ring-[0.5px] ring-brand-gold/30 transition-opacity ${isDefault ? "opacity-100" : "opacity-0 pointer-events-none"}`}>default</span>
                      </div>
                    )}
                    {addr.address1 && <p className="text-sm text-brand-grey">{addr.address1}</p>}
                    {addr.address2 && <p className="text-sm text-brand-grey">{addr.address2}</p>}
                    {line2 && <p className="text-sm text-brand-grey">{line2}</p>}
                    {addr.country && <p className="text-sm text-brand-grey">{addr.country}</p>}
                    <p className="mt-0.5 text-[9px] text-brand-grey/30 opacity-0 transition-opacity group-hover:opacity-100">open in maps ↗</p>
                  </a>
                </div>
                {/* Edit and delete — proper tap targets */}
                <div className="flex shrink-0 items-start">
                  <button
                    type="button"
                    onClick={() => { setEditId(addr.id); setShowAdd(false); setError(""); }}
                    title="Edit address"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-brand-grey/40 transition-colors hover:bg-white/5 hover:text-brand-gold"
                  >
                    <PencilIcon className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(addr.id)}
                    title="Delete address"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-brand-grey/30 transition-colors hover:bg-white/5 hover:text-red-400"
                  >
                    <XMarkIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {sorted.length === 0 && !showAdd && (
        <p className="px-3 py-2 text-sm text-brand-grey/50">no saved addresses yet.</p>
      )}

      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
