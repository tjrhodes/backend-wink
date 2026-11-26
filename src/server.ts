/**
 * Starts the real thing: connects to MongoDB, then listens for HTTP requests.
 * Run it with `npm run dev` (reloads on changes) or `npm start` after `npm run build`.
 */
import mongoose from "mongoose";
import { createApp } from "./app.js";
import { settings } from "./config.js";

async function startServer() {
  await mongoose.connect(settings.mongoUri);
  const server = createApp().listen(settings.port, settings.host, () => {
    console.log(`Blog API listening on http://${settings.host}:${settings.port}`);
  });
  // When asked to stop (Ctrl+C, or Docker stopping us), finish cleanly.
  const stopServer = () => server.close(() => void mongoose.disconnect());
  process.once("SIGINT", stopServer);
  process.once("SIGTERM", stopServer);
}

startServer().catch((error: unknown) => {
  console.error("The server could not start:", error);
  process.exit(1);
});
