import { useEffect, useState } from "react";
import { data, Link, redirect, useLoaderData, useNavigate } from "react-router";
import type { MetaFunction } from "react-router";
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight, FolderOpen, Search } from "lucide-react";
import type { Route } from "./+types/blog";
import { serverEnv } from "~/lib/env.server";
import { langFromRequest, withLang } from "~/lib/lang";
import { envFromMatches, seo } from "~/lib/seo";
import { Breadcrumb } from "~/components/ui/Breadcrumb";

export const headers: Route.HeadersFunction = () => ({
  "Cache-Control": "no-cache",
});

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = langFromRequest(request);
  const url = new URL(request.url);
  const categorySlugParam = (params.categorySlug || "").toLowerCase().trim();

  if (params.page !== undefined) {
    const parsed = Number(params.page);
    if (!Number.isInteger(parsed) || parsed < 1) {
      throw data({ message: "Not found" }, { status: 404 });
    }
    if (parsed === 1) {
      const nextParams = new URLSearchParams(url.searchParams);
      nextParams.delete("page");
      const qs = nextParams.toString();
      const targetBase = categorySlugParam
        ? withLang(lang, `/blog/category/${categorySlugParam}`)
        : withLang(lang, "/blog");
      return redirect(`${targetBase}${qs ? `?${qs}` : ""}`, 301);
    }
  }

  const rawPage = params.page ?? url.searchParams.get("page") ?? "1";
  const page = Math.max(1, Number(rawPage) || 1);
  const search = (url.searchParams.get("q") || "").trim();
  const base = serverEnv.apiUrl.replace(/\/+$/, "");

  const catRes = await fetch(`${base}/api/v1/astro-category/all`, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(5000),
  }).catch(() => null);
  const catJson = catRes?.ok ? await catRes.json().catch(() => null) : null;
  const categories = Array.isArray(catJson?.data) ? catJson.data : [];

  let activeCatObj: any = null;
  if (categorySlugParam) {
    activeCatObj = categories.find((c: any) => c.slug === categorySlugParam) || null;
    if (!activeCatObj) {
      throw data({ message: "Category not found" }, { status: 404 });
    }
  } else {
    const queryCat = (url.searchParams.get("category") || url.searchParams.get("cat") || "").trim();
    if (queryCat) {
      activeCatObj = categories.find((c: any) => c._id === queryCat || c.slug === queryCat) || null;
      if (activeCatObj) {
        return redirect(withLang(lang, `/blog/category/${activeCatObj.slug}`), 301);
      }
    }
  }

  const contentQs = new URLSearchParams({
    page: String(page),
    limit: "12",
  });
  if (activeCatObj?._id) contentQs.set("category", activeCatObj._id);
  if (search) contentQs.set("search", search);

  const contentRes = await fetch(`${base}/api/v1/astro-content/all?${contentQs.toString()}`, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(5000),
  }).catch(() => null);
  const contentJson = contentRes?.ok ? await contentRes.json().catch(() => null) : null;

  const items = Array.isArray(contentJson?.data?.items) ? contentJson.data.items : [];
  const pagination = contentJson?.data?.pagination || {
    total: items.length,
    page,
    limit: 12,
    totalPages: 1,
  };

  if (page > 1 && page > (pagination.totalPages || 1)) {
    throw data({ message: "Not found" }, { status: 404 });
  }

  return {
    lang,
    page,
    search,
    activeCategorySlug: activeCatObj?.slug || "",
    activeCategoryName: activeCatObj?.name || "",
    categories,
    items,
    pagination,
  };
}

export const meta: MetaFunction<typeof loader> = ({ data: loaderData, matches }) => {
  const env = envFromMatches(matches);
  const page = loaderData?.page || 1;
  const catSlug = loaderData?.activeCategorySlug || "";
  const catName = loaderData?.activeCategoryName || "";

  const basePath = catSlug ? `/blog/category/${catSlug}` : "/blog";
  const path = page > 1 ? `${basePath}/page/${page}` : basePath;
  const title = catName
    ? page > 1
      ? `${catName} – Page ${page} | Ambara Blog`
      : `${catName} – Astrology Blog | Ambara`
    : page > 1
      ? `Astrology Blog – Page ${page} | Ambara`
      : "Astrology Blog — Vedic Insights, Doshas & Guides | Ambara";

  return seo({
    env,
    lang: "en",
    title,
    description: catName
      ? `Explore ${catName} articles, Vedic remedies, and astrological guides on Ambara.`
      : "Explore Vedic astrology articles, Kundli Dosha guides, Vastu tips, and spiritual insights curated by Ambara.",
    canonicalPath: path,
  });
};

