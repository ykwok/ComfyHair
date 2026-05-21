"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Copy, Check } from "lucide-react";
import { toast } from "sonner";

interface ScriptGeneratorProps {
  scripts: {
    standard: string;
    concise: string;
    warm: string;
  };
}

export function ScriptGenerator({ scripts }: ScriptGeneratorProps) {
  const [copied, setCopied] = useState(false);
  const [activeStyle, setActiveStyle] = useState<"standard" | "concise" | "warm">("standard");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(scripts[activeStyle]);
      setCopied(true);
      toast.success("话术已复制到剪贴板");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("复制失败，请手动复制");
    }
  };

  const styleMap: Record<string, string> = {
    standard: "标准",
    concise: "简洁",
    warm: "热情",
  };

  return (
    <Card className="shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">AI 生成话术</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Tabs value={activeStyle} onValueChange={(v) => setActiveStyle(v as typeof activeStyle)}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="standard">标准</TabsTrigger>
            <TabsTrigger value="concise">简洁</TabsTrigger>
            <TabsTrigger value="warm">热情</TabsTrigger>
          </TabsList>
          <TabsContent value="standard" className="mt-3">
            <Textarea readOnly value={scripts.standard} rows={6} className="resize-none bg-muted/40" />
          </TabsContent>
          <TabsContent value="concise" className="mt-3">
            <Textarea readOnly value={scripts.concise} rows={6} className="resize-none bg-muted/40" />
          </TabsContent>
          <TabsContent value="warm" className="mt-3">
            <Textarea readOnly value={scripts.warm} rows={6} className="resize-none bg-muted/40" />
          </TabsContent>
        </Tabs>

        <Button onClick={handleCopy} className="w-full" variant="outline">
          {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
          复制{styleMap[activeStyle]}话术
        </Button>
      </CardContent>
    </Card>
  );
}
