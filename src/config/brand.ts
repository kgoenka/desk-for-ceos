export const DRIVE_CMS_DOC_ID = '1X7c5Vo476pKXZeaXYBjhHWSPB-ZRA8zclClnXpSnvXE';
export const DRIVE_CMS_FOLDER_ID = '1_xcLlnBLdnULC0D3IGkvo9aUzt-dS6Ai';
export const DRIVE_CMS_DOC_URL = `https://docs.google.com/document/d/${DRIVE_CMS_DOC_ID}/edit`;
export const DRIVE_CMS_FOLDER_URL = `https://drive.google.com/drive/folders/${DRIVE_CMS_FOLDER_ID}`;

export interface BrandConfig {
  brandName: string;
  tagline: string;
  domain: string;
  conciergeEmail: string;
  conciergePhone: string;
  whatsAppNumber: string;
  studioAddress: string;
  workshopAddress: string;
  workingHours: string;
  taxSpec: string;
  gstin: string;
  legalEntity: string;
}

export const DEFAULT_BRAND_CONFIG: BrandConfig = {
  brandName: 'VANTAGE',
  tagline: 'Sit-to-Stand Metal Desks & Magnetic Workspace Ecosystem',
  domain: 'https://deskforceos.cloud.run',
  conciergeEmail: 'support@vantageworks.in',
  conciergePhone: '+91 95277 30502',
  whatsAppNumber: '919527730502',
  studioAddress: 'Experience Studio · Lower Parel, Mumbai & Tilak Nagar, Jaipur',
  workshopAddress: 'VANTAGE Hardware Engineering Hub · Sitapura Industrial Park, Jaipur',
  workingHours: 'Mon – Sat · 10:00 AM – 7:30 PM IST',
  taxSpec: '18% GST Input Tax Credit Eligible · HSN 940330 / 940130',
  gstin: '08AAHCD4821K1Z5',
  legalEntity: 'VANTAGE Workspace Engineering Pvt. Ltd.',
};
