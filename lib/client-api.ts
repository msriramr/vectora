"use client";

export async function api<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers ?? {})
    }
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error ?? "Request failed");
  }

  if (response.headers.get("content-type")?.includes("application/pdf")) {
    throw new Error("Use raw fetch for PDF responses");
  }

  return response.json() as Promise<T>;
}
