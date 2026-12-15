"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, Pencil, Plus, Search, Star, Trash2, X } from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase-browser";
import { formatPrice } from "@/lib/whatsapp";
import { inputClass } from "@/components/admin/ui";
import { Field } from "@/components/admin/OffersEditor";

type Category = { id: string; name: string };
type Dish = {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  subcategory: string | null;
  price: number;
  image_url: string | null;
  is_veg: boolean;
  is_bestseller: boolean;
  is_available: boolean;
  sort_order: number;
};

/** Everything on the dish form, as the owner types it. */
type Draft = {
  id: string | null;
  name: string;
  price: string;
  categoryId: string;
  subcategory: string;
  description: string;
  isVeg: boolean;
  isBestseller: boolean;
  isAvailable: boolean;
  image: string | null;
};

const toDraft = (d: Dish): Draft => ({
  id: d.id,
  name: d.name,
  price: String(d.price),
  categoryId: d.category_id,
  subcategory: d.subcategory ?? "",
  description: d.description ?? "",
  isVeg: d.is_veg,
  isBestseller: d.is_bestseller,
  isAvailable: d.is_available,
  image: d.image_url,
});

const newDraft = (categoryId: string): Draft => ({
  id: null,
  name: "",
  price: "",
  categoryId,
  subcategory: "",
  description: "",
  isVeg: true,
  isBestseller: false,
  isAvailable: true,
  image: null,
});

const MAX_PRICE = 9999;

/**
 * The owner's menu: change prices, mark dishes sold out for the day, add new dishes or remove old ones.
 * Every change shows on the website straight away.
 */
