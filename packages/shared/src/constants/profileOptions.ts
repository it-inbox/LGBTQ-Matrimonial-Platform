import { Gender, Orientation, OutnessStatus, PhotoVisibility } from "../enums.js";

export const GENDER_OPTIONS: { label: string; value: Gender }[] = [
  { label: "Man", value: "MAN" },
  { label: "Woman", value: "WOMAN" },
  { label: "Non-Binary", value: "NON_BINARY" },
  { label: "Genderqueer", value: "GENDERQUEER" },
  { label: "Agender", value: "AGENDER" },
  { label: "Other", value: "OTHER" },
];

export const TRANSGENDER_IDENTITY_OPTIONS: string[] = [
  "Yes",
  "No",
  "Prefer not to say",
];

export const ORIENTATION_OPTIONS: { label: string; value: Orientation }[] = [
  { label: "Gay", value: "GAY" },
  { label: "Lesbian", value: "LESBIAN" },
  { label: "Bisexual", value: "BISEXUAL" },
  { label: "Pansexual", value: "PANSEXUAL" },
  { label: "Queer", value: "QUEER" },
  { label: "Asexual", value: "ASEXUAL" },
  { label: "Demisexual", value: "DEMISEXUAL" },
  { label: "Other", value: "OTHER" },
];

export function isOrientationAllowedForGender(gender?: string, orientation?: string): boolean {
  if (!gender || !orientation) return true;
  if ((gender === "MAN" || gender === "TRANS_MAN") && orientation === "LESBIAN") return false;
  if ((gender === "WOMAN" || gender === "TRANS_WOMAN") && orientation === "GAY") return false;
  return true;
}

export function isPreferredGenderAllowed(
  _userGender?: string,
  userOrientation?: string,
  targetGender?: string
): boolean {
  if (!userOrientation || !targetGender) return true;
  if (userOrientation === "GAY" && (targetGender === "WOMAN" || targetGender === "TRANS_WOMAN")) {
    return false;
  }
  if (userOrientation === "LESBIAN" && (targetGender === "MAN" || targetGender === "TRANS_MAN")) {
    return false;
  }
  return true;
}

export const ETHNICITY_OPTIONS: string[] = [
  "Asian",
  "South Asian",
  "Southeast Asian",
  "Black / African Descent",
  "Hispanic / Latino",
  "Middle Eastern / North African",
  "Native American / Indigenous",
  "Pacific Islander",
  "White / Caucasian",
  "Multiracial / Mixed",
  "Other",
  "Prefer not to say",
];

export const SALARY_RANGE_OPTIONS: string[] = [
  "Prefer not to say",
  "Under $30,000",
  "$30,000 – $50,000",
  "$50,000 – $75,000",
  "$75,000 – $100,000",
  "$100,000 – $150,000",
  "$150,000 – $250,000",
  "$250,000+",
];

export const OUTNESS_OPTIONS: { id: OutnessStatus; label: string }[] = [
  { id: "OUT_TO_ALL", label: "Open to everyone" },
  { id: "OUT_TO_SELECT_FEW", label: "Open to close friends & family" },
  { id: "DISCREET_NOT_OUT", label: "Not open yet" },
];

export const MARITAL_STATUS_OPTIONS: { id: string; desc: string }[] = [
  { id: "Never Married", desc: "Single, never legally or ritually married." },
  { id: "Divorced", desc: "Previously married, legally separated/divorced." },
  { id: "Widowed", desc: "Spouse has passed away." },
  { id: "Awaiting Divorce", desc: "Divorce proceedings currently underway." },
  { id: "Annulled", desc: "Previous marriage was officially annulled." },
];

export const QUALIFICATION_OPTIONS: string[] = [
  "Doctoral Degree",
  "Master's Degree",
  "Bachelor's Degree",
  "Associate Degree",
  "High School",
  "Trade Certificate",
  "Other",
];

export function getQualificationRank(qualification?: string | null): number {
  if (!qualification) return QUALIFICATION_OPTIONS.length;
  const idx = QUALIFICATION_OPTIONS.indexOf(qualification);
  return idx === -1 ? QUALIFICATION_OPTIONS.length : idx;
}

