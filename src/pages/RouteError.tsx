import { Link, isRouteErrorResponse, useRouteError } from "react-router-dom";
import { Enso } from "../components/Brand";

/**
 * 乱 Shown instead of a page that crashed. Inside the layout the header and tab bar stay usable,
 * so you can retry or go elsewhere; the technical details are folded away for bug reports.
 */
export default function RouteError() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : String(error);
  const stack = error instanceof Error ? error.stack : undefined;

  return (
    <div className="shell flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <div className="relative grid place-items-center">
        <Enso size={110} loop={false} className="text-shu/40" />
        <span className="absolute font-serif text-4xl text-shu">乱</span>
      </div>
      <h1 className="mt-6 font-serif text-3xl">This page tripped over its sandals</h1>
      <p className="mt-2 max-w-md text-sm text-mute">
        Something went wrong while showing it. Your library is safe: nothing was lost. Try again, or head home.
      </p>
      <div className="mt-6 flex gap-2">
        <button onClick={() => location.reload()} className="btn btn-ink">
          Try again
        </button>
        <Link to="/" className="btn btn-line">
          Home
        </Link>
      </div>
      <details className="mt-8 w-full max-w-xl text-left text-xs text-mute">
        <summary className="cursor-pointer text-center">Technical details</summary>
        <pre className="mt-3 overflow-x-auto rounded-xl bg-paper p-3 whitespace-pre-wrap">
          {message}
          {stack ? `\n\n${stack}` : ""}
        </pre>
      </details>
    </div>
  );
}
