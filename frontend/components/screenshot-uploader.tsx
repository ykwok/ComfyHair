"use client";

import { useCallback, useRef, useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Upload, ImageIcon, X, ClipboardPaste } from "lucide-react";
import { cn } from "@/lib/utils";

interface ScreenshotUploaderProps {
  imageUrl: string | null;
  onImageChange: (url: string | null, file?: File) => void;
  uploading?: boolean;
  progress?: number;
}

export function ScreenshotUploader({
  imageUrl,
  onImageChange,
  uploading = false,
  progress = 0,
}: ScreenshotUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith("image/")) return;
      const url = URL.createObjectURL(file);
      onImageChange(url, file);
    },
    [onImageChange]
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const onPaste = useCallback(
    (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) handleFile(file);
          break;
        }
      }
    },
    [handleFile]
  );

  useEffect(() => {
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [onPaste]);

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
      />

      {!imageUrl ? (
        <Card
          className={cn(
            "border-dashed transition-colors",
            dragOver ? "border-primary bg-primary/5" : "border-muted-foreground/25"
          )}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
        >
          <CardContent className="flex flex-col items-center justify-center py-10 px-4 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <Upload className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium">拖拽图片到此处，或点击上传</p>
            <p className="mt-1 text-xs text-muted-foreground">支持 Ctrl+V 粘贴截图</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={() => inputRef.current?.click()}>
              <ImageIcon className="mr-2 h-4 w-4" />
              选择图片
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="relative rounded-xl overflow-hidden border bg-muted">
          <img src={imageUrl} alt="Screenshot preview" className="w-full max-h-96 object-contain" />
          <Button
            variant="secondary"
            size="icon"
            className="absolute top-2 right-2 h-7 w-7 rounded-full opacity-90"
            onClick={() => onImageChange(null)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}

      {uploading && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <ClipboardPaste className="h-3 w-3" />
              上传中...
            </span>
            <span>{progress}%</span>
          </div>
          <Progress value={progress} />
        </div>
      )}
    </div>
  );
}
