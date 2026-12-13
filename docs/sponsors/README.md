# Lab 6 - Contextual Sponsor Matching Engine

Student: Ihsan Meah
Course: CIS 3610
Team: E Echo
Contribution: Individual completion as permitted by the instructor.

## Eligibility Policy

A sponsor must have an active business record, administrative
approval, an active campaign, the correct placement, valid
campaign dates, an eligible ZIP or distance within two miles,
available impression capacity, and a safe destination URL.

Campaign start and end dates are inclusive.

## Deterministic Selection

Candidates are ranked in this order:

1. Exact property ZIP match.
2. Tier: Platinum, Gold, Silver.
3. Shortest distance.
4. Fewest recorded daily impressions.
5. Stable sponsor ID in ascending order.

When no eligible sponsor exists, a community house message
is displayed instead.

## Demonstration Fixtures

Six fictional sponsors across ZIP codes 90032, 90031 and 90063.

- Maple Court Apartments: Eastside Market.
- Cedar Park Apartments: Cedar Bookshop.
- Sunset Garden Apartments: Sunset Bakery.

Proximity distances are fictional demonstration fixtures,
not verified geographic measurements.

## Security and Disclosure

Every sponsor card visibly displays Sponsored Partner.
Accessible link names identify the commercial relationship.
Keyboard focus styling and accessible loading states are included.

Redirects resolve destinations from eligible database records,
rather than trusting caller-supplied URLs.

Only HTTPS destinations on the fictional example.com domain
are allowed. Unsafe URLs, embedded credentials, malformed
characters and duplicate redirect parameters are rejected.

## Privacy and Fairness

Selection uses property geography and campaign eligibility,
not visitor identity, demographics, browsing history or
sensitive characteristics.

Impression events contain sponsor ID, placement, timestamp
and coarse property ZIP. No IP address, visitor account ID
or tracking cookie is stored in the impression table.

The cap is campaign-wide, not personalized.

## Verification

- Matching engine: 27/27 tests passed.
- Live HTTP integration: 12/12 tests passed.
- Database eligibility: 8/8 tests passed.
- Total: 47/47 tests passed.
- ESLint: passed.
- TypeScript and production build: passed.

See the test scripts and recorded evidence in this repository.

## Query Performance

EXPLAIN ANALYZE with BUFFERS was executed against the
eligibility query in Supabase.

The observed top-level Nested Loop node reported actual
timing of approximately 0.148 to 0.210 milliseconds.

This is a small fictional fixture, not a production benchmark.
No additional index was added without a demonstrated need.
An index on sponsor_impressions(sponsor_id, created_at)
should be evaluated as telemetry volume increases.

## Known Limitations

Anonymous impression requests can be replayed.
Production-grade abuse prevention is not implemented.

UTC date consistency, numeric response normalization,
larger-scale indexing and additional concurrency testing
remain future improvements.

A campaign reaching its cap may become unavailable for clicks.
Only one campaign per sponsor is supported.

Accessibility attributes were implemented, but a complete
screen-reader and WCAG conformance audit was not performed.

The application was tested locally.

## Reflection

This lab demonstrates that contextual sponsorship can be
implemented without individualized tracking. Explicit eligibility,
deterministic ranking and visible disclosure make the selection
process understandable and testable.
