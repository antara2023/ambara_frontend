// Longer, friendlier text for the love calculator result: what each score means, what helps, and a summary.
// Pure functions of the scores (no randomness), so a shared link always shows the same text. English and Hindi.
import type { DimensionResult, ElementType, LoveCompatibilityResult } from "./loveCalculator";

type Id = DimensionResult["id"];
type Pair = { en: string; hi: string };
const pick = (p: Pair, isHi: boolean) => (isHi ? p.hi : p.en);

const NAMES: Record<Id, Pair> = {
  love: { en: "Love Compatibility", hi: "प्रेम अनुकूलता" },
  chemistry: { en: "Physical / Chemistry Compatibility", hi: "आकर्षण एवं केमिस्ट्री" },
  friendship: { en: "Friendship Compatibility", hi: "मित्रता अनुकूलता" },
  communication: { en: "Communication Compatibility", hi: "संवाद अनुकूलता" },
};

/** What each area of a relationship covers, in one sentence */
const ABOUT: Record<Id, Pair> = {
  love: {
    en: "How deeply you care for each other: affection, loyalty and the feeling of being at home with one another.",
    hi: "आप एक-दूसरे की कितनी गहराई से परवाह करते हैं: स्नेह, निष्ठा और एक-दूसरे के साथ अपनापन।",
  },
  chemistry: {
    en: "The spark between you: attraction, warmth and how naturally you connect when you are close.",
    hi: "आपके बीच की चिंगारी: आकर्षण, गर्मजोशी और पास होने पर स्वाभाविक जुड़ाव।",
  },
  friendship: {
    en: "How well you get along as friends: trust, shared fun and being able to be yourselves.",
    hi: "दोस्तों की तरह आपकी पटरी कैसी बैठती है: भरोसा, साथ की मस्ती और खुद जैसे रह पाना।",
  },
  communication: {
    en: "How easily you understand each other: listening, sharing feelings and settling disagreements.",
    hi: "आप एक-दूसरे को कितनी आसानी से समझते हैं: सुनना, भावनाएँ बाँटना और मतभेद सुलझाना।",
  },
};

/** One practical tip per area; the strong version keeps what works, the growing version gives a gentle push */
const TIPS: Record<Id, { strong: Pair; growing: Pair }> = {
  love: {
    strong: {
      en: "Keep it alive with small, regular gestures: a message in the middle of the day, remembering little things.",
      hi: "छोटे-छोटे इशारों से इसे जीवित रखें: दिन में एक संदेश, छोटी-छोटी बातें याद रखना।",
    },
    growing: {
      en: "Make time for each other without phones or distractions. Affection grows with attention.",
      hi: "फ़ोन और व्यस्तताओं के बिना एक-दूसरे के लिए समय निकालें। ध्यान देने से स्नेह बढ़ता है।",
    },
  },
  chemistry: {
    strong: {
      en: "Plan something new together now and then so the spark stays fresh.",
      hi: "समय-समय पर साथ में कुछ नया करें ताकि चिंगारी ताज़ा बनी रहे।",
    },
    growing: {
      en: "Slow, relaxed time together helps. Try shared activities, a walk or a dinner, rather than rushing.",
      hi: "आराम से साथ बिताया समय मदद करता है। जल्दबाज़ी के बजाय साथ में टहलना या खाना जैसी चीज़ें करें।",
    },
  },
  friendship: {
    strong: {
      en: "Your friendship is a real strength. Lean on it when things get stressful.",
      hi: "आपकी दोस्ती आपकी असली ताक़त है। कठिन समय में इसका सहारा लें।",
    },
    growing: {
      en: "Find a hobby or routine you both enjoy. Shared interests build trust quietly over time.",
      hi: "कोई ऐसा शौक़ या दिनचर्या ढूँढें जो आप दोनों को पसंद हो। साझा रुचियाँ धीरे-धीरे भरोसा बनाती हैं।",
    },
  },
  communication: {
    strong: {
      en: "You talk well. Keep checking in about feelings, not only plans, so small things never pile up.",
      hi: "आप अच्छी बातचीत करते हैं। सिर्फ़ योजनाओं नहीं, भावनाओं के बारे में भी पूछते रहें ताकि छोटी बातें जमा न हों।",
    },
    growing: {
      en: "Listen first and then reply. Saying 'I feel…' instead of 'you always…' keeps talks calm.",
      hi: "पहले सुनें, फिर जवाब दें। 'तुम हमेशा…' की जगह 'मुझे लगता है…' कहने से बात शांत रहती है।",
    },
  },
};

export const dimensionName = (id: Id, isHi: boolean) => pick(NAMES[id], isHi);

/** Short one-line reading for a score (replaces the English-only line on Hindi pages) */
export function tierLine(score: number, isHi: boolean): string {
  if (score >= 88) return isHi ? "असाधारण तालमेल, जैसे आत्मीय साथी।" : "Exceptional synergy and soulmate-tier resonance.";
  if (score >= 80) return isHi ? "ऊर्जा से भरा रिश्ता, स्वाभाविक केमिस्ट्री के साथ।" : "Vibrant, high-energy bond with natural chemistry.";
  if (score >= 75) return isHi ? "सामंजस्यपूर्ण जुड़ाव और आपसी सम्मान।" : "Harmonious connection with strong mutual respect.";
  return isHi ? "अच्छी शुरुआत, साझा प्रयास से और निखर सकती है।" : "Good baseline with potential to blossom through shared effort.";
}

