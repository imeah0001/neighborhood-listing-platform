import { useState } from 'react';
import type { Property } from '../types';

const fallback = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='450' viewBox='0 0 800 450'%3E%3Crect fill='%23e2e8f0' width='800' height='450'/%3E%3Ctext fill='%23475569' font-family='sans-serif' font-size='24' x='50%25' y='50%25' text-anchor='middle' dominant-baseline='middle'%3EProperty Photo Unavailable%3C/text%3E%3C/svg%3E";

export default function PropertyCard({property, saved, onSave}: {
  property: Property;
  saved: boolean;
  onSave: () => void;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <article className="overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm">
      <img
        src={failed ? fallback : property.image_url}
        alt={property.image_alt}
        onError={() => setFailed(true)}
        className="aspect-video w-full object-cover"
        loading="lazy"
      />
      <div className="space-y-3 p-5">
        <p className="text-2xl font-bold text-emerald-800">
          {property.price.toLocaleString('en-US', {
            style: 'currency', currency: 'USD', maximumFractionDigits: 0
          })}
        </p>
        <h3 className="text-xl font-bold">{property.name}</h3>
        <address className="not-italic text-slate-700">
          {property.street}, {property.city}, {property.state} {property.zip_code}
        </address>
        <ul className="flex flex-wrap gap-3 text-sm">
          <li>{property.bedrooms} beds</li>
          <li>{property.bathrooms} baths</li>
          <li>{property.square_feet.toLocaleString()} sqft</li>
        </ul>
        <p className="capitalize text-sm">{property.property_type}</p>
        <button
          type="button"
          aria-label={'Save favorite: ' + property.street}
          aria-pressed={saved}
          onClick={onSave}
          className="rounded-lg border border-slate-700 px-4 py-2 font-semibold"
        >
          Save favorite {saved && <span aria-hidden="true">✓</span>}
        </button>
      </div>
    </article>
  );
}
