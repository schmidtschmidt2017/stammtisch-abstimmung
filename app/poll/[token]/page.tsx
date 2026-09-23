import { Card } from "@/components/ui/card";
import { DisplayNameDialog } from "@/components/display-name-dialog";
import { OptionAddForm } from "@/components/option-add-form";
import { OptionList } from "@/components/option-list";
import { CopyLinkButton } from "@/components/copy-link-button";
import { getParticipantIdentity } from "@/lib/display-name";

import { getPoll } from "./actions";

export default async function PollPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const identity = await getParticipantIdentity(token);
  const result = await getPoll(token, identity.clientId);

  if ("error" in result) {
    return (
      <Card>
        <h1 className="text-xl font-bold text-ink">Abstimmung nicht gefunden</h1>
        <p className="mt-1 text-sm text-inkmute">
          Der Link ist ungültig oder die Abstimmung wurde entfernt.
        </p>
      </Card>
    );
  }

  const { poll } = result;

  return (
    <Card>
      <p className="text-xs font-bold uppercase tracking-wide text-accent">
        Abstimmung
      </p>
      <h1 className="mt-1 break-words text-2xl font-bold text-ink">{poll.title}</h1>

      <CopyLinkButton pollToken={token} />

      {!identity.displayName ? (
        <DisplayNameDialog pollToken={token} />
      ) : (
        <>
          <OptionList pollToken={token} options={poll.options} />
          <OptionAddForm pollToken={token} />
        </>
      )}
    </Card>
  );
}
