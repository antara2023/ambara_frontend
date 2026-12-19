import { useEffect, useMemo, useState } from "react";
import { useMatches } from "react-router";
import { ExternalLink, FolderTree, PencilLine, Plus, Trash2 } from "lucide-react";
import {
  createAstroCategory,
  deleteAstroCategory,
  fetchAstroCategories,
  slugifyCms,
  updateAstroCategory,
  type AstroCategoryItem,
} from "~/apis/AstroCms";
import { useAppSelector } from "~/store";
import { useToast } from "~/components/ui/Toaster";

export default function AdminAstroCategoriesPage() {
  const matches = useMatches();
  const rootData = matches.find((m) => m.id === "root")?.data as { env?: { apiUrl?: string } } | undefined;
  const apiUrl = rootData?.env?.apiUrl || "http://localhost:5100";
  const token = useAppSelector((s) => s.auth.token) || "";
  const toast = useToast();

  const [categories, setCategories] = useState<AstroCategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [isSlugCustom, setIsSlugCustom] = useState(false);
  const [parent, setParent] = useState("");

  async function load() {
    setLoading(true);
    try {
      const list = await fetchAstroCategories(apiUrl);
      setCategories(list);
    } catch (err: any) {
      toast.error(err?.message || "Failed to load categories");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [apiUrl]);

  const previewFullUrl = useMemo(() => {
    const cleanSlug = slugifyCms(slug || name);
    if (!cleanSlug) return "—";
    const parentCat = categories.find((c) => c._id === parent);
    return parentCat?.fullUrl ? `/${parentCat.fullUrl}/${cleanSlug}` : `/${cleanSlug}`;
  }, [slug, name, parent, categories]);

  function resetForm() {
    setEditingId(null);
    setName("");
    setSlug("");
    setIsSlugCustom(false);
    setParent("");
  }

  function startEdit(cat: AstroCategoryItem) {
    setEditingId(cat._id);
    setName(cat.name);
    setSlug(cat.slug);
    setIsSlugCustom(true);
    setParent(typeof cat.parent === "object" && cat.parent ? cat.parent._id : (cat.parent as string) || "");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return toast.error("Category name is required");
    const finalSlug = slugifyCms(slug || name);
    if (!finalSlug) return toast.error("Valid slug is required");

    setSaving(true);
    try {
      const payload = { name: name.trim(), slug: finalSlug, parent: parent || null };
      if (editingId) {
        await updateAstroCategory(editingId, payload, apiUrl, token);
        toast.success("Category updated");
      } else {
        await createAstroCategory(payload, apiUrl, token);
        toast.success("Category created");
      }
      resetForm();
      await load();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save category");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(cat: AstroCategoryItem) {
    if (!window.confirm(`Delete category "${cat.name}" (/${cat.fullUrl})?`)) return;
    try {
      await deleteAstroCategory(cat._id, apiUrl, token);
      toast.success("Category deleted");
      if (editingId === cat._id) resetForm();
      await load();
    } catch (err: any) {
      toast.error(err?.message || "Delete failed");
    }
  }

  return (
    <div className="min-w-0 flex-1 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-star">Astro Categories</h1>
          <p className="mt-1 text-sm text-mist">
            Hierarchical categories with automatic nested URLs (e.g., <code className="text-gold">/astrology/vastu</code>).
          </p>
        </div>
      </div>

      {/* Create / Edit Form */}
      <form onSubmit={handleSubmit} className="panel space-y-4 p-5 sm:p-6">
        <div className="flex items-center gap-2 text-sm font-bold text-star">
          <FolderTree size={16} className="text-gold" />
          <span>{editingId ? "Edit Category" : "Create Category"}</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-mist">Name *</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => {
                const v = e.target.value;
                setName(v);
                if (!isSlugCustom) setSlug(slugifyCms(v));
              }}
              placeholder="e.g. Vastu"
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
              placeholder="e.g. vastu"
              className="field"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-mist">Parent Category</span>
            <select value={parent} onChange={(e) => setParent(e.target.value)} className="field">
              <option value="">None (Top Level)</option>
              {categories
                .filter((c) => c._id !== editingId)
                .map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} (/{c.fullUrl})
                  </option>
                ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="text-xs text-mist">
            Computed Full URL: <code className="rounded bg-ink/60 px-2 py-0.5 font-semibold text-gold">{previewFullUrl}</code>
          </div>
          <div className="flex items-center gap-2">
            {editingId && (
              <button type="button" onClick={resetForm} className="btn-ghost !py-2 text-xs">
                Cancel
              </button>
            )}
            <button type="submit" disabled={saving} className="btn-primary !py-2 text-xs">
              <Plus size={14} />
              <span>{saving ? "Saving..." : editingId ? "Update Category" : "Create Category"}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Categories Table */}
      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-fg/10 bg-ink/40 text-xs font-bold uppercase tracking-wider text-haze">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Parent</th>
                <th className="px-4 py-3">Full URL</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-fg/10">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-mist">
                    Loading categories...
                  </td>
                </tr>
              ) : categories.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-mist">
                    No categories yet. Create your first Astro Category above.
                  </td>
                </tr>
              ) : (
                categories.map((cat) => {
                  const parentObj = typeof cat.parent === "object" && cat.parent ? cat.parent : null;
                  return (
                    <tr key={cat._id} className="hover:bg-fg/[0.02]">
                      <td className="px-4 py-3 font-semibold text-star">{cat.name}</td>
                      <td className="px-4 py-3 text-mist">{cat.slug}</td>
                      <td className="px-4 py-3 text-mist">{parentObj ? parentObj.name : "—"}</td>
                      <td className="px-4 py-3">
                        <a
                          href={`/blog/${cat.fullUrl}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-gold hover:underline"
                        >
                          /blog/{cat.fullUrl}
                          <ExternalLink size={11} />
                        </a>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(cat)}
                            className="btn-ghost !px-2.5 !py-1 text-xs"
                          >
                            <PencilLine size={13} /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(cat)}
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
      </div>
    </div>
  );
}
