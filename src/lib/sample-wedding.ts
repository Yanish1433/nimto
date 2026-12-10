import type { Wedding } from "./wedding";

// Stand-in pictures for the built-in samples (public/samples/), so the photo section shows in previews.
const samplePhotos: NonNullable<Wedding["photos"]> = {
  cover: { url: "/samples/couple-cover.jpg", width: 1000, height: 1340 },
  gallery: [
    { url: "/samples/g1-landscape.jpg", width: 1344, height: 756 },
    { url: "/samples/g2-closeup.jpg", width: 1000, height: 714 },
    { url: "/samples/g3-cards.jpg", width: 800, height: 800 },
    { url: "/samples/g4-detail.jpg", width: 800, height: 800 },
    { url: "/samples/g5-paper.jpg", width: 1200, height: 675 },
    { url: "/samples/g6-wide.jpg", width: 1000, height: 670 },
  ],
};

const ramSita: Wedding = {
  slug: "ram-sita",
  template: "sindoor",
  couple: {
    first: { en: "Ram", ne: "राम" },
    second: { en: "Sita", ne: "सीता" },
  },
  date: { ad: "22 April 2027", bs: "९ बैशाख २०८४" },
  city: "Lalitpur",
  venue: "Bagmati Garden",
  mapUrl: "https://maps.google.com/?q=Lalitpur,Nepal",
  events: [
    {
      id: "mehendi",
      name: "Mehendi",
      time: "Wed 21 April, 4:00 PM",
      venue: "Sita's family home, Pulchowk",
      dressCode: "Green or yellow, light and comfortable",
    },
    {
      id: "janti",
      name: "Janti / Swayambar",
      time: "Thu 22 April, 11:00 AM",
      venue: "Bagmati Garden, Lalitpur",
      dressCode: "Traditional: sari, daura suruwal or lehenga",
    },
    {
      id: "reception",
      name: "Reception",
      time: "Thu 22 April, 7:00 PM",
      venue: "Bagmati Garden, Lalitpur",
      dressCode: "Formal evening wear",
    },
  ],
  story: {
    en: "We met at a cousin's wedding in Pokhara, two strangers arguing over the last plate of sel roti. Five years and many plates later, we are inviting you to share our day.",
    ne: "हामी पोखरामा एक दिदीको विवाहमा भेटियौं, अन्तिम सेल रोटीको लागि झगडा गर्दै। पाँच वर्ष र धेरै थाल पछि, हामी तपाईंलाई हाम्रो खुसीको दिनमा निम्तो गर्दैछौं।",
  },
  info: {
    title: "Getting there",
    body: "Parking is free at the venue. Lunch is served after the Janti arrives. Please bring the family; little ones are welcome.",
  },
};

const sujanAnjali: Wedding = {
  slug: "sujan-anjali",
  template: "dabu",
  couple: {
    first: { en: "Sujan", ne: "सुजन" },
    second: { en: "Anjali", ne: "अञ्जली" },
  },
  date: { ad: "20 February 2027", bs: "८ फागुन २०८३" },
  city: "Bhaktapur",
  venue: "Siddhi Laxmi Hall",
  mapUrl: "https://maps.google.com/?q=Bhaktapur,Nepal",
  events: [
    {
      id: "swayambar",
      name: "Swayambar",
      time: "Fri 19 February, 4:00 PM",
      venue: "Anjali's family home, Patko Tole, Patan",
      dressCode: "Traditional: haku patasi, sari or daura suruwal",
    },
    {
      id: "janti",
      name: "Janti",
      time: "Sat 20 February, 11:00 AM",
      venue: "Starts at Dattatreya Square, ends at Siddhi Laxmi Hall, Bhaktapur",
      dressCode: "Traditional, with comfortable shoes for the walk",
    },
    {
      id: "bhoj",
      name: "Bhoj / Reception",
      time: "Sat 20 February, 6:00 PM",
      venue: "Siddhi Laxmi Hall, Bhaktapur",
      dressCode: "Formal evening wear",
    },
  ],
  story: {
    en: "We met on the steps of Nyatapola during Bisket Jatra, sharing one plate of bara because the stall had run out. Four years and many jatras later, we are inviting you to our wedding.",
    ne: "हामी बिस्केट जात्राको बेला न्यातपोलको भर्‍याङमा भेटियौं, पसलमा बारा सकिएकाले एउटै थालमा बाँडेर खायौं। चार वर्ष र धेरै जात्रा पछि, हामी तपाईंलाई हाम्रो विवाहमा निम्तो गर्दछौं।",
  },
  info: {
    title: "Getting there",
    body: "The lanes of old Bhaktapur are narrow, so please park at the Durbar Square lot and take the small shuttle to the hall. The Bhoj begins at 7:30 PM and is served in the traditional way, seated on mats.",
  },
  photos: samplePhotos,
};

