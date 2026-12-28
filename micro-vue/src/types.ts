export type MicroVueProps = {
  /** 主应用传入的名称；独立运行时使用默认值。 */
  hostName: string;
  /** 主应用传入的回调；独立运行时没有。 */
  onSayHello?: (message: string) => void;
};
