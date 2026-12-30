export type LifecyclePhase =
  | 'bootstrap'
  | 'mount'
  | 'update'
  | 'unmount'
  | 'beforeLoad'
  | 'beforeMount'
  | 'afterMount'
  | 'beforeUnmount'
  | 'afterUnmount';

export interface LifecycleEntry {
  app: string;
  phase: LifecyclePhase;
  at: number;
}

declare global {
  interface Window {
    __QK_LIFECYCLE__?: LifecycleEntry[];
  }
}

/**
 * 主应用与两个子应用共享同一份生命周期记录（通过 sandbox.globals 注入子应用）。
 * 子应用在自己的 bootstrap / mount / unmount 里 push，E2E 读 window.__QK_LIFECYCLE__
 * 断言"bootstrap 只跑一次、unmount 后再次挂载复用实例"。
 */
export const lifecycleLog: LifecycleEntry[] = (window.__QK_LIFECYCLE__ ??= []);
