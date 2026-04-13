import { seedOfficialCandidates } from "@/lib/seed/official-candidates";

seedOfficialCandidates()
  .then(() => {
    console.log("Official candidate roster seeded.");
  })
  .catch((error) => {
    console.error("Failed to seed official candidates", error);
    process.exitCode = 1;
  });
