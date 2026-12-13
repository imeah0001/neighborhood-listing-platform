import type { Filters } from '../types';

export default function SearchFilters({filters, onChange, onSubmit}: {
  filters: Filters;
  onChange: (filters: Filters) => void;
  onSubmit: () => void;
}) {
  return (
    <form role="search" aria-label="Property search filters"
      className="grid gap-4 rounded-xl border border-slate-300 bg-white p-5 md:grid-cols-3"
      onSubmit={e => { e.preventDefault(); onSubmit(); }}>
      <div>
        <label htmlFor="filter-min-price" className="block font-semibold">Min Price</label>
        <select id="filter-min-price" value={filters.minPrice}
          onChange={e => onChange({...filters, minPrice: e.target.value})}>
          <option value="0">Any price</option>
          <option value="750000">$750,000</option>
          <option value="1000000">$1,000,000</option>
          <option value="2000000">$2,000,000</option>
        </select>
      </div>
      <div>
        <label htmlFor="filter-property-type" className="block font-semibold">Property Type</label>
        <select id="filter-property-type" value={filters.propertyType}
          onChange={e => onChange({...filters, propertyType: e.target.value})}>
          <option value="all">All types</option>
          <option value="single-family">Single-family</option>
          <option value="condo">Condo</option>
          <option value="townhouse">Townhouse</option>
        </select>
      </div>
      <button type="submit" className="primary self-end">Apply Filters</button>
    </form>
  );
}
