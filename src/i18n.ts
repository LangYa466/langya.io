import type { ContactId } from './consts';

export const LOCALES = ['zh-tw', 'zh-cn', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

interface Copy {
  /** BCP 47 tag for `<html lang>`; also drives the CJK serif choice in CSS. */
  lang: string;
  hreflang: string;
  /** Open Graph locale, e.g. `zh_TW`. */
  ogLocale: string;
  path: string;
  switchLabel: string;
  titleSeparator: string;
  /** Short lines; each becomes one column in vertical writing. */
  tagline: string[];
  /** Joins tagline lines for screen readers and the meta description. */
  separator: string;
  hint: string;
  contactsLabel: string;
  contacts: Record<ContactId, string>;
  notFound: { title: string; back: string };
}

export const COPY: Record<Locale, Copy> = {
  'zh-tw': {
    lang: 'zh-Hant-TW',
    hreflang: 'zh-Hant',
    ogLocale: 'zh_TW',
    path: '/',
    switchLabel: '繁',
    titleSeparator: '｜',
    tagline: ['學生', '喜歡前沿模型', 'AI Slop 生產者'],
    separator: '，',
    hint: '抓住任何一塊往外拉，放手就會彈回去。',
    contactsLabel: '聯絡方式',
    contacts: { github: 'GitHub', telegramChannel: 'Telegram 頻道', telegram: 'Telegram', email: 'Email', asn: 'AS213876' },
    notFound: { title: '找不到這個頁面', back: '回到首頁' },
  },
  'zh-cn': {
    lang: 'zh-Hans-CN',
    hreflang: 'zh-Hans',
    ogLocale: 'zh_CN',
    path: '/zh-cn/',
    switchLabel: '简',
    titleSeparator: '｜',
    tagline: ['学生', '喜欢前沿模型', 'AI Slop 生产者'],
    separator: '，',
    hint: '抓住任何一块往外拉，松手就会弹回去。',
    contactsLabel: '联系方式',
    contacts: { github: 'GitHub', telegramChannel: 'Telegram 频道', telegram: 'Telegram', email: 'Email', asn: 'AS213876' },
    notFound: { title: '找不到这个页面', back: '回到首页' },
  },
  en: {
    lang: 'en',
    hreflang: 'en',
    ogLocale: 'en_US',
    path: '/en/',
    switchLabel: 'EN',
    titleSeparator: ' | ',
    tagline: ['Student', 'Into frontier models', 'AI slop producer'],
    separator: ', ',
    hint: 'Grab any block and pull. Let go and it snaps back.',
    contactsLabel: 'Contact',
    contacts: { github: 'GitHub', telegramChannel: 'Telegram channel', telegram: 'Telegram', email: 'Email', asn: 'AS213876' },
    notFound: { title: 'Page not found', back: 'Back to home' },
  },
};
