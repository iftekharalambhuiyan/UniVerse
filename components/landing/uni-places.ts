import { mapUniversities } from "./universities";
import { extraUniversities } from "./ugc-universities";

// [district, division, lat, lon] of each of the 64 district towns
const DISTRICTS: [string, string, number, number][] = [
  ["Dhaka", "Dhaka", 23.81, 90.41], ["Gazipur", "Dhaka", 24.0, 90.42], ["Narayanganj", "Dhaka", 23.62, 90.5], ["Narsingdi", "Dhaka", 23.92, 90.72],
  ["Manikganj", "Dhaka", 23.86, 90.0], ["Munshiganj", "Dhaka", 23.55, 90.53], ["Tangail", "Dhaka", 24.25, 89.92], ["Kishoreganj", "Dhaka", 24.43, 90.78],
  ["Faridpur", "Dhaka", 23.6, 89.84], ["Gopalganj", "Dhaka", 23.01, 89.83], ["Madaripur", "Dhaka", 23.17, 90.2], ["Rajbari", "Dhaka", 23.76, 89.64],
  ["Shariatpur", "Dhaka", 23.22, 90.35],
  ["Chattogram", "Chattogram", 22.34, 91.83], ["Cox's Bazar", "Chattogram", 21.45, 91.98], ["Cumilla", "Chattogram", 23.46, 91.18],
  ["Brahmanbaria", "Chattogram", 23.96, 91.11], ["Chandpur", "Chattogram", 23.23, 90.65], ["Feni", "Chattogram", 23.02, 91.4],
  ["Lakshmipur", "Chattogram", 22.94, 90.84], ["Noakhali", "Chattogram", 22.82, 91.1], ["Khagrachhari", "Chattogram", 23.12, 91.98],
  ["Rangamati", "Chattogram", 22.65, 92.17], ["Bandarban", "Chattogram", 22.2, 92.22],
  ["Rajshahi", "Rajshahi", 24.37, 88.6], ["Bogura", "Rajshahi", 24.85, 89.37], ["Joypurhat", "Rajshahi", 25.1, 89.02], ["Naogaon", "Rajshahi", 24.8, 88.94],
  ["Natore", "Rajshahi", 24.41, 89.0], ["Chapainawabganj", "Rajshahi", 24.6, 88.28], ["Pabna", "Rajshahi", 24.0, 89.23], ["Sirajganj", "Rajshahi", 24.45, 89.7],
  ["Khulna", "Khulna", 22.82, 89.55], ["Bagerhat", "Khulna", 22.66, 89.79], ["Chuadanga", "Khulna", 23.64, 88.85], ["Jashore", "Khulna", 23.17, 89.21],
  ["Jhenaidah", "Khulna", 23.54, 89.17], ["Kushtia", "Khulna", 23.9, 89.12], ["Magura", "Khulna", 23.49, 89.42], ["Meherpur", "Khulna", 23.76, 88.63],
  ["Narail", "Khulna", 23.17, 89.5], ["Satkhira", "Khulna", 22.71, 89.07],
  ["Barishal", "Barishal", 22.7, 90.37], ["Barguna", "Barishal", 22.15, 90.13], ["Bhola", "Barishal", 22.69, 90.65], ["Jhalokati", "Barishal", 22.64, 90.2],
  ["Patuakhali", "Barishal", 22.36, 90.33], ["Pirojpur", "Barishal", 22.58, 89.97],
  ["Sylhet", "Sylhet", 24.9, 91.87], ["Habiganj", "Sylhet", 24.38, 91.42], ["Moulvibazar", "Sylhet", 24.48, 91.77], ["Sunamganj", "Sylhet", 25.07, 91.4],
  ["Rangpur", "Rangpur", 25.75, 89.25], ["Dinajpur", "Rangpur", 25.63, 88.64], ["Gaibandha", "Rangpur", 25.33, 89.53], ["Kurigram", "Rangpur", 25.81, 89.65],
  ["Lalmonirhat", "Rangpur", 25.99, 89.45], ["Nilphamari", "Rangpur", 25.93, 88.86], ["Panchagarh", "Rangpur", 26.34, 88.55], ["Thakurgaon", "Rangpur", 26.03, 88.46],
  ["Mymensingh", "Mymensingh", 24.75, 90.4], ["Jamalpur", "Mymensingh", 24.92, 89.94], ["Netrokona", "Mymensingh", 24.87, 90.73], ["Sherpur", "Mymensingh", 25.02, 90.02],
];

/** The 64 districts grouped by division, for location filters */
export const DISTRICTS_BY_DIVISION: { division: string; districts: string[] }[] = [...new Set(DISTRICTS.map((d) => d[1]))]
  .sort()
  .map((division) => ({ division, districts: DISTRICTS.filter((d) => d[1] === division).map((d) => d[0]).sort() }));

// shortcut: nearest district town to the campus point, so a campus near a border can land in the neighbouring district; list real districts in the data when it matters
export function placeOf(short: string): { district: string; division: string } | undefined {
  const city = extraUniversities.find((u) => u.short === short)?.city?.toLowerCase();
  const named = city && DISTRICTS.find((d) => d[0].toLowerCase() === city);
  if (named) return { district: named[0], division: named[1] };
  const at = mapUniversities.find((u) => u.short === short)?.at;
  if (!at) return undefined;
  let best = DISTRICTS[0];
  let bd = Infinity;
  for (const d of DISTRICTS) {
    const dist = (d[2] - at[0]) ** 2 + ((d[3] - at[1]) * Math.cos((at[0] * Math.PI) / 180)) ** 2;
    if (dist < bd) { bd = dist; best = d; }
  }
  return { district: best[0], division: best[1] };
}
