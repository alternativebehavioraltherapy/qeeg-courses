import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { Bench } from "@/components/simulator/Bench";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/resources_/simulator")({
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
    <SiteLayout flush>
      <Bench />
    </SiteLayout>
  );
}
