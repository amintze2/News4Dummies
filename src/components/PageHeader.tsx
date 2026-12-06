import { Button } from "@/components/ui/button";
import { useSession } from "@/features/session/sessionContext";
import { useState, type ReactNode } from "react";

/** Tab-page title row with the switch-user control on the right. */
export function PageHeader({
  title,
  actions,
}: {
  title: string;
  actions?: ReactNode;
}) {
  const { user, logout } = useSession();
  const [confirming, setConfirming] = useState(false);

  return (
    <header className="flex items-center gap-2 px-4 pt-4 pb-2">
      <h1 className="flex-1 text-xl font-semibold">{title}</h1>
      {actions}
      {user &&
        (confirming ? (
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setConfirming(false)}
            >
              Cancel
            </Button>
            <Button size="sm" variant="secondary" onClick={logout}>
              Switch user
            </Button>
          </div>
        ) : (
          <Button
            size="icon"
            variant="secondary"
            className="rounded-full"
            aria-label={`Logged in as ${user.name}. Switch user`}
            title={`${user.name} — switch user`}
            onClick={() => setConfirming(true)}
          >
            {user.name.charAt(0).toUpperCase()}
          </Button>
        ))}
    </header>
  );
}
