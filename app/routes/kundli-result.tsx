import { useMemo } from "react";
import { Link, useSearchParams } from "react-router";
import { ArrowLeft, RotateCw } from "lucide-react";
import type { Route } from "./+types/kundli-result";
import { fetchCalculator } from "~/lib/api.server";
import { isCompleteBirth, paramsToBirth } from "~/lib/birth";
import { KUNDLI_GEN_PATH, KUNDLI_GEN_SLUG } from "~/lib/forms";
import { useT } from "~/lib/i18n";
import { langFromRequest, withLang } from "~/lib/lang";
import { envFromMatches, seo } from "~/lib/seo";
import { errorMessage, useKundliQuery } from "~/store/api";
import { LoadingOrbit, OrbitSystem } from "~/components/result/LoadingOrbit";
import { ResultButtons } from "~/components/result/ResultActions";
import { KundliReport } from "~/components/kundli/KundliReport";

export async function loader({ request }: Route.LoaderArgs) {
  const lang = langFromRequest(request);
  const content = await fetchCalculator(KUNDLI_GEN_SLUG, lang);
  if (content.formMode !== "kundli") throw new Response("Not found", { status: 404 });
  const search = new URL(request.url).search;
  const self = `${KUNDLI_GEN_PATH}/result${search}`;
  return {
    lang,
    title: content.hero?.h1 || content.name,
    alternate: { en: lang === "en" || content.alternate ? self : null, hi: lang === "hi" || content.alternate ? self : null },
  };
}

export const meta: Route.MetaFunction = ({ loaderData, matches }) =>
  loaderData
    ? seo({ env: envFromMatches(matches), lang: loaderData.lang, path: `${KUNDLI_GEN_PATH}/result`, title: loaderData.title, description: `Your free Kundli on Ambara.`, imageAlt: loaderData.title, noindex: true })
    : [{ title: "Ambara" }];

export default function KundliResultPage({ loaderData }: Route.ComponentProps) {
  const { lang, title } = loaderData;
  const t = useT();
  const [params] = useSearchParams();
  const { birth } = useMemo(() => paramsToBirth(params), [params]);
  const complete = isCompleteBirth(birth, { time: true, place: true, name: false });
  const formPath = withLang(lang, KUNDLI_GEN_PATH);
  const { data, error, isFetching, refetch } = useKundliQuery(
    { name: birth.name, gender: birth.gender, d: birth.dob, t: birth.tob, place: birth.place, lang },
    { skip: !complete },
  );
  const ready = complete && !error && !isFetching && !!data;

  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8 lg:pt-12">
      <div className="grid grid-cols-[2.75rem_1fr_2.75rem] items-center gap-3">
        <Link
          to={formPath}
          aria-label={`${t("back")}: ${title}`}
          title={title}
          className="col-start-1 row-start-1 grid h-11 w-11 place-items-center rounded-full border-2 border-fg text-star transition-colors hover:bg-gold hover:text-on-gold"
        >
          <ArrowLeft size={22} />
        </Link>
        <h1 className="col-start-2 row-start-1 text-balance text-center font-display text-3xl font-semibold tracking-tight text-star sm:text-4xl">{title}</h1>
        {ready && <ResultButtons editTo={formPath} title={title} className="col-span-3 row-start-2 mt-2 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3" />}
      </div>

      <div className="mt-6 sm:mt-8">
        {!complete ? (
          <Problem text={t("missingDetails")} action={<Link to={formPath} className="btn-primary">{t("editDetails")}</Link>} />
        ) : error && !isFetching ? (
          <Problem
            title={t("failedTitle")}
            text={errorMessage(error, { network: t("networkError"), tooMany: t("tooMany"), generic: t("failedTitle") })}
            action={
              <div className="flex flex-wrap justify-center gap-3">
                <button onClick={() => refetch()} className="btn-primary">
                  <RotateCw size={16} /> {t("retry")}
                </button>
                <Link to={formPath} className="btn-ghost">
                  {t("editDetails")}
                </Link>
              </div>
            }
          />
        ) : isFetching || !data ? (
          <LoadingOrbit steps={["loading1", "loading2", "loading3"]} />
        ) : (
          <>
            <KundliReport data={data} lang={lang} />
            <p className="px-1 pt-6 text-xs leading-relaxed text-haze">{t("disclaimer")}</p>
          </>
        )}
      </div>
    </div>
  );
}

function Problem({ title, text, action }: { title?: string; text: string; action: React.ReactNode }) {
  return (
    <div className="panel flex flex-col items-center px-6 py-12 text-center" role="alert">
      <OrbitSystem still />
      {title && <h2 className="mt-5 font-display text-2xl font-semibold text-star">{title}</h2>}
      <p className="mt-3 text-mist">{text}</p>
      <div className="mt-7">{action}</div>
    </div>
  );
}
