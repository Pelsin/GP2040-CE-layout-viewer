import { Element, ElementShape, ElementType, Layout } from './types';

export function createEnumRecord<T extends Record<string, number | string>>(
  enumObj: T,
): Record<string, number> {
  return Object.fromEntries(
    Object.entries(enumObj).filter((entry): entry is [string, number] => typeof entry[1] === 'number'),
  );
}

const valueNames: Record<string, number> = {
  GP_LEVER_MODE_NONE: 0,
  GP_LEVER_MODE_DIGITAL: 1,
  GP_LEVER_MODE_LEFT_ANALOG: 2,
  GP_LEVER_MODE_RIGHT_ANALOG: 4,
  GP_LEVER_MODE_INVERT_X: 8,
  GP_LEVER_MODE_INVERT_Y: 16,
  GP_LEVER_MODE_DPAD: 32,
  ...Object.fromEntries(
    ['B1', 'B2', 'B3', 'B4', 'L1', 'R1', 'L2', 'R2', 'S1', 'S2', 'L3', 'R3', 'A1', 'A2', 'A3', 'A4']
      .map((name, index) => [`GAMEPAD_MASK_${name}`, 1 << index]),
  ),
  GAMEPAD_MASK_UP: 1,
  GAMEPAD_MASK_DOWN: 2,
  GAMEPAD_MASK_LEFT: 4,
  GAMEPAD_MASK_RIGHT: 8,
};

function resolveNumber(value: unknown, names: Record<string, number>, field: string): number {
  if (typeof value === 'number' && Number.isInteger(value)) return value;
  if (typeof value === 'string') {
    const parts = value.split('|').map(part => part.trim());
    if (parts.every(part => Object.prototype.hasOwnProperty.call(names, part))) {
      return parts.reduce((result, part) => result | names[part], 0);
    }
    if (/^\d+$/.test(value.trim())) return Number(value);
  }
  throw new Error(`Invalid ${field}: ${String(value)}`);
}

function parseElement(input: unknown, index: number): Element {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error(`Element ${index + 1} must be an object.`);
  }
  const obj = input as Record<string, unknown>;
  const allowed = ['type', 'x1', 'y1', 'x2', 'y2', 'stroke', 'fill', 'value', 'shape', 'angleStart', 'angleEnd', 'closed'];
  const unknown = Object.keys(obj).filter(key => !allowed.includes(key));
  if (unknown.length) throw new Error(`Element ${index + 1}: unknown field(s) ${unknown.join(', ')}.`);
  const number = (field: string, max: number, names: Record<string, number> = {}, fallback?: number) => {
    const result = resolveNumber(obj[field] ?? fallback, names, `element ${index + 1} ${field}`);
    if (result < 0 || result > max) throw new Error(`Element ${index + 1}: ${field} must be between 0 and ${max}.`);
    return result;
  };
  const type = number('type', 9, createEnumRecord(ElementType));
  if (!Object.values(createEnumRecord(ElementType)).includes(type)) throw new Error(`Element ${index + 1}: unsupported type.`);
  const shape = number('shape', 5, createEnumRecord(ElementShape), 0);
  const element: Element = {
    type,
    x1: number('x1', 255),
    y1: number('y1', 255),
    x2: number('x2', 255),
    y2: number('y2', 255),
    stroke: number('stroke', 1),
    fill: number('fill', 3),
    value: number('value', type === ElementType.GP_ELEMENT_PIN_BUTTON ? 47 : type === ElementType.GP_ELEMENT_HE_BUTTON ? 31 : 65535, valueNames),
    shape,
    rotation: number('angleStart', 720, {}, 0),
    angleEnd: number('angleEnd', 720, {}, 0),
    closed: number('closed', 1, {}, 0),
  };
  if (type !== ElementType.GP_ELEMENT_LEVER && shape === ElementShape.GP_SHAPE_POLYGON && (element.y2 < 1 || element.y2 > 32)) {
    throw new Error(`Element ${index + 1}: polygons need 1 to 32 sides in y2.`);
  }
  if (type !== ElementType.GP_ELEMENT_LEVER && (shape === ElementShape.GP_SHAPE_ARC || shape === ElementShape.GP_SHAPE_POLYGON) && (element.x1 < element.x2 || element.y1 < element.x2)) {
    throw new Error(`Element ${index + 1}: x1 and y1 must be at least the radius in x2.`);
  }
  return element;
}

