import { Link, isRouteErrorResponse, redirect, useLoaderData, useRouteError } from "react-router";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { ArrowRight, FolderOpen } from "lucide-react";
import { serverEnv } from "~/lib/env.server";
import { envFromMatches, seo } from "~/lib/seo";
import { buildSlugIndex } from "~/lib/links";
import { Article } from "~/components/content/Article";
import { Faqs } from "~/components/content/Faqs";
import { HoroscopeByline } from "~/components/horoscope/HoroscopeShared";

const STATIC_EXT_RE = /\.(js|css|png|jpg|jpeg|webp|gif|svg|ico|xml|json|txt|map|woff2?|ttf|eot)$/i;

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const clean = url.pathname.replace(/^\/+|\/+$/g, "").replace(/\/{2,}/g, "/");
  if (!clean || STATIC_EXT_RE.test(clean) || clean.startsWith("api/") || clean.startsWith("admin")) {
    throw new Response("Not Found", { status: 404 });
  }

  const hasBlogPrefix = clean.startsWith("blog/");
  const lookupPath = hasBlogPrefix ? clean.slice("blog/".length) : clean;
  if (!lookupPath) {
    throw new Response("Not Found", { status: 404 });
  }

  const base = serverEnv.apiUrl.replace(/\/+$/, "");

  // Step 1: Try AstroContent by URL
  try {
    const res = await fetch(`${base}/api/v1/astro-content/url/${lookupPath}`, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const json = (await res.json().catch(() => null)) as { success?: boolean; data?: any } | null;
      if (json?.success && json.data?.page) {
        if (!hasBlogPrefix) {
          throw redirect(`/blog/${json.data.page.url}`, 301);
        }
        return {
          type: "astro-content" as const,
          pageData: json.data.page,
          siblingItems: Array.isArray(json.data.siblingItems) ? json.data.siblingItems : [],
        };
      }
    }
  } catch (err) {
    if (err instanceof Response) throw err;
    // continue to category lookup
  }

  // Step 2: Try AstroCategory by URL
  try {
    const res = await fetch(`${base}/api/v1/astro-category/url/${lookupPath}`, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const json = (await res.json().catch(() => null)) as { success?: boolean; data?: any } | null;
      if (json?.success && json.data?.category) {
        if (!hasBlogPrefix) {
          throw redirect(`/blog/${json.data.category.fullUrl}`, 301);
        }
        return {
          type: "astro-category" as const,
          categoryData: json.data,
        };
      }
    }
  } catch (err) {
    if (err instanceof Response) throw err;
    // fall through to 404
  }

  throw new Response("Not Found", { status: 404 });
}

export const meta: MetaFunction<typeof loader> = ({ data, matches }) => {
  const env = envFromMatches(matches);
  if (!data) {
    return seo({ env, lang: "en", title: "Page Not Found | Ambara", path: "/404", noindex: true });
  }

  if (data.type === "astro-content") {
    const p = data.pageData;
    const title = p.metaTitle || `${p.title} | Ambara`;
    const description = p.metaDescription || p.cardDescription || p.title;
    const canonicalPath = `/blog/${p.url}`;
    const cat = p.category;
    const breadcrumbs = [
      { name: "Home", path: "/" },
      { name: "Blog", path: "/blog" },
      ...(cat?.fullUrl ? [{ name: cat.name, path: `/blog/${cat.fullUrl}` }] : []),
      { name: p.title, path: canonicalPath },
    ];
    const extraMeta = p.metaKeywords ? [{ name: "keywords", content: p.metaKeywords }] : [];
    return [
      ...seo({
        env,
        lang: "en",
        title,
        description,
        canonicalPath,
        ogType: "article",
        faqs: Array.isArray(p.faqs) ? p.faqs : [],
        breadcrumbs,
      }),
      ...extraMeta,
    ];
  }

  const cat = data.categoryData.category;
  const canonicalPath = `/blog/${cat.fullUrl}`;
  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Blog", path: "/blog" },
    ...(data.categoryData.ancestors || []).map((a: any) => ({ name: a.name, path: `/blog/${a.fullUrl}` })),
    { name: cat.name, path: canonicalPath },
  ];
  return seo({
    env,
    lang: "en",
    title: `${cat.name} — Vedic Astrology Guides | Ambara`,
    description: `Explore ${cat.name} guides, articles, and astrological insights on Ambara.`,
    canonicalPath,
    breadcrumbs,
  });
};

