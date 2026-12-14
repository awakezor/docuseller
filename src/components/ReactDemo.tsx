import React, {useState} from 'react';

type Props = {
  title?: string;
  initial?: number;
};

/**
 * Демонстрация React-компонента с состоянием внутри MDX.
 * Импортируется в документ как обычный модуль:
 *   import ReactDemo from '@site/src/components/ReactDemo';
 *   <ReactDemo title="..." initial={3} />
 */
export default function ReactDemo({
  title = 'React-компонент внутри markdown',
  initial = 0,
}: Props) {
  const [clicks, setClicks] = useState(initial);

  return (
    <div className="react-demo">
      <div className="react-demo__title">{title}</div>
      <div className="react-demo__row">
        <button
          type="button"
          className="react-demo__button"
          onClick={() => setClicks((value) => value + 1)}>
          Нажать
        </button>
        <span className="react-demo__value">{clicks}</span>
      </div>
      <p className="react-demo__hint">
        Состояние живёт в React-компоненте и гидратируется вместе со страницей.
      </p>
    </div>
  );
}
