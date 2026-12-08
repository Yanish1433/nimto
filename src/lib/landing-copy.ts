import type { Lang } from "./lang";

// Every word on the landing page, in English and Nepali. The Nepali is written the way a person would say it,
// not word for word. Sections take the slice they need as plain props, so the page stays a server component.

export type LandingCopy = {
  meta: { title: string; description: string };
  nav: { templates: string; about: string; contact: string; signIn: string; cta: string; menu: string; close: string; skip: string; switchTo: string; langLabel: string };
  hero: {
    l1: string;
    l2: string;
    ne: string;
    lead: string;
    cta: string;
    sample: string;
    free: string;
    phoneAlt: string;
    stops: { names: string; date: string; events: string; where: string };
  };
  paper: { eyebrow: string; title: string; sub: string; alt: string; phone: string };
  bento: {
    eyebrow: string;
    title: string;
    ceremonies: { h: string; p: string };
    dates: { h: string; p: string; bs: string; ad: string };
    photos: { h: string; p: string; slot: string };
    share: { h: string; p: string; bubble: string; read: string };
  };
  steps: { eyebrow: string; title: string; items: { h: string; p: string; field: string; value: string }[] };
  designs: { eyebrow: string; title: string; sub: string; sample: string; open: string; soon: string; soonP: string; free: string };
  proof: { items: string[]; tiersTitle: string; free: { h: string; items: string[] }; premium: { h: string; tag: string; items: string[] } };
  cta: { title: string; sub: string; button: string; note: string };
  footer: { blurb: string; legal: string };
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
    stops: { names: "Names in two languages", date: "Dates in BS & AD", events: "Every ceremony", where: "Venue, map and dress code" },
  },
  paper: {
    eyebrow: "From paper to phone",
    title: "The nimto you know, now one link.",
    sub: "The card on the table becomes a page every guest can open, share and find again.",
    alt: "Paper wedding invitation cards, a sealed envelope, marigolds and a brass lamp on a wooden table",
    phone: "Your nimto on a phone",
  },
  bento: {
    eyebrow: "What you get",
    title: "Everything a guest asks, answered once.",
    ceremonies: { h: "A card for every ceremony", p: "Mehendi, Janti, Reception. Each has its own time, place and dress code." },
    dates: { h: "Both calendars, always", p: "Pick the day once. Nimto writes it in BS and AD.", bs: "९ बैशाख २०८४", ad: "22 April 2027" },
    photos: { h: "Your photos, in place", p: "Add your own pictures to the gallery.", slot: "Your photo" },
    share: { h: "Made for WhatsApp", p: "One link opens in any phone browser. No app, no account.", bubble: "Ram & Sita are getting married!", read: "Opened by 128 guests" },
  },
  steps: {
    eyebrow: "How it works",
    title: "Three steps, one evening.",
    items: [
      { h: "Sign up", p: "Claim your address. It takes a minute and costs nothing.", field: "Your address", value: "ram-sita" },
      { h: "Fill in", p: "Names, date and each ceremony, in English and Nepali.", field: "Ceremony", value: "Janti, 11:00 AM" },
      { h: "Share", p: "Send the link on WhatsApp. Every guest sees the same page.", field: "Your link", value: "ram-sita.nimto.app" },
    ],
  },
  designs: {
    eyebrow: "Designs",
    title: "Start with a design. Make it yours.",
    sub: "Open the sample to see a real nimto, then build your own.",
    sample: "Sindoor",
    open: "Open the sample",
    soon: "New designs coming",
    soonP: "We are drawing the next ones now.",
    free: "Free",
  },
  proof: {
    items: ["Made in Nepal", "Nepali + English", "BS & AD dates", "Open a real sample"],
    tiersTitle: "Free now, more later",
    free: { h: "Free", items: ["Your own link", "Every ceremony", "Nepali and English", "BS and AD dates"] },
    premium: { h: "Premium", tag: "Coming soon", items: ["More designs", "More photos", "Prices when it opens"] },
  },
  cta: {
    title: "Your guests are waiting for the card.",
    sub: "Start tonight. It is free, and nobody sees it until you publish.",
    button: "Create your nimto",
    note: "Free to start, no card needed",
  },
  footer: {
    blurb: "Wedding invitation websites for Nepal.",
    legal: "Nimto. Wedding invitation websites for Nepal.",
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
    stops: { names: "दुई भाषामा नाम", date: "वि.सं. र ई.सं. मिति", events: "हरेक रीत", where: "स्थान, नक्सा र पहिरन" },
  },
  paper: {
    eyebrow: "कागजबाट फोनसम्म",
    title: "तपाईंले चिनेको निम्तो, अब एउटै लिंकमा।",
    sub: "टेबुलमा राखेको कार्ड अब यस्तो पेज बन्छ, जुन हरेक पाहुनाले खोल्न, पठाउन र फेरि भेट्न सक्छन्।",
    alt: "काठको टेबुलमा कागजका बिहेका निम्तो कार्ड, बन्द खाम, सयपत्री र पित्तलको दियो",
    phone: "फोनमा तपाईंको निम्तो",
  },
  bento: {
    eyebrow: "तपाईंले पाउने",
    title: "पाहुनाले सोध्ने सबै कुरा, एकैपटक जवाफ।",
    ceremonies: { h: "हरेक रीतको आफ्नै कार्ड", p: "मेहन्दी, जन्ती, रिसेप्सन। प्रत्येकको आफ्नै समय, ठाउँ र पहिरन।" },
    dates: { h: "दुवै पात्रो, सधैं", p: "दिन एक पटक छान्नुहोस्। निम्तोले वि.सं. र ई.सं. दुवै लेख्छ।", bs: "९ बैशाख २०८४", ad: "22 April 2027" },
    photos: { h: "तपाईंका फोटो, आफ्नै ठाउँमा", p: "ग्यालरीमा आफ्नै तस्बिर राख्नुहोस्।", slot: "तपाईंको फोटो" },
    share: { h: "ह्वाट्सएपका लागि बनेको", p: "एउटै लिंक कुनै पनि फोनमा खुल्छ। एप चाहिँदैन, खाता चाहिँदैन।", bubble: "राम र सीताको बिहे हुँदैछ!", read: "१२८ पाहुनाले खोले" },
  },
  steps: {
    eyebrow: "कसरी काम गर्छ",
    title: "तीन चरण, एक साँझमै।",
    items: [
      { h: "साइन अप", p: "आफ्नो ठेगाना लिनुहोस्। एक मिनेट लाग्छ, पैसा लाग्दैन।", field: "तपाईंको ठेगाना", value: "ram-sita" },
      { h: "भर्नुहोस्", p: "नाम, मिति र हरेक रीत, नेपाली र अंग्रेजीमा।", field: "रीत", value: "जन्ती, बिहान ११:००" },
      { h: "पठाउनुहोस्", p: "ह्वाट्सएपमा लिंक पठाउनुहोस्। सबै पाहुनाले एउटै पेज देख्छन्।", field: "तपाईंको लिंक", value: "ram-sita.nimto.app" },
    ],
  },
  designs: {
    eyebrow: "डिजाइन",
    title: "एउटा डिजाइनबाट सुरु गर्नुहोस्। आफ्नो बनाउनुहोस्।",
    sub: "साँचो निम्तो कस्तो हुन्छ भनेर नमुना खोलेर हेर्नुहोस्, अनि आफ्नै बनाउनुहोस्।",
    sample: "सिन्दूर",
    open: "नमुना खोल्नुहोस्",
    soon: "नयाँ डिजाइन आउँदैछन्",
    soonP: "अर्का डिजाइनहरू अहिले बनाइँदैछन्।",
    free: "निःशुल्क",
  },
  proof: {
    items: ["नेपालमै बनेको", "नेपाली + अंग्रेजी", "वि.सं. र ई.सं. मिति", "साँचो नमुना खोल्नुहोस्"],
    tiersTitle: "अहिले निःशुल्क, पछि थप",
    free: { h: "निःशुल्क", items: ["आफ्नै लिंक", "हरेक रीत", "नेपाली र अंग्रेजी", "वि.सं. र ई.सं. मिति"] },
    premium: { h: "प्रिमियम", tag: "छिट्टै आउँदैछ", items: ["थप डिजाइन", "थप फोटो", "खुलेपछि मूल्य बताइनेछ"] },
  },
  cta: {
    title: "तपाईंका पाहुना निम्तोको प्रतीक्षामा छन्।",
    sub: "आजै सुरु गर्नुहोस्। निःशुल्क छ, र प्रकाशित नगरेसम्म कसैले देख्दैन।",
    button: "निम्तो बनाउनुहोस्",
    note: "सुरु गर्न निःशुल्क, कार्ड चाहिँदैन",
  },
  footer: {
    blurb: "नेपालका लागि बिहेको निम्तो वेबसाइट।",
    legal: "निम्तो। नेपालका लागि बिहेको निम्तो वेबसाइट।",
  },
  whatsapp: "प्रश्न छ? ह्वाट्सएपमा कुरा गरौं",
};

export const landingCopy: Record<Lang, LandingCopy> = { en, ne };
