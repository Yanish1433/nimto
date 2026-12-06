import { describe, expect, it } from "vitest";
import { templates } from "./index";

describe("template registry", () => {
  it("marks Dabu premium and Sindoor free", () => {
    expect(templates.dabu.premium).toBe(true);
    expect(templates.sindoor.premium).toBe(false);
  });
  it("keys every entry by its own id and gives it a component", () => {
    for (const [key, t] of Object.entries(templates)) {
      expect(t.id).toBe(key);
      expect(t.name.length).toBeGreaterThan(0);
      expect(t.component).toBeTruthy();
    }
  });
});
