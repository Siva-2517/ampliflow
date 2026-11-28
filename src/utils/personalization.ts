export interface SampleProspect {
  firstName: string;
  lastName: string;
  company: string;
  role: string;
  industry: string;
}

export const SAMPLE_PROSPECTS: SampleProspect[] = [
  {
    firstName: 'Elena',
    lastName: 'Vance',
    company: 'MetricPulse',
    role: 'Co-founder & CEO',
    industry: 'B2B SaaS',
  },
  {
    firstName: 'Marcus',
    lastName: 'Chen',
    company: 'Stackline AI',
    role: 'Head of Growth',
    industry: 'Developer Tools',
  },
  {
    firstName: 'Priya',
    lastName: 'Nair',
    company: 'LedgerFlow',
    role: 'Founder',
    industry: 'FinTech',
  },
];

export const PERSONALIZATION_VARIABLES = [
  { token: '{{firstName}}', label: 'First Name' },
  { token: '{{lastName}}', label: 'Last Name' },
  { token: '{{company}}', label: 'Company' },
  { token: '{{role}}', label: 'Job Title' },
] as const;

export function renderPersonalizedText(
  template: string,
  prospect: SampleProspect = SAMPLE_PROSPECTS[0]
): string {
  return template
    .replaceAll('{{firstName}}', prospect.firstName)
    .replaceAll('{{lastName}}', prospect.lastName)
    .replaceAll('{{company}}', prospect.company)
    .replaceAll('{{role}}', prospect.role)
    .replaceAll('{{industry}}', prospect.industry);
}
