import { toDevanagariDigits } from "./bs-date";
import type { Lang } from "./lang";

// Every word on the landing page, in English and Nepali. The Nepali is written the way a person would say it,
// not word for word. Sections take the slice they need as plain props, so the page stays a server component.

export type LandingCopy = {
  meta: { title: string; description: string };
  nav: { templates: string; about: string; contact: string; signIn: string; cta: string; create: string; menu: string; close: string; skip: string; switchTo: string; langLabel: string };
  hero: {
    l1: string;
    l2: string;
    ne: string;
    lead: string;
    cta: string;
    sample: string;
    free: string;
    phoneAlt: string;
    /** The phone's size toggle: its fixed button label, then the two visible hints. */
    enlarge: string;
    bigger: string;
    smaller: string;
    stops: { names: string; date: string; events: string; where: string };
  };
  paper: { eyebrow: string; title: string; sub: string; alt: string; phone: string };
  offer: { eyebrow: string; title: string; accent: string; sub: string; cta: string; sample: string; free: string; facts: { k: string; v: string }[] };
  chat: {
    eyebrow: string;
    title: string;
    sub: string;
    group: string;
    reply: string;
    link: string;
    outro: string;
    /** Label on a question that came from the family group. */
    items: { who: string; q: string; gloss: string; answer: string }[];
    phone: { site: string; open: string; map: string; dress: string };
  };
  steps: { eyebrow: string; title: string; items: { h: string; p: string; field: string; value: string }[] };
  designs: { eyebrow: string; title: string; sub: string; open: string; use: string; items: { name: string; note: string }[] };
  plans: { title: string; free: { h: string; tag: string; items: string[] }; premium: { h: string; tag: (designs: number) => string; names: Record<string, string>; items: string[] }; cta: string };
  cta: { title: string; sub: string; button: string; note: string; alt: string };
  footer: { blurb: string; legal: string; made: string; place: string; product: string; company: string; start: string; contactUs: string };
  whatsapp: string;
};

