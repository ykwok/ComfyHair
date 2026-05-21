export type FollowUpStatus = "未联系" | "已打招呼" | "已回复" | "已忽略";

export interface CompetencyItem {
  id: string;
  name: string;
  type: "required" | "bonus";
  weight: number;
}

export interface JobPosition {
  id: string;
  title: string;
  department: string;
  competencies: CompetencyItem[];
  createdAt: string;
}

export interface Candidate {
  id: string;
  name: string;
  avatar?: string;
  position: string;
  score: number;
  matchedItems: string[];
  missingItems: string[];
  aiReason: string;
  screenshotUrl?: string;
  followUpStatus: FollowUpStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ScriptStyle {
  id: "standard" | "concise" | "warm";
  name: string;
}

export interface ConversationMessage {
  id: string;
  candidateId: string;
  content: string;
  type: "outbound" | "reply" | "system";
  timestamp: string;
}

export interface DashboardStats {
  todayProcessed: number;
  todayScoreAvg: number;
  pendingFollowUps: number;
  highScoreCandidates: number;
}
