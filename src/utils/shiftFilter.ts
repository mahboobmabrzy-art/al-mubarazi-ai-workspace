/**
 * shiftFilter.ts
 * أدوات تصفية الحركات اليومية وعزل الوردية النشطة لموظف المبيعات
 * تضمن تصفير واجهة موظف المبيعات فوراً بعد إغلاق الدوام مع بقاء كامل الأرشيف للمدير
 */

export interface ShiftTimestampedRecord {
  id?: string;
  date?: string;
  createdAt?: string;
  createdAtIso?: string;
}

const MIN_VALID_EPOCH_MS = 1577836800000; // 2020-01-01T00:00:00.000Z

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * استخراج الطابع الزمني الدقيق للسجل (ms) بالاعتماد على createdAtIso أو معرف Timestamp
 */
export function getRecordTimestampMs(record: ShiftTimestampedRecord): number {
  if (record.createdAtIso) {
    const parsed = Date.parse(record.createdAtIso);
    if (!Number.isNaN(parsed) && parsed >= MIN_VALID_EPOCH_MS) {
      return parsed;
    }
  }

  if (record.id) {
    const match = record.id.match(/(\d{13})/);
    if (match && match[1]) {
      const ts = Number(match[1]);
      if (!Number.isNaN(ts) && ts >= MIN_VALID_EPOCH_MS) {
        return ts;
      }
    }
  }

  return 0;
}

/**
 * استخراج تاريخ السجل بصيغة YYYY-MM-DD إن توفر
 */
export function getRecordIsoDate(record: ShiftTimestampedRecord): string {
  if (record.createdAtIso && /^\d{4}-\d{2}-\d{2}/.test(record.createdAtIso)) {
    return record.createdAtIso.slice(0, 10);
  }
  if (record.date && /^\d{4}-\d{2}-\d{2}/.test(record.date)) {
    return record.date.slice(0, 10);
  }
  if (record.createdAt && /^\d{4}-\d{2}-\d{2}/.test(record.createdAt)) {
    return record.createdAt.slice(0, 10);
  }
  return '';
}

/**
 * تحديد ما إذا كان السجل تابعاً للوردية اليومية المفتوحة حالياً
 * - يستبعد السجلات المؤرشفة قبل آخر إغلاق دوام (shiftCutoffAt)
 * - يستبعد السجلات التاريخية من أيام سابقة في وضع موظف المبيعات
 */
export function isRecordInActiveShift(
  record: ShiftTimestampedRecord,
  shiftCutoffAt: string | null | undefined,
  todayStr: string = getTodayIsoDate()
): boolean {
  const recDate = getRecordIsoDate(record);
  const recTs = getRecordTimestampMs(record);

  if (shiftCutoffAt) {
    const cutoffMs = Date.parse(shiftCutoffAt);
    if (!Number.isNaN(cutoffMs)) {
      if (recTs <= 0 || recTs <= cutoffMs) {
        return false;
      }
    }
  }

  // Always isolate sales shift strictly to today's operations
  if (recDate && recDate !== todayStr) {
    return false;
  }

  // If no explicit date on record and no cutoff yet, require a live epoch timestamp from today
  if (!recDate) {
    if (recTs <= 0) return false;
    const d = new Date(recTs);
    const tsDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return tsDate === todayStr;
  }

  return true;
}

export function filterRecordsForActiveShift<T extends ShiftTimestampedRecord>(
  items: T[],
  shiftCutoffAt: string | null | undefined,
  todayStr: string = getTodayIsoDate()
): T[] {
  return items.filter((item) => isRecordInActiveShift(item, shiftCutoffAt, todayStr));
}
