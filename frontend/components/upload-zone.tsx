"use client";

import { useCallback, useState, useRef } from "react";
import { Upload, X, ImageIcon, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface UploadZoneProps {
  image: string | null;
  file: File | null;
  onImageChange: (image: string | null, file: File | null) => void;
}

export function UploadZone({ image, file, onImageChange }: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const validateFile = (file: File): boolean => {
    if (!file.type.startsWith("image/")) {
      toast.error("请上传图片文件", { description: "支持的格式：JPG、PNG、WebP" });
      return false;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("图片过大", { description: "请上传小于 10MB 的图片" });
      return false;
    }
    return true;
  };

  const handleFile = (f: File) => {
    if (!validateFile(f)) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      onImageChange(result, f);
      toast.success("图片上传成功", { description: "已自动识别人脸区域" });
    };
    reader.readAsDataURL(f);
  };

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile) handleFile(droppedFile);
    },
    [onImageChange]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handlePaste = useCallback(
    (e: React.ClipboardEvent) => {
      const items = e.clipboardData.items;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const pastedFile = item.getAsFile();
          if (pastedFile) handleFile(pastedFile);
          return;
        }
      }
    },
    [onImageChange]
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) handleFile(selectedFile);
  };

  return (
    <div className="w-full" onPaste={handlePaste}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleInputChange}
      />

      {!image ? (
        <div
          onClick={() => inputRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 transition-colors sm:p-12 ${
            isDragging
              ? "border-primary bg-primary/5"
              : "border-muted-foreground/20 bg-muted/30 hover:border-muted-foreground/40"
          }`}
        >
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
            <Upload className="h-6 w-6 text-primary" />
          </div>
          <p className="mb-1 text-base font-medium">点击或拖拽上传照片</p>
          <p className="mb-4 text-sm text-muted-foreground">支持 JPG、PNG、WebP，最大 10MB</p>
          <p className="text-xs text-muted-foreground/60">也可以直接粘贴图片（Ctrl+V）</p>
          <div className="mt-4 flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
            <AlertCircle className="h-3.5 w-3.5" />
            <span>请上传正面清晰的人脸照片以获得最佳效果</span>
          </div>
        </div>
      ) : (
        <div className="relative mx-auto w-full max-w-sm">
          <div className="relative overflow-hidden rounded-2xl border border-border shadow-sm">
            <img
              src={image}
              alt="Uploaded preview"
              className="aspect-square w-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src = "/file.svg";
              }}
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="rounded-full border-2 border-dashed border-white/70 bg-black/30 px-4 py-2 text-sm font-medium text-white backdrop-blur-sm">
                人脸检测区域
              </div>
            </div>
          </div>
          <Button
            variant="destructive"
            size="icon"
            className="absolute -right-2 -top-2 h-7 w-7 rounded-full shadow-md"
            onClick={() => onImageChange(null, null)}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            检测到人脸，可继续选择发型
          </p>
        </div>
      )}
    </div>
  );
}
