"use client";

import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import type { Offer } from "@/lib/types";
import { formatTime } from "@/lib/hours";
import { formatPrice } from "@/lib/whatsapp";
import { getBrowserSupabase } from "@/lib/supabase-browser";
import { inputClass } from "@/components/admin/ui";

export type AdminOffer = Offer & { is_active: boolean };
export type PickerDish = { id: string; name: string; price: number; category: string; subcategory: string | null };

type Kind = "percent" | "bogo" | "combo" | "none";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const KINDS: { id: Kind; label: string; hint: string }[] = [
  { id: "percent", label: "% off the bill", hint: "e.g. 15% off everything" },
  { id: "bogo", label: "Buy 1 get 1 free", hint: "on the dishes you pick" },
  { id: "combo", label: "Combo price", hint: "pick dishes, set one price" },
  { id: "none", label: "No code", hint: "just show it on the website" },
];

/** Everything on the offer form, as the owner types it. */
type Draft = {
  id: string | null;
  title: string;
  description: string;
  badge: string;
  code: string;
  validUntil: string;
  isActive: boolean;
  kind: Kind;
  value: string;
  itemIds: string[];
  itemLabel: string;
  days: number[];
  allDay: boolean;
  start: string;
  end: string;
};

const emptyDraft: Draft = {
  id: null,
  title: "",
  description: "",
  badge: "",
  code: "",
  validUntil: "",
  isActive: true,
  kind: "percent",
  value: "",
  itemIds: [],
  itemLabel: "",
  days: [],
  allDay: true,
  start: "17:00",
  end: "20:00",
};

const toDraft = (o: AdminOffer): Draft => ({
  id: o.id,
  title: o.title,
  description: o.description ?? "",
  badge: o.badge ?? "",
  code: o.code ?? "",
  validUntil: o.valid_until ?? "",
  isActive: o.is_active,
  kind: o.discount_kind ?? "none",
  value: o.discount_value == null ? "" : String(o.discount_value),
  itemIds: o.item_ids ?? [],
  itemLabel: o.item_label ?? "",
  days: o.days_of_week ?? [],
  allDay: !o.starts_at || !o.ends_at,
  start: o.starts_at?.slice(0, 5) ?? "17:00",
  end: o.ends_at?.slice(0, 5) ?? "20:00",
});

/** "cold coffees" when every picked dish shares a subcategory, otherwise their names. */
function describeDishes(picked: PickerDish[], kind: Kind) {
  if (!picked.length) return "";
  const sub = picked[0].subcategory;
  if (kind === "bogo" && picked.length > 1 && sub && picked.every((d) => d.subcategory === sub)) {
    return `${sub.toLowerCase()}s`;
  }
  const names = picked.map((d) => d.name);
  const text = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
  return kind === "combo" ? `a ${text}`.replace(/ and /g, " and a ") : text;
}

function summary(o: AdminOffer) {
  const days = o.days_of_week?.length ? o.days_of_week.map((d) => DAYS[d]).join(", ") : "Every day";
  const time = o.starts_at && o.ends_at ? `${formatTime(o.starts_at)}–${formatTime(o.ends_at)}` : "all day";
  return `${days} · ${time}`;
}

