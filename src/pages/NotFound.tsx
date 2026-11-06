import { Link } from "react-router-dom";
import { EmptyState } from "../components/States";
import { Kamon } from "../components/Ornaments";

export default function NotFound() {
  return (
    <div className="shell relative overflow-hidden py-20">
      <Kamon className="pointer-events-none absolute top-1/2 left-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 text-line/70" />
      <div className="relative">
        <EmptyState
          glyph="浪人"
          title="A rōnin without a path"
          body="This road leads nowhere. Even a wandering samurai turns back here."
          action={
            <Link to="/" viewTransition className="btn btn-ink">
              Return home
            </Link>
          }
        />
      </div>
    </div>
  );
}
