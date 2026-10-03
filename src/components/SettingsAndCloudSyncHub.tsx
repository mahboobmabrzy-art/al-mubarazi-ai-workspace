import React, { useState, useEffect } from 'react';
import {
  BranchInfo,
  SystemUserRole,
  BranchOrder,
  ShiftCashClearance
} from '../types';
import {
  getStoredGlobalSheetsConfig,
  saveGlobalSheetsConfig,
  getBranchSheetsConfig,
  saveBranchSheetsConfig,
  testGoogleSheetsConnection,
  batchSyncOrdersToGoogleSheets,
  getStoredSyncLogs,
  addSyncLog,
  extractSpreadsheetId,
  GlobalSheetsConfig,
  BranchSheetsConfig,
  SyncActivityLog
} from '../services/service';
import {
  FileSpreadsheet,
  Settings,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Key,
  Link,
  RefreshCw,
  ExternalLink,
  Copy,
  Check,
  Save,
  Building2,
  Sliders,
  Send,
  Database,
  History,
  Code,
  Zap,
  HelpCircle,
  Eye,
  EyeOff
} from 'lucide-react';

interface SettingsAndCloudSyncHubProps {
  currentUserType: SystemUserRole;
  branches: BranchInfo[];
  orders?: BranchOrder[];
  shiftClearances?: ShiftCashClearance[];
}