export default function CmsCatchAllRoute() {
  const data = useLoaderData<typeof loader>();
  const slugIndex = buildSlugIndex({});

  if (data.type === "astro-content") {
    const p = data.pageData;
    const cat = p.category;
    const dateStr = new Date(p.lastUpdatedAt || p.publishedAt || Date.now()).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    const hasSiblings = data.siblingItems.length > 0;

    return (
      <main
        id="main"
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
      >
        <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-2 text-xs font-medium text-haze">
          <Link to="/" className="hover:text-gold">Home</Link>
          <span>›</span>
          <Link to="/blog" className="hover:text-gold">Blog</Link>
          {cat?.fullUrl && (
            <>
              <span>›</span>
              <Link to={`/blog/${cat.fullUrl}`} className="hover:text-gold">{cat.name}</Link>
            </>
          )}
          <span>›</span>
          <span className="font-semibold text-star">{p.title}</span>
        </nav>

        <div className={hasSiblings ? "grid grid-cols-1 gap-6 lg:grid-cols-12" : "w-full"}>
          <article className={`space-y-6 ${hasSiblings ? "lg:col-span-8" : ""}`}>
            <header className="panel p-6 sm:p-8">
              {cat?.name && (
                <span className="inline-block rounded-full border border-gold/30 bg-gold/15 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-gold">
                  {cat.name}
                </span>
              )}
              <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-star sm:text-4xl">
                {p.title}
              </h1>
              {p.cardDescription && p.cardDescription !== p.title && (
                <p className="mt-2.5 text-sm leading-relaxed text-mist sm:text-base">{p.cardDescription}</p>
              )}
              <HoroscopeByline dateDisplay={dateStr} lang="en" />
            </header>

            <div className="panel prose prose-invert max-w-none p-6 sm:p-8">
              <Article markdown={p.content || ""} slugIndex={slugIndex} />
            </div>

            {Array.isArray(p.faqs) && p.faqs.length > 0 && (
              <div className="panel p-6 sm:p-8">
                <Faqs items={p.faqs} />
              </div>
            )}
          </article>

          {hasSiblings && (
            <aside className="space-y-5 lg:col-span-4">
              <div className="panel p-5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-gold">
                  More in {cat?.name || "Astrology"}
                </p>
                <div className="mt-3 flex flex-col gap-2.5">
                  {data.siblingItems.map((s: any) => (
                    <Link
                      key={s._id}
                      to={`/blog/${s.url}`}
                      className="rounded-xl border border-fg/10 bg-ink/40 p-3 text-sm font-bold text-star transition hover:border-gold hover:text-gold"
                    >
                      <div>{s.title}</div>
                      {s.cardDescription && (
                        <p className="mt-1 line-clamp-2 text-xs font-normal text-mist">{s.cardDescription}</p>
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            </aside>
          )}
        </div>
      </main>
    );
  }

  // astro-category hub
  const { category, ancestors = [], subcategories = [], contents = [] } = data.categoryData;

  return (
    <main id="main" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-2 text-xs font-medium text-haze">
        <Link to="/" className="hover:text-gold">Home</Link>
        <span>›</span>
        <Link to="/blog" className="hover:text-gold">Blog</Link>
        {ancestors.map((a: any) => (
          <span key={a._id} className="inline-flex items-center gap-2">
            <span>›</span>
            <Link to={`/blog/${a.fullUrl}`} className="hover:text-gold">{a.name}</Link>
          </span>
        ))}
        <span>›</span>
        <span className="font-semibold text-star">{category.name}</span>
      </nav>

      <header className="panel mb-6 p-6 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-gold">
          <FolderOpen size={13} /> Astrology Category
        </span>
        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-star sm:text-4xl">
          {category.name}
        </h1>
        {subcategories.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {subcategories.map((sub: any) => (
              <Link
                key={sub._id}
                to={`/blog/${sub.fullUrl}`}
                className="rounded-full border border-fg/15 bg-ink/50 px-3.5 py-1.5 text-xs font-bold text-star transition hover:border-gold hover:text-gold"
              >
                {sub.name} →
              </Link>
            ))}
          </div>
        )}
      </header>

      {contents.length === 0 ? (
        <div className="panel p-8 text-center text-sm text-mist">
          No articles published under {category.name} yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {contents.map((item: any) => (
            <Link
              key={item._id}
              to={`/blog/${item.url}`}
              className="panel group flex flex-col justify-between p-5 transition hover:-translate-y-0.5 hover:border-gold"
            >
              <div>
                <h2 className="font-display text-lg font-extrabold text-star group-hover:text-gold">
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
          ))}
        </div>
      )}
    </main>
  );
}

export function ErrorBoundary() {
  const err = useRouteError();
  const status = isRouteErrorResponse(err) ? err.status : 404;
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 text-center">
      <meta name="robots" content="noindex, nofollow" />
      <h1 className="font-display text-3xl font-bold text-star">
        {status === 404 ? "404 — Page Not Found" : "Something went wrong"}
      </h1>
      <p className="mt-3 text-sm text-mist">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link to="/" className="btn-primary mt-6 inline-flex">
        Back to Home →
      </Link>
    </main>
  );
}
