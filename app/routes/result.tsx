import { useMemo } from "react";
import { Link, redirect, useSearchParams } from "react-router";
import { ArrowLeft, CalendarHeart, RotateCw } from "lucide-react";
import type { Route } from "./+types/result";
import { fetchCalculator } from "~/lib/api.server";
import { isCompleteBirth, paramsToBirth } from "~/lib/birth";
import { KUNDLI_GEN_PATH, KUNDLI_SLUG, kundliPage, matchToForms, peopleNeeds } from "~/lib/forms";
import { useT } from "~/lib/i18n";
import { langFromRequest, withLang } from "~/lib/lang";
import { mapCalculatorResultToBlocks } from "~/lib/result/mapBlocks";
import { toLine } from "~/lib/result/toText";
import type { ScoreBlock } from "~/lib/result/blocks.types";
import { ogImagePath } from "~/lib/docCatalog";
import { envFromMatches, seo } from "~/lib/seo";
import type { KarakaRank } from "~/lib/types";
import { errorMessage, useCalculatorResultQuery } from "~/store/api";
import { LoadingOrbit, OrbitSystem } from "~/components/result/LoadingOrbit";
import { ScoreRing } from "~/components/result/ScoreRing";
import { Blocks } from "~/components/result/Blocks";
import { KarakaPanel } from "~/components/result/KarakaPanel";
import { WesternPanel } from "~/components/result/WesternPanel";
import { FORM_NEEDS, formOf, WESTERN_TYPES } from "~/lib/western";
import { ProfileCard, ResultButtons } from "~/components/result/ResultActions";
import { MatchResultView } from "~/components/result/MatchResult";

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = langFromRequest(request);
  const onKundliPage = params.slug === undefined;
  const kslug = params.page ?? KUNDLI_SLUG;
  if (onKundliPage && !kundliPage(kslug)) throw new Response("Not found", { status: 404 });
  const content = await fetchCalculator(params.slug ?? kslug, lang);
  if (content.formMode === "kundli") throw redirect(`${withLang(lang, `${KUNDLI_GEN_PATH}/result`)}${new URL(request.url).search}`, 301);
  const matching = content.formMode === "matching";
  const kpath = kundliPage(content.slug)?.path ?? "/kundli-matching";
  if (matching !== onKundliPage) throw new Response("Not found", { status: 404 });
  const self = matching ? `${kpath}/result` : `/calculators/${content.slug}/result`;
  const other = matching ? `${kpath}/result` : content.alternate ? `/calculators/${content.alternate.slug}/result` : null;
  const search = new URL(request.url).search;
  return {
    lang,
    calc: { formPath: matching ? kpath : `/calculators/${content.slug}`, slug: content.slug, calculatorId: content.calculatorId, name: content.name, title: content.hero?.h1 || content.name, type: content.compute?.calculatorType, forms: content.formMode === "matching" && content.matchForm ? matchToForms(content.matchForm) : content.forms || [] },
    questions: (content.customFields || []).map((f) => ({ name: f.name, label: f.label })),
    alternate: { en: lang === "en" ? self + search : other && other + search, hi: lang === "hi" ? self + search : other && other + search },
  };
}

// Personal readings are never indexed
export const meta: Route.MetaFunction = ({ loaderData, matches }) =>
  loaderData
    ? seo({ env: envFromMatches(matches), lang: loaderData.lang, path: loaderData.alternate[loaderData.lang]?.split("?")[0] ?? `/calculators/${loaderData.calc.slug}/result`, title: loaderData.calc.title, description: `Your ${loaderData.calc.title} reading on Ambara: free Vedic astrology calculators.`, image: ogImagePath(loaderData.calc.slug), imageAlt: loaderData.calc.title, noindex: true })
    : [{ title: "Ambara" }];

