export const SITE_NAME = 'LangYa';
export const SITE_TAG = 'AS213876 NOC';
export const SITE_URL = 'https://langya.io';

export const CONTACT_LINKS = [
  { id: 'github', text: 'LangYa466', href: 'https://github.com/LangYa466' },
  { id: 'telegramChannel', text: '@langya_channel', href: 'https://t.me/langya_channel' },
  { id: 'telegram', text: '@LangYa233', href: 'https://t.me/LangYa233' },
  { id: 'email', text: 'langya466@gmail.com', href: 'mailto:langya466@gmail.com' },
  { id: 'asn', text: 'bgp.tools', href: 'https://bgp.tools/as/213876#connectivity' },
] as const;

export type ContactId = (typeof CONTACT_LINKS)[number]['id'];
