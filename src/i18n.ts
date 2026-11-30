import type { ContactId } from './consts';

export const LOCALES = ['zh-tw', 'zh-cn', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

interface Copy {
  /** BCP 47 tag for `<html lang>`; also drives the CJK serif choice in CSS. */
  lang: string;
  hreflang: string;
  path: string;
  switchLabel: string;
  tagline: string;
  hint: string;
  contactsLabel: string;
  contacts: Record<ContactId, string>;
  projectLabel: string;
  project: { name: string; description: string };
  notFound: { title: string; back: string };
}

export const COPY: Record<Locale, Copy> = {
  'zh-tw': {
    lang: 'zh-Hant-TW',
    hreflang: 'zh-Hant',
    path: '/',
    switchLabel: '繁',
    tagline: '喜歡使用前沿模型 vibe 製造 ai slop 的學生',
    hint: '抓住任何一塊往外拉，放手就會彈回去。',
    contactsLabel: '聯絡方式',
    contacts: { github: 'GitHub', telegramChannel: 'Telegram 頻道', telegram: 'Telegram', email: 'Email', asn: 'AS213876' },
    projectLabel: '專案',
    project: {
      name: '個人網站',
      description: '就是這個網站。用 Astro 7 和 Tailwind CSS 4 做的靜態網站，部署在 Cloudflare Pages。',
    },
    notFound: { title: '找不到這個頁面', back: '回到首頁' },
  },
  'zh-cn': {
    lang: 'zh-Hans-CN',
    hreflang: 'zh-Hans',
    path: '/zh-cn/',
    switchLabel: '简',
    tagline: '喜欢使用前沿模型 vibe 制造 ai slop 的学生',
    hint: '抓住任何一块往外拉，松手就会弹回去。',
    contactsLabel: '联系方式',
    contacts: { github: 'GitHub', telegramChannel: 'Telegram 频道', telegram: 'Telegram', email: 'Email', asn: 'AS213876' },
    projectLabel: '项目',
    project: {
      name: '个人网站',
      description: '就是这个网站。用 Astro 7 和 Tailwind CSS 4 做的静态网站，部署在 Cloudflare Pages。',
    },
    notFound: { title: '找不到这个页面', back: '回到首页' },
  },
  en: {
    lang: 'en',
    hreflang: 'en',
    path: '/en/',
    switchLabel: 'EN',
    tagline: 'A student who likes vibe-coding ai slop with frontier models',
    hint: 'Grab any block and pull. Let go and it snaps back.',
    contactsLabel: 'Contact',
    contacts: { github: 'GitHub', telegramChannel: 'Telegram channel', telegram: 'Telegram', email: 'Email', asn: 'AS213876' },
    projectLabel: 'Project',
    project: {
      name: 'Personal site',
      description: 'This website. A static site built with Astro 7 and Tailwind CSS 4, deployed on Cloudflare Pages.',
    },
    notFound: { title: 'Page not found', back: 'Back to home' },
  },
};
