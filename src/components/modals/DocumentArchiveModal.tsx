import React, { useState, useMemo } from 'react';
import {
  BranchItem,
  DocumentArchiveRecord,
  DocumentArchiveType,
  UserRole
} from '../../types';
import { DocumentCaptureField } from '../ui/DocumentCaptureField';
import { NumericInput } from '../ui/NumericInput';

interface DocumentArchiveModalProps {
  isOpen: boolean;
  onClose: () => void;
  documents: DocumentArchiveRecord[];
  branches: BranchItem[];
  selectedBranchId: string;
  currentUserRole: UserRole;
  recordedByName: string;
  onAddDocument: (doc: Omit<DocumentArchiveRecord, 'id' | 'createdAtIso'>) => void;
  onDeleteDocument?: (id: string) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const DOC_TYPES: DocumentArchiveType[] = [
  'فاتورة مبيعات يدوية',
  'فاتورة مشتريات',
  'مصروف تشغيلي',
  'سند إيداع بنكي'
];

export const DocumentArchiveModal: React.FC<DocumentArchiveModalProps> = ({
  isOpen,
  onClose,
  documents,
  branches,
  selectedBranchId,
  currentUserRole,
  recordedByName,
  onAddDocument,
  onDeleteDocument,
  onShowToast
}) => {
  const isAdmin = currentUserRole === 'admin';
  const lockedBranchId = !isAdmin && selectedBranchId && selectedBranchId !== 'all'
    ? selectedBranchId
    : '';

  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | DocumentArchiveType>('all');
  const [branchFilter, setBranchFilter] = useState<string>(lockedBranchId || 'all');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [lightboxDoc, setLightboxDoc] = useState<DocumentArchiveRecord | null>(null);

  // Quick Add Document Form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newDocType, setNewDocType] = useState<DocumentArchiveType>('فاتورة مبيعات يدوية');
  const [newTitle, setNewTitle] = useState('');
  const [newRefNumber, setNewRefNumber] = useState('');
  const [newPartyName, setNewPartyName] = useState('');
  const [newAmount, setNewAmount] = useState<number>(0);
  const [newDate, setNewDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newBranchId, setNewBranchId] = useState(lockedBranchId || branches[0]?.id || 'br-mabarzi-main');
  const [newNotes, setNewNotes] = useState('');
  const [newImageUrl, setNewImageUrl] = useState<string | null>(null);
  const [newSizeKB, setNewSizeKB] = useState<number | undefined>(undefined);

  const effectiveBranchFilter = lockedBranchId || branchFilter;

  const filteredDocs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return documents.filter((doc) => {
      if (effectiveBranchFilter !== 'all' && doc.branchId !== effectiveBranchFilter) {
        return false;
      }
      if (typeFilter !== 'all' && doc.docType !== typeFilter) {
        return false;
      }
      if (dateFilter && doc.date !== dateFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (doc.title || '').toLowerCase().includes(q) ||
        (doc.referenceNumber || '').toLowerCase().includes(q) ||
        (doc.partyName || '').toLowerCase().includes(q) ||
        (doc.branchName || '').toLowerCase().includes(q) ||
        (doc.notes || '').toLowerCase().includes(q)
      );
    });
  }, [documents, effectiveBranchFilter, typeFilter, dateFilter, searchTerm]);

  if (!isOpen) return null;

  const handleSaveNewDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newImageUrl) {
      onShowToast('يرجى التقاط صورة المستند بالكاميرا أو اختيارها من الاستوديو أولاً', 'error');
      return;
    }
    if (!newTitle.trim()) {
      onShowToast('يرجى كتابة عنوان أو بيان للمستند المؤرشف', 'error');
      return;
    }
    const targetBranchId = lockedBranchId || newBranchId || branches[0]?.id || 'br-mabarzi-main';
    const branchObj = branches.find((b) => b.id === targetBranchId) || branches[0];

    onAddDocument({
      docType: newDocType,
      title: newTitle.trim(),
      referenceNumber: newRefNumber.trim() || undefined,
      partyName: newPartyName.trim() || undefined,
      amountYER: newAmount > 0 ? newAmount : undefined,
      date: newDate || new Date().toISOString().slice(0, 10),
      branchId: branchObj?.id || targetBranchId,
      branchName: branchObj?.name || 'الفرع النشط',
      imageDataUrl: newImageUrl,
      sizeKB: newSizeKB,
      notes: newNotes.trim() || undefined,
      recordedBy: recordedByName || (isAdmin ? 'المدير / المحاسب' : 'موظف الفرع')
    });

    setNewTitle('');
    setNewRefNumber('');
    setNewPartyName('');
    setNewAmount(0);
    setNewNotes('');
    setNewImageUrl(null);
    setNewSizeKB(undefined);
    setShowAddForm(false);
    onShowToast('تم تصوير وأرشفة المستند بنجاح ✅', 'success');
  };

  const getDocTypeColor = (t: DocumentArchiveType) => {
    switch (t) {
      case 'فاتورة مبيعات يدوية':
        return 'bg-sky-500/15 text-sky-300 border-sky-500/35';
      case 'فاتورة مشتريات':
        return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35';
      case 'مصروف تشغيلي':
        return 'bg-rose-500/15 text-rose-300 border-rose-500/35';
      case 'سند إيداع بنكي':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/35';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      style={{ touchAction: 'pan-y' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-4xl bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl flex flex-col max-h-[94vh] overflow-hidden text-right"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Top Navigation Bar */}
        <div className="sticky top-0 z-30 bg-slate-900/98 backdrop-blur-md px-3.5 sm:px-5 py-3 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 shrink-0 cursor-pointer active:scale-95"
            >
              ← رجوع
            </button>
            <div className="min-w-0">
              <h3 className="font-black text-white text-xs sm:text-sm truncate">
                🗄️ الأرشيف المصور للمستندات
              </h3>
              <p className="text-[10px] text-slate-400 truncate">
                صور الفواتير اليدوية، المشتريات، المصروفات وسندات الإيداع ({filteredDocs.length})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-500 text-white text-[11px] font-bold cursor-pointer active:scale-95 whitespace-nowrap"
            >
              {showAddForm ? 'إخفاء النموذج' : '📷 تصوير مستند'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="w-8 h-8 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-black text-sm flex items-center justify-center cursor-pointer active:scale-95"
            >
              ×
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div
          className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-4 pb-24"
          style={{ touchAction: 'pan-y pinch-zoom', WebkitOverflowScrolling: 'touch' }}
        >
          {/* Optional Inline Quick Capture Form */}
          {showAddForm && (
            <form
              onSubmit={handleSaveNewDoc}
              className="bg-slate-950/90 border border-sky-500/40 rounded-2xl p-3.5 sm:p-4 space-y-3"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs font-black text-sky-300">📸 تصوير وأرشفة مستند جديد</span>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
                >
                  إلغاء
                </button>
              </div>

              <DocumentCaptureField
                imageUrl={newImageUrl}
                onImageChange={(url, kb) => {
                  setNewImageUrl(url);
                  setNewSizeKB(kb);
                }}
                onError={(msg) => onShowToast(msg, 'error')}
                accentColor="sky"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="block text-slate-300 font-bold mb-1">نوع المستند:</label>
                  <select
                    value={newDocType}
                    onChange={(e) => setNewDocType(e.target.value as DocumentArchiveType)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold"
                  >
                    {DOC_TYPES.map((dt) => (
                      <option key={dt} value={dt}>
                        {dt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">الفرع:</label>
                  <select
                    value={lockedBranchId || newBranchId}
                    disabled={!!lockedBranchId}
                    onChange={(e) => setNewBranchId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold disabled:opacity-70"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">عنوان / بيان المستند *:</label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="مثال: فاتورة دفترية رقم 412 / إشعار الكريمي"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">رقم الفاتورة / المرجع:</label>
                  <input
                    type="text"
                    value={newRefNumber}
                    onChange={(e) => setNewRefNumber(e.target.value)}
                    placeholder="INV-2026-104 أو KUR-981"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">العميل / المورد / الجهة:</label>
                  <input
                    type="text"
                    value={newPartyName}
                    onChange={(e) => setNewPartyName(e.target.value)}
                    placeholder="اسم العميل أو المورد"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-300 font-bold mb-1">المبلغ (ر.ي):</label>
                    <NumericInput
                      min={0}
                      value={newAmount}
                      onValueChange={setNewAmount}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-bold mb-1">التاريخ:</label>
                    <input
                      type="date"
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white font-mono"
                    />
                  </div>
                </div>
              </div>

              <div>
                <input
                  type="text"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="ملاحظات إضافية (اختياري)..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs cursor-pointer active:scale-98"
              >
                💾 حفظ المستند في الأرشيف المصور
              </button>
            </form>
          )}

          {/* Filters Bar */}
          <div className="bg-slate-950/75 border border-slate-800 rounded-2xl p-3 space-y-2.5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="🔍 بحث برقم الفاتورة، الاسم، المرجع..."
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
              />

              <select
                value={effectiveBranchFilter}
                disabled={!!lockedBranchId}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-bold disabled:opacity-70"
              >
                {!lockedBranchId && <option value="all">🏢 كافة الفروع</option>}
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
                {dateFilter && (
                  <button
                    type="button"
                    onClick={() => setDateFilter('')}
                    className="px-2.5 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                  >
                    الكل
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
              <button
                type="button"
                onClick={() => setTypeFilter('all')}
                className={`px-2.5 py-1.5 rounded-xl font-bold whitespace-nowrap shrink-0 cursor-pointer border ${
                  typeFilter === 'all'
                    ? 'bg-sky-600 text-white border-sky-500'
                    : 'bg-slate-900 text-slate-400 border-slate-800'
                }`}
              >
                الكل ({documents.filter((d) => effectiveBranchFilter === 'all' || d.branchId === effectiveBranchFilter).length})
              </button>
              {DOC_TYPES.map((dt) => (
                <button
                  key={dt}
                  type="button"
                  onClick={() => setTypeFilter(dt)}
                  className={`px-2.5 py-1.5 rounded-xl font-bold whitespace-nowrap shrink-0 cursor-pointer border ${
                    typeFilter === dt
                      ? 'bg-sky-600 text-white border-sky-500'
                      : 'bg-slate-900 text-slate-400 border-slate-800'
                  }`}
                >
                  {dt}
                </button>
              ))}
            </div>
          </div>

          {/* Archive Cards Grid */}
          {filteredDocs.length === 0 ? (
            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-8 text-center text-slate-400 space-y-2">
              <div className="text-3xl">🗄️</div>
              <p className="text-sm font-bold text-white">لا توجد مستندات مصورة مطابقة حالياً</p>
              <p className="text-xs text-slate-500">
                يمكنك تصوير الفواتير اليدوية وسندات الإيداع والمشتريات والمصروفات مباشرة من نماذجها أو عبر زر "📷 تصوير مستند" أعلاه.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="bg-slate-950/85 border border-slate-800 rounded-2xl p-3 flex flex-col gap-2.5 hover:border-sky-500/40 transition"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxDoc(doc)}
                    className="relative w-full h-36 rounded-xl overflow-hidden bg-slate-900 border border-slate-800 cursor-pointer group"
                  >
                    <img
                      src={doc.imageDataUrl}
                      alt={doc.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition"
                    />
                    <span
                      className={`absolute top-2 right-2 px-2 py-0.5 rounded-lg text-[10px] font-bold border backdrop-blur-sm ${getDocTypeColor(doc.docType)}`}
                    >
                      {doc.docType}
                    </span>
                  </button>

                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="font-bold text-white text-xs truncate">{doc.title}</div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400 gap-2">
                      <span className="truncate">{doc.branchName}</span>
                      <span className="font-mono shrink-0">{doc.date}</span>
                    </div>
                    {(doc.referenceNumber || doc.partyName) && (
                      <div className="text-[11px] text-sky-300 truncate">
                        {doc.referenceNumber ? `#${doc.referenceNumber}` : ''}{' '}
                        {doc.partyName ? `· ${doc.partyName}` : ''}
                      </div>
                    )}
                    {doc.amountYER !== undefined && doc.amountYER > 0 && (
                      <div className="text-xs font-mono font-black text-emerald-300">
                        {doc.amountYER.toLocaleString()} ر.ي
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setLightboxDoc(doc)}
                      className="flex-1 py-1.5 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/35 text-sky-200 font-bold cursor-pointer active:scale-95"
                    >
                      👁️ عرض الصورة
                    </button>
                    {isAdmin && onDeleteDocument && (
                      <button
                        type="button"
                        onClick={() => onDeleteDocument(doc.id)}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 font-bold cursor-pointer active:scale-95"
                        title="حذف من الأرشيف (للمدير فقط)"
                      >
                        🗑️
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Fullscreen Lightbox Preview Modal */}
      {lightboxDoc && (
        <div
          className="fixed inset-0 z-[70] bg-slate-950/95 flex flex-col"
          style={{ touchAction: 'pan-y' }}
          onClick={() => setLightboxDoc(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="sticky top-0 z-20 bg-slate-900/98 border-b border-slate-800 px-4 py-3 flex items-center justify-between gap-2 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxDoc(null)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-bold cursor-pointer active:scale-95"
            >
              ← رجوع
            </button>
            <div className="min-w-0 text-center">
              <div className="text-xs font-bold text-white truncate">{lightboxDoc.title}</div>
              <div className="text-[10px] text-slate-400 font-mono truncate">
                {lightboxDoc.docType} · {lightboxDoc.date} {lightboxDoc.referenceNumber ? `· #${lightboxDoc.referenceNumber}` : ''}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLightboxDoc(null)}
              className="w-8 h-8 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-200 font-black text-sm flex items-center justify-center cursor-pointer active:scale-95"
            >
              ×
            </button>
          </div>

          <div
            className="flex-1 overflow-auto p-3 flex flex-col items-center justify-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightboxDoc.imageDataUrl}
              alt={lightboxDoc.title}
              className="max-w-full max-h-[76vh] rounded-2xl border border-slate-700 shadow-2xl object-contain bg-white"
            />
            <div className="text-xs text-slate-300 bg-slate-900/90 border border-slate-800 rounded-xl px-4 py-2 flex flex-wrap items-center gap-3">
              <span>🏢 {lightboxDoc.branchName}</span>
              {lightboxDoc.partyName && <span>👤 {lightboxDoc.partyName}</span>}
              {lightboxDoc.amountYER ? <span>💰 {lightboxDoc.amountYER.toLocaleString()} ر.ي</span> : null}
              <span>📝 بواسطة: {lightboxDoc.recordedBy}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
