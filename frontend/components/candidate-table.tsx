"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Candidate, FollowUpStatus } from "@/types";

interface CandidateTableProps {
  candidates: Candidate[];
  onStatusChange?: (id: string, status: FollowUpStatus) => void;
}

const statusColor: Record<FollowUpStatus, string> = {
  "未联系": "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  "已打招呼": "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  "已回复": "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  "已忽略": "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300",
};

export function CandidateTable({ candidates, onStatusChange }: CandidateTableProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const filtered = candidates.filter((c) => {
    const matchSearch = c.name.includes(search) || c.position.includes(search);
    const matchStatus = statusFilter === "all" ? true : c.followUpStatus === statusFilter;
    return matchSearch && matchStatus;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="搜索姓名或岗位..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-8"
          />
        </div>
        <Select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="w-full sm:w-40"
        >
          <option value="all">全部状态</option>
          <option value="未联系">未联系</option>
          <option value="已打招呼">已打招呼</option>
          <option value="已回复">已回复</option>
          <option value="已忽略">已忽略</option>
        </Select>
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>姓名</TableHead>
              <TableHead>岗位</TableHead>
              <TableHead>分数</TableHead>
              <TableHead>状态</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paged.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                  暂无数据
                </TableCell>
              </TableRow>
            )}
            {paged.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="font-medium">{c.name}</TableCell>
                <TableCell>{c.position}</TableCell>
                <TableCell>
                  <span
                    className={cn(
                      "font-semibold",
                      c.score >= 80 && "text-emerald-600 dark:text-emerald-400",
                      c.score >= 60 && c.score < 80 && "text-amber-600 dark:text-amber-400",
                      c.score < 60 && "text-red-600 dark:text-red-400"
                    )}
                  >
                    {c.score}
                  </span>
                </TableCell>
                <TableCell>
                  {onStatusChange ? (
                    <Select
                      value={c.followUpStatus}
                      onChange={(e) => onStatusChange(c.id, e.target.value as FollowUpStatus)}
                      className="h-7 text-xs w-28"
                    >
                      <option value="未联系">未联系</option>
                      <option value="已打招呼">已打招呼</option>
                      <option value="已回复">已回复</option>
                      <option value="已忽略">已忽略</option>
                    </Select>
                  ) : (
                    <Badge variant="secondary" className={cn("text-[10px]", statusColor[c.followUpStatus])}>
                      {c.followUpStatus}
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <Link href={`/candidates/${c.id}`}>
                    <Button variant="ghost" size="sm">
                      详情
                    </Button>
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">
          共 {filtered.length} 条，第 {page} / {totalPages} 页
        </span>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
