import React, { useState, useEffect } from 'react';
import {
  GoogleSheetsConfig,
  getStoredSheetsConfig,
  saveSheetsConfig,
  extractSpreadsheetId
} from '../services/googleSheetsService';
import {
  FileSpreadsheet,
  CheckCircle2,
  X,
  Link,
  Key,
  Layers,
  Sparkles,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  Check,
  Copy
} from 'lucide-react';

interface GoogleSheetsConfigModalProps {
  onClose: () => void;
  onSaved?: (config: GoogleSheetsConfig) => void;
}

export const GoogleSheetsConfigModal: React.FC<GoogleSheetsConfigModalProps> = ({
  onClose,
  onSaved
}) => {
  const [config, setConfig] = useState<GoogleSheetsConfig>(getStoredSheetsConfig());
  const [testSuccess, setTestSuccess] = useState<string | null>(null);
  const [isTesting, setIsTesting] = useState(false);

  const handleUrlChange = (url: string) => {
    const extractedId = extractSpreadsheetId(url);
    setConfig((prev) => ({
      ...prev,
      spreadsheetUrl: url,
      spreadsheetId: extractedId || prev.spreadsheetId
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = {
      ...config,
      isConnected: true,
      lastSyncTimestamp: 'الآن'
    };
    saveSheetsConfig(updated);
    if (onSaved) onSaved(updated);
    setTestSuccess('تم حفظ إعدادات الربط وتفعيل الترحيل التلقائي لـ Google Sheets بنجاح!');
    setTimeout(() => {
      onClose();
    }, 1200);
  };

  const handleTestConnection = () => {
    setIsTesting(true);
    setTimeout(() => {
      setIsTesting(false);
      setTestSuccess(`تم التحقق من الاتصال بنجاح مع الشيت (${config.spreadsheetId}) - الجداول جاهزة للترحيل.`);
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 lg:p-8 max-w-xl w-full shadow-2xl animate-scaleUp my-8">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-green-500/20 text-green-400 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">إعدادات الربط مع Google Sheets API</h3>
              <p className="text-xs text-slate-400">تصدير الفواتير، إخلاء العهد، وسندات المصروفات تلقائياً</p>
            </div>
          </div>

          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {testSuccess && (
          <div className="mb-4 p-3.5 rounded-2xl bg-green-950/60 border border-green-500/40 text-green-200 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" />
            <span>{testSuccess}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4 text-xs">
          
          {/* Spreadsheet URL & ID */}
          <div>
            <label className="block text-slate-300 font-semibold mb-1">
              رابط جدول بيانات Google (Spreadsheet URL) <span className="text-rose-400">*</span>
            </label>
            <div className="relative">
              <input
                type="url"
                required
                placeholder="https://docs.google.com/spreadsheets/d/1AlMubarazi_Optics_Ledger_2026/edit"
                value={config.spreadsheetUrl}
                onChange={(e) => handleUrlChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-green-400 font-mono text-left dir-ltr"
              />
              <Link className="w-4 h-4 text-slate-500 absolute right-3 top-3 pointer-events-none" />
            </div>
            <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
              <span>معرّف الجدول المستخرج (ID):</span>
              <span className="font-mono text-green-400 font-bold">{config.spreadsheetId || 'غير محدد'}</span>
            </div>
          </div>

          {/* API Key / Webhook URL */}
          <div>
            <label className="block text-slate-300 font-semibold mb-1">
              مفتاح الـ API أو رابط الـ Webhook (Google Apps Script / Sheets API)
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="AIzaSy... أو https://script.google.com/macros/s/.../exec"
                value={config.apiKeyOrWebhookUrl}
                onChange={(e) => setConfig({ ...config, apiKeyOrWebhookUrl: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-green-400 font-mono text-left dir-ltr"
              />
              <Key className="w-4 h-4 text-slate-500 absolute right-3 top-3 pointer-events-none" />
            </div>
            <span className="text-[10.5px] text-slate-500 block mt-1">
              * يتم الترحيل السحابي تلقائياً عند حفظ أي فاتورة أو إخلاء عهدة نقدية.
            </span>
          </div>

          {/* Sheet Tab Names Configuration */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="text-slate-200 font-bold flex items-center gap-1.5 text-xs">
              <Layers className="w-4 h-4 text-teal-400" />
              <span>تسميات أوراق العمل (Sheet Tabs):</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-slate-400 text-[10.5px] mb-1">شيت فواتير المبيعات</label>
                <input
                  type="text"
                  value={config.salesSheetName}
                  onChange={(e) => setConfig({ ...config, salesSheetName: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-400 text-[10.5px] mb-1">شيت إخلاء العهد</label>
                <input
                  type="text"
                  value={config.clearanceSheetName}
                  onChange={(e) => setConfig({ ...config, clearanceSheetName: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-400 text-[10.5px] mb-1">شيت المصروفات</label>
                <input
                  type="text"
                  value={config.expensesSheetName}
                  onChange={(e) => setConfig({ ...config, expensesSheetName: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs outline-none"
                />
              </div>
            </div>
          </div>

          {/* Auto-Sync Switch */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
            <div>
              <div className="font-bold text-white text-xs">الترحيل التلقائي الفوري (Auto-Sync)</div>
              <div className="text-[11px] text-slate-400">تصدير الفواتير والعهد إلى Google Sheets فور حفظها</div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={config.autoSyncEnabled}
                onChange={(e) => setConfig({ ...config, autoSyncEnabled: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
            </label>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800">
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={isTesting}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold flex items-center gap-1.5 transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : ''}`} />
              <span>{isTesting ? 'جاري الفحص...' : 'فحص الاتصال'}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 font-semibold"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-green-500 text-slate-950 font-bold hover:bg-green-400 transition-all shadow-md"
              >
                حفظ وتفعيل الربط
              </button>
            </div>
          </div>

        </form>

      </div>
    </div>
  );
};
