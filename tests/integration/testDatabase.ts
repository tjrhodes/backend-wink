/**
 * Gives integration tests a real but throwaway MongoDB, running in memory.
 * The first run downloads a MongoDB binary, so it can take a minute.
 */
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { afterAll, afterEach, beforeAll } from "vitest";
import { PostModel } from "../../src/posts/post.model.js";

/** Call once at the top of a test file: starts the database, empties it after each test. */
export function useTestDatabase() {
  let database: MongoMemoryServer;

  beforeAll(async () => {
    database = await MongoMemoryServer.create();
    await mongoose.connect(database.getUri());
  });

  // Every test starts from an empty blog, so tests can't affect each other.
  afterEach(async () => {
    await PostModel.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await database.stop();
  });
}
