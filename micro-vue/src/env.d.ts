/// <reference types="vite/client" />

declare global {
  interface Window {
    __POWERED_BY_QIANKUN__?: boolean;
    __QIANKUN_LAB__?: string;
    __QK_LIFECYCLE__?: Array<{ app: string; phase: string; at: number }>;
  }
}

export {};