const en: LandingCopy = {
  meta: {
    title: "Nimto: online wedding card for Nepal, a digital nimto",
    description:
      "Make your digital nimto: an online wedding card for Nepal with every ceremony on one link, in English and Nepali, with dates in BS and AD. Free to start.",
  },
  nav: {
    templates: "Designs",
    about: "About",
    contact: "Contact",
    signIn: "Sign in",
    cta: "Create your nimto",
    create: "Create",
    menu: "Menu",
    close: "Close",
    skip: "Skip to content",
    switchTo: "नेपाली",
    langLabel: "Switch the page to Nepali",
  },
  hero: {
    l1: "Every ceremony.",
    l2: "One link.",
    ne: "तपाईंको निम्तो, एउटै लिंकमा।",
    lead: "Make a wedding website in English and Nepali, with every date in BS and AD. Guests open it on any phone, straight from WhatsApp.",
    cta: "Create your nimto",
    sample: "See a sample",
    free: "Free to start, no card needed",
    phoneAlt: "A sample wedding site on a phone",
    enlarge: "Show the sample bigger",
    bigger: "See it bigger",
    smaller: "Make it smaller",
    stops: { names: "Names in two languages", date: "Dates in BS & AD", events: "Every ceremony", where: "Venue, map and dress code" },
  },
  paper: {
    eyebrow: "From paper to phone",
    title: "The nimto you know, now one link.",
    sub: "The card on the table becomes a page every guest can open, share and find again.",
    alt: "Paper wedding invitation cards, a sealed envelope, marigolds and a brass lamp on a wooden table",
    phone: "Your nimto on a phone",
  },
  offer: {
    eyebrow: "What Nimto is",
    title: "A wedding website for Nepali weddings.",
    accent: "one WhatsApp link",
    sub: "Every ceremony, in English and Nepali, with dates in BS and AD. You send it as one WhatsApp link.",
    cta: "Create your nimto",
    sample: "Open a sample",
    free: "Free to start, no card needed",
    facts: [
      { k: "Every ceremony", v: "Mehendi to reception, each with its own time, place and dress code." },
      { k: "English + नेपाली", v: "Every line on the page, written in both languages." },
      { k: "BS + AD", v: "Pick the day once. Both calendars, always matching." },
      { k: "One WhatsApp link", v: "Opens on any phone. No app, no account." },
    ],
  },
  chat: {
    eyebrow: "The family group chat",
    title: "They will ask. The link answers.",
    sub: "Every question a relative sends already has its answer on your page.",
    group: "family",
    reply: "Link ma cha ↓",
    link: "bikash-sarita.nimto.app",
    outro: "Four questions, one link, nothing to type twice.",
    items: [
      { who: "Kaka", q: "Kahile ho?", gloss: "When is it?", answer: "Date" },
      { who: "Mama", q: "Kaha ho?", gloss: "Where is it?", answer: "Venue" },
      { who: "Didi", q: "K lagaune?", gloss: "What do we wear?", answer: "Dress code" },
      { who: "Bhauju", q: "Mehendi kati baje?", gloss: "What time is Mehendi?", answer: "Ceremonies" },
    ],
    phone: { site: "Wedding of", open: "Open in maps", map: "Map", dress: "Wear" },
  },
  steps: {
    eyebrow: "How it works",
    title: "Three steps, one evening.",
    items: [
      { h: "Sign up", p: "Claim your address. It takes a minute and costs nothing.", field: "Your address", value: "bikash-sarita" },
      { h: "Fill in", p: "Names, date and each ceremony, in English and Nepali.", field: "Ceremony", value: "Janti, 11:00 AM" },
      { h: "Share", p: "Send the link on WhatsApp. Every guest sees the same page.", field: "Your link", value: "bikash-sarita.nimto.app" },
    ],
  },
  designs: {
    eyebrow: "Designs",
    title: "Seven designs, ready to open.",
    sub: "Each one is a full wedding site. Open it, then make it yours.",
    open: "Open the sample",
    use: "Use this design",
    items: [
      { name: "Chameli", note: "White and green with gold. Jasmine sprigs and a framed arch." },
      { name: "Gulab Arch", note: "Deep rose and gold, with a swash-lined arch and ribbon corners." },
      { name: "Dabu", note: "Terracotta, with carved Newari windows around each ceremony." },
      { name: "Mangal · Premium", note: "Maroon and gold: Lord Ganesh, peacocks and temple bells, with doors that open on tap." },
      { name: "Lokta · Premium", note: "Deep green and carved sal wood: a Newari temple gateway, marigolds and a lamp that lights on tap." },
      { name: "Mithila · Premium", note: "Bright Janakpur folk art: sun, peacocks and the wedding fish, painted in as you open it." },
      { name: "Paubha · Premium", note: "A Newari thangka scroll in lapis and gold: the Buddha in a lotus mandala, unrolling as you open it." },
    ],
  },
  plans: {
    title: "Free now. More when you want it.",
    free: { h: "Free", tag: "Available now", items: ["3 designs", "Your own link", "Every ceremony", "Nepali and English", "BS and AD dates", "2 photos: cover + one moment"] },
    premium: { h: "Premium", tag: (n) => `${n} ${n === 1 ? "design" : "designs"} · opening soon`, names: {}, items: ["Photo gallery, up to 10 photos", "Prices announced when it opens"] },
    cta: "Create your nimto",
  },
  cta: {
    title: "Your guests are waiting for the card.",
    sub: "Start tonight. It is free, and nobody sees it until you publish.",
    button: "Create your nimto",
    note: "Free to start, no card needed",
    alt: "A Nepali pagoda temple strung with marigold garlands and prayer flags",
  },
  footer: {
    blurb: "Wedding invitation websites for Nepal.",
    legal: "Nimto. Wedding invitation websites for Nepal.",
    made: "Made with love in Nepal",
    place: "Kathmandu, Nepal",
    product: "Product",
    company: "Company",
    start: "Start free",
    contactUs: "Talk to us",
  },
  whatsapp: "Questions? Chat on WhatsApp",
};

