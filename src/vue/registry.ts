import type {Component} from 'vue';

/**
 * Реестр Vue-островков, доступных в markdown через <VueIsland name="..." />.
 * Добавьте сюда новый компонент — и он появится в портале.
 */
export const registry: Record<
  string,
  () => Promise<{default: Component}>
> = {
  counter: () => import('./Counter.vue'),
};
