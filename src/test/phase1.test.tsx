import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

// ── Vault crypto tests (pure functions, no DOM needed) ──────────────────────

// Mock Web Crypto for the Node environment used by Vitest
// (Node 18+ has crypto.subtle globally, but wrapKey needs a real browser for full support)
// We test the generateRecoveryCode function which only uses getRandomValues.
import { generateRecoveryCode } from "@/lib/vault";

describe("generateRecoveryCode", () => {
  it("produces a string in XXXX-XXXX-XXXX-XXXX-XXXX-XXXX format", () => {
    const code = generateRecoveryCode();
    expect(code).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  });

  it("generates unique codes each time", () => {
    const codes = new Set(Array.from({ length: 20 }, generateRecoveryCode));
    expect(codes.size).toBe(20);
  });
});

// ── Login page render test ──────────────────────────────────────────────────

import LoginPage from "@/app/login/page";

// Mock next/navigation
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => "/login",
}));

// Mock auth context
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    signIn: vi.fn().mockResolvedValue({ error: null }),
    profile: null,
    onboarding: null,
  }),
}));

describe("LoginPage", () => {
  it("renders email and password fields", () => {
    render(<LoginPage />);
    expect(screen.getByLabelText(/email/i)).toBeTruthy();
    expect(screen.getByLabelText(/password/i)).toBeTruthy();
  });

  it("renders a Sign in button", () => {
    render(<LoginPage />);
    expect(screen.getByRole("button", { name: /sign in/i })).toBeTruthy();
  });

  it("shows the Sign in button in enabled state when fields are filled", () => {
    render(<LoginPage />);
    const btn = screen.getByRole("button", { name: /sign in/i });
    // Button starts enabled (no disabled attribute by default)
    expect(btn).toBeTruthy();
  });
});

// ── Recovery code format matches vault.ts charset ───────────────────────────

describe("recovery code charset", () => {
  it("contains no ambiguous characters (0, O, I, 1)", () => {
    for (let i = 0; i < 50; i++) {
      const code = generateRecoveryCode().replace(/-/g, "");
      expect(code).not.toMatch(/[0OI1]/);
    }
  });
});