const bikashSarita: Wedding = {
  slug: "bikash-sarita",
  template: "chameli",
  couple: {
    first: { en: "Bikash", ne: "बिकास" },
    second: { en: "Sarita", ne: "सरिता" },
  },
  date: { ad: "26 November 2027", bs: "११ मंसिर २०८४" },
  city: "Kathmandu",
  venue: "Garden of Dreams Pavilion",
  mapUrl: "https://maps.google.com/?q=Kathmandu,Nepal",
  events: [
    {
      id: "mehendi",
      name: "Mehendi",
      time: "Thu 25 November, 3:00 PM",
      venue: "Sarita's family home, Baneshwor",
      dressCode: "Green or yellow, light and comfortable",
    },
    {
      id: "wedding",
      name: "Wedding ceremony",
      time: "Fri 26 November, 11:00 AM",
      venue: "Garden of Dreams Pavilion, Kathmandu",
      dressCode: "Traditional: sari, lehenga or daura suruwal",
    },
    {
      id: "reception",
      name: "Reception",
      time: "Fri 26 November, 6:30 PM",
      venue: "Garden of Dreams Pavilion, Kathmandu",
      dressCode: "Formal evening wear",
    },
  ],
  story: {
    en: "We met in a rainy Thamel doorway, sharing one umbrella and one plate of momo. Six winters later, we would love you beside us as we begin the next chapter.",
    ne: "हामी थमेलको एउटा वर्षाको ढोकामा भेटियौं, एउटै छाता र एउटै थाल मःमः बाँडेर। छ जाडो पछि, हाम्रो नयाँ अध्यायको सुरुवातमा तपाईंलाई हामीसँगै पाउन चाहन्छौं।",
  },
  info: {
    title: "Getting there",
    body: "Parking is limited, so please come by taxi or share a ride. The pavilion is a short walk from the Thamel gate; ushers will point the way.",
  },
  photos: samplePhotos,
};

const rohanPrerana: Wedding = {
  slug: "rohan-prerana",
  template: "gulab",
  couple: {
    first: { en: "Rohan", ne: "रोहन" },
    second: { en: "Prerana", ne: "प्रेरणा" },
  },
  date: { ad: "4 December 2027", bs: "१९ मंसिर २०८४" },
  city: "Pokhara",
  venue: "Lakeside Grand Hall",
  mapUrl: "https://maps.google.com/?q=Pokhara,Nepal",
  events: [
    {
      id: "sangeet",
      name: "Sangeet",
      time: "Fri 3 December, 6:00 PM",
      venue: "Lakeside Grand Hall, Pokhara",
      dressCode: "Festive and colourful",
    },
    {
      id: "wedding",
      name: "Wedding ceremony",
      time: "Sat 4 December, 10:30 AM",
      venue: "Lakeside Grand Hall, Pokhara",
      dressCode: "Traditional: sari, lehenga or daura suruwal",
    },
    {
      id: "reception",
      name: "Reception",
      time: "Sat 4 December, 7:00 PM",
      venue: "Lakeside Grand Hall, Pokhara",
      dressCode: "Formal evening wear",
    },
  ],
  story: {
    en: "A borrowed boat, a lake that would not stay still and a very bad sense of direction brought us together. We hope you will celebrate with us on the shore where it all began.",
    ne: "सापटी लिएको डुङ्गा, स्थिर नबस्ने ताल र दिशाको कमजोर ज्ञानले हामीलाई भेटायो। सबै कुरा सुरु भएको किनारमा हामीसँग रमाइलो गर्न आउनुहोला।",
  },
  info: {
    title: "Getting there",
    body: "The hall is a ten minute walk from the Lakeside bus park. Rooms are held for family at the Fewa View hotel next door.",
  },
  photos: samplePhotos,
};

