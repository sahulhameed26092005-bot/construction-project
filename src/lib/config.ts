/** The one place for names. COMPANY_NAME in the environment overrides the company below. */
export const APP = {
  name: 'INFRONEX',
  fullName: 'INFRONEX Project Control',
  tagline: 'From foundation to handover.',
  company: process.env.COMPANY_NAME || process.env.NEXT_PUBLIC_COMPANY_NAME || 'Your Company Name',
  version: '1.0.0',
  /** Set to a file in public/brand to show your logo beside the symbol on reports. */
  companyLogo: '',
};
export const ROLES = ['admin', 'plan', 'site'] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_NAME: Record<Role, string> = { admin: 'Admin', plan: 'Planning', site: 'Site user' };
