"use client";

import { useState, type ReactNode } from "react";

export type CardColour = { slug: string; name: string; card: ReactNode };

// One card for a shirt that comes in more than one colour. The cards lie on top of each other, so the photos are ready when a colour is chosen.
export default function ColourCard({ name, colours, start = colours[0].slug }: { name: string; colours: CardColour[]; start?: string }) {
  const [chosen, setChosen] = useState(start);
  const current = colours.some(({ slug }) => slug === chosen) ? chosen : colours[0].slug;

  return <div className="jt-colourcard">
    <div className="jt-colourcard__stack">
      {colours.map(({ slug, card }) => <div key={slug} data-on={slug === current}>{card}</div>)}
    </div>
    <div className="jt-colours" role="group" aria-label={`${name} colour`}>
      {colours.map((colour) => <button key={colour.slug} type="button" className="jt-colour" data-colour={colour.name.toLowerCase()}
        aria-pressed={colour.slug === current} onClick={() => setChosen(colour.slug)}>{colour.name}</button>)}
    </div>
  </div>;
}