// Mangal (premium). The names, families and numbers are invented; the phone numbers are placeholders on purpose.
const aryanRiya: Wedding = {
  slug: "aryan-riya",
  template: "mangal",
  couple: {
    first: { en: "Aryan", ne: "आर्यन" },
    second: { en: "Riya", ne: "रिया" },
  },
  date: { ad: "18 February 2027", bs: "६ फागुन २०८३" },
  city: "Kathmandu",
  venue: "Yak & Yeti Hotel, Durbar Marg",
  mapUrl: "https://maps.google.com/?q=Yak+and+Yeti+Hotel,Kathmandu,Nepal",
  events: [
    {
      id: "vivaha",
      name: "Subha Vivaha",
      time: "Thu 18 February, 11:30 AM",
      venue: "Yak & Yeti Hotel, Durbar Marg",
      dressCode: "Traditional: sari, daura suruwal or lehenga",
    },
    {
      id: "reception",
      name: "Reception & Feast",
      time: "Thu 18 February, 6:00 PM",
      venue: "Yak & Yeti Hotel, Durbar Marg",
      dressCode: "Formal evening wear",
    },
  ],
  story: { en: "", ne: "" },
  info: { title: "", body: "" },
  photos: samplePhotos,
  groomParents: { en: "Mr. Suresh & Mrs. Mina Karki", ne: "श्री सुरेश र श्रीमती मीना कार्की" },
  brideParents: { en: "Mr. Gopal & Mrs. Laxmi Thapa", ne: "श्री गोपाल र श्रीमती लक्ष्मी थापा" },
  families: { en: "Karki & Thapa Families", ne: "कार्की र थापा परिवार" },
  contacts: [
    { name: "Suresh Karki", phone: "+977 98XXXXXXXX" },
    { name: "Gopal Thapa", phone: "+977 98XXXXXXXX" },
  ],
};

// Premium Lokta. Invented people, venue and numbers. The slug is unlikely on purpose: samples win over real weddings.
const sabinElina: Wedding = {
  slug: "sabin-elina-demo",
  template: "lokta",
  couple: {
    first: { en: "Sabin", ne: "सबिन" },
    second: { en: "Elina", ne: "एलिना" },
  },
  date: { ad: "22 February 2027", bs: "१० फागुन २०८३" },
  city: "Lalitpur",
  venue: "Sukunda Banquet",
  mapUrl: "https://maps.google.com/?q=Patan+Durbar+Square,Lalitpur,Nepal",
  events: [
    {
      id: "vivaha",
      name: "Subha Vivaha",
      time: "Mon 22 February, 2:00 PM",
      venue: "Sukunda Banquet, Lalitpur",
      dressCode: "Traditional: haku patasi, daura suruwal or sari",
    },
    {
      id: "bhoj",
      name: "Bhoj (Feast)",
      time: "Mon 22 February, 6:00 PM",
      venue: "Sukunda Banquet, Lalitpur",
      dressCode: "Come as you like",
    },
  ],
  story: { en: "We met over a plate of yomari and have been arguing about the filling ever since.", ne: "एक थाल योमरीमा भेट भयो, भित्र के हाल्ने भन्ने बहस अझै जारी छ।" },
  info: { title: "", body: "" },
  photos: samplePhotos,
  groomParents: { en: "Mr. Dipak & Mrs. Sarita Shrestha", ne: "श्री दीपक तथा श्रीमती सरिता श्रेष्ठ" },
  brideParents: { en: "Mr. Anil & Mrs. Rekha Tuladhar", ne: "श्री अनिल तथा श्रीमती रेखा तुलाधर" },
  families: { en: "Shrestha & Tuladhar Families", ne: "श्रेष्ठ तथा तुलाधर परिवार" },
  contacts: [
    { name: "Dipak Shrestha", phone: "+977 98XXXXXXXX" },
    { name: "Anil Tuladhar", phone: "+977 98XXXXXXXX" },
  ],
};

