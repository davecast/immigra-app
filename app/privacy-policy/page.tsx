// TODO: replace placeholder copy with the real privacy policy.
// Shell (white background, max-w-3xl content column, neutral-* classes) is
// per the prompt's Phase 7 instruction; copy is Lorem-style placeholder
// approved by the project owner during the zero-to-one build.

import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy | Tax App",
  description: "How Tax App collects, uses, and protects your information.",
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-white text-neutral-900">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
        <header className="mb-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500">
            Tax App
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Privacy Policy
          </h1>
          <p className="mt-3 text-sm text-neutral-500">
            Last updated: TODO &mdash; replace with the real effective date.
          </p>
        </header>

        <section className="space-y-6 text-base leading-relaxed text-neutral-700">
          <p>
            Lorem ipsum dolor sit amet, consectetur adipiscing elit. This page
            is a placeholder pending the final privacy policy copy. The shell
            (white background, <code className="rounded bg-neutral-100 px-1 py-0.5 text-sm text-neutral-800">max-w-3xl</code>{" "}
            content column, neutral-* tailwind classes) is the spec-correct
            light-theme layout that intentionally departs from the rest of the
            dark-theme application.
          </p>

          <h2 className="text-xl font-semibold text-neutral-900">Information we collect</h2>
          <p>
            Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do
            eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim
            ad minim veniam, quis nostrud exercitation ullamco laboris.
          </p>

          <h2 className="text-xl font-semibold text-neutral-900">How we use information</h2>
          <p>
            Duis aute irure dolor in reprehenderit in voluptate velit esse
            cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat
            cupidatat non proident, sunt in culpa qui officia deserunt mollit
            anim id est laborum.
          </p>

          <h2 className="text-xl font-semibold text-neutral-900">Sharing &amp; disclosure</h2>
          <p>
            Sed ut perspiciatis unde omnis iste natus error sit voluptatem
            accusantium doloremque laudantium, totam rem aperiam, eaque ipsa
            quae ab illo inventore veritatis et quasi architecto beatae vitae
            dicta sunt explicabo.
          </p>

          <h2 className="text-xl font-semibold text-neutral-900">Your choices</h2>
          <p>
            At vero eos et accusamus et iusto odio dignissimos ducimus qui
            blanditiis praesentium voluptatum deleniti atque corrupti quos
            dolores et quas molestias excepturi sint occaecati.
          </p>

          <h2 className="text-xl font-semibold text-neutral-900">Contact</h2>
          <p>
            Questions about this policy? Reach out at{" "}
            <a className="text-neutral-900 underline" href="mailto:privacy@example.com">
              privacy@example.com
            </a>
            .
          </p>
        </section>

        <footer className="mt-12 border-t border-neutral-200 pt-6 text-xs text-neutral-500">
          <Link className="underline" href="/">Back to Tax App</Link>
        </footer>
      </div>
    </main>
  );
}
