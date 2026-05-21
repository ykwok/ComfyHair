import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { ScreenshotUploader } from "@/components/screenshot-uploader";

describe("ScreenshotUploader", () => {
  it("renders upload zone when no image", () => {
    render(<ScreenshotUploader imageUrl={null} onImageChange={() => {}} />);
    expect(screen.getByText(/拖拽图片到此处/)).toBeInTheDocument();
    expect(screen.getByText(/支持 Ctrl\+V 粘贴截图/)).toBeInTheDocument();
  });

  it("shows preview when image is set", () => {
    render(
      <ScreenshotUploader imageUrl="blob:test" onImageChange={() => {}} />
    );
    expect(screen.getByAltText("Screenshot preview")).toBeInTheDocument();
    expect(screen.getByRole("button")).toBeInTheDocument();
  });

  it("calls onImageChange with file on drop", async () => {
    const onChange = vi.fn();
    render(<ScreenshotUploader imageUrl={null} onImageChange={onChange} />);

    const file = new File(["dummy"], "test.png", { type: "image/png" });
    const dropZone = screen.getByText(/拖拽图片到此处/).closest("div")?.parentElement;
    if (!dropZone) throw new Error("Drop zone not found");

    fireEvent.dragOver(dropZone);
    fireEvent.drop(dropZone, {
      dataTransfer: { files: [file] },
    });

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledTimes(1);
    });
    const [url, receivedFile] = onChange.mock.calls[0];
    expect(typeof url).toBe("string");
    expect(receivedFile).toBe(file);
  });

  it("shows progress bar when uploading", () => {
    render(
      <ScreenshotUploader
        imageUrl={null}
        onImageChange={() => {}}
        uploading
        progress={45}
      />
    );
    expect(screen.getByText("45%")).toBeInTheDocument();
    expect(screen.getByText(/上传中/)).toBeInTheDocument();
  });

  it("clears image on remove button click", () => {
    const onChange = vi.fn();
    render(
      <ScreenshotUploader imageUrl="blob:test" onImageChange={onChange} />
    );
    fireEvent.click(screen.getByRole("button"));
    expect(onChange).toHaveBeenCalledWith(null);
  });
});
