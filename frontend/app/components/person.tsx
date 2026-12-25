import { avatarUrl } from "@/lib/format";
import { Avatar } from "./ui/avatar";

export function Person({ id, name, avatar }: { id: string; name: string; avatar?: string | null }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5 text-sm">
      <Avatar name={name} src={avatarUrl(avatar, id)} size="sm" aria-hidden="true" />
      <span className="truncate font-medium">{name}</span>
    </span>
  );
}
