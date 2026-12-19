import { useEffect, useState } from "react";
import { Link, useMatches, useNavigate, useParams } from "react-router";
import { ArrowLeft, Save } from "lucide-react";
import {
  fetchAstroCategories,
  fetchAstroContentById,
  slugifyCms,
  updateAstroContent,
  type AstroCategoryItem,
} from "~/apis/AstroCms";
import { useAppSelector } from "~/store";
import { useToast } from "~/components/ui/Toaster";

export default function AdminAstroContentEditPage() {
  const params = useParams();
  const id = params["*"] || params.id || "";
  const navigate = useNavigate();
  const matches = useMatches();
  const rootData = matches.find((m) => m.id === "root")?.data as { env?: { apiUrl?: string } } | undefined;
  const apiUrl = rootData?.env?.apiUrl || "http://localhost:5100";
  const token = useAppSelector((s) => s.auth.token) || "";
  const toast = useToast();

  const [categories, setCategories] = useState<AstroCategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState("");
  const [cardDescription, setCardDescription] = useState("");
  const [content, setContent] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaKeywords, setMetaKeywords] = useState("");
  const [metaDescription, setMetaDescription] = useState("");

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([fetchAstroCategories(apiUrl), fetchAstroContentById(id, apiUrl)])
      .then(([cats, doc]) => {
        setCategories(cats);
        setTitle(doc.title || "");
        setSlug(doc.slug || "");
        setCategory(typeof doc.category === "object" && doc.category ? doc.category._id : (doc.category as string) || "");
        setCardDescription(doc.cardDescription || "");
        setContent(doc.content || "");
        setMetaTitle(doc.metaTitle || "");
        setMetaKeywords(doc.metaKeywords || "");
        setMetaDescription(doc.metaDescription || "");
      })
      .catch((err) => {
        toast.error(err?.message || "Failed to load content");
      })
      .finally(() => setLoading(false));
  }, [id, apiUrl]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !category || !content.trim()) {
      return toast.error("Title, Category, and Content are required");
    }
    setSaving(true);
    try {
      await updateAstroContent(
        id,
        {
          title: title.trim(),
          slug: slugifyCms(slug || title),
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
      toast.success("Astro Content updated");
      navigate("/admin/astro-content");
    } catch (err: any) {
      toast.error(err?.message || "Update failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-w-0 flex-1 space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/admin/astro-content" className="btn-ghost !px-3 !py-1.5 text-xs">
          <ArrowLeft size={14} /> Back
        </Link>
        <h1 className="font-display text-2xl font-bold text-star">Edit Astro Content</h1>
      </div>

      {loading ? (
        <div className="panel p-8 text-center text-mist">Loading...</div>
      ) : (
        <form onSubmit={handleSubmit} className="panel space-y-4 p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-mist">Title *</span>
              <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="field" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-mist">Slug *</span>
              <input type="text" required value={slug} onChange={(e) => setSlug(e.target.value)} className="field" />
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
            <span className="mb-1 block text-xs font-semibold text-mist">Card Description</span>
            <input
              type="text"
              value={cardDescription}
              onChange={(e) => setCardDescription(e.target.value)}
              className="field"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-mist">Content (Markdown) *</span>
            <textarea
              required
              rows={12}
              value={content}
              onChange={(e) => setContent(e.target.value)}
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

          <div className="flex justify-end gap-3">
            <Link to="/admin/astro-content" className="btn-ghost !py-2 text-xs">
              Cancel
            </Link>
            <button type="submit" disabled={saving} className="btn-primary !py-2 text-xs">
              <Save size={14} /> {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
