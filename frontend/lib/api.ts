export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// --- Types ---

export interface Hairstyle {
  id: string;
  name: string;
  thumbnail: string;
  description: string;
}

export interface ModelReview {
  model_name: string;
  style: string;
  comment: string;
}

export interface GenerationResult {
  hairstyle_id: string;
  hairstyle_name: string;
  original_image_url: string;
  result_image_url: string;
  reviews: ModelReview[];
}

export type TaskStatus = "pending" | "running" | "completed" | "failed";

export interface GenerationTask {
  task_id: string;
  status: TaskStatus;
  progress?: number;
  message?: string;
  results?: GenerationResult[];
  error?: string;
}

export interface ShareData {
  share_id: string;
  task_id: string;
  results: GenerationResult[];
  created_at: string;
}

export interface CreateGenerationResponse {
  task_id: string;
}

export interface CreateShareResponse {
  share_id: string;
  share_url: string;
}

// --- Error handling ---

export class ApiError extends Error {
  constructor(
    message: string,
    public status?: number,
    public code?: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function getErrorMessage(status: number): string {
  switch (status) {
    case 400:
      return "请求参数错误";
    case 401:
      return "未授权，请重新登录";
    case 403:
      return "没有权限执行此操作";
    case 404:
      return "请求的资源不存在";
    case 429:
      return "请求过于频繁，请稍后再试";
    case 500:
      return "服务器内部错误";
    case 502:
    case 503:
      return "服务暂时不可用，请稍后再试";
    default:
      return `网络错误 (${status})`;
  }
}

async function parseError(res: Response): Promise<string> {
  try {
    const data = await res.json();
    return data.detail || data.message || getErrorMessage(res.status);
  } catch {
    return getErrorMessage(res.status);
  }
}

async function fetchWithRetry(
  input: RequestInfo,
  init?: RequestInit,
  retries = 2
): Promise<Response> {
  let lastError: Error | undefined;

  for (let i = 0; i <= retries; i++) {
    try {
      const res = await fetch(input, {
        ...init,
        headers: {
          Accept: "application/json",
          ...init?.headers,
        },
      });

      if (!res.ok) {
        const msg = await parseError(res);
        throw new ApiError(msg, res.status);
      }

      return res;
    } catch (err) {
      lastError = err as Error;

      // Don't retry client errors (4xx) except 429
      if (err instanceof ApiError && err.status) {
        if (err.status >= 400 && err.status < 500 && err.status !== 429) {
          throw err;
        }
      }

      if (i < retries) {
        const delay = Math.min(1000 * 2 ** i, 4000);
        await new Promise((r) => setTimeout(r, delay));
      }
    }
  }

  throw lastError ?? new ApiError("网络请求失败");
}

// --- Public API ---

/**
 * 获取发型列表
 */
export async function getHairstyles(): Promise<Hairstyle[]> {
  const res = await fetchWithRetry(`${API_BASE_URL}/api/v1/hairstyles`);
  return res.json();
}

/**
 * 创建生成任务（上传照片 + 选择发型）
 */
export async function createGeneration(
  photo: File,
  hairstyles: string[]
): Promise<CreateGenerationResponse> {
  const form = new FormData();
  form.append("photo", photo);
  hairstyles.forEach((id) => form.append("hairstyles", id));

  const res = await fetchWithRetry(`${API_BASE_URL}/api/v1/generations`, {
    method: "POST",
    body: form,
  });
  return res.json();
}

/**
 * 查询生成任务状态和结果
 */
export async function getGeneration(taskId: string): Promise<GenerationTask> {
  const res = await fetchWithRetry(
    `${API_BASE_URL}/api/v1/generations/${taskId}`
  );
  return res.json();
}

/**
 * 创建分享链接
 */
export async function createShare(
  taskId: string
): Promise<CreateShareResponse> {
  const res = await fetchWithRetry(
    `${API_BASE_URL}/api/v1/generations/${taskId}/share`,
    { method: "POST" }
  );
  return res.json();
}

/**
 * 获取分享内容
 */
export async function getShare(shareId: string): Promise<ShareData> {
  const res = await fetchWithRetry(
    `${API_BASE_URL}/api/v1/share/${shareId}`
  );
  return res.json();
}

// --- Polling helper ---

export interface PollOptions {
  interval?: number;
  onProgress?: (task: GenerationTask) => void;
  onError?: (err: ApiError) => void;
}

export function pollGeneration(
  taskId: string,
  options: PollOptions = {}
): Promise<GenerationTask> {
  const { interval = 2000, onProgress, onError } = options;

  return new Promise((resolve, reject) => {
    const tick = async () => {
      try {
        const task = await getGeneration(taskId);
        onProgress?.(task);

        if (task.status === "completed") {
          resolve(task);
          return;
        }

        if (task.status === "failed") {
          reject(
            new ApiError(task.error || "生成失败，请重试", undefined, "GENERATION_FAILED")
          );
          return;
        }

        setTimeout(tick, interval);
      } catch (err) {
        onError?.(err as ApiError);
        // Continue polling on network errors unless it's a terminal client error
        const apiErr = err as ApiError;
        if (apiErr.status && apiErr.status >= 400 && apiErr.status < 500 && apiErr.status !== 429) {
          reject(err);
          return;
        }
        setTimeout(tick, interval);
      }
    };

    tick();
  });
}
