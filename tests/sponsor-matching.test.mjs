import test from "node:test";
import assert from "node:assert/strict";
import {
  selectSponsor,
  validateSponsorUrl
} from "../src/lib/sponsor-matching.ts";

const context = { placement: "property-card" };

const sponsor = (id, overrides = {}) => ({
  sponsor_id: id,
  name: id,
  description: "Fictional sponsor",
  tier: "Gold",
  destination_url: "https://example.com/shop",
  exact_zip: true,
  distance_miles: 0,
  impressions: 20,
  daily_cap: 500,
  ...overrides
});

test("Exact ZIP wins over nearby ZIP", () => {
  assert.equal(selectSponsor(context, [
    sponsor("nearby", {
      tier: "Platinum",
      exact_zip: false,
      distance_miles: 1
    }),
    sponsor("exact")
  ]).sponsor_id, "exact");
});

test("Nearby ZIP is eligible", () => {
  assert.equal(selectSponsor(context, [
    sponsor("nearby", {
      exact_zip: false,
      distance_miles: 1.2
    })
  ]).sponsor_id, "nearby");
});

test("Higher tier wins", () => {
  assert.equal(selectSponsor(context, [
    sponsor("silver", { tier: "Silver" }),
    sponsor("gold")
  ]).sponsor_id, "gold");
});

test("Shorter distance wins equal tier", () => {
  assert.equal(selectSponsor(context, [
    sponsor("B", {
      exact_zip: false,
      distance_miles: 1.2,
      impressions: 45
    }),
    sponsor("C", {
      exact_zip: false,
      distance_miles: 0.8,
      impressions: 90
    })
  ]).sponsor_id, "C");
});

test("Fewer impressions wins equal rank", () => {
  assert.equal(selectSponsor(context, [
    sponsor("A", { impressions: 120 }),
    sponsor("B", { impressions: 45 })
  ]).sponsor_id, "B");
});

test("Stable ID resolves complete tie", () => {
  assert.equal(selectSponsor(context, [
    sponsor("B"), sponsor("A")
  ]).sponsor_id, "A");
});

test("Selection is independent of input order", () => {
  const candidates = [sponsor("B"), sponsor("A")];
  assert.equal(
    selectSponsor(context, candidates).sponsor_id,
    selectSponsor(context, [...candidates].reverse()).sponsor_id
  );
});

test("Daily impression cap excludes sponsor", () => {
  assert.equal(selectSponsor(context, [
    sponsor("capped", { impressions: 500 })
  ]), null);
});

test("Distance outside radius is excluded", () => {
  assert.equal(selectSponsor(context, [
    sponsor("far", {
      exact_zip: false,
      distance_miles: 2.1
    })
  ]), null);
});

test("Two-mile boundary is accepted", () => {
  assert.ok(selectSponsor(context, [
    sponsor("boundary", {
      exact_zip: false,
      distance_miles: 2
    })
  ]));
});

test("Empty candidates trigger house fallback", () => {
  assert.equal(selectSponsor(context, []), null);
});

test("Wrong placement is rejected", () => {
  assert.equal(selectSponsor(
    { placement: "unknown" }, [sponsor("A")]
  ), null);
});

test("Approved HTTPS destination passes", () => {
  assert.equal(
    validateSponsorUrl("https://example.com/shop").ok,
    true
  );
});

for (const url of [
  "javascript:alert(1)",
  "http://",
  "http://example.com",
  "https://127.0.0.1",
  "https://example.com.evil.test",
  "https://example.com@evil.test",
  "https://evil.test",
  "https://user:password@example.com"
]) {
  test(`Reject unsafe URL: ${url}`, () => {
    assert.deepEqual(validateSponsorUrl(url), {
      ok: false,
      error: "Unsafe sponsor destination."
    });
  });
}

test("Unsafe sponsor triggers fallback", () => {
  assert.equal(selectSponsor(context, [
    sponsor("unsafe", {
      destination_url: "javascript:alert(1)"
    })
  ]), null);
});

for (const url of [
  " https://example.com/shop",
  "https://example.com/shop\t",
  "https://exam\nple.com/shop",
  "https://example.com\\shop"
]) {
  test("Reject malformed URL: " + JSON.stringify(url), () => {
    assert.deepEqual(validateSponsorUrl(url), {
      ok: false,
      error: "Unsafe sponsor destination."
    });
  });
}

test("Canvas audit dataset selects Sponsor C", () => {
  const candidates = [
    sponsor("A", {
      tier: "Silver",
      exact_zip: false,
      distance_miles: 0.4,
      impressions: 120,
      status: "approved"
    }),
    sponsor("B", {
      exact_zip: false,
      distance_miles: 1.2,
      impressions: 45,
      status: "approved"
    }),
    sponsor("C", {
      exact_zip: false,
      distance_miles: 0.8,
      impressions: 90,
      status: "approved"
    }),
    sponsor("D", {
      tier: "Platinum",
      exact_zip: false,
      distance_miles: 0.2,
      impressions: 10,
      status: "pending"
    })
  ];

  // Simulate the SQL administrative approval filter.
  const approved = candidates.filter(
    candidate => candidate.status === "approved"
  );

  assert.equal(selectSponsor(context, approved).sponsor_id, "C");
});
