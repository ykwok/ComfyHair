import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { ScriptGenerator } from "@/components/script-generator";
import { toast } from "sonner";

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe("ScriptGenerator", () => {
  const scripts = {
    standard: "您好，我是 ATT 猎头顾问。",
    concise: "您好，方便聊一下吗？",
    warm: "您好呀！有个超棒的机会想跟您聊聊～",
  };

  Object.defineProperty(navigator, "clipboard", {
    value: {
      writeText: vi.fn(() => Promise.resolve()),
    },
    writable: true,
    configurable: true,
  });

  it("renders all three script tabs", () => {
    render(<ScriptGenerator scripts={scripts} />);
    expect(screen.getByRole("tab", { name: "标准" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "简洁" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "热情" })).toBeInTheDocument();
  });

  it("switches between script styles", () => {
    render(<ScriptGenerator scripts={scripts} />);
    expect(screen.getByDisplayValue(scripts.standard)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "简洁" }));
    expect(screen.getByDisplayValue(scripts.concise)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "热情" }));
    expect(screen.getByDisplayValue(scripts.warm)).toBeInTheDocument();
  });

  it("copies current script to clipboard and shows toast", async () => {
    render(<ScriptGenerator scripts={scripts} />);
    fireEvent.click(screen.getByRole("button", { name: /复制/ }));

    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(scripts.standard);
      expect(toast.success).toHaveBeenCalledWith("话术已复制到剪贴板");
    });
  });

  it("copies correct style after switching tab", async () => {
    render(<ScriptGenerator scripts={scripts} />);
    fireEvent.click(screen.getByRole("tab", { name: "简洁" }));
    fireEvent.click(screen.getByRole("button", { name: /复制/ }));

    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(scripts.concise);
    });
  });
});
