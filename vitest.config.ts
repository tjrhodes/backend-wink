import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // The first run downloads a MongoDB binary for the in-memory test database,
    // so give the database hooks plenty of time.
    hookTimeout: 120_000,
    // Integration test files each start their own database; running files one
    // at a time keeps memory use low and the output easy to read.
    fileParallelism: false,
  },
});
