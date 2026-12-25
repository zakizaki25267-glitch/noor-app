import { notFound } from "next/navigation";
import { AzkarReader } from "@/components/AzkarReader";
import { AZKAR, getCategory } from "@/lib/azkar";

export function generateStaticParams() {
  return AZKAR.map((c) => ({ cat: c.id }));
}

export default async function Page({ params }: { params: Promise<{ cat: string }> }) {
  const { cat } = await params;
  if (!getCategory(cat)) notFound();
  return <AzkarReader id={cat} />;
}
