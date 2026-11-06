import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Hanko } from "../components/Brand";
import { SectionHeader } from "../components/States";
import { IconExternal } from "../components/Icons";

function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 text-shu underline-offset-4 hover:underline"
    >
      {children}
      <IconExternal size={12} />
    </a>
  );
}

export default function About() {
  return (
    <div className="shell max-w-3xl py-12">
      <header className="animate-fade-up">
        <p className="eyebrow">紹介 · About</p>
        <div className="mt-4 flex items-center gap-4">
          <Hanko size={52} />
          <h1 className="font-serif text-4xl font-semibold tracking-tight sm:text-5xl">About Kiroku</h1>
        </div>
        <p className="mt-6 leading-relaxed text-sumi-2">
          Kiroku (記録, “record”) is a small, free, non-commercial notebook for tracking the anime you watch. It's a
          personal fan project: there are no accounts, no ads, and no tracking.
        </p>
      </header>

      <div className="mt-14 space-y-14 text-sm leading-relaxed text-sumi-2">
        <section className="reveal">
          <SectionHeader jp="出典" title="Data and credits" />
          <ul className="space-y-3">
            <li>
              Anime information, cover art, banners and schedules come from the free{" "}
              <Ext href="https://anilist.co">AniList</Ext> <Ext href="https://docs.anilist.co">GraphQL API</Ext>. Images
              are loaded directly from AniList and are not stored or re-hosted here.
            </li>
            <li>Trailers are embedded from YouTube using its privacy-enhanced (no-cookie) player.</li>
            <li>
              Fonts: <Ext href="https://fonts.google.com/specimen/Shippori+Mincho">Shippori Mincho</Ext> and{" "}
              <Ext href="https://fonts.google.com/specimen/Zen+Kaku+Gothic+New">Zen Kaku Gothic New</Ext>, under the SIL
              Open Font License.
            </li>
          </ul>
        </section>

        <section className="reveal">
          <SectionHeader jp="免責" title="Disclaimer" />
          <p>
            Kiroku is not affiliated with, endorsed by, or sponsored by AniList, MyAnimeList, any studio, publisher or
            streaming service. All anime titles, character names, images and trademarks are the property of their
            respective owners and are shown for identification and reference only.
          </p>
          <p className="mt-3">
            If you're a rights holder and want something removed, please open an issue on the project's repository and
            it will be taken down promptly.
          </p>
        </section>

        <section className="reveal">
          <SectionHeader jp="個人情報" title="Privacy" />
          <p>
            Your library, scores, notes and journal are saved only in this browser (IndexedDB). Nothing is sent to a
            server, and there are no cookies or analytics. Clearing your browser data removes it, so use{" "}
            <Link to="/journal" className="text-shu underline-offset-4 hover:underline">
              Export
            </Link>{" "}
            to keep a backup. Search requests go straight from your browser to AniList.
          </p>
        </section>

        <section className="reveal">
          <SectionHeader jp="許諾" title="License" />
          <p>The Kiroku source code is released under the MIT License. Third-party content keeps its own license.</p>
        </section>
      </div>
    </div>
  );
}
