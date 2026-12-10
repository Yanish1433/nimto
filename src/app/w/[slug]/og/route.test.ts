import { afterEach, expect, it, vi } from "vitest";
import { GET } from "./route";

afterEach(() => vi.unstubAllEnvs());

it("draws nothing unless OG_DYNAMIC is 1", async () => {
  vi.stubEnv("OG_DYNAMIC", "");
  const params = Promise.resolve({ slug: "aryan-riya" });
  expect((await GET(new Request("http://localhost:3000/og"), { params })).status).toBe(404);
});
