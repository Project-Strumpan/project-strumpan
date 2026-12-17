import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About us | AEP",
  description:
    "Learn about AEP's EU-made socks and underwear and our sustainability vision",
};

const sections = [
  {
    title: "Our story",
    text: "[Text about the brand's background - to be implemented by client]",
  },
  {
    title: "Made in the EU",
    text: "[Text about where and how our products are produced within the EU - to be implemeted by client]",
  },
  {
    title: "Our sustainability vision",
    text: "[Text abour our sustainability work and future goals - to be implemented by client",
  }
]

export default function AboutPage() {
  return (
    <main className="mx-auto w-10/12 max-w-3xl py-12 text-(--text-color)">
      <Link href="/" className="mb-6 inline-block text-sm text-(--text-color-subheadings) hover:underline">
        ← Back to home
      </Link>

      {/* TODO (PRO-27): REMOVE THIS FIELD WHEN FINAL TEXT IS IN PLACE*/}
      <div
        role="alert"
        className="mb-8 rounded-2xl border border-amber-600/50 bg-amber-100 p-4 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200"
      >
        <p className="font-bold">Note: Draft text</p>
        <p className="mt-1 text-sm">
          The text on this page is a placeholder content and will be replaced with text from client
        </p>
      </div>

      <h1 className="mb-8 text-3xl font-bold text-(--text-color-headings)">
        About AEP
      </h1>
      <div className="space-y-4">
        {sections.map((s) => (
          <section
            key={s.title}
            className="rounded-2xl border border-black/10 bg-(--foreground) p-6 shadow-sm dark:border-(--border-color)"
          >
            <h2 className="mb-2 text-xl font-semibold text-(--text-color-subheadings)">
              {s.title}
            </h2>
            <p className="leading-relaxed">{s.text}</p>
          </section>
        ))}
      </div>
    </main>
  );
}