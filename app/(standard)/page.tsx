import { Card } from "@/components/ui/card";
import { PollForm } from "@/components/poll-form";
import { getRequestMessages } from "@/lib/i18n/server";

export default async function HomePage() {
  const t = await getRequestMessages();
  return (
    <Card>
      <p className="text-xs font-bold uppercase tracking-wide text-accent">
        {t.common.pollEyebrow}
      </p>
      <h1 className="mt-1 text-2xl font-bold text-ink">
        {t.home.title}
      </h1>
      <p className="mt-1 text-sm text-inkmute">
        {t.home.intro}
      </p>

      <div className="mt-5">
        <PollForm />
      </div>
    </Card>
  );
}
