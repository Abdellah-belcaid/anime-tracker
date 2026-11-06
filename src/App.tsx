import { lazy, Suspense, type ReactNode } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { Loader } from "./components/Brand";
import Layout from "./components/Layout";
import { LibraryProvider } from "./context/library";
import { PrefsProvider } from "./context/prefs";
import { ToastProvider } from "./context/toast";
import Home from "./pages/Home";
import Browse from "./pages/Browse";
import AnimeDetail from "./pages/AnimeDetail";
import Schedule from "./pages/Schedule";
import Library from "./pages/Library";
import NotFound from "./pages/NotFound";
import RouteError from "./pages/RouteError";

// Less-visited pages load on demand, so the app starts faster on phones.
// Home, Browse, Anime and Library stay in the main bundle (instant, and the poster morph needs them ready).
const Journal = lazy(() => import("./pages/Journal"));
const About = lazy(() => import("./pages/About"));
const Stamps = lazy(() => import("./pages/Stamps"));
const Backup = lazy(() => import("./pages/Backup"));
const Settings = lazy(() => import("./pages/Settings"));
const Franchise = lazy(() => import("./pages/Franchise"));
const Tiers = lazy(() => import("./pages/Tiers"));
const Review = lazy(() => import("./pages/Review"));

const page = (el: ReactNode) => <Suspense fallback={<Loader label="Unrolling the scroll" />}>{el}</Suspense>;

// A data router is needed for view transitions (poster → detail morph).
const router = createBrowserRouter([
  {
    element: <Layout />,
    // Outer boundary: if the layout itself fails.
    errorElement: <RouteError />,
    children: [
      {
        // Inner boundary: a crashing page shows the error inside the layout, so header and tabs keep working.
        errorElement: <RouteError />,
        children: [
          { index: true, element: <Home /> },
          { path: "browse", element: <Browse /> },
          { path: "anime/:id", element: <AnimeDetail /> },
          { path: "schedule", element: <Schedule /> },
          { path: "library", element: <Library /> },
          { path: "journal", element: page(<Journal />) },
          { path: "franchise/:id", element: page(<Franchise />) },
          { path: "stamps", element: page(<Stamps />) },
          { path: "backup", element: page(<Backup />) },
          { path: "settings", element: page(<Settings />) },
          { path: "tiers", element: page(<Tiers />) },
          { path: "review", element: page(<Review />) },
          { path: "about", element: page(<About />) },
          { path: "*", element: <NotFound /> },
        ],
      },
    ],
  },
]);

export default function App() {
  return (
    <PrefsProvider>
      <ToastProvider>
        <LibraryProvider>
          <RouterProvider router={router} />
        </LibraryProvider>
      </ToastProvider>
    </PrefsProvider>
  );
}
