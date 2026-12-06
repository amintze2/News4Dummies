import { PageHeader } from "@/components/PageHeader";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "react-router-dom";

export function MyArticlesPage() {
  return (
    <div>
      <PageHeader title="My Articles" />
      <p className="text-muted-foreground px-4 text-sm">
        The saved-articles collection view lands in issue #24.
      </p>
      {/* TEMPORARY (#23): dev paste form entry point */}
      <Link
        to="/dev/add-article"
        className={buttonVariants({ variant: "outline", className: "m-4" })}
      >
        Add article (dev)
      </Link>
    </div>
  );
}
