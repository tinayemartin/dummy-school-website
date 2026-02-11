export const SCHOOL = {
  schoolName: "Dummy Primary School",
  shortName: "Dummy Primary",
  tagline: "This is the tagline",
  brandColors: {
    green: "#000000",
    yellow: "#84bd00",
    background: "#ffffff",
    text: "#0f172a",
  },
  logoPath: "/logo.png",
  faviconPath: "/branding/favicon.ico",
  contact: {
    phone: "+263 ___ ___ ___",
    email: "info@dummyschool.ac.zw",
    address: "Dummy School Address, Zimbabwe",
  },
  social: {
    facebook: "https://facebook.com/",
    instagram: "https://instagram.com/",
    x: "https://x.com/",
    youtube: "https://youtube.com/",
  },
  staff: [
    {
      name: "Mr. John Doe",
      title: "Principal",
      photoPath: "/staff/principal.jpg",
      qualificationsPlaceholder: "Qualifications placeholder",
    },
    {
      name: "Mrs. Jane Doe",
      title: "Deputy Head",
      photoPath: "/staff/deputy-1.jpg",
      qualificationsPlaceholder: "Qualifications placeholder",
    },
    {
      name: "Mr. James Doe",
      title: "Teacher-In-Charge",
      photoPath: "/staff/deputy-2.jpg",
      qualificationsPlaceholder: "Qualifications placeholder",
    },
    {
      name: "Mrs. Janet Doe",
      title: "Senior Teacher",
      photoPath: "/staff/teacher-in-charge.jpg",
      qualificationsPlaceholder: "Qualifications placeholder",
    },
  ],
} as const;
