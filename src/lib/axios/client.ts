import axios, { AxiosError, type AxiosResponse } from "axios";

export interface ApiErrorPayload {
  message: string;
  code?: string;
  status?: number;
  details?: unknown;
}

export class ApiClientError extends Error {
  public readonly status?: number;
  public readonly code?: string;
  public readonly details?: unknown;

  constructor(payload: ApiErrorPayload) {
    super(payload.message);
    this.name = "ApiClientError";
    this.status = payload.status;
    this.code = payload.code;
    this.details = payload.details;
  }
}

interface RawErrorBody {
  message?: string;
  error?: string;
  code?: string;
  details?: unknown;
}

function normalizeAxiosError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<RawErrorBody>;
    const status = axiosError.response?.status;
    const data = axiosError.response?.data;

    let message =
      data?.message ??
      data?.error ??
      "Không thể kết nối máy chủ. Vui lòng thử lại sau.";

    if (axiosError.code === "ECONNABORTED") {
      message = "Yêu cầu quá thời gian chờ. Vui lòng kiểm tra kết nối mạng.";
    } else if (status === 401) {
      message = data?.message ?? "Phiên làm việc đã hết hạn.";
    } else if (status === 404) {
      message = data?.message ?? "Không tìm thấy dữ liệu yêu cầu.";
    } else if (status && status >= 500) {
      message = data?.message ?? "Hệ thống đang bận. Vui lòng thử lại sau.";
    }

    return new ApiClientError({
      message,
      code: data?.code ?? axiosError.code,
      status,
      details: data?.details,
    });
  }

  return new ApiClientError({
    message:
      error instanceof Error
        ? error.message
        : "Đã xảy ra lỗi không xác định.",
  });
}

export const apiClient = axios.create({
  baseURL: "/api",
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: unknown) => Promise.reject(normalizeAxiosError(error)),
);
