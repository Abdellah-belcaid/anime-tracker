import { createBrowserRouter, RouterProvider } from "react-router-dom";
import Layout from "./components/Layout";
import { LibraryProvider } from "./context/library";
import { PrefsProvider } from "./context/prefs";
import { ToastProvider } from "./context/toast";
import Home from "./pages/Home";
import Browse from "./pages/Browse";
import AnimeDetail from "./pages/AnimeDetail";
import Schedule from "./pages/Schedule";
import Library from "./pages/Library";
import Journal from "./pages/Journal";
import About from "./pages/About";
import Stamps from "./pages/Stamps";
import Backup from "./pages/Backup";
import Settings from "./pages/Settings";
import Franchise from "./pages/Franchise";
import Tiers from "./pages/Tiers";
import Review from "./pages/Review";
import NotFound from "./pages/NotFound";

// A data router is needed for view transitions (poster → detail morph).
const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      { path: "browse", element: <Browse /> },
      { path: "anime/:id", element: <AnimeDetail /> },
      { path: "schedule", element: <Schedule /> },
      { path: "library", element: <Library /> },
      { path: "journal", element: <Journal /> },
      { path: "franchise/:id", element: <Franchise /> },
      { path: "stamps", element: <Stamps /> },
      { path: "backup", element: <Backup /> },
      { path: "settings", element: <Settings /> },
      { path: "tiers", element: <Tiers /> },
      { path: "review", element: <Review /> },
      { path: "about", element: <About /> },
      { path: "*", element: <NotFound /> },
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
