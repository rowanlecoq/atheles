"use client";

import { useEffect, useState } from "react";
import { PlusIcon, TrashIcon, XMarkIcon, PencilIcon, ClipboardDocumentIcon } from "@heroicons/react/24/outline";
import { CheckIcon } from "@heroicons/react/24/solid";
import type { DiscountCode } from "app/api/admin/codes/route";

type Athlete = { name: string; slug: string };

const TIERS = ["BRONZE", "SILVER", "GOLD", "PLATINUM", "CHAMPION", "ATHLETE", "ADMIN"] as const;

export default function AdminCodesPage() {
  const [codes, setCodes] = useState<DiscountCode[]>([]);
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [working, setWorking] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const [form, setForm] = useState({
    code: "",
    title: "",
    type: "percentage" as "percentage" | "fixed",
    value: "",
    oncePer: false,
    usageLimit: "",
  });
  const [formError, setFormError] = useState<string | null>(null);

  const [editDraft, setEditDraft] = useState<{
    code: string;
    title: string;
    type: "percentage" | "fixed" | "other";
    value: string;
    oncePer: boolean;
    usageLimit: string;
    allowedTiers: string[];
  }>({ code: "", title: "", type: "percentage", value: "", oncePer: false, usageLimit: "", allowedTiers: [] });
  const [editError, setEditError] = useState<string | null>(null);
  const [editSaving, setEditSaving] = useState(false);

  const load = () => {
    setLoading(true);
    setError(null);
    Promise.all([
      fetch("/api/admin/codes").then((r) => r.json()),
      fetch("/api/admin/members").then((r) => r.json()),
      fetch("/api/admin/athletes").then((r) => r.json()),
    ])
      .then(([codesData, membersData, athletesData]) => {
        if (codesData.codes) setCodes(codesData.codes);
        else setError(codesData.error ?? "failed to load codes");

        // Build athlete list from both sources so manually-added profiles appear
        const seen = new Set<string>();
        const list: Athlete[] = [];

        // Athletes metafield is the source of truth for who has a profile page
        if (Array.isArray(athletesData?.athletes)) {
          for (const a of athletesData.athletes as { name: string; slug?: string }[]) {
            const slug = a.slug || a.name.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-");
            if (!seen.has(slug)) { seen.add(slug); list.push({ name: a.name, slug }); }
          }
        }

        // Also include Shopify athlete-tier customers not already in the metafield
        if (Array.isArray(membersData?.customers)) {
          for (const c of membersData.customers.filter((x: { tier: string }) => x.tier === "athlete") as { name: string }[]) {
            const slug = c.name.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-");
            if (!seen.has(slug)) { seen.add(slug); list.push({ name: c.name, slug }); }
          }
        }

        setAthletes(list);
      })
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openEdit = (c: DiscountCode) => {
    setEditId(c.id);
    setEditError(null);
    setEditDraft({
      code: c.code,
      title: c.title,
      type: c.type === "other" ? "percentage" : c.type,
      value: String(c.value),
      oncePer: c.oncePer,
      usageLimit: c.usageLimit != null ? String(c.usageLimit) : "",
      allowedTiers: c.allowedTiers ?? [],
    });
  };

  const saveEdit = async (c: DiscountCode) => {
    setEditError(null);
    const payload: Record<string, unknown> = {};

    if (editDraft.code !== c.code) {
      if (!/^[A-Z0-9_-]{3,30}$/.test(editDraft.code.toUpperCase())) {
        setEditError("code must be 3–30 characters (letters, numbers, - _)");
        return;
      }
      payload.newCode = editDraft.code.toUpperCase();
      payload.codeNodeId = c.codeNodeId;
    }
    if (editDraft.title !== c.title) payload.title = editDraft.title;
    const newValue = parseFloat(editDraft.value);
    if (!isNaN(newValue) && (newValue !== c.value || editDraft.type !== c.type)) {
      payload.value = newValue;
      payload.type = editDraft.type;
    }
    if (editDraft.oncePer !== c.oncePer) payload.oncePer = editDraft.oncePer;
    const newLimit = editDraft.usageLimit ? parseInt(editDraft.usageLimit, 10) : null;
    if (newLimit !== c.usageLimit) payload.usageLimit = newLimit;

    const tiersChanged =
      JSON.stringify([...editDraft.allowedTiers].sort()) !==
      JSON.stringify([...(c.allowedTiers ?? [])].sort());
    if (tiersChanged) payload.allowedTiers = editDraft.allowedTiers;

    if (Object.keys(payload).length === 0) {
      setEditId(null);
      return;
    }

    setEditSaving(true);
    try {
      const res = await fetch(`/api/admin/codes/${encodeURIComponent(c.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) { setEditError(json.error ?? "failed to save"); return; }

      setCodes((prev) => prev.map((x) =>
        x.id === c.id
          ? {
              ...x,
              code: payload.newCode ? String(payload.newCode) : x.code,
              title: payload.title !== undefined ? String(payload.title) : x.title,
              value: payload.value !== undefined ? (payload.value as number) : x.value,
              type: payload.type !== undefined ? (payload.type as DiscountCode["type"]) : x.type,
              oncePer: payload.oncePer !== undefined ? (payload.oncePer as boolean) : x.oncePer,
              usageLimit: "usageLimit" in payload ? (payload.usageLimit as number | null) : x.usageLimit,
              allowedTiers: payload.allowedTiers !== undefined ? (payload.allowedTiers as string[]) : x.allowedTiers,
            }
          : x,
      ));
      setEditId(null);
    } finally {
      setEditSaving(false);
    }
  };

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

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(code);
      setTimeout(() => setCopied(null), 1500);
    });
  };

  const toggleTier = (tier: string) => {
    setEditDraft((d) => ({
      ...d,
      allowedTiers: d.allowedTiers.includes(tier)
        ? d.allowedTiers.filter((t) => t !== tier)
        : [...d.allowedTiers, tier],
    }));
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
            <div key={c.id} className="rounded-xl border border-brand-dark-gold/15 bg-brand-dark">
              {confirmDelete === c.id ? (
                <div className="flex items-center gap-3 p-4">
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
                <>
                  <div className="flex flex-wrap items-start gap-4 p-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-medium text-white">{c.code}</span>
                        <button
                          type="button"
                          onClick={() => copyCode(c.code)}
                          title="copy code"
                          className="text-brand-grey/40 transition-colors hover:text-brand-gold"
                        >
                          {copied === c.code
                            ? <CheckIcon className="h-3.5 w-3.5 text-green-400" />
                            : <ClipboardDocumentIcon className="h-3.5 w-3.5" />
                          }
                        </button>
                        <span className="rounded-full bg-brand-gold/10 px-2 py-0.5 text-[10px] text-brand-gold">
                          {c.type === "percentage" ? `${c.value}% off` : `$${c.value} off`}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] ${c.active ? "bg-green-500/10 text-green-400" : "bg-white/5 text-brand-grey/50"}`}>
                          {c.active ? "active" : "inactive"}
                        </span>
                        {c.oncePer && <span className="text-[10px] text-brand-grey/50">once/customer</span>}
                        {c.usageLimit != null && <span className="text-[10px] text-brand-grey/50">limit: {c.usageLimit}</span>}
                        <span className="text-[10px] text-brand-grey/40">used: {c.usageCount}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-brand-grey/60">{c.title}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2">
                        <p className="text-[10px] text-brand-grey/40">
                          created {new Date(c.createdAt).toLocaleDateString()}
                        </p>
                        {c.allowedTiers && c.allowedTiers.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {c.allowedTiers.map((t) => (
                              <span key={t} className="rounded-full bg-brand-gold/5 px-1.5 py-0 text-[9px] text-brand-gold/60">
                                {t.toLowerCase()}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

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
                        onClick={() => editId === c.id ? setEditId(null) : openEdit(c)}
                        className={`rounded-lg border p-1.5 transition-colors ${
                          editId === c.id
                            ? "border-brand-gold/40 text-brand-gold"
                            : "border-brand-dark-gold/20 text-brand-grey/40 hover:border-brand-gold/30 hover:text-brand-gold"
                        }`}
                        title="edit"
                      >
                        <PencilIcon className="h-3.5 w-3.5" />
                      </button>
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

                  {/* Inline edit panel */}
                  {editId === c.id && (
                    <div className="border-t border-brand-dark-gold/15 px-4 pb-4 pt-3">
                      <p className="mb-3 text-[10px] uppercase tracking-wider text-brand-grey/40">edit code</p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey/60">code string</label>
                          <input
                            type="text"
                            value={editDraft.code}
                            onChange={(e) => setEditDraft((d) => ({ ...d, code: e.target.value.toUpperCase() }))}
                            className="w-full rounded-lg border border-brand-dark-gold/20 bg-black/30 px-3 py-2 text-sm font-mono text-white placeholder:text-brand-grey/30 focus:border-brand-gold focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey/60">label (internal)</label>
                          <input
                            type="text"
                            value={editDraft.title}
                            onChange={(e) => setEditDraft((d) => ({ ...d, title: e.target.value }))}
                            className="w-full rounded-lg border border-brand-dark-gold/20 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-brand-grey/30 focus:border-brand-gold focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey/60">type</label>
                          <select
                            value={editDraft.type}
                            onChange={(e) => setEditDraft((d) => ({ ...d, type: e.target.value as "percentage" | "fixed" }))}
                            className="w-full rounded-lg border border-brand-dark-gold/20 bg-black/30 px-3 py-2 text-sm text-white focus:border-brand-gold focus:outline-none"
                          >
                            <option value="percentage">percentage off (%)</option>
                            <option value="fixed">fixed amount off ($)</option>
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey/60">
                            {editDraft.type === "percentage" ? "percentage (1–50)" : "amount ($)"}
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={editDraft.type === "percentage" ? 50 : undefined}
                            value={editDraft.value}
                            onChange={(e) => setEditDraft((d) => ({ ...d, value: e.target.value }))}
                            className="w-full rounded-lg border border-brand-dark-gold/20 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-brand-grey/30 focus:border-brand-gold focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey/60">usage limit (blank = unlimited)</label>
                          <input
                            type="number"
                            min={1}
                            placeholder="unlimited"
                            value={editDraft.usageLimit}
                            onChange={(e) => setEditDraft((d) => ({ ...d, usageLimit: e.target.value }))}
                            className="w-full rounded-lg border border-brand-dark-gold/20 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-brand-grey/30 focus:border-brand-gold focus:outline-none"
                          />
                        </div>
                        <div className="flex items-end">
                          <label className="flex cursor-pointer items-center gap-2 text-sm text-brand-grey">
                            <input
                              type="checkbox"
                              checked={editDraft.oncePer}
                              onChange={(e) => setEditDraft((d) => ({ ...d, oncePer: e.target.checked }))}
                              className="rounded border-brand-dark-gold/40 bg-black/30 accent-brand-gold"
                            />
                            one use per customer
                          </label>
                        </div>
                      </div>

                      <div className="mt-3">
                        <label className="mb-2 block text-[10px] uppercase tracking-wider text-brand-grey/60">
                          restrict to tiers (blank = all tiers)
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {TIERS.map((tier) => {
                            const on = editDraft.allowedTiers.includes(tier);
                            return (
                              <button
                                key={tier}
                                type="button"
                                onClick={() => toggleTier(tier)}
                                className={`rounded-full border px-2.5 py-1 text-[10px] transition-colors ${
                                  on
                                    ? "border-brand-gold/50 bg-brand-gold/10 text-brand-gold"
                                    : "border-brand-dark-gold/20 text-brand-grey/50 hover:border-brand-gold/30 hover:text-brand-grey"
                                }`}
                              >
                                {tier.toLowerCase()}
                              </button>
                            );
                          })}
                        </div>
                        {editDraft.allowedTiers.length === 0 && (
                          <p className="mt-1 text-[10px] text-brand-grey/30">all tiers can use this code</p>
                        )}
                      </div>

                      {editError && <p className="mt-2 text-xs text-red-400">{editError}</p>}
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => saveEdit(c)}
                          disabled={editSaving}
                          className="rounded-lg bg-brand-gold/10 px-4 py-2 text-xs text-brand-gold transition-colors hover:bg-brand-gold/20 disabled:opacity-50"
                        >
                          {editSaving ? "saving…" : "save changes"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditId(null)}
                          className="rounded-lg border border-brand-dark-gold/20 px-4 py-2 text-xs text-brand-grey transition-colors hover:text-white"
                        >
                          cancel
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
