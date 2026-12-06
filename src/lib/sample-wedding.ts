import type { Wedding } from "./wedding";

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
};

// The landing page shows the free sample; getWeddingBySlug looks through both.
export const sampleWedding = ramSita;
export const sampleWeddings: Wedding[] = [ramSita, sujanAnjali];
