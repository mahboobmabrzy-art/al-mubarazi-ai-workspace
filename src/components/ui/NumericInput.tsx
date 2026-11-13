import React, { useState, useEffect } from 'react';

export interface NumericInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange'> {
  value: number | '' | undefined | null;
  onValueChange: (val: number) => void;
  allowDecimal?: boolean;
  emptyValue?: number;
  min?: number;
  max?: number;
}

const ARABIC_DIGIT_MAP: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9'
};

function normalizeNumericDigits(raw: string, allowDecimal: boolean): string {
  const converted = raw
    .split('')
    .map((ch) => ARABIC_DIGIT_MAP[ch] ?? ch)
    .join('')
    .replace(/٫|,/g, '.');

  let result = '';
  let hasDot = false;
  for (let i = 0; i < converted.length; i++) {
    const ch = converted[i];
    if (ch >= '0' && ch <= '9') {
      result += ch;
    } else if (allowDecimal && ch === '.' && !hasDot) {
      hasDot = true;
      result += result.length === 0 ? '0.' : '.';
    }
  }
  return result;
}

export const NumericInput: React.FC<NumericInputProps> = ({
  value,
  onValueChange,
  allowDecimal = true,
  emptyValue = 0,
  min,
  max,
  onFocus,
  onBlur,
  placeholder = '0',
  className = '',
  ...rest
}) => {
  const formatPropValue = (v: number | '' | undefined | null): string => {
    if (v === '' || v === undefined || v === null || Number.isNaN(Number(v))) {
      return '';
    }
    return String(v);
  };

  const [isFocused, setIsFocused] = useState(false);
  const [displayValue, setDisplayValue] = useState<string>(() => formatPropValue(value));

  useEffect(() => {
    if (!isFocused) {
      setDisplayValue(formatPropValue(value));
    }
  }, [value, isFocused]);

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(true);
    // Automatically clear zero on focus so user can type immediately without stuck "0"
    if (displayValue === '0' || displayValue === '0.0' || Number(displayValue) === 0) {
      setDisplayValue('');
    } else {
      // Select existing non-zero value for fast replacement
      requestAnimationFrame(() => {
        try {
          e.target.select();
        } catch {
          // Ignore selection errors on unsupported inputs
        }
      });
    }
    if (onFocus) onFocus(e);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = normalizeNumericDigits(e.target.value, allowDecimal);
    setDisplayValue(cleaned);

    if (cleaned === '') {
      onValueChange(emptyValue);
      return;
    }

    const parsed = parseFloat(cleaned);
    if (!Number.isNaN(parsed)) {
      let next = parsed;
      if (min !== undefined && next < min && cleaned.length >= String(min).length) {
        next = min;
      }
      if (max !== undefined && next > max) {
        next = max;
        setDisplayValue(String(max));
      }
      onValueChange(next);
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(false);
    if (displayValue.trim() === '' || Number.isNaN(parseFloat(displayValue))) {
      const fallback = min !== undefined && emptyValue < min ? min : emptyValue;
      setDisplayValue(String(fallback));
      onValueChange(fallback);
    } else {
      let parsed = parseFloat(displayValue);
      if (min !== undefined && parsed < min) parsed = min;
      if (max !== undefined && parsed > max) parsed = max;
      setDisplayValue(String(parsed));
      onValueChange(parsed);
    }
    if (onBlur) onBlur(e);
  };

  return (
    <input
      {...rest}
      type="text"
      inputMode={allowDecimal ? 'decimal' : 'numeric'}
      dir="ltr"
      value={displayValue}
      onFocus={handleFocus}
      onChange={handleChange}
      onBlur={handleBlur}
      placeholder={placeholder}
      className={className}
    />
  );
};
