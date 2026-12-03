import {Element, ElementShape, ElementType, Layout} from '../types';
import {createEnumRecord} from '../utils';
import Input from './Input';
import Select from './Select';
import './Sidebar.css';

type SidebarProps = {
  layout: Layout;
  setLayout: React.Dispatch<React.SetStateAction<Layout>>;
  onImport: (format: 'cpp' | 'json') => void;
};

const DEFAULT_ELEMENT: Element = {
  type: ElementType.GP_ELEMENT_PIN_BUTTON,
  x1: 4,
  y1: 4,
  x2: 4,
  y2: 4,
  stroke: 1,
  fill: 1,
  value: 0,
  shape: ElementShape.GP_SHAPE_ELLIPSE,
};

function Sidebar({layout, setLayout, onImport}: SidebarProps) {
  const handleChange = (
    side: 'a' | 'b',
    index: number,
    field: keyof Element,
    value: number,
  ) => {
    setLayout(previous => ({
      ...previous,
      [side]: previous[side].map((element, i) =>
        i === index ? {...element, [field]: value} : element,
      ),
    }));
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-heading">
        <h2>Import Layout</h2>
        <div className="import-actions">
          <button onClick={() => onImport('cpp')}>Import C++</button>
          <button onClick={() => onImport('json')}>Import JSON</button>
        </div>
      </div>
      {(['a', 'b'] as const).map(side => (
        <section className="layout-section" key={side}>
          <div className="section-heading">
            <h3>Layout {side.toUpperCase()}</h3>
            <span>{layout[side].length} elements</span>
          </div>
          {layout[side].map((element, index) => (
            <details className="element" key={`${side}-${index}`}>
              <summary>Element {index + 1}</summary>
              <div className="element-fields">
                <Select
                  label="Type"
                  value={element.type}
                  options={createEnumRecord(ElementType)}
                  onChange={value => handleChange(side, index, 'type', value)}
                />
                <Select
                  label="Shape"
                  value={element.shape}
                  options={createEnumRecord(ElementShape)}
                  onChange={value => handleChange(side, index, 'shape', value)}
                />
                <div className="input_grid">
                  {(
                    [
                      'x1',
                      'y1',
                      'x2',
                      'y2',
                      'value',
                      'stroke',
                      'fill',
                      'rotation',
                      'angleEnd',
                      'closed',
                    ] as const
                  ).map(field => (
                    <Input
                      key={field}
                      label={
                        field === 'rotation'
                          ? 'Angle start'
                          : field === 'angleEnd'
                            ? 'Angle end'
                            : field.toUpperCase()
                      }
                      type="number"
                      value={element[field] ?? 0}
                      onChange={value =>
                        handleChange(side, index, field, value)
                      }
                    />
                  ))}
                </div>
                <button
                  className="remove-button"
                  onClick={() =>
                    setLayout(previous => ({
                      ...previous,
                      [side]: previous[side].filter((_, i) => i !== index),
                    }))
                  }>
                  Remove element
                </button>
              </div>
            </details>
          ))}
          <button
            className="add-button"
            onClick={() =>
              setLayout(previous => ({
                ...previous,
                [side]: [...previous[side], {...DEFAULT_ELEMENT}],
              }))
            }>
            Add element
          </button>
        </section>
      ))}
    </aside>
  );
}

export default Sidebar;
