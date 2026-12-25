import { notFound } from "next/navigation";
import { SurahReader } from "@/components/SurahReader";

export function generateStaticParams() {
  return Array.from({ length: 114 }, (_, i) => ({ id: String(i + 1) }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const n = Number(id);
  if (!Number.isInteger(n) || n < 1 || n > 114) notFound();
  return <SurahReader id={n} />;
}
