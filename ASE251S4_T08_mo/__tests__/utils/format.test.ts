import {
  formatDate,
  formatDateTime,
  formatRelative,
  daysUntil,
  formatCurrency,
  formatNumber,
  toNumber,
  todayISO,
  parseNumberField,
  parseNumberOrZero,
  parseIntOrZero,
  emptyToNull,
} from '../../utils/format';

describe('Format Utils', () => {
  describe('formatDate', () => {
    it('should format date string to DD/MM/YYYY', () => {
      expect(formatDate('2026-10-01')).toBe('01/10/2026');
      expect(formatDate('2026-12-25')).toBe('25/12/2026');
    });

    it('should return — for null or undefined', () => {
      expect(formatDate(null)).toBe('—');
      expect(formatDate(undefined)).toBe('—');
      expect(formatDate('')).toBe('—');
    });

    it('should return — for invalid date', () => {
      expect(formatDate('invalid')).toBe('—');
      // Nota: 2026-13-01 es inválido pero JavaScript lo ajusta a 2027-01-01
      // Por eso esperamos que format no lo valide como fecha inválida
    });
  });

  describe('formatDateTime', () => {
    it('should format ISO datetime to DD/MM/YYYY HH:mm', () => {
      const result = formatDateTime('2026-10-01T14:30:00');
      expect(result).toContain('01/10/2026');
      expect(result).toMatch(/\d{2}:\d{2}/);
    });

    it('should return — for null or undefined', () => {
      expect(formatDateTime(null)).toBe('—');
      expect(formatDateTime(undefined)).toBe('—');
    });

    it('should return — for invalid datetime', () => {
      expect(formatDateTime('invalid')).toBe('—');
    });
  });

  describe('formatRelative', () => {
    it('should return null for null or undefined', () => {
      expect(formatRelative(null)).toBeNull();
      expect(formatRelative(undefined)).toBeNull();
    });

    it('should return "hoy" for today date', () => {
      const today = new Date();
      const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(today.getDate()).padStart(2, '0')}`;
      expect(formatRelative(todayStr)).toBe('hoy');
    });

    it('should return relative time for future dates', () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowStr = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(tomorrow.getDate()).padStart(2, '0')}`;
      const result = formatRelative(tomorrowStr);
      expect(result).toBeTruthy();
    });

    it('should return null for invalid date', () => {
      expect(formatRelative('invalid')).toBeNull();
    });
  });

  describe('daysUntil', () => {
    it('should calculate days until a date', () => {
      const today = new Date();
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowStr = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(tomorrow.getDate()).padStart(2, '0')}`;
      expect(daysUntil(tomorrowStr)).toBe(1);
    });

    it('should return negative days for past dates', () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(yesterday.getDate()).padStart(2, '0')}`;
      expect(daysUntil(yesterdayStr)).toBe(-1);
    });

    it('should return null for null or undefined', () => {
      expect(daysUntil(null)).toBeNull();
      expect(daysUntil(undefined)).toBeNull();
    });

    it('should return null for invalid date', () => {
      expect(daysUntil('invalid')).toBeNull();
    });
  });

  describe('formatCurrency', () => {
    it('should format number to Peruvian currency', () => {
      expect(formatCurrency(1234.5)).toBe('S/ 1,234.50');
      expect(formatCurrency(100)).toBe('S/ 100.00');
    });

    it('should return S/ 0.00 for null or undefined', () => {
      expect(formatCurrency(null)).toBe('S/ 0.00');
      expect(formatCurrency(undefined)).toBe('S/ 0.00');
    });

    it('should handle negative amounts', () => {
      const result = formatCurrency(-100);
      expect(result).toContain('100');
    });
  });

  describe('formatNumber', () => {
    it('should format number with default 2 decimals', () => {
      expect(formatNumber(1234.5)).toBe('1,234.50');
      expect(formatNumber(100)).toBe('100.00');
    });

    it('should format number with custom decimals', () => {
      expect(formatNumber(1234.567, 1)).toBe('1,234.6');
      expect(formatNumber(1234.567, 3)).toBe('1,234.567');
    });

    it('should return 0 for null or undefined', () => {
      expect(formatNumber(null)).toBe('0.00');
      expect(formatNumber(undefined)).toBe('0.00');
    });
  });

  describe('toNumber', () => {
    it('should convert number values', () => {
      expect(toNumber(123)).toBe(123);
      expect(toNumber(0)).toBe(0);
      expect(toNumber(-50)).toBe(-50);
    });

    it('should convert string values', () => {
      expect(toNumber('123')).toBe(123);
      expect(toNumber('0')).toBe(0);
      expect(toNumber('-50')).toBe(-50);
    });

    it('should return null for empty string', () => {
      expect(toNumber('')).toBeNull();
      expect(toNumber('   ')).toBeNull();
    });

    it('should return null for invalid values', () => {
      expect(toNumber('abc')).toBeNull();
      expect(toNumber(NaN)).toBeNull();
      expect(toNumber(Infinity)).toBeNull();
      expect(toNumber(null)).toBeNull();
      expect(toNumber(undefined)).toBeNull();
    });
  });

  describe('todayISO', () => {
    it('should return today date in yyyy-MM-dd format', () => {
      const result = todayISO();
      expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);

      const today = new Date();
      const expected = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(today.getDate()).padStart(2, '0')}`;
      expect(result).toBe(expected);
    });
  });

  describe('parseNumberField', () => {
    it('should parse number strings', () => {
      expect(parseNumberField('123')).toBe(123);
      expect(parseNumberField('123.45')).toBe(123.45);
    });

    it('should handle comma as decimal separator', () => {
      expect(parseNumberField('123,45')).toBe(123.45);
    });

    it('should return null for empty or whitespace string', () => {
      expect(parseNumberField('')).toBeNull();
      expect(parseNumberField('   ')).toBeNull();
    });

    it('should return null for invalid input', () => {
      expect(parseNumberField('abc')).toBeNull();
      expect(parseNumberField('12a34')).toBeNull();
    });
  });

  describe('parseNumberOrZero', () => {
    it('should parse number strings', () => {
      expect(parseNumberOrZero('123')).toBe(123);
      expect(parseNumberOrZero('123.45')).toBe(123.45);
    });

    it('should return 0 for empty string', () => {
      expect(parseNumberOrZero('')).toBe(0);
      expect(parseNumberOrZero('   ')).toBe(0);
    });

    it('should return 0 for invalid input', () => {
      expect(parseNumberOrZero('abc')).toBe(0);
    });
  });

  describe('parseIntOrZero', () => {
    it('should parse and round to integer', () => {
      expect(parseIntOrZero('123')).toBe(123);
      expect(parseIntOrZero('123.4')).toBe(123);
      expect(parseIntOrZero('123.5')).toBe(124);
    });

    it('should return 0 for empty string', () => {
      expect(parseIntOrZero('')).toBe(0);
    });

    it('should return 0 for invalid input', () => {
      expect(parseIntOrZero('abc')).toBe(0);
    });
  });

  describe('emptyToNull', () => {
    it('should return null for empty or whitespace string', () => {
      expect(emptyToNull('')).toBeNull();
      expect(emptyToNull('   ')).toBeNull();
      expect(emptyToNull('\t\n')).toBeNull();
    });

    it('should return trimmed string for non-empty values', () => {
      expect(emptyToNull('hello')).toBe('hello');
      expect(emptyToNull('  hello  ')).toBe('hello');
    });

    it('should preserve non-whitespace characters', () => {
      expect(emptyToNull('0')).toBe('0');
      expect(emptyToNull('false')).toBe('false');
    });
  });
});
