import React from 'react';
import BrowserOnly from '@docusaurus/BrowserOnly';
import RedocOriginal from '@theme-original/Redoc';

type Props = React.ComponentProps<typeof RedocOriginal>;

/**
 * Redoc рендерит содержимое только в браузере, из-за чего при гидратации
 * возникает mismatch. Оборачиваем в BrowserOnly: SSR отдаёт заглушку,
 * клиент монтирует Redoc после гидратации.
 */
export default function Redoc(props: Props) {
  return (
    <BrowserOnly
      fallback={
        <div className="redoc-loading">
          <span className="redoc-loading__spinner" aria-hidden="true" />
          Загрузка OpenAPI-спеки…
        </div>
      }>
      {() => <RedocOriginal {...props} />}
    </BrowserOnly>
  );
}
