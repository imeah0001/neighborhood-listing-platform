import type { Sponsor } from '../types';

export default function SponsorBanner({sponsor}: {sponsor: Sponsor | null}) {
  return (
    <aside aria-label="Sponsored Content"
      className="my-6 rounded-xl border border-amber-400 bg-amber-50 p-5 text-amber-950">
      {sponsor ? <>
        <p className="text-sm font-bold">Sponsored Partner</p>
        <h2 className="mt-2 text-xl font-bold">{sponsor.name}</h2>
        <p>{sponsor.headline}</p>
        <a href={sponsor.click_url}
          target="_blank" rel="sponsored noopener noreferrer"
          className="mt-3 inline-block font-semibold text-blue-900 underline"
          aria-label={'Learn more (opens in a new tab): ' + sponsor.name}>
          Learn more (opens in a new tab)
        </a>
      </> : <p>Community information: No eligible sponsor is currently available.</p>}
    </aside>
  );
}
