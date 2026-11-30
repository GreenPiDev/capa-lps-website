import 'i18next';
import type admin from '../locales/tr/admin.json';
import type common from '../locales/tr/common.json';
import type risk from '../locales/tr/risk.json';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: {
      admin: typeof admin;
      common: typeof common;
      risk: typeof risk;
    };
  }
}
