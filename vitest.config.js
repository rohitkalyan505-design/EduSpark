const path = require("node:path");

/** @type {import("vitest/config").ViteUserConfig} */
module.exports = {
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    environment: "node",
    include: [
      "tests/unit/**/*.test.js",
      "tests/integration/**/*.test.js",
      "tests/security/**/*.test.js",
      "tests/database/**/*.test.js",
    ],
    coverage: {
      provider: "v8",
      reportsDirectory: "./coverage",
    },
  },
};
