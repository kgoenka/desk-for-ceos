export const DRIVE_CMS_DOC_ID = '1X7c5Vo476pKXZeaXYBjhHWSPB-ZRA8zclClnXpSnvXE';
export const DRIVE_CMS_FOLDER_ID = '1_xcLlnBLdnULC0D3IGkvo9aUzt-dS6Ai';
export const DRIVE_WORKBENCH_FOLDER_ID = '1nJYPKsq96DojvnVzeFZVkXNSZkE4DMNo';

export const DRIVE_CMS_DOC_URL = `https://docs.google.com/document/d/${DRIVE_CMS_DOC_ID}/edit`;
export const DRIVE_CMS_FOLDER_URL = `https://drive.google.com/drive/folders/${DRIVE_CMS_FOLDER_ID}`;

export interface BrandConfig {
  brandName: string;
  workshopName: string;
  tagline: string;
  announcementBar: string;
  studioAddress: string;
  workshopAddress: string;
  conciergeEmail: string;
  conciergePhone: string;
  whatsAppNumber: string;
  workingHours: string;
  currency: 'INR';
  gstRate: number;
  hsnDesksAndAccessories: string;
  hsnChairs: string;
  taxSpec: string;
  legalFooter: {
    entity: string;
    gstin: string;
    udyam: string;
  };
  deliveryMetros: string[];
  privacyNotice: string;
}

export const DEFAULT_BRAND_CONFIG: BrandConfig = {
  brandName: 'Desk for CEOs',
  workshopName: 'The Jaipur Karkhana',
  tagline: 'Command surfaces, desktop instruments, and executive seating — engineered in India.',
  announcementBar:
    'Jaipur Karkhana Commissions · Pan-India White-Glove Cabin Assembly · Full 18% GST Input Tax Credit Invoice',
  studioAddress: 'Shanti Path, Tilak Nagar, Jaipur 302004, Rajasthan, India',
  workshopAddress: 'Plot E-114, Sitapura Industrial Precinct, Jaipur 302022, Rajasthan, India',
  conciergeEmail: 'concierge@deskforceos.in',
  conciergePhone: '+91 95277 30502',
  whatsAppNumber: '919527730502',
  workingHours: 'Mon–Sat, 09:30 – 18:30 IST',
  currency: 'INR',
  gstRate: 0.18,
  hsnDesksAndAccessories: '940330',
  hsnChairs: '940130',
  taxSpec:
    '18% GST (HSN 940330 Desks & Accessories / HSN 940130 Swivel Chairs — Full B2B GST Input Tax Credit invoice issued)',
  legalFooter: {
    entity: 'Desk for CEOs Atelier',
    gstin: '08AAHCD4821K1Z5',
    udyam: 'UDYAM-RJ-17-0094821',
  },
  deliveryMetros: [
    'Mumbai',
    'Delhi NCR',
    'Bengaluru',
    'Hyderabad',
    'Pune',
    'Ahmedabad',
    'Chennai',
    'Jaipur',
  ],
  privacyNotice:
    'First-party privacy: zero third-party advertising cookies or cross-site trackers. 30-day browser persistence keeps your 3D workspace builds and custom desk briefs intact.',
};

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatInr(amount: number, includeGst = false, gstRate = 0.18): string {
  const finalAmount = includeGst ? Math.round(amount * (1 + gstRate)) : Math.round(amount);
  return inrFormatter.format(finalAmount);
}
