import { useEffect, useState } from "react";
import { Link, useMatches } from "react-router";
import { ChevronLeft, ChevronRight, ExternalLink, FileText, PencilLine, Plus, Trash2 } from "lucide-react";
import {
  bulkDeleteAstroContent,
  createAstroContent,
  deleteAstroContent,
  fetchAstroCategories,
  fetchAstroContentList,
  slugifyCms,
  type AstroCategoryItem,
  type AstroContentItem,
} from "~/apis/AstroCms";
import { useAppSelector } from "~/store";
import { useToast } from "~/components/ui/Toaster";

export default function AdminAstroContentPage() {
  const matches = useMatches();
  const rootData = matches.find((m) => m.id === "root")?.data as { env?: { apiUrl?: string } } | undefined;
  const apiUrl = rootData?.env?.apiUrl || "http://localhost:5100";
  const token = useAppSelector((s) => s.auth.token) || "";
  const toast = useToast();

  const [categories, setCategories] = useState<AstroCategoryItem[]>([]);
  const [items, setItems] = useState<AstroContentItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [filterCat, setFilterCat] = useState("");
  const [loading, setLoading] = useState(true);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showCreate, setShowCreate] = useState(true);
  const [saving, setSaving] = useState(false);

  // Create form state
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [isSlugCustom, setIsSlugCustom] = useState(false);
  const [category, setCategory] = useState("");
  const [cardDescription, setCardDescription] = useState("");
  const [content, setContent] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaKeywords, setMetaKeywords] = useState("");
  const [metaDescription, setMetaDescription] = useState("");

  async function loadAll(targetPage = page, targetCat = filterCat) {
    setLoading(true);
    try {
      const [cats, listRes] = await Promise.all([
        fetchAstroCategories(apiUrl),
        fetchAstroContentList({ page: targetPage, limit: 10, category: targetCat || undefined }, apiUrl),
      ]);
      setCategories(cats);
      setItems(listRes.items || []);
      setTotalPages(listRes.pagination?.totalPages || 1);
      setTotal(listRes.pagination?.total || 0);
      setSelectedIds([]);
      if (!category && cats.length > 0) setCategory(cats[0]._id);
    } catch (err: any) {
      toast.error(err?.message || "Failed to load Astro Content");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll(page, filterCat);
  }, [apiUrl, page, filterCat]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !category || !content.trim()) {
      return toast.error("Title, Category, and Content are required");
    }
    const finalSlug = slugifyCms(slug || title);
    setSaving(true);
    try {
      await createAstroContent(
        {
          title: title.trim(),
          slug: finalSlug,
          category,
          cardDescription: cardDescription.trim() || title.trim(),
          content,
          metaTitle: metaTitle.trim(),
          metaKeywords: metaKeywords.trim(),
          metaDescription: metaDescription.trim(),
        },
        apiUrl,
        token,
      );
      toast.success("Astro Content created");
      setTitle("");
      setSlug("");
      setIsSlugCustom(false);
      setCardDescription("");
      setContent("");
      setMetaTitle("");
      setMetaKeywords("");
      setMetaDescription("");
      setPage(1);
      await loadAll(1, filterCat);
    } catch (err: any) {
      toast.error(err?.message || "Failed to create content");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: AstroContentItem) {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    try {
      await deleteAstroContent(item._id, apiUrl, token);
      toast.success("Deleted");
      await loadAll(page, filterCat);
    } catch (err: any) {
      toast.error(err?.message || "Delete failed");
    }
  }

  async function handleBulkDelete() {
    if (!selectedIds.length) return;
    if (!window.confirm(`Delete ${selectedIds.length} selected content item(s)?`)) return;
    try {
      await bulkDeleteAstroContent(selectedIds, apiUrl, token);
      toast.success(`Deleted ${selectedIds.length} item(s)`);
      await loadAll(page, filterCat);
    } catch (err: any) {
      toast.error(err?.message || "Bulk delete failed");
    }
  }

  const allSelected = items.length > 0 && selectedIds.length === items.length;
  const toggleAll = () => setSelectedIds(allSelected ? [] : items.map((x) => x._id));
  const toggleOne = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const selectedCatObj = categories.find((c) => c._id === category);
  const urlPreview = slugifyCms(slug || title)
    ? `/${selectedCatObj?.fullUrl ? `${selectedCatObj.fullUrl}/` : ""}${slugifyCms(slug || title)}`
    : "—";

  return (
    <div className="min-w-0 flex-1 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-star">Astro Content ({total})</h1>
          <p className="mt-1 text-sm text-mist">
            Create and manage SEO articles &amp; category guides rendered at their computed URL.
          </p>
        </div>
        <button type="button" onClick={() => setShowCreate((v) => !v)} className="btn-ghost !py-2 text-xs">
          <Plus size={14} /> {showCreate ? "Hide Create Form" : "New Astro Content"}
        </button>
      </div>

      {/* Create Form */}
      {showCreate && (
        <form onSubmit={handleCreate} className="panel space-y-4 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-sm font-bold text-star">
              <FileText size={16} className="text-gold" /> Create Astro Content
            </span>
            <span className="text-xs text-mist">
              URL: <code className="text-gold">{urlPreview}</code>
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-mist">Title *</span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => {
                  const v = e.target.value;
                  setTitle(v);
                  if (!isSlugCustom) setSlug(slugifyCms(v));
                }}
                placeholder="e.g. Vastu for Home"
                className="field"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-mist">Slug *</span>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => {
                  setIsSlugCustom(true);
                  setSlug(e.target.value);
                }}
                placeholder="e.g. vastu-for-home"
                className="field"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-mist">Category *</span>
              <select required value={category} onChange={(e) => setCategory(e.target.value)} className="field">
                <option value="">Select category...</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} (/{c.fullUrl})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-mist">Card Description (defaults to Title if blank)</span>
            <input
              type="text"
              value={cardDescription}
              onChange={(e) => setCardDescription(e.target.value)}
              placeholder="Short summary shown on category cards"
              className="field"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-mist">Content (Markdown) *</span>
            <textarea
              required
              rows={7}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write article content in Markdown..."
              className="field font-mono text-xs"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-mist">Meta Title</span>
              <input type="text" value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} className="field" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-mist">Meta Keywords</span>
              <input type="text" value={metaKeywords} onChange={(e) => setMetaKeywords(e.target.value)} className="field" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-mist">Meta Description</span>
              <input
                type="text"
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                className="field"
              />
            </label>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="btn-primary !py-2 text-xs">
              <Plus size={14} /> {saving ? "Creating..." : "Create Astro Content"}
            </button>
          </div>
        </form>
      )}

      {/* Filter & Bulk Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          aria-label="Filter by Category"
          value={filterCat}
          onChange={(e) => {
            setFilterCat(e.target.value);
            setPage(1);
          }}
          className="field !w-auto min-w-[220px]"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name} (/{c.fullUrl})
            </option>
          ))}
        </select>

        {selectedIds.length > 0 && (
          <button type="button" onClick={handleBulkDelete} className="btn-ghost border-rose/50 bg-rose/15 !py-2 text-xs text-rose">
            <Trash2 size={14} /> Delete Selected ({selectedIds.length})
          </button>
        )}
      </div>

      {/* Table */}
      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-fg/10 bg-ink/40 text-xs font-bold uppercase tracking-wider text-haze">
              <tr>
                <th className="w-10 px-4 py-3">
                  <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select all" />
                </th>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">URL</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-fg/10">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-mist">
                    Loading Astro Content...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-mist">
                    No content pages found.
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const catObj = typeof item.category === "object" && item.category ? item.category : null;
                  return (
                    <tr key={item._id} className="hover:bg-fg/[0.02]">
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(item._id)}
                          onChange={() => toggleOne(item._id)}
                          aria-label={`Select ${item.title}`}
                        />
                      </td>
                      <td className="px-4 py-3 font-semibold text-star">{item.title}</td>
                      <td className="px-4 py-3">
                        <a
                          href={`/blog/${item.url}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-gold hover:underline"
                        >
                          /blog/{item.url}
                          <ExternalLink size={11} />
                        </a>
                      </td>
                      <td className="px-4 py-3 text-mist">{catObj?.name || "—"}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/admin/astro-content/edit/${item._id}`}
                            className="btn-ghost !px-2.5 !py-1 text-xs"
                          >
                            <PencilLine size={13} /> Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            className="btn-ghost !px-2.5 !py-1 text-xs text-rose hover:border-rose/40"
                          >
                            <Trash2 size={13} /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-fg/10 px-4 py-3 text-xs text-mist">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="btn-ghost !px-2.5 !py-1 text-xs disabled:opacity-40"
            >
              <ChevronLeft size={14} /> Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="btn-ghost !px-2.5 !py-1 text-xs disabled:opacity-40"
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