export default function ResultPage({ loaderData }: Route.ComponentProps) {
  const { lang, calc, questions } = loaderData;
  const t = useT();
  const [params] = useSearchParams();
  const { birth, partner, answers } = useMemo(() => paramsToBirth(params), [params]);
  // Admin-built forms decide what was asked; otherwise the calculator type does
  const dyn = calc.forms.length > 0;
  const people = dyn ? peopleNeeds(calc.forms) : [];
  const none = { name: false, time: false, place: false, dob: true };
  const needs = dyn ? { time: !!people[0]?.time, place: !!people[0]?.place, partner: people.length > 1 } : FORM_NEEDS[formOf(calc.type)];
  const complete = dyn
    ? isCompleteBirth(birth, people[0] ?? none) && (!needs.partner || (!!partner && isCompleteBirth(partner, people[1] ?? none)))
    : isCompleteBirth(birth, needs) && (!needs.partner || (!!partner && isCompleteBirth(partner, needs)));
  const formPath = withLang(lang, calc.formPath);

  // Admin-built forms already send empty values for what they did not ask
  const keep = (v: string, asked: boolean) => (dyn || asked ? v : "");
  const args = {
    slug: calc.slug,
    body: {
      userName: birth.name,
      userGender: birth.gender,
      userDob: birth.dob,
      userTob: keep(birth.tob, needs.time),
      userPob: keep(birth.place, needs.place),
      lang,
      ...(needs.partner && partner
        ? { partner: { name: partner.name, gender: partner.gender, dob: partner.dob, tob: keep(partner.tob, needs.time), pob: keep(partner.place, needs.place) } }
        : {}),
      ...(Object.keys(answers).length ? { customAnswers: answers } : {}),
    },
  };
  const { data, error, isFetching, refetch } = useCalculatorResultQuery(args, { skip: !complete });

  const blocks = useMemo(
    // New Western calculators: score titled from the short name ("Birth Chart Score"), not the long page heading
    () => (data?.analysis ? mapCalculatorResultToBlocks(calc.calculatorId, data.analysis, lang === "hi", calc.type && WESTERN_TYPES.has(calc.type) ? calc.name : calc.title, birth.name, birth.dob) : []),
    [data, calc.calculatorId, calc.title, calc.name, calc.type, lang, birth.name, birth.dob],
  );
  const score = blocks.find((b): b is ScoreBlock => b.type === "score");
  const rest = blocks.filter((b) => b.type !== "score");
  const karaka = calc.type === "charaKarakas" && data?.result?.all?.length ? { primary: data.result.primary as KarakaRank, all: data.result.all } : null;

  const ready = complete && !error && !isFetching && !!data;
  // The reading is shown in two columns (score card + details); loading, errors and the matching result are centred
  const columns = ready && !data.result?.match;

  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8 lg:pt-12">
      {/* The title is always centred. Phones and loading: back button + title, the buttons under them. With the two-column reading,
          the buttons line up with the score card and the title is centred over the details card */}
      <div className={`grid grid-cols-[2.75rem_minmax(0,1fr)] items-center gap-x-3 gap-y-4 sm:grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] sm:gap-y-3 ${columns ? "lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-6" : ""}`}>
        <div className={`contents ${columns ? "lg:flex lg:items-center lg:justify-between lg:gap-2" : ""}`}>
          <Link
            to={formPath}
            aria-label={`${t("back")}: ${calc.title.split(/[:|–—]\s/)[0]}`}
            title={calc.title.split(/[:|–—]\s/)[0]}
            className={`col-start-1 row-start-2 grid h-11 w-11 sm:row-start-1 place-items-center rounded-full border-2 border-fg text-star transition-colors hover:bg-gold hover:text-on-gold ${columns ? "lg:shrink-0" : ""}`}
          >
            <ArrowLeft size={22} />
          </Link>
          {/* Edit details and Share, once the reading is shown */}
          {ready && (
            <ResultButtons
              editTo={formPath}
              title={calc.title}
              className={`col-start-2 row-start-2 flex items-center justify-between gap-2 sm:col-span-3 sm:col-start-1 sm:mt-2 sm:flex-wrap sm:justify-center sm:gap-3 ${columns ? "lg:contents lg:[&>*]:!h-11 lg:[&>*]:!min-h-0 lg:[&>*]:!gap-1.5 lg:[&>*]:!px-2 lg:[&>*]:!text-sm lg:[&_svg]:!size-5" : ""}`}
            />
          )}
        </div>
        <h1 className={`col-span-2 col-start-1 row-start-1 text-balance text-center font-display text-[1.65rem] font-semibold leading-[1.15] tracking-tight text-star sm:col-span-1 sm:col-start-2 sm:text-4xl ${columns ? "lg:col-start-2" : ""}`}>{calc.title}</h1>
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
          // Full content width, so its edges line up with the header
          <LoadingOrbit />
        ) : data.result?.match ? (
          <MatchResultView match={data.result.match} lang={lang} />
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[360px_1fr]">
            <aside className="flex flex-col gap-5 lg:sticky lg:top-24">
              {score && (
                <div className="panel flex flex-col items-center p-6 text-center">
                  <p className="mb-4 text-sm font-semibold text-mist">{toLine(score.title, lang)}</p>
                  <ScoreRing score={Number(score.score)} max={score.maxScore || 100} />
                  {(score.favorableDescription || score.favorableMonths) && (
                    <div className="mt-6 w-full rounded-2xl border border-lagoon/20 bg-lagoon/[0.06] p-4 text-left">
                      <p className="flex items-center gap-2 text-sm font-semibold text-lagoon">
                        <CalendarHeart size={16} /> {toLine(score.favorableTitle, lang)}
                      </p>
                      {score.favorableMonths && <p className="mt-1 text-sm font-semibold text-star">{toLine(score.favorableMonths, lang)}</p>}
                      {score.favorableDescription && <p className="mt-1 text-sm leading-relaxed text-mist">{toLine(score.favorableDescription, lang)}</p>}
                    </div>
                  )}
                </div>
              )}
              <ProfileCard
                birth={birth}
                lang={lang}
                extra={[
                  ...(needs.partner && partner ? [{ label: t("partnerLabel"), value: partner.name }] : []),
                  ...Object.entries(answers).map(([k, v]) => ({ label: questions.find((q) => q.name === k)?.label || k, value: v })),
                ]}
              />
            </aside>

            <div className="flex min-w-0 flex-col gap-5">
              {karaka && <KarakaPanel primary={karaka.primary} all={karaka.all} lang={lang} />}
              {calc.type && WESTERN_TYPES.has(calc.type) && <WesternPanel type={calc.type} data={data.result?.primary} />}
              <Blocks blocks={rest} lang={lang} />
              <p className="px-1 pt-2 text-xs leading-relaxed text-haze">{t("disclaimer")}</p>
            </div>
          </div>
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
