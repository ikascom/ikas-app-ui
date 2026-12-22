import { fileURLToPath } from "node:url"
import { defineConfig } from "vitest/config"

const registry = fileURLToPath(new URL("./registry", import.meta.url))

export default defineConfig({
  resolve: { alias: { "@/components": registry, "@/demos": fileURLToPath(new URL("./demos", import.meta.url)), "@": registry } },
  test: { include: ["tests/**/*.test.{ts,tsx}"] },
})
