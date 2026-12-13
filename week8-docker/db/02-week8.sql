BEGIN;

ALTER TABLE properties
ADD COLUMN IF NOT EXISTS street text,
ADD COLUMN IF NOT EXISTS state text DEFAULT 'CA',
ADD COLUMN IF NOT EXISTS zip_code text,
ADD COLUMN IF NOT EXISTS price integer CHECK (price >= 0),
ADD COLUMN IF NOT EXISTS bathrooms numeric(3,1),
ADD COLUMN IF NOT EXISTS square_feet integer,
ADD COLUMN IF NOT EXISTS property_type text,
ADD COLUMN IF NOT EXISTS image_url text,
ADD COLUMN IF NOT EXISTS image_alt text,
ADD COLUMN IF NOT EXISTS listing_key text UNIQUE;

UPDATE properties SET
listing_key = 'prop-101',
name = 'Mid-Century Modern Villa',
street = '1428 Elm Avenue',
city = 'Pasadena',
zip_code = '91104',
price = 1250000,
bedrooms = 3,
bathrooms = 2,
square_feet = 2100,
property_type = 'single-family',
image_url = 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800&q=80',
image_alt = 'Illustrative exterior of a modern home'
WHERE id = 1 AND listing_key IS NULL;

UPDATE properties SET
listing_key = 'prop-102',
name = 'Downtown High-Rise Loft',
street = '400 South Spring Street',
city = 'Los Angeles',
zip_code = '90013',
price = 789000,
bedrooms = 1,
bathrooms = 1,
square_feet = 950,
property_type = 'condo',
image_url = 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&q=80',
image_alt = 'Illustrative loft interior'
WHERE id = 2 AND listing_key IS NULL;

INSERT INTO properties
(name,city,bedrooms,rent,listing_key,street,zip_code,
price,bathrooms,square_feet,property_type,image_url,image_alt)
VALUES
('Craftsman Family Residence','Long Beach',4,0,
'prop-103','2214 Raymond Avenue','90806',
915000,3,2450,'single-family',
'https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=800&q=80',
'Illustrative exterior of a family home')
ON CONFLICT (listing_key) DO NOTHING;

ALTER TABLE sponsors
ADD COLUMN IF NOT EXISTS headline text,
ADD COLUMN IF NOT EXISTS target_url text,
ADD COLUMN IF NOT EXISTS zip_code text,
ADD COLUMN IF NOT EXISTS approved boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS start_date date,
ADD COLUMN IF NOT EXISTS end_date date;

UPDATE sponsors SET
headline = 'Explore local community services',
target_url = 'https://example.com',
zip_code = CASE WHEN id = 1 THEN '90013' ELSE '91104' END,
approved = true,
start_date = '2026-01-01',
end_date = '2099-12-31'
WHERE start_date IS NULL;


UPDATE sponsors SET
name = 'Pacific Coast Mortgage',
category = 'Mortgage services',
headline = 'Explore home financing options with our fictional demonstration partner.'
WHERE id = 2;

COMMIT;

