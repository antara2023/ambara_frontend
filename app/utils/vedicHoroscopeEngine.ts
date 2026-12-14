import { ENGLISH_SIGN_METAS, resolveColorHex } from "./englishHoroscopeEngine";
import { hasDevanagari, type EnZodiac } from "~/constants/hindiZodiac";

export type HindiSignDaily = {
  slug: EnZodiac;
  nameHi: string;
  glyph: string;
  moonHouse: number;
  toneHi: "शुभ" | "मिश्रित" | "सावधानी";
  overview: string;
  love: string;
  career: string;
  finance: string;
  health: string;
  family: string;
  marriage: string;
  upay: string;
  scores: {
    overall: number;
    career: number;
    money: number;
    love: number;
    health: number;
    family: number;
    marriage: number;
  };
  luckyNumber: string;
  luckyColor: string;
  luckyColorHex: string;
};

const HI_HOUSE_COPY: Record<number, { toneHi: "शुभ" | "मिश्रित" | "सावधानी"; overview: string; love: string; career: string; finance: string; health: string; family: string; marriage: string; upay: string }> = {
  1: { toneHi: "शुभ", overview: "आज आत्मविश्वास और स्पष्ट सोच के साथ नए काम शुरू करने का अच्छा समय है।", love: "रिश्तों में मधुरता और खुला संवाद बना रहेगा।", career: "कार्यक्षेत्र में आपकी नेतृत्व क्षमता की सराहना होगी।", finance: "खर्च और बचत के बीच संतुलन बना रहेगा।", health: "ऊर्जा अच्छी रहेगी; सुबह की सैर लाभकारी होगी।", family: "परिवार में सुखद और शांत वातावरण रहेगा।", marriage: "जीवनसाथी के साथ तालमेल मजबूत होगा।", upay: "सूर्य को जल अर्पित करें और हल्के रंग के वस्त्र पहनें।" },
  2: { toneHi: "शुभ", overview: "वाणी में सौम्यता और आर्थिक मामलों में समझदारी आज लाभ दिलाएगी।", love: "मीठे शब्दों से प्रियजन का दिल जीतेंगे।", career: "वित्तीय और संवाद से जुड़े कार्यों में सफलता मिलेगी।", finance: "निवेश में धैर्य और दीर्घकालिक सोच लाभ देगी।", health: "ताज़ा और सुपाच्य भोजन का सेवन करें।", family: "परिजनों के साथ महत्वपूर्ण योजना पर सहमति बनेगी।", marriage: "परिवार और ससुराल पक्ष से सहयोग प्राप्त होगा।", upay: "मीठी वाणी बोलें और किसी जरूरतमंद को मिठाई दें।" },
  3: { toneHi: "शुभ", overview: "साहस, पराक्रम और छोटी यात्राओं से आज सकारात्मक परिणाम मिलेंगे।", love: "मित्रता और प्रेम संबंधों में नया उत्साह आएगा।", career: "अटके हुए प्रोजेक्ट और संवाद फिर से गति पकड़ेंगे।", finance: "अतिरिक्त प्रयासों से आय के नए अवसर बनेंगे।", health: "कंधों और गर्दन के हल्के व्यायाम करें।", family: "भाई-बहनों से शुभ समाचार या सहयोग मिलेगा।", marriage: "छोटी यात्रा या साथ बिताया समय रिश्ते को ताज़ा करेगा।", upay: "गाय को हरा चारा खिलाएं।" },
  4: { toneHi: "मिश्रित", overview: "आज मन की शांति और पारिवारिक सुख पर ध्यान देना सबसे उत्तम रहेगा।", love: "रिश्तों में अनावश्यक बहस से बचें और धैर्य रखें।", career: "शांत वातावरण में काम करने से कार्यक्षमता बढ़ेगी।", finance: "घर या वाहन से जुड़े खर्च सोच-समझकर करें।", health: "पर्याप्त नींद और विश्राम को प्राथमिकता दें।", family: "माता या बुजुर्गों के साथ समय बिताने से सुकून मिलेगा।", marriage: "घर के माहौल को सहज बनाए रखें।", upay: "संध्या समय घी का दीपक जलाएं।" },
  5: { toneHi: "शुभ", overview: "रचनात्मकता, प्रेम और विद्या के क्षेत्र में आज विशेष सफलता के योग हैं।", love: "प्रेम जीवन में अपनापन और उत्साह बढ़ेगा।", career: "नए विचारों से कार्यस्थल पर अलग पहचान बनेगी।", finance: "बुद्धिमत्ता से लिए गए निर्णय आर्थिक स्थिति संवारेंगे।", health: "मन प्रसन्न रहेगा और स्फूर्ति बनी रहेगी।", family: "संतान या छोटे सदस्यों से खुशी मिलेगी।", marriage: "साथी के साथ रचनात्मक और सुखद पल बिताएंगे।", upay: "ॐ नमो भगवते वासुदेवाय का जप करें।" },
  6: { toneHi: "मिश्रित", overview: "अनुशासन और नियमित दिनचर्या से आज सभी चुनौतियों पर विजय पाएंगे।", love: "छोटी-छोटी बातों को तूल देने से बचें।", career: "पुराने और कठिन कार्यों को निपटाने के लिए अच्छा दिन है।", finance: "बकाया बिल और छोटे ऋण निपटाने पर ध्यान दें।", health: "पाचन और खानपान पर विशेष ध्यान दें।", family: "घर की जिम्मेदारियां शांत मन से निभाएं।", marriage: "व्यवहार में नम्रता बनाए रखें।", upay: "पक्षियों को दाना डालें।" },
  7: { toneHi: "शुभ", overview: "साझेदारी, सहयोग और आपसी समझ के लिए आज का दिन अत्यंत अनुकूल है।", love: "आपसी विश्वास और समर्पण से रिश्ता गहरा होगा।", career: "व्यापारिक समझौतों और टीम कार्यों में लाभ होगा।", finance: "साझा निवेश और योजनाओं में पारदर्शिता रखें।", health: "संतुलित दिनचर्या से थकान दूर रहेगी।", family: "परिवार में सामंजस्य और प्रसन्नता बनी रहेगी।", marriage: "दांपत्य जीवन में मधुरता और सहयोग बढ़ेगा।", upay: "सफेद पुष्प अर्पित करें।" },
  8: { toneHi: "सावधानी", overview: "आज गहन चिंतन, धैर्य और शांत रहकर निर्णय लेने का दिन है।", love: "भावनाओं को समय दें और जल्दबाजी से बचें।", career: "कार्यस्थल पर विवादों से दूर रहकर अपने काम पर ध्यान दें।", finance: "दस्तावेजों और साझा खातों की जांच सावधानी से करें।", health: "अधिक भागदौड़ से बचें और विश्राम करें।", family: "संवेदनशील विषयों पर शांत संवाद रखें।", marriage: "जीवनसाथी की भावनाओं को ध्यान से सुनें।", upay: "10 मिनट ध्यान करें और ॐ नमः शिवाय का जप करें।" },
  9: { toneHi: "शुभ", overview: "भाग्य का सहयोग, ज्ञान और वरिष्ठों का मार्गदर्शन आज आपके साथ है।", love: "साझा मूल्यों से प्रेम संबंध मजबूत होंगे।", career: "वरिष्ठ अधिकारियों और गुरुजनों से सहयोग मिलेगा।", finance: "सही मार्गदर्शन से दीर्घकालिक धन लाभ के योग हैं।", health: "ताज़ी हवा और प्राणायाम से ऊर्जा बढ़ेगी।", family: "बड़ों के आशीर्वाद से घर में शुभता रहेगी।", marriage: "धार्मिक या शुभ कार्य में जीवनसाथी का साथ मिलेगा।", upay: "हल्के पीले रंग का प्रयोग करें।" },
  10: { toneHi: "शुभ", overview: "कर्मक्षेत्र में प्रतिष्ठा, जिम्मेदारी और उन्नति के स्पष्ट संकेत हैं।", love: "व्यस्तता के बीच भी प्रियजन के लिए समय निकालें।", career: "महत्वपूर्ण कार्यों में सफलता और सम्मान प्राप्त होगा।", finance: "परिश्रम से आय में स्थिर वृद्धि होगी।", health: "काम के बीच छोटे ब्रेक लेते रहें।", family: "परिवार को आपकी मेहनत और उपलब्धियों पर गर्व होगा।", marriage: "साथी का व्यावहारिक सहयोग उत्साह बढ़ाएगा।", upay: "कार्य प्रारंभ करने से पहले इष्ट देव का स्मरण करें।" },
  11: { toneHi: "शुभ", overview: "मित्रों, नेटवर्क और इच्छाओं की पूर्ति के लिए आज का दिन शुभ है।", love: "हंसी-खुशी और मित्रता से रिश्ते में ताजगी आएगी।", career: "टीमवर्क और संपर्कों से नए अवसर खुलेंगे।", finance: "रुके हुए धन या लाभ की प्राप्ति संभव है।", health: "समूह में योग या सैर लाभदायक रहेगी।", family: "मित्रों और रिश्तेदारों से सुखद भेंट होगी।", marriage: "जीवनसाथी के साथ भविष्य की योजनाओं पर चर्चा होगी।", upay: "जरूरतमंद को यथाशक्ति दान करें।" },
  12: { toneHi: "सावधानी", overview: "आज विश्राम, आत्ममंथन और अनावश्यक खर्चों पर नियंत्रण रखने का दिन है।", love: "प्रियजन को अपनेपन का एहसास दिलाएं।", career: "नए बड़े निर्णय कल के लिए टालें और पुराने काम समेटें।", finance: "गैर-जरूरी खरीदारी से बचें।", health: "समय पर सोएं और स्क्रीन से दूरी रखें।", family: "सभी की निजता और शांति का सम्मान करें।", marriage: "शांत और सौम्य संवाद बनाए रखें।", upay: "रात्रि में गहरी सांस लेकर ध्यान करें।" },
};

