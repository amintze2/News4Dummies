import { PageHeader } from "@/components/PageHeader";

export function MyArticlesPage() {
  return (
    <div>
      <PageHeader title="My Articles" />
      <p className="text-muted-foreground px-4 text-sm">
        The saved-articles collection view lands in issue #24.
      </p>
    </div>
  );
}
