import { AppLanguage, MirrorMode, ToolId } from '../types/plaid';

export function getBrandParts(lang: AppLanguage): {
  primary: string;
  accent: string;
  full: string;
  subtitle: string;
} {
  if (lang === 'en') {
    return {
      primary: 'Pled',
      accent: 'Pixel',
      full: 'PledPixel',
      subtitle: 'BLANKET STUDIO',
    };
  }
  return {
    primary: 'Плед',
    accent: 'Пиксель',
    full: 'ПледПиксель',
    subtitle: 'PLEDPIXEL',
  };
}

export function getDocumentTitle(lang: AppLanguage): string {
  return lang === 'en'
    ? 'PledPixel — crochet blanket chart designer'
    : 'ПледПиксель — конструктор схем пледа';
}

export function getLocale(lang: AppLanguage): string {
  return lang === 'en' ? 'en-US' : 'ru-RU';
}

export function getCurrencySymbol(lang: AppLanguage): string {
  return lang === 'en' ? '$' : '₽';
}

export function getToolMeta(lang: AppLanguage): Array<{
  id: ToolId;
  label: string;
  short: string;
  keyHint: string;
}> {
  if (lang === 'en') {
    return [
      { id: 'rect', label: 'Rectangle', short: 'Rect', keyHint: 'R' },
      { id: 'line', label: 'Line', short: 'Line', keyHint: 'L' },
      { id: 'cell', label: 'Brush', short: 'Brush', keyHint: 'B' },
      { id: 'fill', label: 'Flood Fill', short: 'Fill', keyHint: 'G' },
      { id: 'eraser', label: 'Eraser', short: 'Erase', keyHint: 'E' },
      { id: 'eyedropper', label: 'Eyedropper', short: 'Pick', keyHint: 'I' },
      { id: 'capture', label: 'Capture Block', short: 'Grab', keyHint: 'C' },
      { id: 'pan', label: 'Pan', short: 'Hand', keyHint: 'H' },
    ];
  }
  return [
    { id: 'rect', label: 'Прямоугольник', short: 'Прямоуг.', keyHint: 'R' },
    { id: 'line', label: 'Линия', short: 'Линия', keyHint: 'L' },
    { id: 'cell', label: 'Клетка', short: 'Кисть', keyHint: 'B' },
    { id: 'fill', label: 'Заливка', short: 'Заливка', keyHint: 'G' },
    { id: 'eraser', label: 'Ластик', short: 'Ластик', keyHint: 'E' },
    { id: 'eyedropper', label: 'Пипетка', short: 'Цвет', keyHint: 'I' },
    { id: 'capture', label: 'Захват блока', short: 'Захват', keyHint: 'C' },
    { id: 'pan', label: 'Двигать', short: 'Рука', keyHint: 'H' },
  ];
}

export function getMirrorButtonLabel(lang: AppLanguage, mirror: MirrorMode): string {
  if (lang === 'en') {
    if (mirror === 'h') return 'Mirror ↔';
    if (mirror === 'v') return 'Mirror ↕';
    if (mirror === 'hv') return 'Mirror ┼';
    return 'Mirror';
  }
  if (mirror === 'h') return 'Зеркало ↔';
  if (mirror === 'v') return 'Зеркало ↕';
  if (mirror === 'hv') return 'Зеркало ┼';
  return 'Зеркало';
}

export function getMirrorToast(lang: AppLanguage, mirror: MirrorMode): string {
  if (lang === 'en') {
    const map: Record<MirrorMode, string> = {
      none: 'Symmetry off',
      h: 'Horizontal symmetry ↔',
      v: 'Vertical symmetry ↕',
      hv: 'Four-way symmetry ┼',
    };
    return map[mirror];
  }
  const map: Record<MirrorMode, string> = {
    none: 'Симметрия выключена',
    h: 'Симметрия по горизонтали ↔',
    v: 'Симметрия по вертикали ↕',
    hv: 'Двойная симметрия ┼',
  };
  return map[mirror];
}

export function getUnitLabels(lang: AppLanguage) {
  if (lang === 'en') {
    return {
      colShort: 'col',
      rowShort: 'row',
      cellShort: 'st',
      meterShort: 'm',
      gramShort: 'g',
      cmShort: 'cm',
      byteShort: 'B',
      kbShort: 'KB',
      lineWord: 'Line',
      blockWord: 'Block',
    };
  }
  return {
    colShort: 'ст',
    rowShort: 'ряд',
    cellShort: 'кл.',
    meterShort: 'м',
    gramShort: 'г',
    cmShort: 'см',
    byteShort: 'Б',
    kbShort: 'КБ',
    lineWord: 'Линия',
    blockWord: 'Блок',
  };
}