export function dimensionInsight(id: Id, score: number, isHi: boolean): { about: string; tip: string } {
  const tip = score >= 80 ? TIPS[id].strong : TIPS[id].growing;
  return { about: pick(ABOUT[id], isHi), tip: pick(tip, isHi) };
}

/** Headline and paragraph for the overall score, plus the strongest and the "room to grow" areas */
export function overallSummary(result: LoveCompatibilityResult, isHi: boolean) {
  const { overallScore: s, partner1Name: a, partner2Name: b } = result;
  const sorted = [...result.dimensions].sort((x, y) => y.score - x.score);
  const strongest = sorted[0];
  const growth = sorted[sorted.length - 1];
  const sName = dimensionName(strongest.id, isHi);
  const gName = dimensionName(growth.id, isHi);

  let headline: Pair;
  let body: Pair;
  if (s >= 88) {
    headline = { en: "A rare, deeply matched pair", hi: "एक दुर्लभ और गहराई से मेल खाती जोड़ी" };
    body = {
      en: `${a} and ${b} score very high across the board. Your strongest area is ${sName}. Keep appreciating each other out loud: good matches also need care.`,
      hi: `${a} और ${b} हर पहलू में बहुत ऊँचे अंक पाते हैं। आपकी सबसे मज़बूत बात ${sName} है। एक-दूसरे की खुलकर सराहना करते रहें, अच्छे रिश्ते को भी देखभाल चाहिए।`,
    };
  } else if (s >= 80) {
    headline = { en: "A warm, energetic match", hi: "एक गर्मजोशी भरा, ऊर्जावान मेल" };
    body = {
      en: `${a} and ${b} share a lively bond. ${sName} is where you shine most, and ${gName} has the most room to grow.`,
      hi: `${a} और ${b} का रिश्ता जीवंत है। ${sName} में आप सबसे अच्छे हैं, और ${gName} में सबसे ज़्यादा निखरने की गुंजाइश है।`,
    };
  } else if (s >= 75) {
    headline = { en: "A steady, respectful match", hi: "एक स्थिर और सम्मानपूर्ण मेल" };
    body = {
      en: `${a} and ${b} have a solid base of understanding. ${sName} is your strength. A little extra effort in ${gName} would lift the whole bond.`,
      hi: `${a} और ${b} के बीच समझ की ठोस नींव है। ${sName} आपकी ताक़त है। ${gName} में थोड़ा अतिरिक्त प्रयास पूरे रिश्ते को ऊपर उठा देगा।`,
    };
  } else {
    headline = { en: "A match that grows with effort", hi: "प्रयास से बढ़ने वाला मेल" };
    body = {
      en: `${a} and ${b} have a good starting point. ${sName} is your best area. Patience and open talks, especially about ${gName}, will help you grow closer.`,
      hi: `${a} और ${b} के पास अच्छी शुरुआत है। ${sName} आपका सबसे अच्छा पक्ष है। धैर्य और खुली बातचीत, ख़ासकर ${gName} पर, आपको और क़रीब लाएगी।`,
    };
  }
  return {
    headline: pick(headline, isHi),
    body: pick(body, isHi),
    strongest: { name: sName, score: strongest.score },
    growth: { name: gName, score: growth.score },
  };
}

const ELEMENT_HI: Record<ElementType, string> = { Fire: "अग्नि", Earth: "पृथ्वी", Air: "वायु", Water: "जल" };
export const elementName = (el: ElementType, isHi: boolean) => (isHi ? ELEMENT_HI[el] : el);

/** A fuller reading of the two Sun signs' elements, shown under the one-line insight */
export function elementDetail(relation: "same" | "compatible" | "complementary", e1: ElementType, e2: ElementType, isHi: boolean): string {
  const n1 = elementName(e1, isHi);
  const n2 = elementName(e2, isHi);
  if (relation === "same")
    return isHi
      ? `दोनों ${n1} तत्व के हैं, इसलिए आप चीज़ों को एक जैसे ढंग से महसूस करते और प्रतिक्रिया देते हैं। चुनौती बस इतनी है कि एक जैसी कमज़ोरियाँ भी साझा हो सकती हैं, तो एक-दूसरे को संतुलित करना याद रखें।`
      : `You are both ${n1} signs, so you tend to feel and react in similar ways. The one watch-out is sharing the same blind spots, so remember to balance each other.`;
  if (relation === "compatible")
    return isHi
      ? `${n1} और ${n2} एक-दूसरे को पोषण देने वाले तत्व हैं। एक का स्वभाव दूसरे को बल देता है, इसलिए साथ रहना सहज लगता है।`
      : `${n1} and ${n2} are supportive elements. One brings out the best in the other, which makes being together feel natural.`;
  return isHi
    ? `${n1} और ${n2} अलग स्वभाव के तत्व हैं। यह अंतर रिश्ते को रोचक बनाता है, बशर्ते आप एक-दूसरे की अलग शैली का सम्मान करें।`
    : `${n1} and ${n2} are different in nature. That contrast keeps things interesting, as long as you respect each other's style.`;
}

export const ZODIAC_NOTE: Pair = {
  en: "This reading uses Sun signs (from the dates of birth). It is a light-hearted guide for fun and reflection, not a prediction.",
  hi: "यह पठन सूर्य राशि (जन्मतिथि से) पर आधारित है। यह मनोरंजन और आत्मचिंतन के लिए एक हल्का-फुल्का मार्गदर्शन है, भविष्यवाणी नहीं।",
};
