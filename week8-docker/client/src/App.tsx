import { useCallback, useEffect, useState } from 'react';
import PropertyCard from './components/PropertyCard';
import SearchFilters from './components/SearchFilters';
import SponsorBanner from './components/SponsorBanner';
import type { Property, Sponsor, Filters } from './types';

const defaults: Filters = {minPrice: '0', propertyType: 'all'};

function initialFilters(): Filters {
  const q = new URLSearchParams(location.search);
  return {
    minPrice: q.get('minPrice') || '0',
    propertyType: q.get('propertyType') || 'all'
  };
}

function initialFavorites(): number[] {
  try {
    const value = JSON.parse(localStorage.getItem('favorites') || '[]');
    return Array.isArray(value) ? value.filter(Number.isInteger) : [];
  } catch { return []; }
}

async function request<T>(url: string): Promise<T> {
  const response = await fetch(url, {signal: AbortSignal.timeout(8000)});
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.json();
}

export default function App() {
  const [filters, setFilters] = useState(initialFilters);
  const [properties, setProperties] = useState<Property[]>([]);
  const [sponsor, setSponsor] = useState<Sponsor | null>(null);
  const [favorites, setFavorites] = useState(initialFavorites);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (selected: Filters) => {
    setLoading(true);
    setError(false);
    setSponsor(null);
    const query = new URLSearchParams({...selected});
    history.replaceState(null, '', '?' + query.toString());
    try {
      const data = await request<Property[]>('/api/properties?' + query);
      setProperties(data);
      if (data.length) {
        try {
          const sponsors = await request<Sponsor[]>(
            '/api/sponsors?zip=' + encodeURIComponent(data[0].zip_code)
          );
          setSponsor(sponsors[0] || null);
        } catch { setSponsor(null); }
      }
    } catch {
      setError(true);
      setProperties([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(initialFilters()); }, [load]);

  function toggleFavorite(id: number) {
    const next = favorites.includes(id)
      ? favorites.filter(item => item !== id)
      : [...favorites, id];
    setFavorites(next);
    try { localStorage.setItem('favorites', JSON.stringify(next)); }
    catch { /* Favorites remain available for this session. */ }
  }

  function reset() {
    setFilters(defaults);
    void load(defaults);
  }

  return (
    <>
      <a href="#main-content" className="sr-only focus:not-sr-only">Skip to main content</a>
      <header className="bg-slate-900 px-6 py-8 text-white">
        <div className="mx-auto max-w-7xl">
          <p className="text-sm font-semibold">Neighborhood Listing Platform</p>
          <h1 className="mt-2 text-3xl font-bold">Featured Real Estate</h1>
          <p className="mt-2">Find properties and discover local community partners.</p>
          <p className="mt-2 text-sm">CIS 3610 educational demonstration — fictional listings.</p>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-7xl p-5">
        <SearchFilters filters={filters} onChange={setFilters}
          onSubmit={() => void load(filters)} />

        {error ? (
          <div role="alert" className="my-6 rounded-lg border border-red-400 bg-red-50 p-5 text-red-950">
            <h2 className="font-bold">Service Temporarily Unavailable</h2>
            <p className="my-3">Unable to load property listings. Please try again.</p>
            <button className="primary" onClick={() => void load(filters)}>Retry Connection</button>
            <button className="ml-3 underline" onClick={reset}>Reset Filters</button>
          </div>
        ) : <>
          <SponsorBanner sponsor={sponsor}/>
          <section aria-labelledby="listings-heading">
            <h2 id="listings-heading" className="text-2xl font-bold">Property Listings</h2>
            <p role="status" className="my-4">
              {loading ? 'Loading properties...' : 'Showing ' + properties.length + ' properties matching your filter'}
            </p>
            {!loading && properties.length === 0 &&
              <div className="rounded-lg border bg-white p-5">
                <p>No matching properties.</p>
                <button className="primary mt-3" onClick={reset}>Reset Filters</button>
              </div>}
            {!loading &&
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {properties.map(property =>
                  <PropertyCard key={property.id + ':' + property.image_url}
                    property={property}
                    saved={favorites.includes(property.id)}
                    onSave={() => toggleFavorite(property.id)} />)}
              </div>}
          </section>
        </>}
      </main>
      <footer className="mt-10 bg-slate-900 p-6 text-center text-white">
        CIS 3610 | Neighborhood Listing Platform
      </footer>
    </>
  );
}
