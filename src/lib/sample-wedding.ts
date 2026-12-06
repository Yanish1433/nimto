import type { Wedding } from "./wedding";

export const sampleWedding: Wedding = {
  slug: "ram-sita",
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
