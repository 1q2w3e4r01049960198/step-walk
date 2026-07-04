import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { loadSettings, wikiUrl, ALL_GENRES, type Genre } from "@/lib/stepwalk-store";

export const Route = createFileRoute("/r/$id")({
  component: Redirector,
});

function Redirector() {
  const { id } = Route.useParams();
  useEffect(() => {
    const s = loadSettings();
    // id format: {genre}-q-{idx}  or  {genre}-m-{idx}
    const m = /^([a-z]+)-(q|m)-(\d+)$/.exec(id);
    if (!m) { window.location.replace("/"); return; }
    const genre = m[1] as Genre;
    const kind = m[2];
    const idx = parseInt(m[3], 10);
    if (!ALL_GENRES.includes(genre)) { window.location.replace("/"); return; }
    const word = kind === "q"
      ? s.defaultWord[genre]
      : (s.wordLists[genre]?.[idx] ?? s.defaultWord[genre]);
    window.location.replace(wikiUrl(word, s.wikiSource, s.lang));
  }, [id]);
  return <div style={{ background: "#000", minHeight: "100vh" }} />;
}
