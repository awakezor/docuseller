/**
 * Локальный плагин Docusaurus: поддержка Vue SFC (*.vue) в webpack.
 * Позволяет держать интерактивные Vue-вставки в markdown-документации
 * (см. src/components/VueIsland.tsx).
 */
const {VueLoaderPlugin} = require('vue-loader');

let webpack;
try {
  // webpack приходит транзитивно вместе с @docusaurus/core
  webpack = require('webpack');
} catch {
  webpack = null;
}

module.exports = function vueSupportPlugin() {
  return {
    name: 'vue-support',
    configureWebpack() {
      return {
        module: {
          rules: [
            {
              // Vue 3 оставляет TS-аннотации в скомпилированном <script setup lang="ts">,
              // поэтому script-блок дополнительно прогоняем через babel + preset-typescript.
              // Важно: правило идёт ПЕРЕД vue-loader, чтобы babel получал уже
              // вырезанный script-блок (loaders выполняются справа налево).
              test: /\.vue$/i,
              resourceQuery: /lang=ts/,
              loader: require.resolve('babel-loader'),
              options: {
                babelrc: false,
                configFile: false,
                sourceType: 'unambiguous',
                presets: [
                  [
                    require.resolve('@babel/preset-typescript'),
                    {allExtensions: true, isTSX: false},
                  ],
                ],
              },
            },
            {
              test: /\.vue$/i,
              loader: require.resolve('vue-loader'),
              options: {
                // В шаблонах нет TS-выражений, а render-функция с TS-аннотациями
                // конфликтует с babel-правилом Docusaurus для .vue.ts.
                enableTsInTemplate: false,
              },
            },
          ],
        },
        plugins: [
          new VueLoaderPlugin(),
          ...(webpack
            ? [
                new webpack.DefinePlugin({
                  __VUE_OPTIONS_API__: JSON.stringify(true),
                  __VUE_PROD_DEVTOOLS__: JSON.stringify(false),
                  __VUE_PROD_HYDRATION_MISMATCH_DETAILS__:
                    JSON.stringify(false),
                }),
              ]
            : []),
        ],
      };
    },
  };
};