export const SettingsAndCloudSyncHub: React.FC<SettingsAndCloudSyncHubProps> = ({
  currentUserType,
  branches,
  orders = [],
  shiftClearances = []
}) => {
  const [globalConfig, setGlobalConfig] = useState<GlobalSheetsConfig>(getStoredGlobalSheetsConfig());
  const [selectedBranchTab, setSelectedBranchTab] = useState<string>(
    branches[0]?.name || 'الفرع الرئيسي (شارع الزبيري)'
  );
  const [currentBranchConfig, setCurrentBranchConfig] = useState<BranchSheetsConfig>(
    getBranchSheetsConfig(branches[0]?.name || 'الفرع الرئيسي (شارع الزبيري)')
  );

  const [showApiKey, setShowApiKey] = useState(false);
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    message: string;
    responseTimeMs?: number;
  } | null>(null);

  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showScriptHelper, setShowScriptHelper] = useState(false);
  const [syncLogs, setSyncLogs] = useState<SyncActivityLog[]>(getStoredSyncLogs());

  // Reload branch config when tab changes
  useEffect(() => {
    setCurrentBranchConfig(getBranchSheetsConfig(selectedBranchTab));
    setTestResult(null);
  }, [selectedBranchTab]);

  const handleSaveGlobalConfig = () => {
    saveGlobalSheetsConfig(globalConfig);
    setSyncStatusMsg('تم حفظ الإعدادات العامة بنجاح!');
    setTimeout(() => setSyncStatusMsg(null), 3000);
  };

  const handleSaveBranchConfig = () => {
    saveBranchSheetsConfig(selectedBranchTab, currentBranchConfig);
    // update global state copy
    setGlobalConfig((prev) => ({
      ...prev,
      branchConfigs: {
        ...prev.branchConfigs,
        [selectedBranchTab]: currentBranchConfig
      }
    }));
    setSyncStatusMsg(`تم حفظ إعدادات جدول [${selectedBranchTab}] بنجاح!`);
    setTimeout(() => setSyncStatusMsg(null), 3000);
  };

  const handleTestConnection = async () => {
    setIsTestingConnection(true);
    setTestResult(null);

    const apiKeyToUse = currentBranchConfig.apiKey || globalConfig.globalApiKey;
    const res = await testGoogleSheetsConnection(
      apiKeyToUse,
      currentBranchConfig.spreadsheetUrl,
      selectedBranchTab
    );

    setTestResult(res);
    setIsTestingConnection(false);
    setSyncLogs(getStoredSyncLogs());
  };

  const handleBatchSyncAll = async () => {
    setIsSyncingAll(true);
    setSyncStatusMsg('جاري ترحيل كافة الفواتير والعهد إلى Google Sheets...');

    const res = await batchSyncOrdersToGoogleSheets(orders, selectedBranchTab);
    setIsSyncingAll(false);
    setSyncStatusMsg(res.message);
    setSyncLogs(getStoredSyncLogs());
    setTimeout(() => setSyncStatusMsg(null), 4500);
  };

  const copyToClipboard = (text: string, keyName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(keyName);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const isAlmubarazi = currentUserType === 'almubarazi_admin';

  const appsScriptCode = `// كود Google Apps Script لمركز المبرزي للبصريات والسمعيات
function doPost(e) {
  try {
    var params = JSON.parse(e.postData.contents);
    var spreadsheet = SpreadsheetApp.openById(params.spreadsheetId || "${currentBranchConfig.spreadsheetId}");
    var sheet = spreadsheet.getSheetByName(params.sheetName) || spreadsheet.insertSheet(params.sheetName);
    
    var data = params.data;
    var keys = Object.keys(data);
    
    // كتابة الهيدر إذا كان الشيت جديداً
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(keys);
      sheet.getRange(1, 1, 1, keys.length).setFontWeight("bold").setBackground("#0d9488").setFontColor("#ffffff");
    }
    
    var rowValues = keys.map(function(k) { return data[k]; });
    sheet.appendRow(rowValues);
    
    return ContentService.createTextOutput(JSON.stringify({ status: "success", row: sheet.getLastRow() }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ status: "error", message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}`;

  return (
    <div className="py-6 px-4 max-w-7xl mx-auto space-y-8">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-teal-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <FileSpreadsheet className="w-4 h-4" />
            <span>بوابة الربط السحابي مع Google Sheets API وإعدادات الفروع</span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-white tracking-tight">
            إعدادات الـ API Key وتخصيص جداول الفروع والأتمتة
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            إدارة مفاتيح API الخاصة بجوجل شيت، وتعيين رابط جدول Google مخصص لكل فرع لترحيل فواتير المبيعات، ومطالبات التأمين، ومحاضر إخلاء العهد النقدية آلياً.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {syncStatusMsg && (
            <div className="px-3.5 py-1.5 rounded-xl bg-emerald-950/80 border border-emerald-700 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 animate-pulse">
              <CheckCircle2 className="w-4 h-4" />
              <span>{syncStatusMsg}</span>
            </div>
          )}

          <button
            onClick={handleBatchSyncAll}
            disabled={isSyncingAll}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncingAll ? 'animate-spin' : ''}`} />
            <span>{isSyncingAll ? 'جاري الترحيل...' : 'ترحيل مبيعات الفرع إلى Google Sheets'}</span>
          </button>
        </div>
      </div>

      {/* Global API Key & Webhook Section */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-5 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5 text-white font-display font-bold text-base">
            <Key className="w-5 h-5 text-teal-400" />
            <span>المفتاح العام (Google Sheets API Key / Webhook URL)</span>
          </div>
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-teal-950 text-teal-300 border border-teal-800 font-mono-numbers">
            إعدادات مركزية
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1 flex items-center justify-between">
              <span>Google API Key (مفتاح الـ API الرئيسي):</span>
              <button
                type="button"
                onClick={() => setShowApiKey(!showApiKey)}
                className="text-slate-400 hover:text-teal-300 text-[11px] flex items-center gap-1"
              >
                {showApiKey ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                <span>{showApiKey ? 'إخفاء' : 'إظهار'}</span>
              </button>
            </label>
            <div className="relative">
              <input
                type={showApiKey ? 'text' : 'password'}
                value={globalConfig.globalApiKey}
                onChange={(e) =>
                  setGlobalConfig({ ...globalConfig, globalApiKey: e.target.value })
                }
                placeholder="AIzaSy..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-teal-300 font-mono text-xs focus:outline-none focus:border-teal-500"
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              يستخدم للمصادقة المباشرة مع Google Sheets API v4
            </p>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">
              Google Apps Script Webhook URL (رابط ويب هوك الترحيل التلقائي):
            </label>
            <input
              type="text"
              value={globalConfig.globalWebhookUrl}
              onChange={(e) =>
                setGlobalConfig({ ...globalConfig, globalWebhookUrl: e.target.value })
              }
              placeholder="https://script.google.com/macros/s/.../exec"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-mono text-xs focus:outline-none focus:border-teal-500"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              نقطة النهاية السحابية لإدراج الصفوف تلقائياً بدون حظر CORS
            </p>
          </div>
        </div>

        {/* Automatic Export Rules */}
        <div className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800/80 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="flex items-center gap-2.5 cursor-pointer text-xs text-slate-300 hover:text-white">
            <input
              type="checkbox"
              checked={globalConfig.autoSyncSales}
              onChange={(e) =>
                setGlobalConfig({ ...globalConfig, autoSyncSales: e.target.checked })
              }
              className="rounded accent-teal-500 w-4 h-4 cursor-pointer"
            />
            <span>ترحيل فواتير المبيعات فور حفظها (POS)</span>
          </label>

          <label className="flex items-center gap-2.5 cursor-pointer text-xs text-slate-300 hover:text-white">
            <input
              type="checkbox"
              checked={globalConfig.autoSyncClearances}
              onChange={(e) =>
                setGlobalConfig({ ...globalConfig, autoSyncClearances: e.target.checked })
              }
              className="rounded accent-teal-500 w-4 h-4 cursor-pointer"
            />
            <span>ترحيل إخلاء العهدة عند اعتماد المشرف</span>
          </label>

          <label className="flex items-center gap-2.5 cursor-pointer text-xs text-slate-300 hover:text-white">
            <input
              type="checkbox"
              checked={globalConfig.autoSyncExpenses}
              onChange={(e) =>
                setGlobalConfig({ ...globalConfig, autoSyncExpenses: e.target.checked })
              }
              className="rounded accent-teal-500 w-4 h-4 cursor-pointer"
            />
            <span>ترحيل المصروفات وسندات الموردين</span>
          </label>
        </div>

        <div className="flex items-center justify-between pt-2">
          <button
            onClick={() => setShowScriptHelper(!showScriptHelper)}
            className="text-xs text-teal-400 hover:underline flex items-center gap-1.5"
          >
            <Code className="w-4 h-4" />
            <span>{showScriptHelper ? 'إخفاء كود Apps Script' : 'عرض كود Google Apps Script لنسخه'}</span>
          </button>

          <button
            onClick={handleSaveGlobalConfig}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-teal-300 text-xs font-bold transition-colors flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            <span>حفظ الإعدادات العامة</span>
          </button>
        </div>

        {/* Collapsible Apps Script Helper */}
        {showScriptHelper && (
          <div className="p-4 bg-slate-950 rounded-2xl border border-teal-900/60 space-y-2 mt-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-teal-300 flex items-center gap-1.5">
                <Code className="w-4 h-4" />
                كود Google Apps Script الجاهز للربط:
              </span>
              <button
                onClick={() => copyToClipboard(appsScriptCode, 'script')}
                className="px-2.5 py-1 rounded-lg bg-teal-950 text-teal-300 border border-teal-800 text-[11px] font-semibold flex items-center gap-1 hover:bg-teal-900"
              >
                {copiedKey === 'script' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'script' ? 'تم النسخ!' : 'نسخ الكود'}</span>
              </button>
            </div>
            <pre className="text-[11px] font-mono text-slate-300 bg-slate-900/90 p-3 rounded-xl overflow-x-auto border border-slate-800">
              {appsScriptCode}
            </pre>
            <p className="text-[11px] text-slate-400">
              📌 الصق هذا الكود في <strong>Extensions {'>'} Apps Script</strong> داخل جدول Google، ثم اضغط <strong>Deploy {'>'} New Deployment {'>'} Web app</strong> وحدد Who has access: <strong>Anyone</strong>.
            </p>
          </div>
        )}
      </div>

      {/* Per-Branch Google Sheets Configurator (Core User Requirement) */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-6 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2 text-emerald-400 font-display font-bold text-base">
              <Building2 className="w-5 h-5 text-emerald-400" />
              <span>جداول Google Sheets المخصصة لكل فرع من فروع المركز</span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              حدد لكل فرع جدولاً خاصاً به في Google Drive لعزل القيود وتنظيم الدفاتر
            </p>
          </div>

          {/* Branch Tabs Selector */}
          <div className="flex items-center gap-1.5 overflow-x-auto bg-slate-950 p-1.5 rounded-2xl border border-slate-800 text-xs">
            {branches.map((b) => (
              <button
                key={b.id}
                onClick={() => setSelectedBranchTab(b.name)}
                className={`px-3.5 py-1.5 rounded-xl font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                  selectedBranchTab === b.name
                    ? 'bg-teal-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
              >
                <span>{b.name}</span>
                {b.isMainBranch && <span className="text-[10px]">⭐</span>}
              </button>
            ))}
          </div>
        </div>

        {/* Selected Branch Details Form */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main Inputs (2 Columns) */}
          <div className="lg:col-span-2 space-y-4 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1 flex items-center justify-between">
                <span>رابط جدول Google المخصص لـ ({selectedBranchTab}):</span>
                {currentBranchConfig.spreadsheetId && (
                  <span className="text-[11px] font-mono text-teal-400 bg-teal-950/60 px-2 py-0.5 rounded-md border border-teal-800/80">
                    ID: {currentBranchConfig.spreadsheetId}
                  </span>
                )}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={currentBranchConfig.spreadsheetUrl}
                  onChange={(e) => {
                    const newUrl = e.target.value;
                    setCurrentBranchConfig({
                      ...currentBranchConfig,
                      spreadsheetUrl: newUrl,
                      spreadsheetId: extractSpreadsheetId(newUrl)
                    });
                  }}
                  placeholder="https://docs.google.com/spreadsheets/d/1AlMubarazi.../edit"
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-mono text-xs focus:outline-none focus:border-teal-500"
                />
                <a
                  href={currentBranchConfig.spreadsheetUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-teal-300 font-semibold flex items-center gap-1.5 transition-colors shrink-0"
                  title="فتح الجدول في نافذة جديدة"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span className="hidden sm:inline">فتح الجدول</span>
                </a>
              </div>
            </div>

            {/* Custom Sheet Tab Names for this Branch */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-400 mb-1">اسم شيت فواتير المبيعات:</label>
                <input
                  type="text"
                  value={currentBranchConfig.salesSheetName}
                  onChange={(e) =>
                    setCurrentBranchConfig({
                      ...currentBranchConfig,
                      salesSheetName: e.target.value
                    })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-semibold focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">اسم شيت إخلاء العهد:</label>
                <input
                  type="text"
                  value={currentBranchConfig.clearanceSheetName}
                  onChange={(e) =>
                    setCurrentBranchConfig({
                      ...currentBranchConfig,
                      clearanceSheetName: e.target.value
                    })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-semibold focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">اسم شيت المصروفات:</label>
                <input
                  type="text"
                  value={currentBranchConfig.expensesSheetName}
                  onChange={(e) =>
                    setCurrentBranchConfig({
                      ...currentBranchConfig,
                      expensesSheetName: e.target.value
                    })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-semibold focus:outline-none focus:border-teal-500"
                />
              </div>
            </div>

            {/* Optional Branch Specific Webhook Override */}
            <div>
              <label className="block text-slate-400 mb-1">
                رابط Webhook مخصص لهذا الفرع (اختياري - يترك فارغاً لاستخدام العام):
              </label>
              <input
                type="text"
                value={currentBranchConfig.webhookUrl}
                onChange={(e) =>
                  setCurrentBranchConfig({
                    ...currentBranchConfig,
                    webhookUrl: e.target.value
                  })
                }
                placeholder="https://script.google.com/macros/s/.../exec"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-300 font-mono text-xs focus:outline-none focus:border-teal-500"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                onClick={handleTestConnection}
                disabled={isTestingConnection}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-teal-300 font-bold text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <Zap className={`w-4 h-4 ${isTestingConnection ? 'animate-pulse text-amber-400' : ''}`} />
                <span>{isTestingConnection ? 'جاري فحص الاتصال...' : 'فحص الاتصال بالجدول'}</span>
              </button>

              <button
                onClick={handleSaveBranchConfig}
                className="px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors shadow-sm"
              >
                <Save className="w-4 h-4" />
                <span>حفظ إعدادات فرع ({selectedBranchTab})</span>
              </button>
            </div>

            {/* Test Result Indicator */}
            {testResult && (
              <div
                className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
                  testResult.success
                    ? 'bg-emerald-950/60 border-emerald-700 text-emerald-200'
                    : 'bg-rose-950/60 border-rose-700 text-rose-200'
                }`}
              >
                {testResult.success ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-bold">{testResult.message}</div>
                  {testResult.responseTimeMs !== undefined && (
                    <span className="text-[11px] opacity-80 block mt-0.5 font-mono">
                      زمن الاستجابة: {testResult.responseTimeMs} ملي ثانية · جاهز للمزامنة الفورية
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Branch Status Card */}
          <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <span className="font-bold text-white">حالة الربط والبيانات</span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800 text-[11px] font-semibold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>{currentBranchConfig.status}</span>
              </span>
            </div>

            <div className="space-y-2.5 font-mono-numbers text-slate-300">
              <div className="flex justify-between">
                <span className="text-slate-500 font-sans">آخر مزامنة ناجحة:</span>
                <span className="font-bold text-teal-300">{currentBranchConfig.lastSyncTimestamp}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-sans">إجمالي القيود المرحلة:</span>
                <span className="font-bold text-white">{currentBranchConfig.totalSyncedRows} صف</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-sans">المزامنة التلقائية:</span>
                <span className="text-emerald-400 font-semibold">مفعلة (Real-time)</span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800/80 space-y-2">
              <span className="text-slate-400 block text-[11px]">أعمدة الجدول المعتمدة:</span>
              <div className="flex flex-wrap gap-1 text-[10px]">
                {['رقم الفاتورة', 'العميل', 'المبلغ', 'التأمين', 'تحمل كاش', 'السند المحاسبي'].map((col) => (
                  <span key={col} className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400">
                    {col}
                  </span>
                ))}
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Sync Activity & Audit Logs */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-white font-display font-bold text-base">
            <History className="w-5 h-5 text-teal-400" />
            <span>سجل عمليات المزامنة والتصدير المباشر (Audit Log)</span>
          </div>
          <span className="text-xs font-mono text-slate-400 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
            {syncLogs.length} سجل مزامنة
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2.5 px-3">الوقت</th>
                <th className="py-2.5 px-3">الفرع</th>
                <th className="py-2.5 px-3">النوع</th>
                <th className="py-2.5 px-3">الكود / المرجع</th>
                <th className="py-2.5 px-3">التفاصيل</th>
                <th className="py-2.5 px-3">الشيت المستهدف</th>
                <th className="py-2.5 px-3 text-center">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300 font-mono-numbers">
              {syncLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-2.5 px-3 font-sans text-slate-400 whitespace-nowrap">{log.timestamp}</td>
                  <td className="py-2.5 px-3 font-sans font-semibold text-white whitespace-nowrap">{log.branchName}</td>
                  <td className="py-2.5 px-3 font-sans">
                    <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-teal-300 text-[11px]">
                      {log.actionType}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-teal-400">{log.recordCode}</td>
                  <td className="py-2.5 px-3 font-sans text-slate-300">{log.details}</td>
                  <td className="py-2.5 px-3 font-mono text-xs text-slate-400">{log.destinationSheet}</td>
                  <td className="py-2.5 px-3 text-center">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800 text-[10px] font-semibold">
                      {log.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
