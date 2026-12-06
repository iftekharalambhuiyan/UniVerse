import { students } from "@/components/dashboard/samples";

// Photos of the people the sample pages show (public/people, one 400 px square JPEG each, named by the person's name).
// Credits: the portraits are free-to-use photos from Pexels (pexels.com/license), see public/people/CREDITS.md.
const PHOTOS = new Set(["nafisa.rahman","sadia.islam","maliha.chowdhury","priyanka.das","lamia.akter","nusrat.jahan","tasnim.ara","nadia.islam","rafi.hasan","mahin.chowdhury","arif.hossain","farhan.kabir","rakib.hasan","joy.barua","imran.hossain","shuvo.saha","raisa.noor","ayesha.siddiqua","sumaiya.rahman","ishrat.jahan","sumaiya.khan","nabil.karim","tanvir.islam","fahim.reza","rifat.hossain","sabbir.ahmed","ruhul.amin","tanvir.hasan","tanzim.rahman"]);

export const personSlug = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, ".").replace(/^[.]+|[.]+$/g, "");

/** The photo for a person's name, or undefined when there isn't one (the caller then shows initials) */
export const photoOf = (name: string) => (PHOTOS.has(personSlug(name)) ? `/people/${personSlug(name)}.jpg` : undefined);

// Company marks for the Job Board (public/companies): each company's own site icon, fetched from its website
const LOGOS = new Set(["brain-station-23", "10-minute-school", "shikho", "buet-cse-ai-lab", "shopup", "authlab", "pathao", "chaldal"]);
const companySlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** The logo for a company name, or undefined for a company without one (the caller then shows initials) */
export const logoOf = (company: string) => (LOGOS.has(companySlug(company)) ? `/companies/${companySlug(company)}.png` : undefined);

/** The username for a name shown on a post. Sample students have their own usernames; everyone else's is made from the name */
export const usernameOf = (name: string) => students.find((s) => s.name === name)?.username ?? personSlug(name);
