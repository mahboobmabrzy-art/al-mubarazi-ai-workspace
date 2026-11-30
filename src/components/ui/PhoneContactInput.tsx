import React, { useMemo, useState } from 'react';
import { storageService } from '../../services/storageService';

export interface SavedContactOption {
  id?: string;
  name: string;
  phone: string;
  label?: string;
}

interface PhoneContactInputProps {
  value: string;
  onChange: (phone: string) => void;
  onSelectContact?: (contact: { name: string; phone: string }) => void;
  savedContacts?: SavedContactOption[];
  placeholder?: string;
  required?: boolean;
  className?: string;
  theme?: 'dark' | 'light';
  id?: string;
  onToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const normalizeDigits = (raw: string): string => {
  const arabicIndic = '٠١٢٣٤٥٦٧٨٩';
  const easternArabic = '۰۱۲۳۴۵۶۷۸۹';
  return raw
    .replace(/[٠-٩]/g, (d) => String(arabicIndic.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(easternArabic.indexOf(d)));
};

const cleanPickedPhone = (raw: string): string => {
  const normalized = normalizeDigits(raw).replace(/[\s\-().]/g, '');
  if (normalized.startsWith('+967') && normalized.length > 9) {
    return normalized.slice(4);
  }
  if (normalized.startsWith('00967') && normalized.length > 10) {
    return normalized.slice(5);
  }
  return normalized.replace(/[^\d+]/g, '');
};

export const PhoneContactInput: React.FC<PhoneContactInputProps> = ({
  value,
  onChange,
  onSelectContact,
  savedContacts,
  placeholder = '770000000',
  required = false,
  className,
  theme = 'dark',
  id,
  onToast
}) => {
  const [showSavedList, setShowSavedList] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [pickerNotice, setPickerNotice] = useState<string | null>(null);

  const supportsContactPicker =
    typeof navigator !== 'undefined' &&
    'contacts' in navigator &&
    typeof window !== 'undefined' &&
    'ContactsManager' in window;

  const aggregatedContacts = useMemo<SavedContactOption[]>(() => {
    if (!showSavedList) return [];
    const seen = new Set<string>();
    const list: SavedContactOption[] = [];

    const pushItem = (item: SavedContactOption) => {
      const cleanPhone = cleanPickedPhone(item.phone || '');
      if (!cleanPhone) return;
      const key = `${cleanPhone}-${(item.name || '').trim()}`;
      if (seen.has(key)) return;
      seen.add(key);
      list.push({ ...item, phone: cleanPhone });
    };

    (savedContacts || []).forEach(pushItem);

    try {
      storageService.getCustomers().forEach((c) => {
        if (c.phone) {
          pushItem({
            id: c.id,
            name: c.name,
            phone: c.phone,
            label: c.groupName ? `عميل • ${c.groupName}` : 'عميل'
          });
        }
      });
      storageService.getSuppliers().forEach((s) => {
        if (s.phone) {
          pushItem({
            id: s.id,
            name: s.name,
            phone: s.phone,
            label: s.category ? `مورد • ${s.category}` : 'مورد'
          });
        }
      });
      storageService.getStaff().forEach((st) => {
        if (st.phone) {
          pushItem({
            id: st.id,
            name: st.name,
            phone: st.phone,
            label: st.roleLabel || 'موظف'
          });
        }
      });
    } catch {
      // Safe fallback when storage is unavailable
    }

    return list;
  }, [showSavedList, savedContacts]);

  const filteredContacts = useMemo(() => {
    const q = normalizeDigits(searchQuery.trim()).toLowerCase();
    if (!q) return aggregatedContacts.slice(0, 25);
    return aggregatedContacts
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          (c.label && c.label.toLowerCase().includes(q))
      )
      .slice(0, 25);
  }, [aggregatedContacts, searchQuery]);

  const handleOpenDeviceContacts = async () => {
    const nav = navigator as Navigator & {
      contacts?: {
        select: (
          props: Array<'name' | 'tel'>,
          opts?: { multiple?: boolean }
        ) => Promise<Array<{ name?: string[]; tel?: string[] }>>;
      };
    };

    if (supportsContactPicker && nav.contacts && typeof nav.contacts.select === 'function') {
      try {
        const picked = await nav.contacts.select(['name', 'tel'], { multiple: false });
        if (picked && picked.length > 0) {
          const first = picked[0];
          const pickedPhone = cleanPickedPhone(first.tel?.[0] || '');
          const pickedName = (first.name?.[0] || '').trim();
          if (pickedPhone) {
            onChange(pickedPhone);
            if (onSelectContact) {
              onSelectContact({ name: pickedName, phone: pickedPhone });
            }
            setPickerNotice(null);
            setShowSavedList(false);
            onToast?.(
              pickedName
                ? `📇 تم اختيار جهة الاتصال: ${pickedName} (${pickedPhone})`
                : `📇 تم إدراج الرقم: ${pickedPhone}`,
              'success'
            );
            return;
          }
        }
      } catch {
        // User cancelled or browser rejected picker -> fall back gracefully to saved list
      }
    }

    setPickerNotice(
      supportsContactPicker
        ? 'اختر من الأرقام المحفوظة سابقاً أو أعد المحاولة من جهات اتصال الجهاز'
        : 'المتصفح الحالي لا يدعم سجل هاتف الجهاز مباشرة — اختر من قائمة الأرقام المحفوظة'
    );
    setShowSavedList(true);
  };

  const isLight = theme === 'light';

  const defaultInputClass = isLight
    ? 'w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none font-mono'
    : 'w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-sky-500 font-bold text-xs';

  return (
    <div className="relative space-y-1.5">
      <div className="flex items-stretch gap-1.5">
        <input
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required={required}
          value={value}
          onChange={(e) => onChange(normalizeDigits(e.target.value))}
          placeholder={placeholder}
          className={className ? `${className} flex-1 min-w-0` : `${defaultInputClass} flex-1 min-w-0`}
        />
        <button
          type="button"
          onClick={handleOpenDeviceContacts}
          title="اختيار رقم من جهات اتصال الجوال"
          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0 transition active:scale-95 whitespace-nowrap border ${
            isLight
              ? 'bg-teal-50 hover:bg-teal-100 text-teal-800 border-teal-300'
              : 'bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border-sky-500/30'
          }`}
        >
          <span>📇</span>
          <span className="hidden sm:inline">جهات الاتصال</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setPickerNotice(null);
            setShowSavedList((prev) => !prev);
          }}
          title="تعبئة سريعة من العملاء وجهات الاتصال المحفوظة"
          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0 transition active:scale-95 whitespace-nowrap border ${
            showSavedList
              ? isLight
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-emerald-600 text-white border-emerald-500'
              : isLight
              ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300'
              : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/30'
          }`}
        >
          <span>⚡</span>
          <span>المحفوظة</span>
        </button>
      </div>

      {showSavedList && (
        <div
          className={`rounded-2xl border p-2.5 shadow-xl space-y-2 z-30 ${
            isLight
              ? 'bg-white border-slate-300 text-slate-900'
              : 'bg-slate-950 border-slate-700 text-white'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold">⚡ تعبئة سريعة من السجل المحفوظ</span>
            <button
              type="button"
              onClick={() => {
                setShowSavedList(false);
                setPickerNotice(null);
              }}
              className={`px-2 py-0.5 rounded-lg text-xs font-bold cursor-pointer ${
                isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
              }`}
            >
              ×
            </button>
          </div>

          {pickerNotice && (
            <div
              className={`text-[10px] px-2.5 py-1.5 rounded-xl border ${
                isLight
                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                  : 'bg-amber-950/50 border-amber-500/30 text-amber-300'
              }`}
            >
              {pickerNotice}
            </div>
          )}

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="🔍 ابحث بالاسم أو رقم الجوال..."
            className={`w-full rounded-xl px-2.5 py-1.5 text-xs outline-none border ${
              isLight
                ? 'bg-slate-50 border-slate-300 text-slate-900 focus:border-teal-500'
                : 'bg-slate-900 border-slate-700 text-white focus:border-sky-500'
            }`}
          />

          <div className="max-h-44 overflow-y-auto divide-y divide-slate-800/30 space-y-0.5">
            {filteredContacts.length === 0 ? (
              <div className="text-[11px] text-center py-3 text-slate-500">
                لا توجد أرقام محفوظة مطابقة
              </div>
            ) : (
              filteredContacts.map((c, idx) => (
                <button
                  key={`${c.id || c.phone}-${idx}`}
                  type="button"
                  onClick={() => {
                    onChange(c.phone);
                    onSelectContact?.({ name: c.name, phone: c.phone });
                    setShowSavedList(false);
                    setSearchQuery('');
                    setPickerNotice(null);
                  }}
                  className={`w-full text-right px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 transition cursor-pointer ${
                    isLight ? 'hover:bg-teal-50' : 'hover:bg-slate-800/80'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{c.name}</div>
                    {c.label && (
                      <div className={`text-[10px] truncate ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                        {c.label}
                      </div>
                    )}
                  </div>
                  <span
                    className={`font-mono text-xs font-bold shrink-0 ${
                      isLight ? 'text-teal-700' : 'text-sky-400'
                    }`}
                    dir="ltr"
                  >
                    {c.phone}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
