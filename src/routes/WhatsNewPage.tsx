import { PageHeader } from "@/components/PageHeader";

export function WhatsNewPage() {
  return (
    <div>
      <PageHeader title="What's New" />
      <p className="text-muted-foreground px-4 text-sm">
        The aggregated headline feed lands in issue #20.
      </p>
    </div>
  );
}
