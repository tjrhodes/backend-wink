/**
 * Empties the blog and fills it with the sample posts.
 *
 * Run it with `npm run seed` to try the API with something in it. On the
 * hosted demo a nightly timer runs it, so the demo is fresh every morning
 * whatever visitors did to it the day before.
 */
import mongoose from "mongoose";
import { settings } from "./config.js";
import { SAMPLE_POSTS } from "./demo/samplePosts.js";
import { PostModel } from "./posts/post.model.js";
import { createPost } from "./posts/post.service.js";

async function resetToSamplePosts() {
  await mongoose.connect(settings.mongoUri);
  await PostModel.deleteMany({});
  // One at a time, so they're dated in order and listed newest first.
  for (const samplePost of SAMPLE_POSTS) await createPost(samplePost);
  console.log(`The blog now holds the ${SAMPLE_POSTS.length} sample posts.`);
  await mongoose.disconnect();
}

resetToSamplePosts().catch((error: unknown) => {
  console.error("Could not reset the sample posts:", error);
  process.exit(1);
});
