import { useNavigate } from "react-router";
import { PageHeader } from "@/components/page";
import { toast } from "@/components/ui/toast-stack";
import { StandupForm } from "@/features/standups/standup-form";
import { appMeta } from "@/lib/meta";
import { api } from "@/store/api";

export const meta = () => appMeta("New standup");

export default function NewStandup() {
  const navigate = useNavigate();
  const [create] = api.useCreateStandupMutation();
  return (
    <>
      <PageHeader title="New standup" back={{ to: "/standups", label: "Standups" }} />
      <StandupForm
        submitLabel="Create standup"
        onSubmit={async (input) => {
          const standup = await create(input).unwrap();
          toast(`${input.name} is ready`, { type: "success", description: "You are in. Now add your team." });
          navigate(standup.id ? `/standups/${standup.id}` : "/standups");
        }}
      />
    </>
  );
}
