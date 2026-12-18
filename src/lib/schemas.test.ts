import { describe, expect, it } from "vitest";
import { CreateApplicationSchema, UpdateApplicationSchema } from "./schemas";

describe("CreateApplicationSchema", () => {
  it("fills defaults and trims input", () => {
    const parsed = CreateApplicationSchema.parse({ company: "  Stripe ", role: "SWE" });
    expect(parsed).toMatchObject({
      company: "Stripe",
      role: "SWE",
      status: "wishlist",
      appliedAt: null,
      notes: "",
    });
  });

  it("requires company and role", () => {
    const result = CreateApplicationSchema.safeParse({ company: " ", role: "" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe("Company is required");
  });

  it("rejects unknown statuses and malformed dates", () => {
    expect(
      CreateApplicationSchema.safeParse({ company: "A", role: "B", status: "ghosted" }).success,
    ).toBe(false);
    expect(
      CreateApplicationSchema.safeParse({ company: "A", role: "B", appliedAt: "June 3" }).success,
    ).toBe(false);
  });

  it("treats an empty date as no date", () => {
    expect(
      CreateApplicationSchema.parse({ company: "A", role: "B", appliedAt: "" }).appliedAt,
    ).toBe(null);
  });

  it("caps field lengths", () => {
    expect(CreateApplicationSchema.safeParse({ company: "x".repeat(201), role: "B" }).success).toBe(
      false,
    );
  });
});

describe("UpdateApplicationSchema", () => {
  it("accepts partial updates without applying defaults", () => {
    expect(UpdateApplicationSchema.parse({ status: "offer" })).toEqual({ status: "offer" });
  });

  it("still forbids blanking required fields", () => {
    expect(UpdateApplicationSchema.safeParse({ company: "" }).success).toBe(false);
  });
});
