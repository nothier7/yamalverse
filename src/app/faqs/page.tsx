import React from 'react';
import type { Metadata } from 'next';
import FaqPageClient from './FaqPageClient';

const faqs = [
  {
    question: 'Where does the data come from?',
    answer:
      'We use Sofascore and public match reports to track Lamine Yamal’s performances. A dash on a match page means the stat wasn’t recorded, not that it was zero.',
  },
  {
    question: 'How often is the site updated?',
    answer: 'We add match stats after the final whistle, once the figures are available and checked. Some details, such as ratings, may appear later.',
  },
  {
    question: 'Do you track data for friendly matches?',
    answer:
      'We count senior international friendlies for Spain. For Barcelona, we count competitive matches only.',
  },
  {
    question: 'What if I notice an error?',
    answer: 'Choose “Report a correction” on a match page and include a source link. You can also contact @yamalverse on X.',
  },
  {
    question: 'Is this site officially affiliated with Lamine Yamal?',
    answer:
      'No. This is a fan-made project and not affiliated with FC Barcelona, the Spanish Football Federation, or Lamine Yamal.',
  },
];

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((faq) => ({
    '@type': 'Question',
    name: faq.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: faq.answer,
    },
  })),
};

export const metadata: Metadata = {
  title: 'FAQs About Lamine Yamal Stats',
  description:
    'Answers to common questions about Yamalverse, data sources, update frequency, and match coverage.',
  alternates: { canonical: '/faqs' },
  openGraph: {
    title: 'FAQs About Lamine Yamal Stats',
    description:
      'Answers to common questions about Yamalverse, data sources, update frequency, and match coverage.',
    url: '/faqs',
    images: ['/og-image.jpeg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FAQs About Lamine Yamal Stats',
    description:
      'Answers to common questions about Yamalverse, data sources, update frequency, and match coverage.',
    images: ['/og-image.jpeg'],
  },
};

export default function FaqPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <FaqPageClient faqs={faqs} />
    </>
  );
}
