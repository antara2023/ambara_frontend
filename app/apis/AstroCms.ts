export type AstroCategoryItem = {
  _id: string;
  name: string;
  slug: string;
  parent?: { _id: string; name: string; fullUrl: string } | string | null;
  fullUrl: string;
  createdAt?: string;
  updatedAt?: string;
};

export type AstroContentFaq = { question: string; answer: string };

export type AstroContentItem = {
  _id: string;
  title: string;
  slug: string;
  url: string;
  content: string;
  cardDescription: string;
  category: { _id: string; name: string; fullUrl: string } | string;
  metaTitle?: string;
  metaKeywords?: string;
  metaDescription?: string;
  postedBy?: string;
  faqs?: AstroContentFaq[];
  publishedAt?: string;
  lastUpdatedAt?: string;
};

async function apiReq<T>(
  path: string,
  apiBase: string,
  opts: { method?: string; token?: string | null; body?: unknown } = {},
): Promise<T> {
  const base = apiBase.replace(/\/+$/, "");
  const headers: Record<string, string> = { accept: "application/json" };
  if (opts.body !== undefined) headers["content-type"] = "application/json";
  if (opts.token) headers.authorization = `Bearer ${opts.token}`;

  const res = await fetch(`${base}/api/v1${path}`, {
    method: opts.method || "GET",
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });

  const json = (await res.json().catch(() => null)) as { success?: boolean; data?: T; message?: string } | null;
  if (!res.ok || !json?.success) {
    throw new Error(json?.message || `Request failed (${res.status})`);
  }
  return json.data as T;
}

export const slugifyCms = (v: string) =>
  String(v || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]+/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

export const fetchAstroCategories = (apiBase: string) =>
  apiReq<AstroCategoryItem[]>("/astro-category/all", apiBase);

export const createAstroCategory = (
  payload: { name: string; slug: string; parent?: string | null },
  apiBase: string,
  token: string,
) => apiReq<AstroCategoryItem>("/astro-category", apiBase, { method: "POST", body: payload, token });

export const updateAstroCategory = (
  id: string,
  payload: { name: string; slug: string; parent?: string | null },
  apiBase: string,
  token: string,
) => apiReq<AstroCategoryItem>(`/astro-category/${id}`, apiBase, { method: "PUT", body: payload, token });

export const deleteAstroCategory = (id: string, apiBase: string, token: string) =>
  apiReq<{ deleted: boolean }>(`/astro-category/${id}`, apiBase, { method: "DELETE", token });

export const fetchAstroContentList = (
  params: { page?: number; limit?: number; category?: string; search?: string },
  apiBase: string,
) => {
  const qs = new URLSearchParams();
  if (params.page) qs.set("page", String(params.page));
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.category) qs.set("category", params.category);
  if (params.search) qs.set("search", params.search);
  return apiReq<{
    items: AstroContentItem[];
    pagination: { total: number; page: number; limit: number; totalPages: number };
  }>(`/astro-content/all?${qs.toString()}`, apiBase);
};

export const fetchAstroContentById = (id: string, apiBase: string) =>
  apiReq<AstroContentItem>(`/astro-content/${id}`, apiBase);

export const createAstroContent = (payload: Record<string, unknown>, apiBase: string, token: string) =>
  apiReq<AstroContentItem>("/astro-content", apiBase, { method: "POST", body: payload, token });

export const updateAstroContent = (id: string, payload: Record<string, unknown>, apiBase: string, token: string) =>
  apiReq<AstroContentItem>(`/astro-content/${id}`, apiBase, { method: "PUT", body: payload, token });

export const deleteAstroContent = (id: string, apiBase: string, token: string) =>
  apiReq<{ deleted: boolean }>(`/astro-content/${id}`, apiBase, { method: "DELETE", token });

export const bulkDeleteAstroContent = (ids: string[], apiBase: string, token: string) =>
  apiReq<{ deletedCount: number }>("/astro-content/bulk-delete", apiBase, {
    method: "POST",
    body: { ids },
    token,
  });