export function MenuEditor({ cafeId, onSaved }: { cafeId: string; onSaved: () => Promise<void> }) {
  const supabase = getBrowserSupabase();
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [cats, items] = await Promise.all([
      supabase.from("menu_categories").select("id, name").eq("cafe_id", cafeId).order("sort_order"),
      supabase
        .from("menu_items")
        .select(
          "id, category_id, name, description, subcategory, price, image_url, is_veg, is_bestseller, is_available, sort_order",
        )
        .eq("cafe_id", cafeId)
        .order("sort_order"),
    ]);
    if (cats.error || items.error) return setLoadError(true);
    setLoadError(false);
    setCategories(cats.data);
    setDishes(items.data.map((i) => ({ ...i, price: Number(i.price) })));
  }, [supabase, cafeId]);

  useEffect(() => {
    // Loading is async; state is only set once the data arrives.
    const run = async () => load();
    run();
  }, [load]);

  const flash = (text: string) => {
    setNotice(text);
    window.setTimeout(() => setNotice(null), 2600);
  };

  const afterChange = async (text: string) => {
    await load();
    flash(text);
    await onSaved();
  };

  /** Sold out for today, or back on the menu: one tap, saved straight away. */
  const toggleAvailable = async (dish: Dish) => {
    setBusyId(dish.id);
    const next = !dish.is_available;
    setDishes((list) => list.map((d) => (d.id === dish.id ? { ...d, is_available: next } : d)));
    const { error } = await supabase.from("menu_items").update({ is_available: next }).eq("id", dish.id);
    setBusyId(null);
    if (error) {
      setDishes((list) => list.map((d) => (d.id === dish.id ? { ...d, is_available: !next } : d)));
      return flash("Couldn't save. Please try again.");
    }
    flash(next ? `${dish.name} is back on the menu` : `${dish.name} marked sold out`);
    await onSaved();
  };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (categories ?? [])
      .filter((c) => filter === "all" || c.id === filter)
      .map((c) => ({
        category: c,
        dishes: dishes.filter(
          (d) =>
            d.category_id === c.id &&
            (!q || `${d.name} ${d.subcategory ?? ""} ${d.description ?? ""}`.toLowerCase().includes(q)),
        ),
      }))
      .filter((g) => g.dishes.length > 0 || (!q && filter !== "all"));
  }, [categories, dishes, filter, query]);

  if (loadError) {
    return (
      <p className="rounded-2xl border border-latte/15 p-5 text-latte/80">
        Couldn&apos;t load the menu. Check your internet and refresh.
      </p>
    );
  }
  if (!categories) {
    return (
      <div className="grid h-40 place-items-center text-latte/60">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  const soldOut = dishes.filter((d) => !d.is_available).length;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl text-foam">Your menu</h2>
          <p className="mt-1 text-sm text-latte/60">
            {dishes.length} dishes{soldOut > 0 && ` · ${soldOut} sold out`} · changes show on the website straight away
          </p>
        </div>
        <button
          onClick={() => setDraft(newDraft(filter === "all" ? categories[0]?.id : filter))}
          disabled={categories.length === 0}
          className="flex items-center gap-2 rounded-full bg-honey px-5 py-3 text-sm font-medium text-espresso disabled:opacity-50"
        >
          <Plus className="h-4 w-4" /> Add dish
        </button>
      </div>

      <div className="relative mt-5">
        <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-latte/40" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search dishes"
          aria-label="Search dishes"
          className={`${inputClass} pl-11`}
        />
      </div>

      <div
        className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
        role="group"
        aria-label="Category"
      >
        {[{ id: "all", name: "All" }, ...categories].map((c) => (
          <button
            key={c.id}
            onClick={() => setFilter(c.id)}
            aria-pressed={filter === c.id}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs transition-colors ${
              filter === c.id ? "border-honey bg-honey/15 text-honey" : "border-latte/15 text-latte/70 hover:text-foam"
            }`}
          >
            {c.name}
            {c.id !== "all" && (
              <span className="ml-1 text-latte/40">{dishes.filter((d) => d.category_id === c.id).length}</span>
            )}
          </button>
        ))}
      </div>

      {visible.length === 0 && <p className="mt-8 text-center text-sm text-latte/55">No dishes match “{query}”.</p>}

      {visible.map(({ category, dishes: list }) => (
        <section key={category.id} className="mt-6">
          <h3 className="mb-2 text-xs tracking-[0.25em] text-honey/80 uppercase">{category.name}</h3>
          {list.length === 0 && <p className="text-sm text-latte/50">No dishes yet. Tap “Add dish”.</p>}
          <ul className="divide-y divide-latte/10 overflow-hidden rounded-2xl border border-latte/10 bg-roast/40">
            {list.map((dish) => (
              <li
                key={dish.id}
                className={`flex items-center gap-3 px-4 py-3 ${dish.is_available ? "" : "bg-black/20"}`}
              >
                <span
                  aria-label={dish.is_veg ? "Veg" : "Non-veg"}
                  className={`grid h-4 w-4 shrink-0 place-items-center rounded-[3px] border ${
                    dish.is_veg ? "border-veg" : "border-nonveg"
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${dish.is_veg ? "bg-veg" : "bg-nonveg"}`} />
                </span>
                <button
                  onClick={() => setDraft(toDraft(dish))}
                  className="min-w-0 flex-1 text-left"
                  aria-label={`Edit ${dish.name}`}
                >
                  <span className={`block truncate ${dish.is_available ? "text-foam" : "text-latte/50 line-through"}`}>
                    {dish.name}
                    {dish.is_bestseller && (
                      <Star className="ml-1.5 inline h-3.5 w-3.5 fill-honey text-honey" aria-label="Bestseller" />
                    )}
                  </span>
                  <span className="block truncate text-xs text-latte/50">
                    {formatPrice(dish.price)}
                    {dish.subcategory && ` · ${dish.subcategory}`}
                  </span>
                </button>
                <button
                  onClick={() => toggleAvailable(dish)}
                  disabled={busyId === dish.id}
                  role="switch"
                  aria-checked={dish.is_available}
                  aria-label={`${dish.name} available today`}
                  className="flex shrink-0 items-center gap-2 rounded-full py-1.5 pl-1.5 text-xs text-latte/70"
                >
                  <span
                    className={`relative h-5 w-9 rounded-full transition-colors ${dish.is_available ? "bg-veg" : "bg-latte/25"}`}
                  >
                    <span
                      className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${dish.is_available ? "left-[1.1rem]" : "left-0.5"}`}
                    />
                  </span>
                  <span className="w-14 text-left">{dish.is_available ? "On menu" : "Sold out"}</span>
                </button>
                <button
                  onClick={() => setDraft(toDraft(dish))}
                  aria-label={`Edit ${dish.name}`}
                  className="hidden shrink-0 rounded-full p-2 text-latte/50 hover:text-honey sm:block"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <AnimatePresence>
        {notice && (
          <motion.p
            role="status"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 left-1/2 z-[90] flex -translate-x-1/2 items-center gap-2 rounded-full border border-veg/40 bg-roast px-5 py-3 text-sm whitespace-nowrap text-foam shadow-2xl"
          >
            <Check className="h-4 w-4 text-veg" /> {notice}
          </motion.p>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {draft && (
          <DishForm
            key={draft.id ?? "new"}
            initial={draft}
            cafeId={cafeId}
            categories={categories}
            dishes={dishes}
            onClose={() => setDraft(null)}
            onDone={async (text) => {
              setDraft(null);
              await afterChange(text);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function DishForm({
  initial,
  cafeId,
  categories,
  dishes,
  onClose,
  onDone,
}: {
  initial: Draft;
  cafeId: string;
  categories: Category[];
  dishes: Dish[];
  onClose: () => void;
  onDone: (notice: string) => Promise<void>;
}) {
  const supabase = getBrowserSupabase();
  const [d, setD] = useState<Draft>(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setD((prev) => ({ ...prev, [key]: value }));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Sections already used in this category, offered as suggestions (e.g. "Hot Coffee", "Steamed").
  const sections = useMemo(
    () => [
      ...new Set(dishes.filter((x) => x.category_id === d.categoryId && x.subcategory).map((x) => x.subcategory!)),
    ],
    [dishes, d.categoryId],
  );

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const name = d.name.trim().replace(/\s+/g, " ");
    const price = Number(d.price);
    if (name.length < 2) return setError("Enter the dish name.");
    if (!/^\d+$/.test(d.price.trim()) || price < 1 || price > MAX_PRICE)
      return setError(`Enter the price in rupees, from 1 to ${MAX_PRICE}.`);
    if (!categories.some((c) => c.id === d.categoryId)) return setError("Pick a category.");
    const clash = dishes.find(
      (x) => x.id !== d.id && x.category_id === d.categoryId && x.name.toLowerCase() === name.toLowerCase(),
    );
    if (clash) return setError(`“${clash.name}” is already in this category.`);

    const row = {
      name,
      price,
      category_id: d.categoryId,
      subcategory: d.subcategory.trim().replace(/\s+/g, " ") || null,
      description: d.description.trim() || null,
      is_veg: d.isVeg,
      is_bestseller: d.isBestseller,
      is_available: d.isAvailable,
    };

    setBusy(true);
    setError(null);
    let result;
    if (d.id) {
      const before = dishes.find((x) => x.id === d.id);
      // A dish moved to another category goes to the end of that category's list.
      const moved = before && before.category_id !== d.categoryId;
      result = await supabase
        .from("menu_items")
        .update(moved ? { ...row, sort_order: nextSortOrder(dishes, d.categoryId) } : row)
        .eq("id", d.id);
    } else {
      result = await supabase
        .from("menu_items")
        .insert({ ...row, cafe_id: cafeId, sort_order: nextSortOrder(dishes, d.categoryId) });
    }
    if (result.error) {
      setBusy(false);
      return setError("Couldn't save. Please try again.");
    }
    await onDone(d.id ? `${name} updated on the website` : `${name} added to the menu`);
  };

  const remove = async () => {
    if (!d.id) return;
    if (!confirmDelete) return setConfirmDelete(true);
    setBusy(true);
    setError(null);
    // Offers that included this dish keep working with the dishes that remain.
    const { data: offers } = await supabase
      .from("offers")
      .select("id, item_ids")
      .eq("cafe_id", cafeId)
      .contains("item_ids", [d.id]);
    for (const offer of offers ?? []) {
      await supabase
        .from("offers")
        .update({ item_ids: (offer.item_ids as string[]).filter((id) => id !== d.id) })
        .eq("id", offer.id);
    }
    const { error } = await supabase.from("menu_items").delete().eq("id", d.id);
    if (error) {
      setBusy(false);
      return setError("Couldn't delete. Please try again.");
    }
    await onDone(`${d.name} removed from the menu`);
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
        aria-modal="true"
        aria-label={d.id ? "Edit dish" : "New dish"}
        className="flex max-h-[94svh] w-full max-w-xl flex-col rounded-t-3xl border border-latte/10 bg-roast sm:rounded-3xl"
      >
        <header className="flex items-center justify-between border-b border-latte/10 px-5 py-4">
          <h2 className="font-display text-2xl text-foam">{d.id ? "Edit dish" : "New dish"}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-2 text-latte/70 hover:text-foam"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {d.image && (
            // eslint-disable-next-line @next/next/no-img-element -- a small preview of the dish's existing photo
            <img src={d.image} alt="" className="h-28 w-full rounded-2xl object-cover" />
          )}
          <Field label="Dish name">
            <input
              value={d.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="e.g. Masala Chai"
              maxLength={60}
              autoFocus={!d.id}
              className={inputClass}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Price (₹)">
              <input
                value={d.price}
                onChange={(e) => set("price", e.target.value.replace(/\D/g, "").slice(0, 4))}
                inputMode="numeric"
                placeholder="e.g. 15"
                className={inputClass}
              />
            </Field>
            <Field label="Category">
              <select value={d.categoryId} onChange={(e) => set("categoryId", e.target.value)} className={inputClass}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Section (optional)" hint={sections.length ? `Used here: ${sections.join(", ")}` : undefined}>
            <input
              value={d.subcategory}
              onChange={(e) => set("subcategory", e.target.value)}
              placeholder="e.g. Hot Coffee"
              maxLength={40}
              list="dish-sections"
              className={inputClass}
            />
            <datalist id="dish-sections">
              {sections.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </Field>

          <Field label="Description (optional)">
            <textarea
              value={d.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder="e.g. Kulhad chai with ginger, cardamom and a hint of clove."
              rows={2}
              maxLength={200}
              className={inputClass}
            />
          </Field>

          <fieldset>
            <legend className="mb-2 text-sm text-latte/85">Type</legend>
            <div className="grid grid-cols-2 gap-2">
              {[
                { veg: true, label: "Veg" },
                { veg: false, label: "Non-veg" },
              ].map((o) => (
                <button
                  type="button"
                  key={o.label}
                  onClick={() => set("isVeg", o.veg)}
                  aria-pressed={d.isVeg === o.veg}
                  className={`flex items-center justify-center gap-2 rounded-2xl border py-3 text-sm transition-colors ${
                    d.isVeg === o.veg ? "border-honey bg-honey/10 text-foam" : "border-latte/15 text-latte/70"
                  }`}
                >
                  <span
                    className={`grid h-4 w-4 place-items-center rounded-[3px] border ${o.veg ? "border-veg" : "border-nonveg"}`}
                  >
                    <span className={`h-2 w-2 rounded-full ${o.veg ? "bg-veg" : "bg-nonveg"}`} />
                  </span>
                  {o.label}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="space-y-3">
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={d.isBestseller}
                onChange={(e) => set("isBestseller", e.target.checked)}
                className="h-5 w-5 accent-[#e6b15e]"
              />
              <span className="text-sm text-latte/85">Bestseller (gets a ★ badge on the menu)</span>
            </label>
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={d.isAvailable}
                onChange={(e) => set("isAvailable", e.target.checked)}
                className="h-5 w-5 accent-[#e6b15e]"
              />
              <span className="text-sm text-latte/85">Available today (untick for sold out)</span>
            </label>
          </div>
        </div>

        <footer className="border-t border-latte/10 px-5 py-4">
          {error && (
            <p role="alert" className="mb-3 text-sm text-[#f0a58a]">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            {d.id && (
              <button
                type="button"
                onClick={remove}
                disabled={busy}
                className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-3.5 text-sm transition-colors disabled:opacity-60 ${
                  confirmDelete
                    ? "border-[#e0533d] bg-[#e0533d] text-white"
                    : "border-latte/20 text-latte/70 hover:text-[#f0a58a]"
                }`}
              >
                <Trash2 className="h-4 w-4" /> {confirmDelete ? "Tap again to delete" : "Delete"}
              </button>
            )}
            <button
              type="submit"
              disabled={busy}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-honey py-3.5 font-medium text-espresso disabled:opacity-60"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {d.id ? "Save changes" : "Add to menu"}
            </button>
          </div>
          {confirmDelete && (
            <p className="mt-2 text-xs text-latte/55">
              Only sold out today? Untick “Available today” instead, so it&apos;s easy to bring back.
            </p>
          )}
        </footer>
      </motion.form>
    </motion.div>
  );
}

function nextSortOrder(dishes: Dish[], categoryId: string) {
  return Math.max(0, ...dishes.filter((x) => x.category_id === categoryId).map((x) => x.sort_order)) + 1;
}
