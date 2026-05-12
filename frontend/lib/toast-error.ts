import { toast } from "sonner";
import { ApiError } from "./api";

export function handleApiError(err: unknown, fallback = "操作失败"): void {
  if (err instanceof ApiError) {
    toast.error(err.message || fallback);
  } else if (err instanceof Error) {
    toast.error(err.message || fallback);
  } else {
    toast.error(fallback);
  }
}
