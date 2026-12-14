import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

import portal, {type NavItem} from './portal.config';

/**
 * Сайдбар собирается из portal.config.ts.
 * Файловая структура docs/ на иерархию не влияет — это осознанное требование:
 * ссылки и их порядок задаются конфигурацией.
 */

const specRoutes = new Map(portal.specs.map((spec) => [spec.id, spec.route]));

type SidebarItem =
  | {type: 'doc'; id: string; label: string}
  | {type: 'link'; label: string; href: string}
  | {
      type: 'category';
      label: string;
      collapsed: boolean;
      items: SidebarItem[];
    };

function toSidebarItem(item: NavItem): SidebarItem {
  if ('doc' in item) {
    return {type: 'doc', id: item.doc, label: item.label};
  }

  if ('spec' in item) {
    const route = specRoutes.get(item.spec);
    if (!route) {
      throw new Error(
        `[portal.config] navigation ссылается на неизвестную спеку "${item.spec}"`,
      );
    }
    return {type: 'link', label: item.label, href: route};
  }

  if ('href' in item) {
    return {type: 'link', label: item.label, href: item.href};
  }

  return {
    type: 'category',
    label: item.label,
    collapsed: item.collapsed ?? true,
    items: item.items.map(toSidebarItem),
  };
}

const sidebars: SidebarsConfig = {
  main: portal.navigation.map(toSidebarItem),
};

export default sidebars;
