import { defineConfig } from "vitest/config";

// A suite that imports a module reaching `browser.*` replaces
// webextension-polyfill with the in-memory fake in tests/_polyfill-fake.ts,
// since the real package needs an extension host. tests/ is outside
// tsconfig.json's `include`, so nothing here is part of `npm run typecheck`.
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
