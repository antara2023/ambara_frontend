import { Link, useLocation } from "react-router";
import { PencilLine, Share2 } from "lucide-react";
import { formatDob, formatTob } from "~/lib/birth";
import { useT } from "~/lib/i18n";
import type { BirthDetails, Lang } from "~/lib/types";
import { useToast } from "~/components/ui/Toaster";

export function ProfileCard({ birth, lang, extra }: { birth: BirthDetails; lang: Lang; extra?: { label: string; value: string }[] }) {
  const t = useT();
  const rows = [
    { label: t("dob"), value: formatDob(birth.dob, lang) },
    { label: t("tob"), value: birth.tob ? formatTob(birth.tob, lang) : "" },
    { label: t("pob"), value: birth.place },
    ...(extra || []),
  ].filter((r) => r.value); // date-only calculators have no time or place
  return (
    <div className="panel p-6">
      <p className="eyebrow">{t("resultFor")}</p>
      <p className="mt-2 font-display text-2xl font-semibold text-star">{birth.name}</p>
      <dl className="mt-4 space-y-2.5 text-sm">
        {rows.map((r) => (
          <div key={r.label} className="flex justify-between gap-4">
            <dt className="shrink-0 whitespace-nowrap text-haze">{r.label}</dt>
            <dd className="text-right font-semibold text-mist">{r.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function WhatsAppIcon() {
  return (
    // Filled green circle with the white logo inside
    <svg width={20} height={20} viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="12" fill="#25d366" />
      <path fill="#ffffff" transform="translate(12 12) scale(0.72) translate(-12 -12)" d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 18.15h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.23 8.25-8.23 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.83c0 4.54-3.7 8.22-8.23 8.22Zm4.52-6.16c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.13-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.42h-.48c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.23-.16-.48-.29Z" />
    </svg>
  );
}

/** "Edit details" (a link back to the form, or a callback), "Share" and a WhatsApp logo button. */
export function ResultButtons({ editTo, onEdit, title, className = "grid grid-cols-2 gap-3" }: { editTo?: string; onEdit?: () => void; title: string; className?: string }) {
  const t = useT();
  const toast = useToast();
  const { search } = useLocation();

  const share = async () => {
    const data = { title, text: `${t("shareText")}: ${title}`, url: window.location.href };
    try {
      if (navigator.share) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(data.url);
        toast.success(t("copied"));
      }
    } catch {
      /* the visitor closed the share sheet */
    }
  };

  // Opens WhatsApp (the app on a phone, WhatsApp Web on a computer) with the message ready to send
  const whatsapp = () => {
    const text = `${t("shareText")}: ${title}\n${window.location.href}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  };

  return (
    <div className={className}>
      {editTo ? (
        <Link to={editTo} state={{ edit: search }} className="btn-ghost !gap-1.5 !px-2.5 text-[0.8rem] sm:!gap-2 sm:!px-3 sm:text-sm">
          <PencilLine size={20} /> {t("editDetails")}
        </Link>
      ) : (
        <button type="button" onClick={onEdit} className="btn-ghost !gap-1.5 !px-2.5 text-[0.8rem] sm:!gap-2 sm:!px-3 sm:text-sm">
          <PencilLine size={20} /> {t("editDetails")}
        </button>
      )}
      <button type="button" onClick={share} className="btn-primary !gap-1.5 !px-2.5 text-[0.8rem] sm:!gap-2 sm:!px-3 sm:text-sm">
        <Share2 size={20} /> {t("share")}
      </button>
      <button type="button" onClick={whatsapp} className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center self-center justify-self-start rounded-full transition-transform hover:scale-110" aria-label="WhatsApp" title="WhatsApp">
        {/* No outline around it; the filled logo is almost as tall as the buttons beside it */}
        <span className="grid scale-[2] place-items-center"><WhatsAppIcon /></span>
      </button>
    </div>
  );
}
