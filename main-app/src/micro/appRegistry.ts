export const microApps = {
  orders: {
    name: 'micro-vue',
    entry: import.meta.env.VITE_MICRO_VUE_ENTRY ?? '//localhost:7101/',
  },
  customers: {
    name: 'micro-customers',
    entry:
      import.meta.env.VITE_MICRO_CUSTOMERS_ENTRY ?? '//localhost:7102/',
  },
} as const;

export type MicroAppKey = keyof typeof microApps;
