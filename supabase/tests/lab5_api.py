import json
from pathlib import Path
from getpass import getpass
from urllib.request import Request, urlopen
from urllib.error import HTTPError

env = dict(
    line.split("=", 1)
    for line in Path(".env.local").read_text().splitlines()
    if line.startswith("LAB5_") and "=" in line
)

url = env["LAB5_SUPABASE_URL"]
key = env["LAB5_SUPABASE_PUBLISHABLE_KEY"]

def request(path, method="GET", token=None, data=None):
    headers = {
        "apikey": key,
        "Content-Type": "application/json",
        "Prefer": "return=representation"
    }
    if token:
        headers["Authorization"] = "Bearer " + token

    req = Request(
        url + path,
        headers=headers,
        method=method,
        data=json.dumps(data).encode() if data is not None else None
    )
    try:
        with urlopen(req, timeout=20) as response:
            return response.status, response.read().decode()
    except HTTPError as error:
        return error.code, error.read().decode()

def login(email):
    password = getpass("Password for " + email + ": ")
    status, body = request(
        "/auth/v1/token?grant_type=password",
        "POST",
        data={"email": email, "password": password}
    )
    if status != 200:
        raise SystemExit(f"Login failed for {email}: HTTP {status}")
    print(f"Authenticated {email}: HTTP {status}")
    return json.loads(body)["access_token"]

owner = login("lab5-owner@example.com")
other = login("lab5-other@example.com")

draft = "/rest/v1/properties?id=eq.10000000-0000-4000-8000-000000000002"

results = []

def test(name, path, method="GET", token=None, data=None, expected=None):
    status, body = request(path, method, token, data)
    print("\n=== " + name + " ===")
    print(method, url + path)
    print("apikey: [REDACTED]")
    print("Authorization:", "Bearer [REDACTED]" if token else "Absent")
    if data is not None:
        print("Payload:", json.dumps(data))
    print("HTTP", status)
    print(body)
    passed = expected(status, body)
    results.append(passed)
    print("RESULT:", "PASS" if passed else "FAIL")

test(
    "Anonymous approved listings",
    "/rest/v1/properties?select=title,status,rent",
    expected=lambda s,b: s == 200 and len(json.loads(b)) > 0
    and all(r["status"] == "approved" for r in json.loads(b))
)

test(
    "Anonymous draft read denied",
    draft,
    expected=lambda s,b: s == 200 and json.loads(b) == []
)

test(
    "Anonymous insert denied",
    "/rest/v1/properties",
    method="POST",
    data={
        "owner_id": "4c3cf058-2009-4103-9da5-95c704595953",
        "title": "Unauthorized test",
        "description": "Security test",
        "city": "Los Angeles",
        "rent": 100
    },
    expected=lambda s,b: s in (401,403)
)

test(
    "Owner draft read permitted",
    draft,
    token=owner,
    expected=lambda s,b: s == 200 and len(json.loads(b)) == 1
)

test(
    "Other user draft read denied",
    draft,
    token=other,
    expected=lambda s,b: s == 200 and json.loads(b) == []
)

test(
    "Other user update denied",
    draft,
    method="PATCH",
    token=other,
    data={"rent": 1},
    expected=lambda s,b: (s == 200 and json.loads(b) == [])
    or s == 403
)

test(
    "Owner confirms original draft unchanged",
    draft,
    token=owner,
    expected=lambda s,b: s == 200 and len(json.loads(b)) == 1
    and float(json.loads(b)[0]["rent"]) == 2100
    and json.loads(b)[0]["status"] == "draft"
)

print(f"\nFINAL RESULT: {sum(results)}/{len(results)} tests passed")
raise SystemExit(0 if all(results) else 1)
