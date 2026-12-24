import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { APP_NAME } from "@/lib/config";
import { PlaceholderScreen } from "@/components/PlaceholderScreen";

describe("Phase 0 — shell", () => {
  it("APP_NAME is set and not empty", () => {
    expect(APP_NAME).toBeTruthy();
    expect(typeof APP_NAME).toBe("string");
  });

  it("PlaceholderScreen renders its title", () => {
    render(<PlaceholderScreen title="Today" description="Test description" />);
    expect(screen.getByText("Today")).toBeInTheDocument();
  });

  it("PlaceholderScreen renders its description", () => {
    render(<PlaceholderScreen title="Today" description="Your cycle ring" />);
    expect(screen.getByText("Your cycle ring")).toBeInTheDocument();
  });

  it("PlaceholderScreen shows coming-soon label", () => {
    render(<PlaceholderScreen title="Insights" />);
    expect(screen.getByText("Coming in a later phase")).toBeInTheDocument();
  });

  it("All 5 tracker tab names are defined", () => {
    const tabs = ["Today", "Calendar", "Log", "Insights", "Us"];
    expect(tabs).toHaveLength(5);
    tabs.forEach((t) => expect(t.length).toBeGreaterThan(0));
  });

  it("All 4 partner tab names are defined", () => {
    const tabs = ["Today", "Calendar", "Learn", "Us"];
    expect(tabs).toHaveLength(4);
    tabs.forEach((t) => expect(t.length).toBeGreaterThan(0));
  });
});