// Premium Mithila. Invented people, venue and numbers.
const nabinAsmita: Wedding = {
  slug: "nabin-asmita-demo",
  template: "mithila",
  couple: {
    first: { en: "Nabin", ne: "नबिन" },
    second: { en: "Asmita", ne: "अस्मिता" },
  },
  date: { ad: "25 February 2027", bs: "१३ फागुन २०८३" },
  city: "Janakpur",
  venue: "Mithila Vatika",
  mapUrl: "https://maps.google.com/?q=Janaki+Mandir,Janakpur,Nepal",
  events: [
    {
      id: "matkor",
      name: "Matkor",
      time: "Wed 24 February, 4:00 PM",
      venue: "Asmita's home, Janakpur",
      dressCode: "Yellow",
    },
    {
      id: "vivaha",
      name: "Vivah",
      time: "Thu 25 February, 7:00 PM",
      venue: "Mithila Vatika, Janakpur",
      dressCode: "Traditional: sari, kurta or daura suruwal",
    },
  ],
  story: { en: "We met over a wall one of us was painting and the other was meant to be whitewashing.", ne: "एउटाले रङ्ग्याउँदै र अर्कोले चुना लगाउनुपर्ने भित्तामा हाम्रो भेट भयो।" },
  info: { title: "", body: "" },
  photos: samplePhotos,
  groomParents: { en: "Mr. Ramesh & Mrs. Sunita Jha", ne: "श्री रमेश तथा श्रीमती सुनिता झा" },
  brideParents: { en: "Mr. Prakash & Mrs. Meena Karna", ne: "श्री प्रकाश तथा श्रीमती मीना कर्ण" },
  families: { en: "Jha & Karna Families", ne: "झा तथा कर्ण परिवार" },
  contacts: [
    { name: "Ramesh Jha", phone: "+977 98XXXXXXXX" },
    { name: "Prakash Karna", phone: "+977 98XXXXXXXX" },
  ],
};

// Premium Paubha. Invented people, venue and numbers.
const rojanPema: Wedding = {
  slug: "rojan-pema-demo",
  template: "paubha",
  couple: {
    first: { en: "Rojan", ne: "रोजन" },
    second: { en: "Pema", ne: "पेमा" },
  },
  date: { ad: "29 November 2027", bs: "१४ मंसिर २०८४" },
  city: "Patan",
  venue: "Sunakothi Garden",
  mapUrl: "https://maps.google.com/?q=Patan+Durbar+Square,Lalitpur,Nepal",
  events: [
    {
      id: "gwaye",
      name: "Gwaye (betel nut offering)",
      time: "Sat 27 November, 10:00 AM",
      venue: "Pema's home, Patan",
      dressCode: "Red",
    },
    {
      id: "vivaha",
      name: "Wedding ceremony",
      time: "Mon 29 November, 11:00 AM",
      venue: "Sunakothi Garden, Patan",
      dressCode: "Traditional: haku patasi, sari or daura suruwal",
    },
    {
      id: "bhoj",
      name: "Bhoj (reception feast)",
      time: "Tue 30 November, 5:00 PM",
      venue: "Sunakothi Garden, Patan",
      dressCode: "",
    },
  ],
  story: { en: "We met in a lamp-maker's lane in Patan, both pretending to know which lamp we wanted.", ne: "पाटनको पानस बनाउने गल्लीमा हाम्रो भेट भयो, कुन पानस लिने थाहा भएझैँ गर्दै।" },
  info: { title: "", body: "" },
  photos: samplePhotos,
  groomParents: { en: "Mr. Suresh & Mrs. Kamala Shakya", ne: "श्री सुरेश तथा श्रीमती कमला शाक्य" },
  brideParents: { en: "Mr. Dinesh & Mrs. Rita Bajracharya", ne: "श्री दिनेश तथा श्रीमती रिता बज्राचार्य" },
  families: { en: "Shakya & Bajracharya Families", ne: "शाक्य तथा बज्राचार्य परिवार" },
  contacts: [
    { name: "Suresh Shakya", phone: "+977 98XXXXXXXX" },
    { name: "Dinesh Bajracharya", phone: "+977 98XXXXXXXX" },
  ],
};

// The landing page shows the free sample; getWeddingBySlug looks through both.
export const sampleWedding = ramSita;
export const sampleWeddings: Wedding[] = [ramSita, sujanAnjali, bikashSarita, rohanPrerana, aryanRiya, sabinElina, nabinAsmita, rojanPema];

// The built-in sample for one template, so the landing never depends on list order.
export function sampleFor(template: Wedding["template"]): Wedding {
  return sampleWeddings.find((w) => w.template === template) ?? sampleWedding;
}
