"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { setTable } from "@/lib/table";

/** Saves the scanned table on this phone and moves on to the menu. */
export function SetTable({ table }: { table: number }) {
  const router = useRouter();
  useEffect(() => {
    setTable(table);
    router.replace("/menu");
  }, [table, router]);
  return null;
}
