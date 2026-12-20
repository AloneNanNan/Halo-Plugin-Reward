export {};

declare module "vue" {
  export interface GlobalComponents {
    // Halo 控制台全局注册的组件，模板中无需显式导入
    FilterDropdown: any;
    FilterCleanButton: any;
    SearchInput: any;
  }
}