const ne: LandingCopy = {
  meta: {
    title: "निम्तो: नेपालका लागि अनलाइन बिहे निम्तो, डिजिटल निम्तो",
    description:
      "बिहेको डिजिटल निम्तो बनाउनुहोस्: सबै रीत एउटै लिंकमा, नेपाली र अंग्रेजीमा, मिति वि.सं. र ई.सं. दुवैमा। सुरु गर्न निःशुल्क।",
  },
  nav: {
    templates: "डिजाइन",
    about: "हाम्रो बारेमा",
    contact: "सम्पर्क",
    signIn: "साइन इन",
    cta: "निम्तो बनाउनुहोस्",
    create: "बनाऔँ",
    menu: "मेनु",
    close: "बन्द",
    skip: "सामग्रीमा जानुहोस्",
    switchTo: "English",
    langLabel: "पेज अंग्रेजीमा हेर्नुहोस्",
  },
  hero: {
    l1: "हरेक रीत।",
    l2: "एउटै लिंक।",
    ne: "तपाईंको निम्तो, एउटै लिंकमा।",
    lead: "नेपाली र अंग्रेजीमा बिहेको वेबसाइट बनाउनुहोस्, सबै मिति वि.सं. र ई.सं. दुवैमा। पाहुनाले कुनै पनि फोनमा, सिधै ह्वाट्सएपबाट खोल्छन्।",
    cta: "निम्तो बनाउनुहोस्",
    sample: "नमुना हेर्नुहोस्",
    free: "सुरु गर्न निःशुल्क, कार्ड चाहिँदैन",
    phoneAlt: "फोनमा देखिएको बिहेको नमुना वेबसाइट",
    enlarge: "नमुना ठूलो देखाउनुहोस्",
    bigger: "ठूलो गरेर हेर्नुहोस्",
    smaller: "सानो बनाउनुहोस्",
    stops: { names: "दुई भाषामा नाम", date: "वि.सं. र ई.सं. मिति", events: "हरेक रीत", where: "स्थान, नक्सा र पहिरन" },
  },
  paper: {
    eyebrow: "कागजबाट फोनसम्म",
    title: "तपाईंले चिनेको निम्तो, अब एउटै लिंकमा।",
    sub: "टेबुलमा राखेको कार्ड अब यस्तो पेज बन्छ, जुन हरेक पाहुनाले खोल्न, पठाउन र फेरि भेट्न सक्छन्।",
    alt: "काठको टेबुलमा कागजका बिहेका निम्तो कार्ड, बन्द खाम, सयपत्री र पित्तलको दियो",
    phone: "फोनमा तपाईंको निम्तो",
  },
  offer: {
    eyebrow: "निम्तो के हो",
    title: "नेपाली बिहेका लागि वेबसाइट।",
    accent: "एउटै ह्वाट्सएप लिंक",
    sub: "हरेक रीत, नेपाली र अंग्रेजीमा, मिति वि.सं. र ई.सं. दुवैमा। तपाईंले पठाउनुहुन्छ एउटै ह्वाट्सएप लिंकमा।",
    cta: "निम्तो बनाउनुहोस्",
    sample: "नमुना खोल्नुहोस्",
    free: "सुरु गर्न निःशुल्क, कार्ड चाहिँदैन",
    facts: [
      { k: "हरेक रीत", v: "मेहन्दीदेखि रिसेप्सनसम्म, प्रत्येकको आफ्नै समय, ठाउँ र पहिरन।" },
      { k: "नेपाली + English", v: "पेजको हरेक वाक्य दुवै भाषामा।" },
      { k: "वि.सं. + ई.सं.", v: "दिन एक पटक छान्नुहोस्। दुवै पात्रो, सधैं मिलेको।" },
      { k: "एउटै ह्वाट्सएप लिंक", v: "कुनै पनि फोनमा खुल्छ। एप चाहिँदैन, खाता चाहिँदैन।" },
    ],
  },
  chat: {
    eyebrow: "परिवारको ग्रुप च्याट",
    title: "उनीहरूले सोध्नेछन्। लिंकले जवाफ दिन्छ।",
    sub: "नातेदारले पठाउने हरेक प्रश्नको जवाफ तपाईंको पेजमा पहिल्यै छ।",
    group: "परिवार",
    reply: "लिंकमा छ ↓",
    link: "bikash-sarita.nimto.app",
    outro: "चार प्रश्न, एउटै लिंक, दोहोर्‍याएर लेख्नै पर्दैन।",
    items: [
      { who: "काका", q: "कहिले हो?", gloss: "Kahile ho?", answer: "मिति" },
      { who: "मामा", q: "कहाँ हो?", gloss: "Kaha ho?", answer: "स्थान" },
      { who: "दिदी", q: "के लगाउने?", gloss: "K lagaune?", answer: "पहिरन" },
      { who: "भौजी", q: "मेहन्दी कति बजे?", gloss: "Mehendi kati baje?", answer: "रीतहरू" },
    ],
    phone: { site: "को बिहे", open: "नक्सामा खोल्नुहोस्", map: "नक्सा", dress: "पहिरन" },
  },
  steps: {
    eyebrow: "कसरी काम गर्छ",
    title: "तीन चरण, एक साँझमै।",
    items: [
      { h: "साइन अप", p: "आफ्नो ठेगाना लिनुहोस्। एक मिनेट लाग्छ, पैसा लाग्दैन।", field: "तपाईंको ठेगाना", value: "bikash-sarita" },
      { h: "भर्नुहोस्", p: "नाम, मिति र हरेक रीत, नेपाली र अंग्रेजीमा।", field: "रीत", value: "जन्ती, बिहान ११:००" },
      { h: "पठाउनुहोस्", p: "ह्वाट्सएपमा लिंक पठाउनुहोस्। सबै पाहुनाले एउटै पेज देख्छन्।", field: "तपाईंको लिंक", value: "bikash-sarita.nimto.app" },
    ],
  },
  designs: {
    eyebrow: "डिजाइन",
    title: "सातवटा डिजाइन, खोलेर हेर्न तयार।",
    sub: "प्रत्येक पूरा बिहेको वेबसाइट हो। खोल्नुहोस्, अनि आफ्नो बनाउनुहोस्।",
    open: "नमुना खोल्नुहोस्",
    use: "यो डिजाइन रोज्नुहोस्",
    items: [
      { name: "चमेली", note: "सेतो, हरियो र सुनौलो। चमेलीका हाँगा र चौकटमा कमान।" },
      { name: "गुलाब आर्च", note: "गाढा गुलाबी र सुनौलो, कमान र रिबनका कुना।" },
      { name: "डबू", note: "माटो रङ, हरेक रीतको वरिपरि नेवारी कुँदिएका झ्याल।" },
      { name: "मङ्गल · प्रिमियम", note: "मरुन र सुनौलो: गणेश, मयूर र मन्दिरका घण्टी, थिच्दा खुल्ने ढोकासहित।" },
      { name: "लोक्ता · प्रिमियम", note: "गाढा हरियो र कुँदिएको सालको काठ: नेवारी मन्दिरको ढोका, सयपत्री र थिच्दा बल्ने सुकुण्डा।" },
      { name: "मिथिला · प्रिमियम", note: "जनकपुरको रङ्गीन मिथिला कला: सूर्य, मयूर र विवाहको माछा, खोल्दा आफैँ रङ्गिन्छ।" },
      { name: "पौभा · प्रिमियम", note: "लाजवर्द र सुनौलो नेवारी पौभा: कमल मण्डलमा बुद्ध, खोल्दा बेरिएको पौभा खुल्छ।" },
    ],
  },
  plans: {
    title: "अहिले निःशुल्क। चाहिएमा थप।",
    free: { h: "निःशुल्क", tag: "अहिले उपलब्ध", items: ["३ डिजाइन", "आफ्नै लिंक", "हरेक रीत", "नेपाली र अंग्रेजी", "वि.सं. र ई.सं. मिति", "२ फोटो: कभर + एउटा मोमेन्ट"] },
    premium: {
      h: "प्रिमियम",
      tag: (n) => `${toDevanagariDigits(n)} डिजाइन · छिट्टै खुल्दैछ`,
      // Keyed by showcase key; a design without a Nepali name here shows its English one.
      names: { mangal: "मङ्गल", lokta: "लोक्ता", mithila: "मिथिला", paubha: "पौभा" },
      items: ["फोटो ग्यालरी, १० वटासम्म", "खुलेपछि मूल्य बताइनेछ"],
    },
    cta: "निम्तो बनाउनुहोस्",
  },
  cta: {
    title: "तपाईंका पाहुना निम्तोको प्रतीक्षामा छन्।",
    sub: "आजै सुरु गर्नुहोस्। निःशुल्क छ, र प्रकाशित नगरेसम्म कसैले देख्दैन।",
    button: "निम्तो बनाउनुहोस्",
    note: "सुरु गर्न निःशुल्क, कार्ड चाहिँदैन",
    alt: "सयपत्रीका माला र प्रार्थना झण्डाले सजिएको नेपाली पगोडा मन्दिर",
  },
  footer: {
    blurb: "नेपालका लागि बिहेको निम्तो वेबसाइट।",
    legal: "निम्तो। नेपालका लागि बिहेको निम्तो वेबसाइट।",
    made: "नेपालमा मायाले बनाइएको",
    place: "काठमाडौं, नेपाल",
    product: "सेवा",
    company: "हाम्रो बारे",
    start: "निःशुल्क सुरु गर्नुहोस्",
    contactUs: "हामीसँग कुरा गर्नुहोस्",
  },
  whatsapp: "प्रश्न छ? ह्वाट्सएपमा कुरा गरौं",
};

export const landingCopy: Record<Lang, LandingCopy> = { en, ne };
