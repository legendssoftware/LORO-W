import { describe, expect, it } from "vitest";
import { groupNavRoutes } from "@/lib/nav-sections";

describe("groupNavRoutes", () => {
  it("orders staff routes into sections and skips empty ones", () => {
    const grouped = groupNavRoutes([
      { path: "/iot", label: "IoT" },
      { path: "/dashboard", label: "Home" },
      { path: "/payslips", label: "Payslips" },
      { path: "/leave", label: "Leave" },
      { path: "/staff", label: "Staff" },
      { path: "/claims", label: "Claims" },
      { path: "/visits", label: "Visits" },
      { path: "/performance", label: "Performance" },
    ]);

    expect(grouped.map((section) => section.id)).toEqual([
      "overview",
      "people",
      "operations",
      "finance",
      "insights",
    ]);
    expect(grouped.find((section) => section.id === "people")?.routes.map((route) => route.path)).toEqual([
      "/staff",
      "/leave",
      "/payslips",
    ]);
    expect(grouped.find((section) => section.id === "operations")?.routes.map((route) => route.path)).toEqual([
      "/visits",
      "/iot",
    ]);
  });

  it("groups the client portal into overview, commerce, and account", () => {
    const grouped = groupNavRoutes([
      { path: "/account", label: "Account" },
      { path: "/store", label: "Store" },
      { path: "/dashboard", label: "Home" },
      { path: "/orders", label: "Orders" },
      { path: "/projects", label: "Projects" },
    ]);

    expect(grouped.map((section) => section.id)).toEqual([
      "overview",
      "commerce",
      "account",
    ]);
    expect(grouped.find((section) => section.id === "commerce")?.routes.map((route) => route.path)).toEqual([
      "/store",
      "/orders",
      "/projects",
    ]);
  });

  it("puts an unknown path on overview", () => {
    const grouped = groupNavRoutes([
      { path: "/journals", label: "Journals" },
      { path: "/claims", label: "Claims" },
    ]);

    expect(grouped.map((section) => section.id)).toEqual(["overview", "finance"]);
    expect(grouped[0]?.routes.map((route) => route.path)).toEqual(["/journals"]);
  });
});
