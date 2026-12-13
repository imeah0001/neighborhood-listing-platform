export interface Property {
  id: number;
  listing_key: string;
  name: string;
  street: string;
  city: string;
  state: string;
  zip_code: string;
  price: number;
  bedrooms: number;
  bathrooms: number;
  square_feet: number;
  property_type: string;
  image_url: string;
  image_alt: string;
}

export interface Sponsor {
  id: number;
  name: string;
  headline: string;
  click_url: string;
}

export interface Filters {
  minPrice: string;
  propertyType: string;
}
