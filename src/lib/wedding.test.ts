import { describe, expect, it } from "vitest";
import { getWeddingBySlug } from "./wedding";

describe("getWeddingBySlug", () => {
  it("returns the sample wedding for ram-sita", () => {
    const wedding = getWeddingBySlug("ram-sita");
    expect(wedding?.slug).toBe("ram-sita");
    expect(wedding?.couple.first.en).toBe("Ram");
    expect(wedding?.events).toHaveLength(3);
    expect(wedding?.template).toBe("sindoor");
  });
  it("returns the Dabu sample wedding for sujan-anjali", () => {
    const wedding = getWeddingBySlug("sujan-anjali");
    expect(wedding?.slug).toBe("sujan-anjali");
    expect(wedding?.template).toBe("dabu");
    expect(wedding?.couple.first.ne).toBe("सुजन");
    expect(wedding?.events).toHaveLength(3);
  });
  it("returns null for an unknown slug", () => {
    expect(getWeddingBySlug("nobody-here")).toBeNull();
    expect(getWeddingBySlug("")).toBeNull();
  });
});