export function transformJsonToElements(json: string): Element[] {
  if (!json.trim()) return [];
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch (error) {
    throw new Error(`Invalid JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (!Array.isArray(data)) throw new Error('Expected a JSON array of layout elements.');
  if (data.length > 24) throw new Error('A custom layout can contain at most 24 elements.');
  return data.map(parseElement);
}

export function transformElementsToJson(elements: Element[]): string {
  if (!elements.length) return '';
  return JSON.stringify(elements.map(el => ({
    type: ElementType[el.type],
    x1: el.x1, y1: el.y1, x2: el.x2, y2: el.y2,
    stroke: el.stroke, fill: el.fill, value: el.value,
    shape: ElementShape[el.shape],
    ...(el.rotation ? { angleStart: el.rotation } : {}),
    ...(el.angleEnd ? { angleEnd: el.angleEnd } : {}),
    ...(el.closed ? { closed: el.closed } : {}),
  })), null, 2);
}

export function transformDefStringToLayout(defString: string): Layout {
  const parseMacro = (side: 'A' | 'B') => {
    const match = defString.match(new RegExp(`#define\\s+DEFAULT_BOARD_LAYOUT_${side}\\s+\\{`));
    if (!match) throw new Error(`Missing DEFAULT_BOARD_LAYOUT_${side} definition.`);
    const start = match.index! + match[0].length;
    let depth = 1;
    let end = start;

    while (end < defString.length && depth > 0) {
      if (defString[end] === '{') depth++;
      if (defString[end] === '}') depth--;
      end++;
    }

    if (depth !== 0) throw new Error(`Layout ${side} has an unclosed definition.`);
    const body = defString.slice(start, end - 1).replace(/\\\s*\n/g, '\n');
    const entries = [...body.matchAll(/\{\s*([^,{}]+)\s*,\s*\{([^{}]*)\}\s*\}/g)];
    const remaining = body.replace(/\{\s*([^,{}]+)\s*,\s*\{([^{}]*)\}\s*\}/g, '').replace(/[\s,]/g, '');
    if (remaining) throw new Error(`Could not parse layout ${side}. Check the element definitions.`);

    return entries.map((entry, index) => {
      const values = entry[2].split(',').map(value => value.trim());
      if (values.length < 7 || values.length > 11) throw new Error(`Layout ${side}, element ${index + 1}: expected 7 to 11 fields.`);
      const fields = ['x1', 'y1', 'x2', 'y2', 'stroke', 'fill', 'value', 'shape', 'angleStart', 'angleEnd', 'closed'];
      return parseElement({ type: entry[1].trim(), ...Object.fromEntries(values.map((value, i) => [fields[i], value])) }, index);
    });
  };
  return { a: parseMacro('A'), b: parseMacro('B') };
}

export function transformLayoutToDefString(layout: Layout): string {
  const macro = (side: 'a' | 'b') => `#define DEFAULT_BOARD_LAYOUT_${side.toUpperCase()} {\\
${layout[side].map(el => {
    const extra = el.angleEnd || el.closed
      ? `, ${el.rotation ?? 0}, ${el.angleEnd ?? 0}, ${el.closed ?? 0}`
      : el.rotation ? `, ${el.rotation}` : '';
    return `    {${ElementType[el.type]}, {${el.x1}, ${el.y1}, ${el.x2}, ${el.y2}, ${el.stroke}, ${el.fill}, ${el.value}, ${ElementShape[el.shape]}${extra}}},\\`;
  }).join('\n')}
}`;
  return `${macro('a')}\n\n${macro('b')}`;
}

export function renderShape({ ctx, element }: { ctx: CanvasRenderingContext2D; element: Element }) {
  const { x1, y1, x2, y2, shape, rotation = 0 } = element;
  if ((shape === ElementShape.GP_SHAPE_ELLIPSE || shape === ElementShape.GP_SHAPE_ARC) && x2 < 0) return;
  ctx.lineWidth = 1;
  ctx.beginPath();
  switch (shape) {
    case ElementShape.GP_SHAPE_ELLIPSE:
      ctx.ellipse(x1, y1, x2, x2, 0, 0, 2 * Math.PI);
      break;
    case ElementShape.GP_SHAPE_SQUARE:
      ctx.save();
      ctx.translate((x1 + x2) / 2, (y1 + y2) / 2);
      ctx.rotate(rotation * Math.PI / 180);
      ctx.rect(-(x2 - x1) / 2, -(y2 - y1) / 2, x2 - x1, y2 - y1);
      ctx.restore();
      break;
    case ElementShape.GP_SHAPE_LINE:
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      break;
    case ElementShape.GP_SHAPE_POLYGON:
      for (let i = 0; i < y2; i++) {
        const angle = (rotation * Math.PI / 180) + i * 2 * Math.PI / y2;
        const x = x1 + x2 * Math.cos(angle);
        const y = y1 + x2 * Math.sin(angle);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      break;
    case ElementShape.GP_SHAPE_ARC:
      if (element.closed) ctx.moveTo(x1, y1);
      ctx.arc(x1, y1, x2, rotation * Math.PI / 180, (element.angleEnd ?? 0) * Math.PI / 180);
      if (element.closed) ctx.closePath();
      break;
    case ElementShape.GP_SHAPE_PILL: {
      const horizontal = x2 - x1 >= y2 - y1;
      const halfWidth = (x2 - x1) / 2;
      const halfHeight = (y2 - y1) / 2;
      const cap = Math.abs(horizontal ? halfHeight : halfWidth);
      const halfLong = (horizontal ? halfWidth : halfHeight) - (horizontal ? halfHeight : halfWidth);
      ctx.save();
      ctx.translate((x1 + x2) / 2, (y1 + y2) / 2);
      ctx.rotate((rotation + (horizontal ? 0 : 90)) * Math.PI / 180);
      ctx.arc(halfLong, 0, cap, -Math.PI / 2, Math.PI / 2);
      ctx.arc(-halfLong, 0, cap, Math.PI / 2, Math.PI * 1.5);
      ctx.closePath();
      ctx.restore();
      break;
    }
  }
  ctx.stroke();
}

export function renderElement({ ctx, element }: { ctx: CanvasRenderingContext2D; element: Element }) {
  if (element.type === ElementType.GP_ELEMENT_LEVER) {
    const circle = { ...element, shape: ElementShape.GP_SHAPE_ELLIPSE };
    renderShape({ ctx, element: circle });
    renderShape({ ctx, element: { ...circle, x2: Math.floor(element.x2 * 0.75) } });
  } else {
    renderShape({ ctx, element });
  }
}
