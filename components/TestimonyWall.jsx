"use client";

import { useEffect, useState } from "react";

const SB = "https://njyawtigajaiskqbmhvt.supabase.co";
const KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5qeWF3dGlnYWphaXNrcWJtaHZ0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc2MDc5MjcsImV4cCI6MjEwMzE4MzkyN30.iwyAmzn1FWFEDQK73Ln4zeXqLDtzoljlZ0hQyXkrBWg";

export default function TestimonyWall() {
  const [items, setItems] = useState(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const r = await fetch(SB + "/rest/v1/rpc/ffc_testimonies_published", {
          method: "POST",
          headers: { "Content-Type": "application/json", apikey: KEY, Authorization: "Bearer " + KEY },
          body: "{}",
        });
        if (r.ok) { const d = await r.json(); if (alive) setItems(Array.isArray(d) ? d : []); }
      } catch (e) { /* keep last */ }
    };
    load();
    const t = setInterval(load, 60000);
    return () => { alive = false; clearInterval(t); };
  }, []);

  if (!items || items.length === 0) return null;

  return (
    <div className="tzw">
      <style>{`
        .tzw{max-width:960px;margin:0 auto 26px}
        .tzw h3{margin:0 0 14px;text-align:center;font-size:.95rem;letter-spacing:.22em;text-transform:uppercase;color:#B8A49A;font-weight:500}
        .tzwgrid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
        @media (max-width:700px){.tzwgrid{grid-template-columns:1fr}}
        .tzwcard{background:rgba(255,242,216,.05);border:1px solid rgba(255,242,216,.14);border-radius:14px;padding:18px 20px}
        .tzwwhat{color:#FFB72E;font-weight:600;font-size:1rem;line-height:1.4;margin-bottom:8px}
        .tzwstory{color:#FFF2D8;font-size:.92rem;line-height:1.75;margin:0 0 10px;white-space:pre-line}
        .tzwmeta{color:#B8A49A;font-size:.75rem;letter-spacing:.08em;text-transform:uppercase}
      `}</style>
      <h3>What the Lord has done</h3>
      <div className="tzwgrid">
        {items.map((t) => (
          <div className="tzwcard" key={t.id}>
            {t.what ? <div className="tzwwhat">{t.what}</div> : null}
            <p className="tzwstory">{t.story}</p>
            <div className="tzwmeta">
              &mdash; {t.name || "A testimony"} &middot; {new Date(t.published_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
