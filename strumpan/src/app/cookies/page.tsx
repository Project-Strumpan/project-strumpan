import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Cookies | AEP",
  description: "Information about how AEP uses cookies",
};

const card = "rounded-2xl border border-black/10 bg-(--foreground) p-6 shadow-sm dark:border-(--border-color)";
const h2 = "mb-2 text-xl font-semibold text-(--text-color-subheadings)";

export default function CookiesPage() {
  return (
    <main className="mx-auto w-10/12 max-w-3xl py-12 text-(--text-color)">
      <Link
        href="/"
        className="mb-6 inline-block text-sm text-(--text-color-subheadings) hover:underline"
      >
        ← Back to home
      </Link>

      {/* TODO (PRO-25): REMOVE THIS FIELD WHEN FINAL TEXT IS IN PLACE */}
      <div role="alert" className="mb-8 rounded-2xl border border-amber-600/50 bg-amber-100 p-4 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200"
      >
        <p className="font-bold">Note: Draft text</p>
        <p className="mt-1 text-sm">
          This cookie policy is a draft and will be replaced with the text from client before the site is published.
        </p>
      </div>

      <h1 className="mb-2 text-3xl font-bold text-(--text-color-headings)">
        Cookies
      </h1>
      <p className="mb-8 text-sm opacity-70">
        Last updated: [Date - to be filled in by client]
      </p>

      <div className="space-y-4">
        <section className={card}>
          <h2 className={h2}>What are cookies?</h2>
          <p className="leading-relaxed">
            Cookies are small text files stored in your browser when you visit
            a website. They allow the site to remember information between visits.
          </p>
        </section>

        <section className={card}>
          <h2 className={h2}>How AEP uses cookies</h2>
          <p className="mb-3 leading-relaxed">
            Our shopping cart uses cookies to remember which products you have added while you shop.
            Without them, your cart would be emptied every time you change page.
          </p>
          <p className="leading-relaxed">
            We comply with applicable legislation, including the Swedish
            Electronic Communications Act and the General Data Protection
            Regulation (GDPR).
          </p>
        </section>

        <section className={card}>
          <h2 className="mb-3 text-xl font-semibold text-(--text-color-subheadings)">
            Cookies we use
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-black/20 text-(--text-color-subheadings) dark:border-(--input-border)">
                  <th className="p-2 font-semibold">Name</th>
                  <th className="p-2 font-semibold">Purpose</th>
                  <th className="p-2 font-semibold">Type</th>
                  <th className="p-2 font-semibold">Duration</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-black/10 dark:border-(--border-color)">
                  <td className="p-2">[cookie-name]</td>
                  <td className="p-2">Keeps track of the shopping cart contents</td>
                  <td className="p-2">Necessary</td>
                  <td className="p-2">[to be filled in]</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className={card}>
          <h2 className={h2}>Managing cookies</h2>
          <p className="leading-relaxed">
            You can delete or block cookies in your browser settings.
            Note that functionalities like the shopping cart may stop working if you do.
          </p>
        </section>

        <section className={card}>
          <h2 className={h2}>Contact</h2>
          <p className="leading-relaxed">
            Questions about cookies? Contact us at [email address - to be filled in].
          </p>
        </section>
      </div>
    </main>
  );
}