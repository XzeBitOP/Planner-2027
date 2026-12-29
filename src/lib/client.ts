export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    credentials: "include",
  });
  if (response.status === 401) {
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
      window.location.href = "/login";
    }
    throw new Error("Unauthorized");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Request failed");
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(`lb:cache:${path}`, JSON.stringify(data));
    } catch {
      /* ignore quota */
    }
  }
  return data as T;
}

export function cached<T>(path: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(`lb:cache:${path}`);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
