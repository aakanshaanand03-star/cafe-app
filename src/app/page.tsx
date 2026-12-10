import { getCafeData } from "@/lib/data";
import { Hero } from "@/components/sections/Hero";

export default async function Home() {
  const { cafe } = await getCafeData();
  return (
    <main>
      <Hero cafe={cafe} />
      <div className="h-[150vh]" />
    </main>
  );
}
