"use client";

import { useEffect, useState } from "react";
import ContextualSponsor from "./ContextualSponsor";

interface Listing {
  id: string;
  title: string;
  description: string;
  city: string;
  rent: number;
  status: string;
}

export default function DatabasePropertyExplorer() {
  const [properties, setProperties] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/properties", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Request failed");
        return response.json();
      })
      .then((data) => {
        if (!Array.isArray(data)) throw new Error("Invalid response");
        setProperties(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError("Unable to load properties. Please try again.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  const visible = properties.filter((property) =>
    `${property.title} ${property.city}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  return (
    <section className="mt-10" aria-labelledby="database-listings">
      <h2 id="database-listings" className="text-2xl font-bold">
        Available properties
      </h2>

      <label htmlFor="property-search" className="mt-5 block font-medium">
        Search by property name or city
      </label>
      <input
        id="property-search"
        className="mt-2 mb-6 w-full rounded-lg border border-slate-400 bg-white p-3"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search properties"
      />

      {loading ? (
        <p role="status">Loading properties...</p>
      ) : error ? (
        <div role="alert" className="rounded-lg border bg-white p-5">
          <p>{error}</p>
          <button
            className="mt-3 rounded bg-slate-900 px-4 py-2 text-white"
            onClick={() => window.location.reload()}
          >
            Try again
          </button>
        </div>
      ) : visible.length === 0 ? (
        <p role="status" className="rounded-lg bg-white p-5">
          No properties found.
        </p>
      ) : (
        <>
          <p role="status" className="mb-4 text-slate-600">
            Showing {visible.length} approved properties
          </p>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visible.map((property) => (
              <article
                key={property.id}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <p className="text-sm font-medium text-green-800">
                  Approved listing
                </p>
                <h3 className="mt-2 text-xl font-bold">{property.title}</h3>
                <p className="mt-2 text-slate-600">{property.city}</p>
                <p className="mt-4 text-2xl font-bold">
                  {Number(property.rent).toLocaleString("en-US", {
                    style: "currency",
                    currency: "USD",
                  })}/mo
                </p>
                <p className="mt-4 text-slate-700">{property.description}</p>
                  <ContextualSponsor key={property.id} propertyId={property.id} />
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
