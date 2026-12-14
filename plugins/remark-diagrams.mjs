/**
 * Remark-плагин: превращает кодовые блоки ```plantuml и ```dbml
 * в React-компоненты <PlantUml /> и <Dbml />.
 *
 * Компоненты зарегистрированы глобально в src/theme/MDXComponents.tsx,
 * поэтому в markdown ничего импортировать не нужно:
 *
 *   ```plantuml title="Поток оплаты"
 *   @startuml
 *   ...
 *   @enduml
 *   ```
 *
 *   ```dbml
 *   Table users { id int [pk] }
 *   ```
 */

const PLANTUML_LANGS = new Set(['plantuml', 'puml']);
const DBML_LANGS = new Set(['dbml', 'dbdiagram']);

function walk(node) {
  if (!node || !Array.isArray(node.children)) {
    return;
  }

  for (let index = 0; index < node.children.length; index += 1) {
    const child = node.children[index];

    if (child.type === 'code') {
      const lang = (child.lang || '').split(/\s+/)[0].toLowerCase();
      let componentName;

      if (PLANTUML_LANGS.has(lang)) {
        componentName = 'PlantUml';
      } else if (DBML_LANGS.has(lang)) {
        componentName = 'Dbml';
      }

      if (!componentName) {
        continue;
      }

      const attributes = [
        {type: 'mdxJsxAttribute', name: 'code', value: child.value},
      ];

      if (child.meta) {
        attributes.push({
          type: 'mdxJsxAttribute',
          name: 'meta',
          value: child.meta,
        });
      }

      node.children[index] = {
        type: 'mdxJsxFlowElement',
        name: componentName,
        attributes,
        children: [],
      };
      continue;
    }

    walk(child);
  }
}

export default function remarkDiagrams() {
  return (tree) => {
    walk(tree);
  };
}
