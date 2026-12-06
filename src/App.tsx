import { AppShell } from "@/components/AppShell";
import { LoginScreen } from "@/features/session/LoginScreen";
import { SessionProvider } from "@/features/session/SessionProvider";
import { useSession } from "@/features/session/sessionContext";
import { supabaseConfigured } from "@/lib/supabase";

function App() {
  if (!supabaseConfigured) return <SetupRequired />;
  return (
    <SessionProvider>
      <Gate />
    </SessionProvider>
  );
}

function Gate() {
  const { user } = useSession();
  // Keyed by user so switching users remounts every tab with fresh data.
  return user ? <AppShell key={user.id} /> : <LoginScreen />;
}

function SetupRequired() {
  return (
    <main className="mx-auto flex min-h-svh max-w-sm flex-col justify-center gap-2 p-6">
      <h1 className="text-xl font-semibold">Backend not configured</h1>
      <p className="text-muted-foreground text-sm">
        Set <code>VITE_SUPABASE_URL</code> and{" "}
        <code>VITE_SUPABASE_ANON_KEY</code> — locally in <code>.env</code>, or
        as repository secrets for the GitHub Pages build. See the README.
      </p>
    </main>
  );
}

export default App;
