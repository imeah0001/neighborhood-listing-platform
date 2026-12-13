from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError
import json
import os

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

opener = build_opener(NoRedirect())
base = os.environ.get("LAB6_TEST_URL", "http://localhost:3106")
results = []

def check(name, path, expected, predicate=lambda b,h: True, data=None):
    req = Request(
        base + path,
        data=json.dumps(data).encode() if data is not None else None,
        headers={"Content-Type": "application/json"}
    )
    try:
        with opener.open(req, timeout=20) as r:
            status, body, headers = r.status, r.read().decode(), r.headers
    except HTTPError as e:
        status, body, headers = e.code, e.read().decode(), e.headers

    passed = status == expected and predicate(body, headers)
    results.append(passed)
    print(f"\n{name}: {'PASS' if passed else 'FAIL'}")
    print(f"HTTP {status}")
    if headers.get("Location"):
        print("Location:", headers["Location"])
    print(body)

p1 = "10000000-0000-4000-8000-000000000001"
p2 = "10000000-0000-4000-8000-000000000003"
p3 = "10000000-0000-4000-8000-000000000004"
draft = "10000000-0000-4000-8000-000000000002"
gold = "30000000-0000-4000-8000-000000000002"
pending = "30000000-0000-4000-8000-000000000004"

for pid, name in [
    (p1, "Eastside Market"),
    (p2, "Cedar Bookshop"),
    (p3, "Sunset Bakery")
]:
    check(
        "Predictable selection: " + name,
        "/api/sponsors?propertyId=" + pid,
        200,
        lambda b,h: (json.loads(b).get("sponsor") or {}).get("name") == name
    )

check(
    "Private property returns house fallback",
    "/api/sponsors?propertyId=" + draft,
    200,
    lambda b,h: json.loads(b)["sponsor"] is None
)

check(
    "Invalid property ID rejected",
    "/api/sponsors?propertyId=invalid",
    400
)

click = "/api/sponsors/click?propertyId=" + p1

check(
    "Approved destination redirect",
    click + "&sponsorId=" + gold,
    302,
    lambda b,h: h.get("Location") == "https://example.com/eastside-market"
)

check(
    "Pending sponsor redirect rejected",
    click + "&sponsorId=" + pending,
    404
)

check(
    "Unsafe destination injection rejected",
    click + "&sponsorId=" + gold + "&url=javascript%3Aalert%281%29",
    400
)

check(
    "Eligible impression recorded",
    "/api/sponsors",
    201,
    lambda b,h: json.loads(b)["recorded"] is True,
    {"propertyId": p1, "sponsorId": gold}
)

check(
    "Pending sponsor impression denied",
    "/api/sponsors",
    409,
    lambda b,h: json.loads(b)["recorded"] is False,
    {"propertyId": p1, "sponsorId": pending}
)

check(
    "Invalid impression rejected",
    "/api/sponsors",
    400,
    data={"propertyId": "invalid", "sponsorId": gold}
)

check(
    "Duplicate redirect parameter rejected",
    click + "&sponsorId=" + gold + "&sponsorId=" + pending,
    400
)

print(f"\nFINAL RESULT: {sum(results)}/{len(results)} tests passed")
raise SystemExit(0 if all(results) else 1)
