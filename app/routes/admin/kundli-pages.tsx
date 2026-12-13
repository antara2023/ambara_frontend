import { Link } from "react-router";
import { motion } from "motion/react";
import { ExternalLink, Pencil, Plus } from "lucide-react";
import { ALL_KUNDLI_PAGES } from "~/lib/forms";
import type { Lang } from "~/lib/types";
import { errorMessage, useAdminListQuery, useAdminUpdateMutation, type AdminListItem } from "~/store/api";
import { useToast } from "~/components/ui/Toaster";

const LANGS: Lang[] = ["en", "hi"];

export default function AdminKundliPages() {
  const matching = useAdminListQuery({ kind: "matching" });
  const kundli = useAdminListQuery({ kind: "kundli" });
  const [update, updateState] = useAdminUpdateMutation();
  const toast = useToast();

  const loading = matching.isLoading || kundli.isLoading;
  const error = matching.error || kundli.error;
  const docs = [...(kundli.data ?? []), ...(matching.data ?? [])];
  const find = (slug: string, lang: Lang) => docs.find((d) => d.calculatorId === slug && d.lang === lang);
  const created = ALL_KUNDLI_PAGES.filter((p) => find(p.slug, "en")).length;

  const toggle = async (doc: AdminListItem) => {
    try {
      await update({ calculatorId: doc.calculatorId, lang: doc.lang, data: { isActive: !doc.isActive } }).unwrap();
      toast.success(doc.isActive ? "Page hidden from the site" : "Page is now live");
    } catch (e) {
      toast.error(errorMessage(e, { network: "Can't reach the server.", tooMany: "Too many requests.", generic: "Could not change the status." }));
    }
  };

  return (
    <>
      <div>
        <h1 className="font-display text-3xl font-semibold text-star">Kundli</h1>
        <p className="mt-1 text-sm text-mist">
          The free Kundli page and the Kundli matching pages. {created} of {ALL_KUNDLI_PAGES.length} created. Pages not created yet are set up and created from their Create button.
        </p>
      </div>

      {error ? (
        <p className="mt-10 text-ember">{errorMessage(error, { network: "Can't reach the server.", tooMany: "Too many requests.", generic: "Could not load the Kundli pages." })}</p>
      ) : (
        <div className={`panel mt-6 overflow-x-auto transition-opacity ${matching.isFetching || kundli.isFetching || updateState.isLoading ? "opacity-60" : ""}`}>
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wider text-haze">
              <tr className="border-b border-fg/[0.07]">
                <th className="px-5 py-3">Page</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">English</th>
                <th className="px-5 py-3">Hindi</th>
                <th className="px-5 py-3">Updated</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading
                ? ALL_KUNDLI_PAGES.map((p) => (
                    <tr key={p.slug}>
                      <td colSpan={6} className="px-5 py-3">
                        <div className="skeleton h-6" />
                      </td>
                    </tr>
                  ))
                : ALL_KUNDLI_PAGES.map((p, i) => {
                    const en = find(p.slug, "en");
                    return (
                      <motion.tr key={p.slug} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }} className="border-b border-fg/[0.05] hover:bg-fg/[0.03]">
                        <td className="px-5 py-3">
                          <Link to={p.admin} className={`font-semibold hover:text-gold ${en ? "text-star" : "text-haze"}`}>
                            {p.label}
                          </Link>
                          <p className="text-xs text-haze">
                            {en?.isActive ? (
                              <a href={p.path} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-gold">
                                {p.path} <ExternalLink size={11} />
                              </a>
                            ) : (
                              p.path
                            )}
                          </p>
                        </td>
                        <td className="px-5 py-3 text-mist">{p.kind === "kundli" ? "Free Kundli" : "Matching"}</td>
                        {LANGS.map((l) => {
                          const doc = find(p.slug, l);
                          return (
                            <td key={l} className="px-5 py-3">
                              {doc ? <StatusSwitch doc={doc} label={p.label} onToggle={() => toggle(doc)} /> : <span className="text-xs text-haze">Not created</span>}
                            </td>
                          );
                        })}
                        <td className="px-5 py-3 text-xs text-haze">{en?.updatedAt ? new Date(en.updatedAt).toLocaleDateString() : "—"}</td>
                        <td className="px-5 py-3">
                          <div className="flex justify-end gap-2">
                            {en ? (
                              <>
                                <Link to={p.admin} className="btn-ghost !px-3 !py-1.5 text-xs" aria-label={`Edit ${p.label} (English)`}>
                                  <Pencil size={13} /> Edit
                                </Link>
                                {find(p.slug, "hi") && (
                                  <Link to={`${p.admin}?lang=hi`} className="btn-ghost !px-3 !py-1.5 text-xs" aria-label={`Edit ${p.label} (Hindi)`}>
                                    <Pencil size={13} /> HI
                                  </Link>
                                )}
                              </>
                            ) : (
                              <Link to={p.admin} className="btn-primary !px-3 !py-1.5 text-xs" aria-label={`Create ${p.label}`}>
                                <Plus size={13} /> Create
                              </Link>
                            )}
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function StatusSwitch({ doc, label, onToggle }: { doc: AdminListItem; label: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={doc.isActive}
      aria-label={`${label} (${doc.lang.toUpperCase()}) is ${doc.isActive ? "live" : "hidden"}`}
      onClick={onToggle}
      title={doc.isActive ? "Click to hide this page" : "Click to make this page live"}
      className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${doc.isActive ? "border-lagoon/30 bg-lagoon/15 text-lagoon hover:bg-lagoon/25" : "border-fg/15 bg-fg/5 text-haze hover:bg-fg/10 hover:text-mist"}`}
    >
      <span className={`relative inline-flex h-3.5 w-6 shrink-0 items-center rounded-full transition-colors ${doc.isActive ? "bg-lagoon" : "bg-fg/20"}`}>
        <span className={`inline-block h-2.5 w-2.5 rounded-full bg-white shadow-sm transition-transform ${doc.isActive ? "translate-x-3" : "translate-x-0.5"}`} />
      </span>
      <span>{doc.isActive ? "Live" : "Hidden"}</span>
    </button>
  );
}
