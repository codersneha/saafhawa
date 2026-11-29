// @vitest-environment jsdom
/**
 * Community notice: copying the message and the WhatsApp share link.
 */
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CommunityNotice } from "../../../src/client/components/CommunityNotice";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("CommunityNotice", () => {
  it("copies the message and links to WhatsApp", async () => {
    const writeText = vi.fn(async () => undefined);
    const user = userEvent.setup();
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<CommunityNotice text="Air alert" lang="en" />);
    await user.click(screen.getByRole("button", { name: /copy message/i }));
    expect(writeText).toHaveBeenCalledWith("Air alert");
    expect(screen.getByRole("status")).toHaveTextContent(/copied/i);
    expect(screen.getByRole("link", { name: /whatsapp/i })).toHaveAttribute(
      "href",
      "https://wa.me/?text=Air%20alert",
    );
  });
});
