module.exports = {
  preset: "jest-expo",
  testMatch: ["**/tests/**/*.test.[jt]s?(x)"],
  modulePathIgnorePatterns: ["<rootDir>/.artifacts/"],
  setupFilesAfterEnv: ["<rootDir>/tests/setup.ts"],
  clearMocks: true,
  collectCoverageFrom: ["src/features/tournaments/engine/**/*.ts"],
};
