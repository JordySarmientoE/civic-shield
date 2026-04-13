import { createOrUpdateCandidate } from "@/lib/repositories/candidates";
import { slugify } from "@/lib/utils/text";

const [fullName, party, profileSourceName, profileSourceUrl, officialWebsite, ...bioParts] = process.argv.slice(2);

if (!fullName || !party || !profileSourceName || !profileSourceUrl) {
  console.error(
    "Usage: npm run add-candidate -- \"Nombre\" \"Partido\" \"Fuente\" \"https://fuente\" \"https://sitio-opcional\" \"Bio opcional\""
  );
  process.exit(1);
}

createOrUpdateCandidate({
  slug: slugify(fullName),
  fullName,
  party,
  photoUrl: null,
  profileSourceName,
  profileSourceUrl,
  officialWebsite: officialWebsite && officialWebsite !== "-" ? officialWebsite : null,
  bio: bioParts.length ? bioParts.join(" ") : null
})
  .then(() => {
    console.log(`Candidate stored: ${fullName}`);
  })
  .catch((error) => {
    console.error("Failed to store candidate", error);
    process.exitCode = 1;
  });