export function sortEducationsByQualification<
  T extends { qualification?: string | null; degree?: string | null }
>(educations: T[]): T[] {
  return [...educations].sort((a, b) => {
    const rankA = getQualificationRank(a.qualification || a.degree);
    const rankB = getQualificationRank(b.qualification || b.degree);
    return rankA - rankB;
  });
}

export const DEGREE_OPTIONS_BY_QUALIFICATION: Record<string, string[]> = {
  "Doctoral Degree": [
    "Ph.D. (Doctor of Philosophy)",
    "M.D. (Doctor of Medicine)",
    "D.O. (Doctor of Osteopathic Medicine)",
    "J.D. (Juris Doctor)",
    "Ed.D. (Doctor of Education)",
    "Psy.D. (Doctor of Psychology)",
    "D.D.S. (Doctor of Dental Surgery)",
    "Pharm.D. (Doctor of Pharmacy)",
    "D.N.P. (Doctor of Nursing Practice)",
    "D.B.A. (Doctor of Business Administration)",
    "Other",
  ],
  "Master's Degree": [
    "M.S. (Master of Science)",
    "M.A. (Master of Arts)",
    "M.B.A. (Master of Business Administration)",
    "M.Eng. (Master of Engineering)",
    "M.Ed. (Master of Education)",
    "M.P.H. (Master of Public Health)",
    "M.S.W. (Master of Social Work)",
    "M.F.A. (Master of Fine Arts)",
    "M.P.A. (Master of Public Administration)",
    "LL.M. (Master of Laws)",
    "M.Arch. (Master of Architecture)",
    "M.S.N. (Master of Science in Nursing)",
    "Other",
  ],
  "Bachelor's Degree": [
    "B.S. (Bachelor of Science)",
    "B.A. (Bachelor of Arts)",
    "B.B.A. (Bachelor of Business Administration)",
    "B.F.A. (Bachelor of Fine Arts)",
    "B.S.N. (Bachelor of Science in Nursing)",
    "B.Eng. (Bachelor of Engineering)",
    "B.Arch. (Bachelor of Architecture)",
    "B.S.W. (Bachelor of Social Work)",
    "Other",
  ],
  "Associate Degree": [
    "A.A. (Associate of Arts)",
    "A.S. (Associate of Science)",
    "A.A.S. (Associate of Applied Science)",
    "Some College (No Degree)",
    "Other",
  ],
  "High School": [
    "High School Diploma",
    "GED (General Educational Development)",
    "Other",
  ],
  "Trade Certificate": [
    "Trade Certificate",
    "Apprenticeship License",
    "Professional Certification (CPA, CFA, PMP, RN)",
    "Other",
  ],
  "Other": [
    "Self-Taught",
    "Other",
  ],
};

export function getDegreesForQualification(qualification?: string): string[] {
  if (!qualification) return DEGREE_OPTIONS_BY_QUALIFICATION["Bachelor's Degree"];
  return (
    DEGREE_OPTIONS_BY_QUALIFICATION[qualification] ||
    DEGREE_OPTIONS_BY_QUALIFICATION["Bachelor's Degree"] ||
    []
  );
}

export const DEGREE_OPTIONS: string[] = Array.from(
  new Set(Object.values(DEGREE_OPTIONS_BY_QUALIFICATION).flat())
);

export const SECTOR_OPTIONS: string[] = [
  "Technology",
  "Finance",
  "Healthcare",
  "Education",
  "Government",
  "Business",
  "Media",
  "Legal",
  "Other",
];

export const RELIGION_OPTIONS: string[] = [
  "Christianity",
  "Islam",
  "Hinduism",
  "Buddhism",
  "Folk Religion / Shinto / Taoism",
  "Sikhism",
  "Judaism",
  "Jainism",
  "Baháʼí",
  "Zoroastrianism / Parsi",
  "Unitarian Universalist",
  "Pagan / Wiccan",
  "Spiritual but not religious",
  "Atheist / Agnostic",
  "Humanist / Secular",
  "Interfaith",
  "Prefer not to say",
  "Other",
];

