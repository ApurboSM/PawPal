import { QueryClient, QueryFunction } from "@tanstack/react-query";

export function invalidatePetsQueries(qc: QueryClient) {
  qc.invalidateQueries({
    predicate: (q) => {
      const key0 = q.queryKey[0];
      return typeof key0 === "string" && key0.startsWith("/api/pets");
    },
  });
}

/** A failed API call. `message` is always safe to show a user; `status` is 0 when the server was never reached. */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * Builds a readable ApiError from a failed response. Our API always answers in
 * JSON; anything else (an HTML page from a host or proxy, e.g. Netlify's 404)
 * means the request never reached it, and must not be dumped into a toast.
 */
export async function toApiError(res: Response, fallback?: string): Promise<ApiError> {
  const body = await res.text().catch(() => "");
  try {
    const data = JSON.parse(body);
    // Validation failures carry the field-level reason; it beats "Invalid details".
    const message = data?.errors?.[0]?.message ?? data?.message;
    if (typeof message === "string" && message) return new ApiError(res.status, message);
  } catch {
    // Not JSON — fall through to a status-based message.
  }

  if (res.status === 404 || res.status >= 502) {
    return new ApiError(
      res.status,
      "Biral Bari's server can't be reached right now. Please try again in a moment.",
    );
  }
  return new ApiError(res.status, fallback ?? "Something went wrong. Please try again.");
}

/** fetch, but a dropped connection becomes an ApiError instead of "Failed to fetch". */
async function send(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch {
    throw new ApiError(0, "Can't reach Biral Bari. Check your internet connection and try again.");
  }
}

async function throwIfResNotOk(res: Response) {
  if (!res.ok) throw await toApiError(res);
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  const res = await send(url, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const res = await send(queryKey[0] as string, {
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      // Keep the UI snappy without letting cache grow forever.
      staleTime: 30_000,
      gcTime: 10 * 60_000,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
