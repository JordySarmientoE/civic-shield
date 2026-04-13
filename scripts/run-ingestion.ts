import { runIngestion } from "@/lib/ingestion/run-ingestion";

runIngestion()
  .then((result) => {
    console.log("Ingestion completed", result);
  })
  .catch((error) => {
    console.error("Ingestion failed", error);
    process.exitCode = 1;
  });
