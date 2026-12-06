import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, type FormEvent } from "react";
import { useSession } from "./sessionContext";

const QUICK_NAMES = ["Anna", "Lucy"];

export function LoginScreen() {
  const { login } = useSession();
  const [name, setName] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(chosen: string) {
    setPending(chosen);
    setError(null);
    try {
      await login(chosen);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't log in.");
      setPending(null);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (name.trim()) void submit(name);
  }

  return (
    <main
      className="mx-auto flex min-h-svh max-w-sm flex-col justify-center gap-8 p-6"
      style={{ paddingTop: "max(1.5rem, env(safe-area-inset-top))" }}
    >
      <div>
        <h1 className="text-2xl font-semibold">News4Dummies</h1>
        <p className="text-muted-foreground mt-1 text-sm">Who's reading?</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {QUICK_NAMES.map((quick) => (
          <Button
            key={quick}
            size="lg"
            variant="outline"
            className="h-14 text-base"
            disabled={pending !== null}
            onClick={() => void submit(quick)}
          >
            {pending === quick ? "…" : quick}
          </Button>
        ))}
      </div>

      <form onSubmit={onSubmit} className="flex flex-col gap-2">
        <label htmlFor="login-name" className="text-muted-foreground text-sm">
          Or type a name
        </label>
        <div className="flex gap-2">
          <Input
            id="login-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="off"
            autoCapitalize="words"
            maxLength={40}
            disabled={pending !== null}
          />
          <Button
            type="submit"
            size="lg"
            disabled={!name.trim() || pending !== null}
          >
            Continue
          </Button>
        </div>
      </form>

      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
    </main>
  );
}