export function OffersEditor({
  cafeId,
  offers,
  dishes,
  onSaved,
}: {
  cafeId: string;
  offers: AdminOffer[];
  dishes: PickerDish[];
  onSaved: () => Promise<void>;
}) {
  const supabase = getBrowserSupabase();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const flash = (text: string) => {
    setNotice(text);
    setTimeout(() => setNotice((n) => (n === text ? null : n)), 3000);
  };

  const toggleActive = async (o: AdminOffer) => {
    setBusyId(o.id);
    const { error } = await supabase.from("offers").update({ is_active: !o.is_active }).eq("id", o.id);
    if (!error) await onSaved();
    setBusyId(null);
    flash(
      error ? "Couldn't update. Please try again." : o.is_active ? "Hidden from the website" : "Showing on the website",
    );
  };

  const remove = async (o: AdminOffer) => {
    if (!window.confirm(`Delete "${o.title}"? Customers won't be able to use ${o.code ?? "it"} any more.`)) return;
    setBusyId(o.id);
    const { error } = await supabase.from("offers").delete().eq("id", o.id);
    if (!error) await onSaved();
    setBusyId(null);
    flash(error ? "Couldn't delete. Please try again." : "Offer deleted");
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-latte/60">
          {offers.length} offer{offers.length === 1 ? "" : "s"} · changes show on the website right away
        </p>
        <button
          onClick={() => setDraft(emptyDraft)}
          className="flex shrink-0 items-center gap-1.5 rounded-full bg-honey px-4 py-2.5 text-sm font-medium text-espresso"
        >
          <Plus className="h-4 w-4" /> New offer
        </button>
      </div>

      <ul className="mt-5 space-y-3">
        {offers.map((o) => (
          <li
            key={o.id}
            className={`rounded-2xl border p-4 transition-opacity ${o.is_active ? "border-honey/25 bg-roast/60" : "border-latte/10 opacity-60"}`}
          >
            <div className="flex items-start gap-3">
              <span className="min-w-14 font-display text-xl text-honey italic">{o.badge || "—"}</span>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-foam">{o.title}</p>
                <p className="mt-0.5 text-xs text-latte/60">
                  {o.code ? <span className="font-mono tracking-wider text-latte/80">{o.code}</span> : "No code"} ·{" "}
                  {summary(o)}
                  {o.valid_until && ` · till ${o.valid_until}`}
                </p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                onClick={() => toggleActive(o)}
                disabled={busyId === o.id}
                role="switch"
                aria-checked={o.is_active}
                aria-label={`Show ${o.title} on the website`}
                className="flex items-center gap-2 rounded-full border border-latte/15 py-1.5 pr-3 pl-1.5 text-xs text-latte/80"
              >
                <span
                  className={`relative h-5 w-9 rounded-full transition-colors ${o.is_active ? "bg-veg" : "bg-latte/25"}`}
                >
                  <span
                    className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${o.is_active ? "left-[1.1rem]" : "left-0.5"}`}
                  />
                </span>
                {o.is_active ? "Live" : "Hidden"}
              </button>
              <button
                onClick={() => setDraft(toDraft(o))}
                className="flex items-center gap-1.5 rounded-full border border-latte/15 px-3 py-1.5 text-xs text-latte/80 hover:text-honey"
              >
                <Pencil className="h-3.5 w-3.5" /> Edit
              </button>
              <button
                onClick={() => remove(o)}
                disabled={busyId === o.id}
                aria-label={`Delete ${o.title}`}
                className="ml-auto rounded-full p-2 text-latte/50 hover:text-[#f0a58a]"
              >
                {busyId === o.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              </button>
            </div>
          </li>
        ))}
      </ul>

      <AnimatePresence>
        {notice && (
          <motion.p
            role="status"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 left-1/2 z-[90] flex -translate-x-1/2 items-center gap-2 rounded-full border border-veg/40 bg-roast px-5 py-3 text-sm text-foam shadow-2xl"
          >
            <Check className="h-4 w-4 text-veg" /> {notice}
          </motion.p>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {draft && (
          <OfferForm
            key={draft.id ?? "new"}
            initial={draft}
            cafeId={cafeId}
            dishes={dishes}
            onClose={() => setDraft(null)}
            onSaved={async (isNew) => {
              await onSaved();
              setDraft(null);
              flash(isNew ? "Offer added to the website" : "Offer updated on the website");
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm text-latte/85">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-latte/45">{hint}</span>}
    </label>
  );
}

function OfferForm({
  initial,
  cafeId,
  dishes,
  onClose,
  onSaved,
}: {
  initial: Draft;
  cafeId: string;
  dishes: PickerDish[];
  onClose: () => void;
  onSaved: (isNew: boolean) => Promise<void>;
}) {
  const supabase = getBrowserSupabase();
  const [d, setD] = useState<Draft>(initial);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setD((prev) => ({ ...prev, [key]: value }));

  const picked = useMemo(() => dishes.filter((x) => d.itemIds.includes(x.id)), [dishes, d.itemIds]);
  const autoLabel = describeDishes(picked, d.kind);
  const needsDishes = d.kind === "bogo" || d.kind === "combo";
  const comboRegular = picked.reduce((sum, x) => sum + x.price, 0);

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const groups = new Map<string, PickerDish[]>();
    for (const dish of dishes) {
      if (q && !`${dish.name} ${dish.category} ${dish.subcategory ?? ""}`.toLowerCase().includes(q)) continue;
      groups.set(dish.category, [...(groups.get(dish.category) ?? []), dish]);
    }
    return [...groups];
  }, [dishes, query]);

  const suggestedBadge =
    d.kind === "percent" && d.value
      ? `${d.value}% OFF`
      : d.kind === "bogo"
        ? "BOGO"
        : d.kind === "combo" && d.value
          ? `₹${d.value}`
          : "";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const code = d.code.trim().toUpperCase();
    const value = Number(d.value);
    const problem = !d.title.trim()
      ? "Give the offer a name."
      : d.kind !== "none" && !/^[A-Z0-9]{3,20}$/.test(code)
        ? "The coupon code needs 3–20 letters or numbers, no spaces."
        : d.kind === "percent" && !(value >= 1 && value <= 90)
          ? "The discount should be between 1% and 90%."
          : d.kind === "bogo" && picked.length < 1
            ? "Pick at least one dish for buy-one-get-one."
            : d.kind === "combo" && picked.length < 2
              ? "Pick at least two dishes for the combo."
              : d.kind === "combo" && !(value > 0 && value < comboRegular)
                ? `The combo price should be less than ${formatPrice(comboRegular)} (the dishes' normal total).`
                : !d.allDay && d.start >= d.end
                  ? "The end time should be after the start time."
                  : null;
    if (problem) return setError(problem);

    const row = {
      cafe_id: cafeId,
      title: d.title.trim(),
      description: d.description.trim() || null,
      badge: d.badge.trim() || suggestedBadge || null,
      code: code || null,
      valid_until: d.validUntil || null,
      is_active: d.isActive,
      discount_kind: d.kind === "none" ? null : d.kind,
      discount_value: d.kind === "percent" || d.kind === "combo" ? value : null,
      item_ids: needsDishes ? d.itemIds : [],
      item_label: needsDishes ? (d.itemLabel.trim() || autoLabel).slice(0, 80) : null,
      days_of_week: d.days.length && d.days.length < 7 ? [...d.days].sort() : null,
      starts_at: d.allDay ? null : d.start,
      ends_at: d.allDay ? null : d.end,
    };

    setBusy(true);
    setError(null);
    const { error } = d.id
      ? await supabase.from("offers").update(row).eq("id", d.id)
      : await supabase.from("offers").insert(row);
    if (error) {
      setBusy(false);
      return setError(
        error.code === "23505" ? `Another offer already uses the code ${code}.` : "Couldn't save. Please try again.",
      );
    }
    await onSaved(!d.id);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
    >
      <motion.form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        initial={{ y: 40 }}
        animate={{ y: 0 }}
        exit={{ y: 40 }}
        role="dialog"
        aria-label={d.id ? "Edit offer" : "New offer"}
        className="flex max-h-[94svh] w-full max-w-xl flex-col rounded-t-3xl border border-latte/10 bg-roast sm:rounded-3xl"
      >
        <header className="flex items-center justify-between border-b border-latte/10 px-5 py-4">
          <h2 className="font-display text-2xl text-foam">{d.id ? "Edit offer" : "New offer"}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-2 text-latte/70 hover:text-foam"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <Field label="Offer name">
            <input
              value={d.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="e.g. Student Saturdays"
              maxLength={60}
              className={inputClass}
            />
          </Field>
          <Field label="Description (shown on the coupon)">
            <textarea
              value={d.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder="e.g. 15% off your whole bill every Saturday."
              rows={2}
              maxLength={200}
              className={inputClass}
            />
          </Field>

          <fieldset>
            <legend className="mb-2 text-sm text-latte/85">Type of offer</legend>
            <div className="grid grid-cols-2 gap-2">
              {KINDS.map((k) => (
                <button
                  type="button"
                  key={k.id}
                  onClick={() => set("kind", k.id)}
                  aria-pressed={d.kind === k.id}
                  className={`rounded-2xl border p-3 text-left transition-colors ${
                    d.kind === k.id ? "border-honey bg-honey/10" : "border-latte/15 hover:border-latte/30"
                  }`}
                >
                  <span className="block text-sm font-medium text-foam">{k.label}</span>
                  <span className="block text-xs text-latte/55">{k.hint}</span>
                </button>
              ))}
            </div>
          </fieldset>

          {d.kind === "percent" && (
            <Field label="Discount (%)">
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={90}
                value={d.value}
                onChange={(e) => set("value", e.target.value)}
                placeholder="15"
                className={inputClass}
              />
            </Field>
          )}

          {needsDishes && (
            <fieldset>
              <legend className="mb-1 text-sm text-latte/85">
                {d.kind === "bogo"
                  ? "Which dishes are buy-one-get-one?"
                  : "Which dishes are in the combo? (one of each)"}
              </legend>
              <p className="mb-2 text-xs text-latte/50">
                {picked.length ? `${picked.length} picked: ${picked.map((p) => p.name).join(", ")}` : "None picked yet"}
              </p>
              <div className="relative mb-2">
                <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-latte/40" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search dishes"
                  aria-label="Search dishes"
                  className={`${inputClass} pl-10`}
                />
              </div>
              <div className="max-h-64 space-y-4 overflow-y-auto rounded-2xl border border-latte/10 p-3">
                {grouped.map(([category, list]) => (
                  <div key={category}>
                    <p className="mb-1 text-xs tracking-[0.2em] text-honey/70 uppercase">{category}</p>
                    {list.map((dish) => {
                      const on = d.itemIds.includes(dish.id);
                      return (
                        <label
                          key={dish.id}
                          className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-latte/5"
                        >
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() =>
                              set("itemIds", on ? d.itemIds.filter((x) => x !== dish.id) : [...d.itemIds, dish.id])
                            }
                            className="h-4 w-4 accent-[#e6b15e]"
                          />
                          <span className="flex-1 text-sm text-latte/90">
                            {dish.name}
                            {dish.subcategory && <span className="text-latte/40"> · {dish.subcategory}</span>}
                          </span>
                          <span className="text-xs text-latte/50 tabular-nums">{formatPrice(dish.price)}</span>
                        </label>
                      );
                    })}
                  </div>
                ))}
                {!grouped.length && <p className="text-sm text-latte/50">No dishes match “{query}”.</p>}
              </div>
              <div className="mt-3">
                <Field
                  label="Dishes in words (for customer messages)"
                  hint={`Used like: “Add ${d.itemLabel.trim() || autoLabel || "…"} to your cart”`}
                >
                  <input
                    value={d.itemLabel}
                    onChange={(e) => set("itemLabel", e.target.value)}
                    placeholder={autoLabel || "e.g. cold coffees"}
                    maxLength={80}
                    className={inputClass}
                  />
                </Field>
              </div>
            </fieldset>
          )}

          {d.kind === "combo" && (
            <Field
              label="Combo price (₹)"
              hint={picked.length ? `Normally ${formatPrice(comboRegular)} for one of each` : undefined}
            >
              <input
                type="number"
                inputMode="numeric"
                min={1}
                value={d.value}
                onChange={(e) => set("value", e.target.value)}
                placeholder="69"
                className={inputClass}
              />
            </Field>
          )}

          {d.kind !== "none" && (
            <Field label="Coupon code" hint="Customers copy this and paste it in the cart.">
              <input
                value={d.code}
                onChange={(e) => set("code", e.target.value.toUpperCase().replace(/\s/g, ""))}
                placeholder="e.g. STUDENT15"
                maxLength={20}
                autoCapitalize="characters"
                className={`${inputClass} font-mono tracking-widest`}
              />
            </Field>
          )}

          <fieldset>
            <legend className="mb-2 text-sm text-latte/85">Which days?</legend>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((name, i) => {
                const on = d.days.includes(i);
                return (
                  <button
                    type="button"
                    key={name}
                    onClick={() => set("days", on ? d.days.filter((x) => x !== i) : [...d.days, i])}
                    aria-pressed={on}
                    className={`h-10 w-12 rounded-full border text-sm ${on ? "border-honey bg-honey text-espresso" : "border-latte/20 text-latte/80"}`}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-xs text-latte/45">
              {d.days.length === 0 || d.days.length === 7
                ? "Every day (tap days to limit it)"
                : `Only on ${[...d.days]
                    .sort()
                    .map((x) => DAYS[x])
                    .join(", ")}`}
            </p>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-sm text-latte/85">What time?</legend>
            <div className="flex gap-2">
              {[true, false].map((allDay) => (
                <button
                  type="button"
                  key={String(allDay)}
                  onClick={() => set("allDay", allDay)}
                  aria-pressed={d.allDay === allDay}
                  className={`rounded-full border px-4 py-2 text-sm ${d.allDay === allDay ? "border-honey bg-honey/10 text-honey" : "border-latte/20 text-latte/80"}`}
                >
                  {allDay ? "All day" : "Set hours"}
                </button>
              ))}
            </div>
            {!d.allDay && (
              <div className="mt-3 grid grid-cols-2 gap-3">
                <Field label="From">
                  <input
                    type="time"
                    value={d.start}
                    onChange={(e) => set("start", e.target.value)}
                    className={inputClass}
                  />
                </Field>
                <Field label="Till">
                  <input
                    type="time"
                    value={d.end}
                    onChange={(e) => set("end", e.target.value)}
                    className={inputClass}
                  />
                </Field>
              </div>
            )}
          </fieldset>

          <div className="grid grid-cols-2 gap-3">
            <Field
              label="Big label on the coupon"
              hint={suggestedBadge ? `Leave empty for “${suggestedBadge}”` : undefined}
            >
              <input
                value={d.badge}
                onChange={(e) => set("badge", e.target.value)}
                placeholder={suggestedBadge || "e.g. 15% OFF"}
                maxLength={12}
                className={inputClass}
              />
            </Field>
            <Field label="Valid till (optional)">
              <input
                type="date"
                value={d.validUntil}
                onChange={(e) => set("validUntil", e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>

          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={d.isActive}
              onChange={(e) => set("isActive", e.target.checked)}
              className="h-5 w-5 accent-[#e6b15e]"
            />
            <span className="text-sm text-latte/85">Show this offer on the website</span>
          </label>
        </div>

        <footer className="border-t border-latte/10 px-5 py-4">
          {error && (
            <p role="alert" className="mb-3 text-sm text-[#f0a58a]">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-honey py-3.5 font-medium text-espresso disabled:opacity-60"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {d.id ? "Save changes" : "Add offer"}
          </button>
        </footer>
      </motion.form>
    </motion.div>
  );
}
