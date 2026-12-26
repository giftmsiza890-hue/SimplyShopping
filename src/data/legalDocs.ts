import { LegalTab } from '../types';

export interface LegalDocument {
  id: LegalTab;
  title: string;
  updated: string;
  summary: string;
  sections: { heading: string; body: string[] }[];
}

export const LEGAL_DOCUMENTS: LegalDocument[] = [
  {
    id: 'disclosure',
    title: 'Affiliate Disclosure',
    updated: 'December 2026',
    summary:
      'SimplyShopping participates in affiliate marketing programs. This notice explains how we earn a small commission at no additional cost to shoppers.',
    sections: [
      {
        heading: 'How SimplyShopping Earns Commissions',
        body: [
          'Some outbound links on SimplyShopping are affiliate links. When you click through to a retailer and complete a qualifying purchase, SimplyShopping may earn a small referral commission from the merchant or affiliate network. The price you pay is identical whether you use an affiliate link or navigate to the retailer directly.',
          'All monetized outbound retailer links carry the rel="sponsored nofollow noopener noreferrer" attribute in compliance with search engine transparency guidelines and FTC Endorsement Guides (16 CFR Part 255).',
        ],
      },
      {
        heading: 'Amazon Associates Statement',
        body: [
          'When an Amazon Associates tag is configured in the site dashboard, SimplyShopping participates in the Amazon Services LLC Associates Program, an affiliate advertising program designed to provide a means for sites to earn advertising fees by advertising and linking to Amazon.com.',
        ],
      },
      {
        heading: 'Editorial Independence & Price Accuracy',
        body: [
          'Prices, availability, promo codes, and stock levels change continuously on third-party retail websites. Unless a specific figure is explicitly dated as checked by the editor, listings link directly to official retailer sale or clearance pages. Always confirm final price, shipping fees, taxes, and return terms on the retailer’s checkout page before purchasing.',
        ],
      },
    ],
  },
  {
    id: 'privacy',
    title: 'Privacy Policy',
    updated: 'December 2026',
    summary:
      'We follow data minimization principles aligned with GDPR, UK GDPR, POPIA, and CCPA/CPRA. We do not sell personal information.',
    sections: [
      {
        heading: 'Information We Collect',
        body: [
          'Browsing without an account: SimplyShopping stores your cookie preference and locally saved deal bookmarks directly inside your browser (localStorage). We do not collect your name, address, payment details, or browsing history on external retailers.',
          'Optional Google Sign-In: If you choose to sign in with Google to sync saved deals or manage the owner dashboard, we receive your Firebase user ID, display name, and email verification status strictly for authentication and account security.',
          'Optional Click Analytics: If you accept analytics cookies and are signed in, SimplyShopping records non-identifying outbound click metadata (deal ID, store ID, category, and timestamp) so the site owner can see which stores shoppers find useful. We never store your IP address, email, or payment card inside click logs.',
        ],
      },
      {
        heading: 'Third-Party Retailers & Affiliate Cookies',
        body: [
          'When you click an external link to a retailer such as Amazon, Best Buy, Walmart, or eBay, you leave SimplyShopping and enter that merchant’s website. That retailer and its affiliate network may set cookies or apply their own privacy policy to attribute a qualifying purchase.',
        ],
      },
      {
        heading: 'Your Rights (Access, Correction & Deletion)',
        body: [
          'Under GDPR, UK GDPR, CCPA/CPRA, and similar privacy laws, you may request access to, correction of, or deletion of any personal data associated with your account. You may revoke cookie consent or clear locally saved deals at any time using the Cookie Settings button in the footer.',
        ],
      },
    ],
  },
  {
    id: 'terms',
    title: 'Terms of Service',
    updated: 'December 2026',
    summary:
      'By using SimplyShopping, you agree to these terms covering third-party links, accuracy disclaimers, and acceptable use.',
    sections: [
      {
        heading: 'No Direct Sales or Fulfillment',
        body: [
          'SimplyShopping is an informational deals directory, not a retailer or payment processor. All purchases, warranties, shipments, returns, and customer support disputes occur strictly between you and the third-party merchant you choose to visit.',
        ],
      },
      {
        heading: 'No Warranty of Availability or Price',
        body: [
          'Listings are provided “as is” and “as available.” We make reasonable efforts to point solely to official retailer deal and clearance destinations, but we cannot guarantee continuous uptime, error-free descriptions, or unchanged prices after you leave our site.',
        ],
      },
      {
        heading: 'Acceptable Use',
        body: [
          'You agree not to scrape, flood, bypass access controls, inject malicious code, or misrepresent affiliation with SimplyShopping or any listed retailer. Unauthorized attempts to access administrative dashboards or alter database records are prohibited.',
        ],
      },
    ],
  },
  {
    id: 'dmca',
    title: 'Copyright & DMCA Notice',
    updated: 'December 2026',
    summary:
      'Respecting intellectual property, brand trademarks, and prompt takedown procedures.',
    sections: [
      {
        heading: 'Trademarks & Brand References',
        body: [
          'Store names such as Amazon, Best Buy, Walmart, Target, Newegg, B&H Photo, eBay, Apple, Nike, Adidas, Sephora, The Home Depot, REI, Wayfair, and Micro Center are trademarks of their respective owners. References are strictly nominative to identify the linked official retail destination. SimplyShopping is independent and not endorsed by or directly operated by those retailers.',
        ],
      },
      {
        heading: 'Takedown Procedure',
        body: [
          'If you believe any text, listing, or asset on SimplyShopping infringes your copyright or trademark rights, please submit a written notice identifying the specific material, proof of ownership, and your contact details via the Contact tab so we can review and remove infringing content promptly.',
        ],
      },
    ],
  },
  {
    id: 'accessibility',
    title: 'Accessibility Statement',
    updated: 'December 2026',
    summary:
      'Committed to WCAG 2.1 AA usability across keyboard navigation, screen readers, and reduced motion preferences.',
    sections: [
      {
        heading: 'Accessibility Measures',
        body: [
          'SimplyShopping uses semantic HTML landmarks, visible keyboard focus indicators, a skip-to-main-content link, descriptive button and image labels, tabular numerals for prices, and high-contrast text meeting WCAG AA ratios.',
          'All animations respect the operating system prefers-reduced-motion preference, and state or status indicators always include readable text alongside color.',
        ],
      },
    ],
  },
  {
    id: 'contact',
    title: 'Contact & Corrections',
    updated: 'December 2026',
    summary:
      'Report broken links, expired deals, privacy requests, or intellectual property notices.',
    sections: [
      {
        heading: 'How to Reach the Publisher',
        body: [
          'For broken deal links, affiliate disclosure inquiries, GDPR/CCPA data deletion requests, or DMCA notices, contact the site administrator directly through the publisher email listed in your site configuration after launching.',
          'To report an outdated listing immediately, sign in as an administrator and deactivate or update the deal in the Dashboard → Manage Deals panel.',
        ],
      },
    ],
  },
];
