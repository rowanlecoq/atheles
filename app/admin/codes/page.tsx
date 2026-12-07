"use client";

import { useEffect, useState } from "react";
import { PlusIcon, TrashIcon, CheckIcon, XMarkIcon } from "@heroicons/react/24/outline";
import type { DiscountCode } from "app/api/admin/codes/route";

type Athlete = { name: string; slug: string };

export default function AdminCodesPage() {
  const [codes, setCodes] = useState<DiscountCode[]>([]);
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [working, setWorking] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    code: "",
    title: "",
    type: "percentage" as "percentage" | "fixed",
    value: "",
    oncePer: false,
    usageLimit: "",
  });
  const [formError, setFormError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    Promise.all([
      fetch("/api/admin/codes").then((r) => r.json()),
      fetch("/api/admin/members").then((r) => r.json()),
    ])
      .then(([codesData, membersData]) => {
        if (codesData.codes) setCodes(codesData.codes);
        else setError(codesData.error ?? "failed to load codes");
        if (membersData.customers) {
          setAthletes(
            membersData.customers
              .filter((c: { tier: string; name: string }) => c.tier === "athlete")
              .map((c: { name: string }) => ({
                name: c.name,
                slug: c.name.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-"),
              })),
          );
        }
      })
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const createCode = async () => {
    setFormError(null);
    const value = parseFloat(form.value);
    if (!form.code.trim() || !form.title.trim() || isNaN(value)) {
      setFormError("fill in all fields");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/admin/codes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: form.code.toUpperCase().trim(),
          title: form.title.trim(),
          type: form.type,
          value,
          oncePer: form.oncePer,
          usageLimit: form.usageLimit ? parseInt(form.usageLimit, 10) : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) { setFormError(json.error ?? "failed to create code"); return; }
      setCodes((prev) => [...prev, json.code]);
      setForm({ code: "", title: "", type: "percentage", value: "", oncePer: false, usageLimit: "" });
      setShowForm(false);
    } finally {
      setCreating(false);
    }
  };

  const toggleActive = async (code: DiscountCode) => {
    setWorking(code.id);
    try {
      const res = await fetch(`/api/admin/codes/${encodeURIComponent(code.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !code.active }),
      });
      if (res.ok) setCodes((prev) => prev.map((c) => c.id === code.id ? { ...c, active: !c.active } : c));
    } finally {
      setWorking(null);
    }
  };

  const assignAthlete = async (code: DiscountCode, slug: string, name: string) => {
    setWorking(code.id + "-assign");
    try {
      const res = await fetch(`/api/admin/codes/${encodeURIComponent(code.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ athleteSlug: slug || null, athleteName: name || null }),
      });
      if (res.ok) {
        setCodes((prev) => prev.map((c) =>
          c.id === code.id
            ? { ...c, athleteSlug: slug || undefined, athleteName: name || undefined }
            : c,
        ));
      }
    } finally {
      setWorking(null);
    }
  };

  const deleteCode = async (id: string) => {
    setWorking(id);
    try {
      const res = await fetch(`/api/admin/codes/${encodeURIComponent(id)}`, { method: "DELETE" });
      if (res.ok) {
        setCodes((prev) => prev.filter((c) => c.id !== id));
        setConfirmDelete(null);
      }
    } finally {
      setWorking(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <div className="mb-8 flex items-start justify-between">
        <div>
          <a href="/admin" className="text-xs text-brand-grey hover:text-brand-gold">← back to dashboard</a>
          <div className="mt-3 flex items-baseline gap-3">
            <h1 className="font-heading text-2xl text-brand-gold">discount codes</h1>
            {!loading && <span className="text-sm text-brand-grey">{codes.length} total</span>}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="flex items-center gap-1.5 rounded-lg border border-brand-gold/30 bg-brand-gold/10 px-3 py-2 text-xs text-brand-gold transition-colors hover:bg-brand-gold/20"
        >
          <PlusIcon className="h-3.5 w-3.5" />
          new code
        </button>
      </div>

      {/* Create form */}
      {showForm && (
        <div className="mb-6 rounded-xl border border-brand-dark-gold/20 bg-brand-dark p-5">
          <h2 className="mb-4 text-sm font-medium text-white">create discount code</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey/60">code (shown at checkout)</label>
              <input
                type="text"
                placeholder="e.g. ROWANLECOQ10"
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                className="w-full rounded-lg border border-brand-dark-gold/20 bg-black/30 px-3 py-2 text-sm font-mono text-white placeholder:text-brand-grey/30 focus:border-brand-gold focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey/60">label (internal name)</label>
              <input
                type="text"
                placeholder="e.g. Rowan 10% off"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                className="w-full rounded-lg border border-brand-dark-gold/20 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-brand-grey/30 focus:border-brand-gold focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey/60">type</label>
              <select
                value={form.type}
                onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as "percentage" | "fixed" }))}
                className="w-full rounded-lg border border-brand-dark-gold/20 bg-black/30 px-3 py-2 text-sm text-white focus:border-brand-gold focus:outline-none"
              >
                <option value="percentage">percentage off (%)</option>
                <option value="fixed">fixed amount off ($)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey/60">
                {form.type === "percentage" ? "percentage (1–50)" : "amount ($)"}
              </label>
              <input
                type="number"
                min={1}
                max={form.type === "percentage" ? 50 : undefined}
                placeholder={form.type === "percentage" ? "10" : "5.00"}
                value={form.value}
                onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))}
                className="w-full rounded-lg border border-brand-dark-gold/20 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-brand-grey/30 focus:border-brand-gold focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey/60">usage limit (blank = unlimited)</label>
              <input
                type="number"
                min={1}
                placeholder="unlimited"
                value={form.usageLimit}
                onChange={(e) => setForm((f) => ({ ...f, usageLimit: e.target.value }))}
                className="w-full rounded-lg border border-brand-dark-gold/20 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-brand-grey/30 focus:border-brand-gold focus:outline-none"
              />
            </div>
            <div className="flex items-end">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-brand-grey">
                <input
                  type="checkbox"
                  checked={form.oncePer}
                  onChange={(e) => setForm((f) => ({ ...f, oncePer: e.target.checked }))}
                  className="rounded border-brand-dark-gold/40 bg-black/30 accent-brand-gold"
                />
                one use per customer
              </label>
            </div>
          </div>
          {formError && <p className="mt-2 text-xs text-red-400">{formError}</p>}
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={createCode}
              disabled={creating}
              className="rounded-lg bg-brand-gold/10 px-4 py-2 text-xs text-brand-gold transition-colors hover:bg-brand-gold/20 disabled:opacity-50"
            >
              {creating ? "creating…" : "create in shopify"}
            </button>
            <button
              type="button"
              onClick={() => { setShowForm(false); setFormError(null); }}
              className="rounded-lg border border-brand-dark-gold/20 px-4 py-2 text-xs text-brand-grey transition-colors hover:text-white"
            >
              cancel
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded-xl bg-white/5" />)}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4">
          <p className="text-sm text-red-400">{error}</p>
          <button onClick={load} className="mt-2 text-xs text-brand-gold hover:text-brand-light-gold">retry</button>
        </div>
      ) : codes.length === 0 ? (
        <p className="text-sm text-brand-grey">no codes yet. create one above.</p>
      ) : (
        <div className="space-y-2">
          {codes.map((c) => (
            <div key={c.id} className="rounded-xl border border-brand-dark-gold/15 bg-brand-dark p-4">
              {confirmDelete === c.id ? (
                <div className="flex items-center gap-3">
                  <p className="flex-1 text-sm text-brand-grey">
                    delete <span className="font-mono text-white">{c.code}</span> from shopify? this cannot be undone.
                  </p>
                  <button
                    type="button"
                    disabled={working === c.id}
                    onClick={() => deleteCode(c.id)}
                    className="rounded-lg bg-red-500/20 px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/30 disabled:opacity-50"
                  >
                    {working === c.id ? "deleting…" : "confirm delete"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(null)}
                    className="text-brand-grey hover:text-white"
                  >
                    <XMarkIcon className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-start gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-medium text-white">{c.code}</span>
                      <span className="rounded-full bg-brand-gold/10 px-2 py-0.5 text-[10px] text-brand-gold">
                        {c.type === "percentage" ? `${c.value}% off` : `$${c.value} off`}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] ${c.active ? "bg-green-500/10 text-green-400" : "bg-white/5 text-brand-grey/50"}`}>
                        {c.active ? "active" : "inactive"}
                      </span>
                      {c.oncePer && <span className="text-[10px] text-brand-grey/50">once/customer</span>}
                      {c.usageLimit && <span className="text-[10px] text-brand-grey/50">limit: {c.usageLimit}</span>}
                    </div>
                    <p className="mt-0.5 text-xs text-brand-grey/60">{c.title}</p>
                    <p className="mt-0.5 text-[10px] text-brand-grey/40">
                      created {new Date(c.createdAt).toLocaleDateString()}
                    </p>

                    {/* Athlete assignment */}
                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-[10px] text-brand-grey/50">athlete page:</span>
                      <select
                        value={c.athleteSlug ?? ""}
                        disabled={working === c.id + "-assign"}
                        onChange={(e) => {
                          const opt = athletes.find((a) => a.slug === e.target.value);
                          assignAthlete(c, e.target.value, opt?.name ?? "");
                        }}
                        className="rounded border border-brand-dark-gold/20 bg-brand-dark px-2 py-0.5 text-[10px] text-white focus:border-brand-gold focus:outline-none disabled:opacity-50"
                      >
                        <option value="">— none —</option>
                        {athletes.map((a) => (
                          <option key={a.slug} value={a.slug}>{a.name}</option>
                        ))}
                      </select>
                      {c.athleteSlug && (
                        <a
                          href={`/athletes/${c.athleteSlug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10px] text-brand-gold/60 hover:text-brand-gold"
                        >
                          view page ↗
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={working === c.id}
                      onClick={() => toggleActive(c)}
                      className={`rounded-lg border px-2.5 py-1.5 text-[10px] transition-colors disabled:opacity-50 ${
                        c.active
                          ? "border-brand-dark-gold/20 text-brand-grey hover:border-red-500/30 hover:text-red-400"
                          : "border-green-500/20 text-green-400/60 hover:border-green-500/40 hover:text-green-400"
                      }`}
                    >
                      {working === c.id ? "…" : c.active ? "deactivate" : "activate"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(c.id)}
                      className="rounded-lg border border-brand-dark-gold/20 p-1.5 text-brand-grey/40 transition-colors hover:border-red-500/30 hover:text-red-400"
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