export const LANGUAGE_OPTIONS: string[] = [
  "Amharic",
  "Arabic",
  "Bengali",
  "Bhojpuri",
  "Burmese",
  "Dutch",
  "English",
  "Farsi (Persian)",
  "French",
  "German",
  "Gujarati",
  "Hausa",
  "Hindi",
  "Indonesian",
  "Italian",
  "Japanese",
  "Javanese",
  "Kannada",
  "Korean",
  "Maithili",
  "Malay",
  "Malayalam",
  "Mandarin Chinese",
  "Marathi",
  "Nigerian Pidgin",
  "Odia (Oriya)",
  "Pashto",
  "Polish",
  "Portuguese",
  "Punjabi",
  "Romanian",
  "Russian",
  "Sindhi",
  "Sinhala",
  "Somali",
  "Spanish",
  "Sundanese",
  "Swahili",
  "Tagalog (Filipino)",
  "Tamil",
  "Telugu",
  "Thai",
  "Turkish",
  "Ukrainian",
  "Urdu",
  "Uzbek",
  "Vietnamese",
  "Wu Chinese (Shanghainese)",
  "Yoruba",
  "Yue Chinese (Cantonese)",
  "Other",
];

export const HOBBY_OPTIONS: string[] = [
  "Music",
  "Movies",
  "Reading",
  "Gaming",
  "Cooking",
  "Travel",
  "Photography",
  "Fitness",
  "Walking",
  "Dance",
  "Singing",
  "Shopping",
  "Swimming",
  "Running",
  "Cycling",
  "Drawing",
  "Painting",
  "Writing",
  "Baking",
  "Gardening",
  "Hiking",
  "Yoga",
  "Meditation",
  "Sports",
  "Fashion",
  "Coding",
  "Learning",
  "Crafts",
  "Sewing",
  "Knitting",
  "Crochet",
  "DIY",
  "Design",
  "Blogging",
  "Podcasting",
  "Vlogging",
  "Collecting",
  "Chess",
  "Puzzles",
  "Board Games",
  "Volunteering",
  "Camping",
  "Fishing",
  "Birdwatching",
  "Stargazing",
  "Calligraphy",
  "Origami",
  "Pottery",
];

export const DIET_OPTIONS: string[] = [
  "Vegetarian",
  "Vegan",
  "Eggetarian",
  "Pescatarian",
  "Non-Vegetarian",
  "Halal",
  "Kosher",
  "Jain",
  "Gluten-Free",
  "Keto / Low-Carb",
  "Flexitarian",
  "Other",
];

export const DRINKING_OPTIONS: { id: string; label: string }[] = [
  { id: "Non-drinker", label: "Non-drinker" },
  { id: "Socially", label: "Social drinker" },
  { id: "Regularly", label: "Regularly" },
];

export const SMOKING_OPTIONS: { id: string; label: string }[] = [
  { id: "Non-smoker", label: "Non-smoker" },
  { id: "Occasionally", label: "Occasionally" },
  { id: "Regularly", label: "Regularly" },
  { id: "Trying to quit", label: "Trying to quit" },
];

export const PET_OPTIONS: string[] = [
  "Have pets",
  "Want pets",
  "Open to pets",
  "Don't want pets",
];

export const CHILDREN_OPTIONS: string[] = [
  "Want children",
  "Don't want children",
  "Open to children",
  "Have children",
  "Not sure yet",
];

export const PHOTO_VISIBILITY_OPTIONS: {
  id: PhotoVisibility;
  title: string;
  badge: string;
  desc: string;
  example: string;
}[] = [
    {
      id: "MUTUAL_MATCHES_ONLY",
      title: "Mutual Matches Only",
      badge: "Recommended",
      desc: "Photos stay blurred until you both match.",
      example: "Only people you connect with can see your pictures.",
    },
    {
      id: "REQUEST_REQUIRED",
      title: "Require My Approval",
      badge: "Maximum Privacy",
      desc: "Photos stay blurred until you personally accept their photo request.",
      example: "Members must ask for access, and you decide who can view.",
    },
    {
      id: "ALL_MEMBERS",
      title: "Visible to All Members",
      badge: "Open",
      desc: "Photos are visible to all members.",
      example: "Anyone signed in can see your photos without asking.",
    },
  ];

