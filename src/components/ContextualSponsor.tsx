"use client";

import { useEffect, useRef, useState } from "react";

interface Sponsor {
  id: string;
  name: string;
  description: string;
  disclosure: string;
  clickUrl: string;
}

export default function ContextualSponsor({
  propertyId
}: {
  propertyId: string;
}) {
  const [sponsor, setSponsor] = useState<Sponsor | null>(null);
  const [loading, setLoading] = useState(true);
  const card = useRef<HTMLElement | null>(null);
  const recorded = useRef(new Set<string>());

  useEffect(() => {
    const controller = new AbortController();

    fetch(`/api/sponsors?propertyId=${encodeURIComponent(propertyId)}`, {
      signal: controller.signal
    })
      .then(response => {
        if (!response.ok) throw new Error("Sponsor unavailable");
        return response.json();
      })
      .then(data => setSponsor(data.sponsor ?? null))
      .catch(() => {
        if (!controller.signal.aborted) setSponsor(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [propertyId]);

  useEffect(() => {
    if (!sponsor || !card.current) return;

    const key = `${propertyId}:${sponsor.id}`;

    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry =>
        entry.isIntersecting && entry.intersectionRatio >= 0.5
      )) return;

      if (recorded.current.has(key)) return;

      recorded.current.add(key);

      void fetch("/api/sponsors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId,
          sponsorId: sponsor.id
        })
      }).catch(() => {});

      observer.disconnect();
    }, { threshold: 0.5 });

    observer.observe(card.current);
    return () => observer.disconnect();
  }, [sponsor, propertyId]);

  if (loading) {
    return <p role="status" className="mt-4 text-sm">Loading local partner...</p>;
  }

  if (!sponsor) {
    return (
      <aside className="mt-5 rounded-lg bg-slate-100 p-4 text-slate-900">
        <p className="font-semibold">Community message</p>
        <p className="mt-2 text-sm">
          Explore your neighborhood and support local businesses.
        </p>
      </aside>
    );
  }

  const disclosureId = `disclosure-${propertyId}`;

  return (
    <aside
      ref={card}
      aria-labelledby={disclosureId}
      className="mt-5 rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950"
    >
      <p id={disclosureId}
         className="text-sm font-bold text-amber-900">
        Sponsored Partner
      </p>
      <h4 className="mt-2 font-bold">{sponsor.name}</h4>
      <p className="mt-2 text-sm">{sponsor.description}</p>
      <a
        href={sponsor.clickUrl}
        aria-label={`Visit sponsored partner: ${sponsor.name}`}
        aria-describedby={disclosureId}
        rel="sponsored noopener noreferrer"
        className="mt-3 inline-block font-semibold text-blue-800 underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900"
      >
        Visit sponsored partner
      </a>
    </aside>
  );
}
