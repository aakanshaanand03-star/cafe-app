import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SetTable } from "@/components/SetTable";

export const metadata: Metadata = { title: "Order from your table", robots: { index: false } };

/** Where a table's QR code points: remembers the table on this phone, then opens the website. */
export default function TablePage({ params }: PageProps<"/t/[table]">) {
  return (
    <Suspense fallback={<Welcome />}>
      <TableFromUrl params={params} />
    </Suspense>
  );
}

async function TableFromUrl({ params }: { params: PageProps<"/t/[table]">["params"] }) {
  const { table } = await params;
  const n = Number(table);
  if (!Number.isInteger(n) || n < 1 || n > 200) notFound();
  return (
    <>
      <Welcome table={n} />
      <SetTable table={n} />
    </>
  );
}

function Welcome({ table }: { table?: number }) {
  return (
    <main className="grid min-h-svh place-items-center px-6 text-center">
      <div>
        <p className="text-xs tracking-[0.35em] text-honey/80 uppercase">Welcome</p>
        <h1 className="mt-3 font-display text-5xl text-foam">{table ? `Table ${table}` : "Your table"}</h1>
        <p className="mt-3 text-latte/60">Opening the cafe…</p>
      </div>
    </main>
  );
}
