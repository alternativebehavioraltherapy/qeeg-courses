import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { Bench } from "@/components/simulator/Bench";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/resources/simulator")({
  head: () =>
    pageHead({
      title: "Brainwave Simulator",
      description:
        "A teaching scope for frequency-band and infra-low structure: the mixed electrode, separated bands, waxing alpha, and the slow tide.",
      path: "/resources/simulator",
    }),
  component: SimulatorPage,
});

function SimulatorPage() {
  return (
    <SiteLayout>
      <article className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-accent">
          Resources
        </p>
        <h1 className="mt-3 max-w-3xl font-display text-4xl sm:text-5xl">
          Brainwave simulator
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
          A teaching model of the electrode and the bands inside it. Dark and
          light change only this scope. The site navigation stays above it.
          This is not a recording from a person, and not a medical device.
        </p>
      </article>
      <Bench />
    </SiteLayout>
  );
}
