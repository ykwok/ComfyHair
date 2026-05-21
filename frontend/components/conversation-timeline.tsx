"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ConversationMessage } from "@/types";
import { MessageCircle, Reply, Bot } from "lucide-react";

interface ConversationTimelineProps {
  messages: ConversationMessage[];
}

const typeConfig = {
  outbound: { icon: MessageCircle, label: "发送", color: "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300" },
  reply: { icon: Reply, label: "回复", color: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" },
  system: { icon: Bot, label: "系统", color: "bg-slate-50 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
};

export function ConversationTimeline({ messages }: ConversationTimelineProps) {
  const sorted = [...messages].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  return (
    <div className="space-y-4">
      {sorted.length === 0 && (
        <Card className="shadow-sm">
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            暂无对话记录
          </CardContent>
        </Card>
      )}
      {sorted.map((msg, idx) => {
        const config = typeConfig[msg.type];
        const Icon = config.icon;
        return (
          <div key={msg.id} className="flex gap-3">
            <div className="flex flex-col items-center">
              <div className={cn("flex h-8 w-8 items-center justify-center rounded-full", config.color)}>
                <Icon className="h-4 w-4" />
              </div>
              {idx < sorted.length - 1 && <div className="mt-1 h-full w-px bg-border" />}
            </div>
            <Card className="flex-1 shadow-sm">
              <CardContent className="py-3 px-4">
                <div className="flex items-center justify-between mb-1">
                  <Badge variant="secondary" className={cn("text-[10px]", config.color)}>
                    {config.label}
                  </Badge>
                  <span className="text-[10px] text-muted-foreground">
                    {new Date(msg.timestamp).toLocaleString("zh-CN")}
                  </span>
                </div>
                <p className="text-sm leading-relaxed">{msg.content}</p>
              </CardContent>
            </Card>
          </div>
        );
      })}
    </div>
  );
}
