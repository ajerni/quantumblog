import { loadEnv } from "../lib/load-env";
import { runSaturdayIssue } from "../lib/ingest/run";

loadEnv();

runSaturdayIssue()
  .then((result) => {
    console.log(JSON.stringify(result, null, 2));
  })
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : "Saturday run failed.";
    console.error(message);
    process.exit(1);
  });
