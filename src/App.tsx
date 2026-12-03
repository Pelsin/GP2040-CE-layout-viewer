import './App.css';
import {useEffect, useRef, useState} from 'react';
import {Layout} from './types';
import {DEFAULT_BOARD_LAYOUT_A, DEFAULT_BOARD_LAYOUT_B} from './layouts';
import Sidebar from './components/Sidebar';
import {
  renderElement,
  transformDefStringToLayout,
  transformElementsToJson,
  transformJsonToElements,
  transformLayoutToDefString,
} from './utils';

type Format = 'cpp' | 'json';

function jsonError(elements: Layout['a']): string {
  try {
    transformJsonToElements(transformElementsToJson(elements));
    return '';
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [layout, setLayout] = useState<Layout>({
    a: DEFAULT_BOARD_LAYOUT_A,
    b: DEFAULT_BOARD_LAYOUT_B,
  });
  const [format, setFormat] = useState<Format>('cpp');
  const [importFormat, setImportFormat] = useState<Format | null>(null);
  const [importSide, setImportSide] = useState<'a' | 'b'>('a');
  const [importString, setImportString] = useState('');
  const [importError, setImportError] = useState('');

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', {alpha: false});
    if (!canvas || !ctx) return;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#fff';
    ctx.imageSmoothingEnabled = false;
    for (const element of [...layout.a, ...layout.b]) {
      renderElement({ctx, element});
    }
  }, [layout]);

  const openImport = (nextFormat: Format) => {
    setImportString('');
    setImportError('');
    setImportFormat(nextFormat);
  };

  const handleImport = () => {
    try {
      if (importFormat === 'cpp') {
        setLayout(transformDefStringToLayout(importString));
      } else {
        const elements = transformJsonToElements(importString);
        setLayout(previous => ({...previous, [importSide]: elements}));
      }
      setFormat(importFormat ?? 'cpp');
      setImportFormat(null);
    } catch (error) {
      setImportError(error instanceof Error ? error.message : String(error));
    }
  };

  return (
    <div className="app">
      <a
        className="github-corner"
        href="https://github.com/Pelsin/gp2040-ce-layout-viewer"
        aria-label="View source on GitHub">
        <svg width="80" height="80" viewBox="0 0 250 250" aria-hidden="true">
          <path d="M0,0 L115,115 L130,115 L142,142 L250,250 L250,0 Z" />
          <path
            className="octo-arm"
            fill="currentColor"
            d="M128.3,109.0 C113.8,99.7 119.0,89.6 119.0,89.6 C122.0,82.7 120.5,78.6 120.5,78.6 C119.2,72.0 123.4,76.3 123.4,76.3 C127.3,80.9 125.5,87.3 125.5,87.3 C122.9,97.6 130.6,101.9 134.4,103.2"
          />
          <path
            fill="currentColor"
            d="M115.0,115.0 C114.9,115.1 118.7,116.5 119.8,115.4 L133.7,101.6 C136.9,99.2 139.9,98.4 142.2,98.6 C133.8,88.0 127.5,74.4 143.8,58.0 C148.5,53.4 154.0,51.2 159.7,51.0 C160.3,49.4 163.2,43.6 171.4,40.1 C171.4,40.1 176.1,42.5 178.8,56.2 C183.1,58.6 187.2,61.8 190.9,65.4 C194.5,69.0 197.7,73.2 200.1,77.6 C213.8,80.2 216.3,84.9 216.3,84.9 C212.7,93.1 206.9,96.0 205.4,96.6 C205.1,102.4 203.0,107.8 198.3,112.5 C181.9,128.9 168.3,122.5 157.7,114.1 C157.9,116.9 156.7,120.9 152.7,124.9 L141.0,136.5 C139.8,137.7 141.6,141.9 141.8,141.8 Z"
          />
        </svg>
      </a>
      <Sidebar layout={layout} setLayout={setLayout} onImport={openImport} />
      <main className="main">
        <div className="workspace">
          <header className="page-header">
            <img
              className="site-logo"
              src={`${import.meta.env.BASE_URL}logo.png`}
              alt="GP2040-CE Layout Editor"
            />
            <p>
              A layout editor for GP2040-CE based controllers. The exported JSON
              layout can be imported into GP2040-CE web-configurator. While the
              C++ layout can be used when compiling your own firmware.
            </p>
          </header>
          <section className="preview-section" aria-labelledby="preview-title">
            <div className="content-heading">
              <h2 id="preview-title">Preview</h2>
              <span>128 × 64</span>
            </div>
            <div className="preview-frame">
              <canvas
                ref={canvasRef}
                width={128}
                height={64}
                aria-label="Display layout preview"
              />
            </div>
            <p className="caption">
              Both layouts are shown together on a 128 × 64 display, without
              input-history scaling. Button outlines show the unpressed state.
            </p>
          </section>
          <section className="output-section" aria-labelledby="output-title">
            <div className="content-heading">
              <div>
                <h2 id="output-title">Layout code</h2>
                <p>Copy the format you need into GP2040-CE.</p>
              </div>
            </div>
            <div className="tabs" role="tablist" aria-label="Code format">
              {(['cpp', 'json'] as const).map(tab => (
                <button
                  key={tab}
                  role="tab"
                  id={`tab-${tab}`}
                  aria-selected={format === tab}
                  aria-controls={`panel-${tab}`}
                  tabIndex={format === tab ? 0 : -1}
                  onClick={() => setFormat(tab)}
                  onKeyDown={event => {
                    if (
                      event.key === 'ArrowRight' ||
                      event.key === 'ArrowLeft'
                    ) {
                      event.preventDefault();
                      const next = tab === 'cpp' ? 'json' : 'cpp';
                      setFormat(next);
                      document.getElementById(`tab-${next}`)?.focus();
                    }
                  }}>
                  {tab === 'cpp' ? 'C++' : 'JSON'}
                </button>
              ))}
            </div>
            <div
              role="tabpanel"
              id={`panel-${format}`}
              aria-labelledby={`tab-${format}`}>
              {format === 'cpp' ? (
                <label className="code-label">
                  BoardConfig.h
                  <textarea
                    readOnly
                    value={transformLayoutToDefString(layout)}
                    rows={16}
                    spellCheck={false}
                  />
                </label>
              ) : (
                <>
                  <p className="format-note">
                    Paste each array into its corresponding custom layout field
                    in the web configurator. Each side supports up to 24
                    elements.
                  </p>
                  {(['a', 'b'] as const).map(side => (
                    <label className="code-label" key={side}>
                      Layout {side.toUpperCase()}
                      {jsonError(layout[side]) && (
                        <span className="error">{jsonError(layout[side])}</span>
                      )}
                      <textarea
                        readOnly
                        value={transformElementsToJson(layout[side])}
                        rows={12}
                        spellCheck={false}
                      />
                    </label>
                  ))}
                </>
              )}
            </div>
          </section>
        </div>
      </main>
      {importFormat && (
        <div className="modal-backdrop" onClick={() => setImportFormat(null)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="import-title"
            onClick={event => event.stopPropagation()}
            onKeyDown={event => {
              if (event.key === 'Escape') setImportFormat(null);
            }}>
            <div className="modal-heading">
              <h2 id="import-title">
                Import {importFormat === 'cpp' ? 'C++' : 'JSON'}
              </h2>
              <button
                className="text-button close-button"
                aria-label="Close"
                onClick={() => setImportFormat(null)}>
                ×
              </button>
            </div>
            <p>
              {importFormat === 'cpp'
                ? 'Paste the DEFAULT_BOARD_LAYOUT_A and DEFAULT_BOARD_LAYOUT_B definitions. Both layouts will be replaced.'
                : 'Paste one JSON array from the GP2040-CE web configurator. Only the selected layout will be replaced.'}
            </p>
            {importFormat === 'json' && (
              <label className="import-side">
                Import to
                <select
                  value={importSide}
                  onChange={event =>
                    setImportSide(event.target.value as 'a' | 'b')
                  }>
                  <option value="a">Layout A</option>
                  <option value="b">Layout B</option>
                </select>
              </label>
            )}
            <label className="import-code">
              Layout code
              <textarea
                autoFocus
                value={importString}
                onChange={event => setImportString(event.target.value)}
                rows={14}
                spellCheck={false}
              />
            </label>
            {importError && (
              <p className="error" role="alert">
                {importError}
              </p>
            )}
            <div className="modal-actions">
              <button onClick={() => setImportFormat(null)}>Cancel</button>
              <button className="primary-button" onClick={handleImport}>
                Import layout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