const HI_COLORS: Record<string, string> = {
  aries: "सिंदूरी लाल", taurus: "हरा", gemini: "हल्का हरा", cancer: "मोतिया सफेद",
  leo: "केसरिया", virgo: "जैतूनी हरा", libra: "गुलाबी", scorpio: "गहरा लाल",
  sagittarius: "पीला", capricorn: "नीला", aquarius: "आसमानी", pisces: "सुनहरा",
};

/** 8-word deduplication gate to keep adjacent sign summaries distinct */
function ensureDistinctLead(text: string, seenLeads: Set<string>, prefix: string): string {
  const lead = text.split(/\s+/).slice(0, 8).join(" ");
  if (!seenLeads.has(lead)) {
    seenLeads.add(lead);
    return text;
  }
  return `${prefix} ${text}`;
}

export function getDailyHoroscopeMaster(date: Date, apiDataMap?: Record<string, any>) {
  const daysSinceEpoch = Math.floor(date.getTime() / 86_400_000);
  const moonSignIndex = Math.abs(Math.floor((daysSinceEpoch * 12) / 27.32)) % 12;
  const seenLeads = new Set<string>();

  const signs: HindiSignDaily[] = ENGLISH_SIGN_METAS.map((meta, idx) => {
    const moonHouse = ((moonSignIndex - idx + 12) % 12) + 1;
    const h = HI_HOUSE_COPY[moonHouse];
    const api = apiDataMap?.[meta.slug];

    const scores = {
      career: api?.scores?.career || 0,
      money: api?.scores?.money || 0,
      love: api?.scores?.love || 0,
      health: api?.scores?.health || 0,
      family: api?.scores?.family || 0,
      marriage: api?.scores?.marriage || 0,
      overall: api?.scores?.overall || 0,
    };

    const str = (v: unknown): string | undefined => (typeof v === "string" && v.trim() ? v : undefined);
    const pickHi = (val: unknown, fallback = "") => {
      const s = str(val);
      return hasDevanagari(s) ? s! : fallback;
    };
    const rawOverview = pickHi(api?.sections?.overview?.hi || api?.reading?.hi, "");
    const overview = rawOverview ? ensureDistinctLead(rawOverview, seenLeads, `${meta.rashiHi} राशि:`) : "";
    const luckyColor = pickHi(api?.lucky_color || api?.luckyColor, "");
    const luckyNumber = str(api?.lucky_number) || str(api?.luckyNumber) || (api?.lucky_number ? String(api.lucky_number) : "");

    return {
      slug: meta.slug,
      nameHi: meta.rashiHi,
      glyph: meta.glyph,
      moonHouse,
      toneHi: h.toneHi,
      overview,
      love: pickHi(api?.sections?.love?.hi || api?.love?.hi),
      career: pickHi(api?.sections?.career?.hi || api?.career?.hi),
      finance: pickHi(api?.sections?.finance?.hi || api?.money?.hi),
      health: pickHi(api?.sections?.health?.hi || api?.health?.hi),
      family: pickHi(api?.sections?.family?.hi || api?.family?.hi),
      marriage: pickHi(api?.sections?.marriage?.hi),
      upay: pickHi(api?.sections?.remedies?.hi || api?.remedies?.hi),
      scores,
      luckyNumber,
      luckyColor,
      luckyColorHex: resolveColorHex(meta.defaultLuckyColor, meta.defaultColorHex),
    };
  });

  const sorted = [...signs].sort((a, b) => b.scores.overall - a.scores.overall);
  return {
    signs,
    topSigns: sorted.slice(0, 3),
    lowestSigns: sorted.slice(-2),
  };
}
