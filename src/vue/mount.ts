import {createApp, type App, type Component} from 'vue';

import {registry} from './registry';

/** Монтирует Vue-компонент из реестра в DOM-узел (только на клиенте). */
export async function mountVue(
  name: string,
  element: HTMLElement,
  props: Record<string, unknown> = {},
): Promise<App> {
  const loader = registry[name];

  if (!loader) {
    throw new Error(
      `Vue-островок "${name}" не найден. Зарегистрируйте его в src/vue/registry.ts`,
    );
  }

  const module = await loader();
  const app = createApp(module.default as Component, props);
  app.mount(element);
  return app;
}
