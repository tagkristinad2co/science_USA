export interface SheetPreview {
  id: string;
  image: string;
  title: string;
  alt: string;
  category: 'Biology' | 'Chemistry' | 'Physics' | 'Earth Science';
}

export const GALLERY_SHEETS: SheetPreview[] = [
  {
    id: 'page-1',
    image: '/assets/page-1.webp',
    title: 'Fossils & geological time',
    alt: 'Fossils and Geological Time Scale',
    category: 'Earth Science',
  },
  {
    id: 'page-3',
    image: '/assets/page-3.webp',
    title: 'Carbon cycle',
    alt: 'Carbon Cycle',
    category: 'Earth Science',
  },
  {
    id: 'page-5',
    image: '/assets/page-5.webp',
    title: 'Rock cycle',
    alt: 'Rock Cycle',
    category: 'Earth Science',
  },
  {
    id: 'page-8',
    image: '/assets/page-8.webp',
    title: 'Acids, bases & pH',
    alt: 'Acids Bases and pH',
    category: 'Chemistry',
  },
  {
    id: 'page-16',
    image: '/assets/page-16.webp',
    title: 'Cellular respiration',
    alt: 'Cellular Respiration',
    category: 'Biology',
  },
  {
    id: 'page-22',
    image: '/assets/page-22.webp',
    title: 'Human heart',
    alt: 'Human Heart',
    category: 'Biology',
  },
  {
    id: 'page-30',
    image: '/assets/page-30.webp',
    title: 'Sound waves',
    alt: 'Sound Waves',
    category: 'Physics',
  },
  {
    id: 'page-35',
    image: '/assets/page-35.webp',
    title: 'Electric current',
    alt: 'Electric Current',
    category: 'Physics',
  },
  {
    id: 'page-42',
    image: '/assets/page-42.webp',
    title: 'Periodic table',
    alt: 'Periodic Table',
    category: 'Chemistry',
  },
  {
    id: 'page-47',
    image: '/assets/page-47.webp',
    title: 'Covalent bonding',
    alt: 'Covalent Bonding',
    category: 'Chemistry',
  },
];

export interface FAQItem {
  question: string;
  answer: string;
}

export const getFaqItems = (
  _isFounding: boolean,
  _endDateText: string,
  _upgrade: string,
  _bundlePrice: string,
  _allowsCards: boolean = false
): FAQItem[] => {
  return [
    {
      question: 'Is this a physical book?',
      answer: 'No. This is a digital PDF collection that you can download after payment confirmation, view on any screen, or print at home.',
    },
    {
      question: 'How do I receive the sheets?',
      answer:
        "Once payment is confirmed, your thank-you page shows the link(s) for your pack. A confirmation email with the link(s) is also sent. The Ultimate bundle has two downloads: the 200-sheet collection and the revision ZIP.",
    },
    {
      question: 'Which payment methods can I use?',
      answer: "Pay securely by credit or debit card through Stripe. Your PDF download is available after payment confirmation.",
    },
    {
      question: 'What age or grade level is this for?',
      answer:
        'The illustrated sheets are suited for upper elementary and middle school students (approx. grades 4–8). The Ultimate bundle’s structured revision workbooks target Grades 6–8. You can check the preview pages to see the exact level and depth of each topic.',
    },
    {
      question: 'Does this follow the U.S. school curriculum?',
      answer: "The illustrated sheets and revision workbooks are designed as supplemental study resources. The revision workbooks target Grades 6–8. They cover core science topics but are not an official school curriculum or a certified standards-aligned product.",
    },
    {
      question: 'What comes with the Ultimate Science Bundle?',
      answer: 'It combines the existing 200 illustrated sheets with seven complete revision workbooks (560 student revision pages across 70 topic units), 70 separate parent answer-key pages, a 6-page master index and a 14-page study planner. The revision ZIP contains 664 PDF pages including covers and contents. The two smaller sheet packs do not include revision workbooks.',
    },
    {
      question: 'Can I try the workbooks before purchase?',
      answer: 'Yes. Download the free revision sampler ZIP above to see actual student pages and a separate parent answer key.',
    },
    {
      question: 'Can I share it with my classroom?',
      answer: "This pack is licensed for individual family and household use. Classroom sharing and commercial resale are not included.",
    }
  ];
};
