import { Link } from "react-router-dom";
import { PageHeader } from "../components/PageHeader";

export function NotFoundScreen() {
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="404"
        title="This desk has no such page"
        description="The route you asked for does not exist. Go back to the overview to continue."
      />
      <Link
        to="/"
        className="inline-flex items-center rounded-md border border-line bg-ink-800 px-3 py-2 text-[13px] text-mist-100"
      >
        Back to the desk
      </Link>
    </div>
  );
}
