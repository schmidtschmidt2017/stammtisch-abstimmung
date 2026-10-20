import { Card } from "@/components/ui/card";
import { PollForm } from "@/components/poll-form";

export default function HomePage() {
  return (
    <Card>
      <p className="text-xs font-bold uppercase tracking-wide text-accent">
        Abstimmung
      </p>
      <h1 className="mt-1 text-2xl font-bold text-ink">
        Neue Abstimmung erstellen
      </h1>
      <p className="mt-1 text-sm text-inkmute">
        In fünf kurzen Schritten erstellt – danach teilst du den Link, deine
        Mitglieder können ohne Login teilnehmen.
      </p>

      <div className="mt-5">
        <PollForm />
      </div>
    </Card>
  );
}
