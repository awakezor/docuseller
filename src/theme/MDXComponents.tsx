import React from 'react';
import MDXComponents from '@theme-original/MDXComponents';

import Dbml from '@site/src/components/Dbml';
import PlantUml from '@site/src/components/PlantUml';
import ServiceCatalog from '@site/src/components/ServiceCatalog';
import VueIsland from '@site/src/components/VueIsland';

/**
 * Глобальные компоненты для всех markdown/MDX-документов.
 * Именно сюда remark-плагин «адресует» блоки ```plantuml и ```dbml.
 */
export default {
  ...MDXComponents,
  PlantUml,
  Dbml,
  VueIsland,
  ServiceCatalog,
};
