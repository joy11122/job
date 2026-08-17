// Bangladesh cities for job location filtering. Khulna is first since it's
// the demo/launch city, followed by other major divisional/district cities.
export const BD_CITIES = [
  "Khulna",
  "Dhaka",
  "Chattogram",
  "Cumilla",
  "Rajshahi",
  "Sylhet",
  "Barishal",
  "Rangpur",
  "Mymensingh",
  "Narayanganj",
  "Gazipur",
  "Jessore",
  "Bogura",
  "Cox's Bazar",
] as const;

export type BdCity = (typeof BD_CITIES)[number];
