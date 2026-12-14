import React, {useEffect, useRef, useState} from 'react';
import BrowserOnly from '@docusaurus/BrowserOnly';

type Props = {
  /** Имя компонента из src/vue/registry.ts */
  name: string;
  /** Пропсы, передаваемые в Vue-компонент */
  props?: Record<string, unknown>;
};

function VueIslandInner({name, props}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const serializedProps = JSON.stringify(props ?? {});

  useEffect(() => {
    let disposed = false;
    let app: {unmount: () => void} | undefined;

    setError(null);

    import('@site/src/vue/mount')
      .then(({mountVue}) =>
        mountVue(name, host.current as HTMLDivElement, JSON.parse(serializedProps)),
      )
      .then((mounted) => {
        if (disposed) {
          mounted.unmount();
        } else {
          app = mounted;
        }
      })
      .catch((cause: unknown) => {
        if (!disposed) {
          setError(cause instanceof Error ? cause.message : String(cause));
        }
      });

    return () => {
      disposed = true;
      app?.unmount();
    };
  }, [name, serializedProps]);

  if (error) {
    return (
      <div className="vue-island vue-island--error">
        Vue-островок «{name}» не загрузился: {error}
      </div>
    );
  }

  return <div className="vue-island" ref={host} />;
}

/**
 * Изолированный Vue 3-компонент внутри MDX-документа.
 * Рендерится только в браузере, SSR отдаёт заглушку.
 */
export default function VueIsland(props: Props) {
  return (
    <BrowserOnly
      fallback={
        <div className="vue-island vue-island--loading">
          Загрузка Vue-компонента…
        </div>
      }>
      {() => <VueIslandInner {...props} />}
    </BrowserOnly>
  );
}
