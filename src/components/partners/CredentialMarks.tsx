import { site } from "@/data/site";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const marks = [
  {
    src: "/images/bcia-bcn-gold.gif",
    alt: "BCIA seal: Board Certified in Neurofeedback, Biofeedback Certification International Alliance, 1981.",
    title: "Board Certified in Neurofeedback",
    body: "BCIA certification in neurofeedback. Mentorship is a service you can request. It goes forward only if both people agree.",
  },
  {
    src: "/images/brain-health-coach.png",
    alt: "Certified Brain Health Coach badge.",
    title: "Certified Brain Health Coach",
    body: "Broader training in brain health: how the brain is cared for across daily life, not only how an EEG is read.",
  },
] as const;

export function CredentialMarks({ className }: { className?: string }) {
  return (
    <div className={cn(className)}>
      <p className="text-xs font-medium uppercase tracking-[0.18em] text-accent">
        Credentials
      </p>
      <h2 className="mt-3 max-w-2xl font-display text-3xl sm:text-4xl">
        Board certification, and a wider view of brain health
      </h2>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {marks.map((mark) => (
          <li
            key={mark.title}
            className="flex flex-col items-center rounded-xl bg-white p-6 text-center shadow-card sm:p-8"
          >
            <img
              src={mark.src}
              alt={mark.alt}
              className="h-40 w-auto max-w-[16rem] object-contain outline-none sm:h-48"
            />
            <h3 className="mt-5 font-display text-2xl">{mark.title}</h3>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-soft">
              {mark.body}
            </p>
          </li>
        ))}
      </ul>
      <div className="mt-6">
        <Button asChild variant="outline">
          <a href={`mailto:${site.contact.supportEmail}?subject=BCIA%20mentorship`}>
            Request BCIA mentorship
          </a>
        </Button>
      </div>
    </div>
  );
}