export default function BlogRoute() {
  const { page, search, activeCategorySlug, activeCategoryName, categories, items, pagination } =
    useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState(search || "");

  useEffect(() => {
    setSearchInput(search || "");
  }, [search]);

  function buildBlogUrl(opts: { page?: number; categorySlug?: string; q?: string }) {
    const p = opts.page ?? 1;
    const catVal = opts.categorySlug !== undefined ? opts.categorySlug : activeCategorySlug;
    const base = catVal ? `/blog/category/${catVal}` : "/blog";
    const path = p > 1 ? `${base}/page/${p}` : base;
    const qs = new URLSearchParams();
    const qVal = opts.q !== undefined ? opts.q : search;
    if (qVal) qs.set("q", qVal);
    const s = qs.toString();
    return `${path}${s ? `?${s}` : ""}`;
  }

  // Debounced search navigation
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === (search || "").trim()) return;
    const timer = setTimeout(() => {
      navigate(buildBlogUrl({ page: 1, q: trimmed }));
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput, search, activeCategorySlug]);

  const parentIds = new Set(
    categories
      .map((c: any) => (typeof c.parent === "object" && c.parent ? c.parent._id : c.parent))
      .filter(Boolean),
  );
  const sidebarCategories = categories.filter((c: any) => parentIds.has(c._id));

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    navigate(buildBlogUrl({ page: 1, q: searchInput.trim() }));
  }

  const totalPages = pagination?.totalPages || 1;

  return (
    <main id="main" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumb
        items={[
          { label: "Home", to: "/" },
          ...(activeCategoryName ? [{ label: "Blog", to: "/blog" }, { label: activeCategoryName }] : [{ label: "Blog" }]),
        ]}
      />

      <header className="panel mb-8 p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-gold">
              <BookOpen size={13} /> Ambara Knowledge Base
            </span>
            {page === 1 && (
              <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-star sm:text-4xl">
                {activeCategoryName || "Astrology Blog & Guides"}
              </h1>
            )}
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mist">
              {activeCategoryName
                ? `Showing ${pagination?.total || items.length} article(s) in ${activeCategoryName}.`
                : "Read Vedic astrology guides, Kundli dosha remedies, planetary transits, and spiritual wisdom."}
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="flex w-full max-w-xs items-center gap-2">
            <div className="relative flex-1">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-haze" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search articles..."
                className="field !py-2 !pl-8 text-xs"
              />
            </div>
          </form>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Articles Grid */}
        <section className="space-y-6 lg:col-span-8">
          {items.length === 0 ? (
            <div className="panel p-8 text-center">
              <p className="text-sm font-semibold text-star">No articles found.</p>
              <p className="mt-1 text-xs text-mist">
                {activeCategorySlug || search
                  ? "Try clearing your category filter or search query."
                  : "Articles created in Admin → Astro Content will appear here automatically."}
              </p>
              {(activeCategorySlug || search) && (
                <Link to="/blog" className="btn-primary mt-4 inline-flex !py-2 text-xs">
                  Show All Categories
                </Link>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {items.map((item: any) => {
                const catObj = typeof item.category === "object" && item.category ? item.category : null;
                return (
                  <Link
                    key={item._id}
                    to={`/blog/${item.url}`}
                    className="panel group flex flex-col justify-between p-5 transition hover:-translate-y-0.5 hover:border-gold"
                  >
                    <div>
                      {catObj?.name && (
                        <span className="inline-block rounded-full border border-gold/30 bg-gold/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-gold">
                          {catObj.name}
                        </span>
                      )}
                      <h2 className="mt-2.5 font-display text-lg font-extrabold text-star group-hover:text-gold">
                        {item.title}
                      </h2>
                      <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-mist">
                        {item.cardDescription || item.title}
                      </p>
                    </div>
                    <div className="mt-4 inline-flex items-center gap-1 text-xs font-extrabold text-gold">
                      <span>Read article</span>
                      <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          {/* Pagination using real <a>/<Link> links */}
          {totalPages > 1 && (
            <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-2 pt-2">
              {page > 1 && (
                <Link to={buildBlogUrl({ page: page - 1 })} className="btn-ghost !px-3 !py-1.5 text-xs">
                  <ChevronLeft size={14} /> Prev
                </Link>
              )}
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <Link
                  key={p}
                  to={buildBlogUrl({ page: p })}
                  aria-current={p === page ? "page" : undefined}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    p === page
                      ? "border-fg bg-gold text-on-gold"
                      : "border-fg/15 bg-ink/40 text-mist hover:border-gold/50 hover:text-star"
                  }`}
                >
                  {p}
                </Link>
              ))}
              {page < totalPages && (
                <Link to={buildBlogUrl({ page: page + 1 })} className="btn-ghost !px-3 !py-1.5 text-xs">
                  Next <ChevronRight size={14} />
                </Link>
              )}
            </nav>
          )}
        </section>

        {/* Sidebar: All Category + Dynamic Parent Categories Filter */}
        <aside className="lg:col-span-4">
          <div className="panel sticky top-24 p-5">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-haze">
              <FolderOpen size={14} className="text-gold" />
              <span>Categories</span>
            </div>
            <div className="mt-3 flex flex-col gap-1.5">
              <Link
                to="/blog"
                className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-bold transition sm:text-sm ${
                  !activeCategorySlug
                    ? "border-gold bg-gold text-on-gold shadow-sm"
                    : "border-fg/10 bg-ink/40 text-mist hover:border-gold/40 hover:text-star"
                }`}
              >
                <span>All Categories</span>
              </Link>
              {sidebarCategories.map((cat: any) => {
                const isSelected = activeCategorySlug === cat.slug;
                return (
                  <Link
                    key={cat._id}
                    to={`/blog/category/${cat.slug}`}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-bold transition sm:text-sm ${
                      isSelected
                        ? "border-gold bg-gold text-on-gold shadow-sm"
                        : "border-fg/10 bg-ink/40 text-mist hover:border-gold/40 hover:text-star"
                    }`}
                  >
                    <span>{cat.name}</span>
                    <span className="text-[11px] opacity-70">→</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
