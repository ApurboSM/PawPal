import "./env";
import { createApp } from "./app";
import { env } from "./env";
import { log } from "./logger";

(async () => {
  const { server } = await createApp();

  server.listen(env.PORT, () => {
    log(`serving on port ${env.PORT}`);
  });
})().catch((error: unknown) => {
  // A failure here means the app never bound a port. Exiting non-zero lets the
  // host restart or mark the deploy failed, instead of leaving a dead process.
  console.error("Failed to start:", error);
  process.exit(1);
});
