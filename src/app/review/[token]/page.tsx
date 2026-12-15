import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Loader2 } from "lucide-react";
import { createClient } from "@supabase/supabase-js";
import { getCafeData } from "@/lib/data";
import { isReviewToken } from "@/lib/reviews";
import { ReviewForm } from "@/components/ReviewForm";

export const metadata: Metadata = { title: "Rate your order", robots: { index: false, follow: false } };

/** Where the "rate us" link in the thank-you WhatsApp message opens: 1 to 5 stars for that order. */
export default function ReviewPage({ params }: PageProps<"/review/[token]">) {
  return (
    <main className="grid min-h-svh place-items-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-latte/15 bg-roast/70 p-6 shadow-2xl sm:p-8">
        <Suspense
          fallback={
            <div className="grid h-60 place-items-center text-latte/60">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          }
        >
          <ReviewFor params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function ReviewFor({ params }: { params: PageProps<"/review/[token]">["params"] }) {
  const { token } = await params;
  if (!isReviewToken(token)) notFound();

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: { persistSession: false },
    },
  );
  const [{ data }, { cafe }] = await Promise.all([supabase.rpc("review_status", { p_token: token }), getCafeData()]);
  const order = (data as { status: string; ref: string; first_name: string; dishes: string }[] | null)?.[0];
  if (!order) notFound();
  const firstName = order.first_name || null;

  const note: Record<string, { emoji: string; title: string; text: string }> = {
    waiting: {
      emoji: "👨‍🍳",
      title: "Your order isn't complete yet",
      text: "Enjoy your food first! You can rate it here once you've collected it.",
    },
    reviewed: { emoji: "💛", title: "Already rated. Thank you!", text: "Your rating is helping other people find us." },
    cancelled: { emoji: "🙏", title: "This order was cancelled", text: "We hope to see you again soon." },
  };
  const info = note[order.status];

  return (
    <div>
      <p className="text-center text-xs tracking-[0.35em] text-honey/80 uppercase">{cafe.name}</p>
      {info ? (
        <div className="py-6 text-center">
          <p className="text-4xl">{info.emoji}</p>
          <h1 className="mt-3 font-display text-2xl text-foam">{info.title}</h1>
          <p className="mt-2 text-sm text-latte/70">{info.text}</p>
        </div>
      ) : (
        <>
          <h1 className="mt-3 text-center font-display text-3xl text-foam">
            How was your food{firstName ? `, ${firstName}` : ""}?
          </h1>
          <p className="mt-2 mb-6 text-center text-sm text-latte/60">
            Order #{order.ref}
            {order.dishes ? ` · ${order.dishes}` : ""}
          </p>
          <ReviewForm token={token} firstName={firstName} />
        </>
      )}
      <Link href="/" className="mt-6 block text-center text-sm text-honey underline-offset-4 hover:underline">
        Back to {cafe.name}
      </Link>
    </div>
  );
}
