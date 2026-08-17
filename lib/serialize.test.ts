import { describe, it, expect } from "vitest";
import { withId, withIds } from "./serialize";

describe("withId", () => {
  it("renames _id to id and stringifies it", () => {
    const doc = { _id: { toString: () => "abc123" }, title: "Cook" };
    const result = withId(doc);
    expect(result.id).toBe("abc123");
    expect(result.title).toBe("Cook");
  });

  it("strips the Mongoose __v field", () => {
    const doc = { _id: "abc123", __v: 0, title: "Cook" };
    const result = withId(doc);
    expect(result).not.toHaveProperty("__v");
  });

  it("does not leave _id on the result", () => {
    const doc = { _id: "abc123", title: "Cook" };
    const result = withId(doc);
    expect(result).not.toHaveProperty("_id");
  });
});

describe("withIds", () => {
  it("maps withId across an array", () => {
    const docs = [
      { _id: "a", title: "One" },
      { _id: "b", title: "Two" },
    ];
    const result = withIds(docs);
    expect(result).toEqual([
      { id: "a", title: "One" },
      { id: "b", title: "Two" },
    ]);
  });

  it("returns an empty array unchanged", () => {
    expect(withIds([])).toEqual([]);
  });
});
