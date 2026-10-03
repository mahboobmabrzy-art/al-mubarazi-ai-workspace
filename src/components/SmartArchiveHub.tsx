import React, { useState, useRef } from 'react';
import {
  ArchivedDocument,
  ArchivedDocCategory,
  SupplierEntity,
  ExpenseEntity,
  SystemUserRole,
  ROLE_PERMISSIONS_CONFIG,
  EmployeeInfo
} from '../types';
import { GoogleSheetsConfigModal } from './GoogleSheetsConfigModal';
import {
  FolderArchive,
  Upload,
  Camera,
  Image as ImageIcon,
  CheckCircle2,
  Clock,
  DollarSign,
  FileSpreadsheet,
  Copy,
  Check,
  Search,
  Filter,
  Eye,
  Plus,
  Building2,
  Trash2,
  Share2,
  ShieldCheck,
  Lock,
  Sparkles,
  RefreshCw,
  ExternalLink,
  Phone,
  UserPlus,
  Receipt,
  FileText,
  X,
  Layers,
  ChevronDown
} from 'lucide-react';

interface SmartArchiveHubProps {
  currentUserType?: SystemUserRole;
  onNavigateToPOS?: () => void;
}

export const SmartArchiveHub: React.FC<SmartArchiveHubProps> = ({
  currentUserType = 'almubarazi_admin',
  onNavigateToPOS
}) => {
  const permissions = ROLE_PERMISSIONS_CONFIG[currentUserType];
  const isAlmubarazi = currentUserType === 'almubarazi_admin';
  const isSupervisor = currentUserType === 'branch_supervisor';
  const isSalesCashier = currentUserType === 'sales_cashier';

  const [activeSubTab, setActiveSubTab] = useState<'gallery_archive' | 'suppliers' | 'expenses' | 'sheets_accounting'>('gallery_archive');
  const [selectedCategory, setSelectedCategory] = useState<string>('الكل');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [previewDoc, setPreviewDoc] = useState<ArchivedDocument | null>(null);
  const [copySuccess, setCopySuccess] = useState<string | null>(null);
  const [sheetsSyncSuccess, setSheetsSyncSuccess] = useState<string | null>(null);
  const [showSheetsConfigModal, setShowSheetsConfigModal] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initial Archived Documents
  const [documents, setDocuments] = useState<ArchivedDocument[]>([
    {
      id: 'doc-01',
      title: 'فاتورة توريد عدسات Blue-Cut نانوية مضغوطة Hi-Index',
      category: 'فواتير موردين',
      documentDate: '2026/09/29',
      referenceNo: 'SUPP-INV-8819',
      entityName: 'معمل الأفق البصري للعدسات النانوية (صنعاء)',
      amountYER: 180000,
      imageUrl: 'https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=600&q=80',
      ocrExtractedText: 'معمل الأفق البصري - فاتورة توريد رقم 8819 - 30 زوج عدسات ضد الليزر 1.61 - الإجمالي: 180,000 ريال يمني - مدفوع نقداً',
      status: 'تمت الأرشفة والاعتماد',
      approvedBy: 'محبوب المبرزي (المحاسب المالي)',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      uploadedBy: 'أحمد الصنعاني (بائع)',
      syncedToGoogleSheets: true,
      accountingVoucherCode: 'VCH-SUPP-8819',
      timestamp: '11:30 ص',
      notes: 'تم استلام العدسات ومطابقتها مع مواصفات فحص النظر',
      tags: ['موردين', 'عدسات ضد ليزر', 'معتمد']
    },
    {
      id: 'doc-02',
      title: 'إيصال سداد إيجار ونثريات فرع شارع الزبيري',
      category: 'مصروفات ونثريات',
      documentDate: '2026/09/29',
      referenceNo: 'EXP-ZUB-4401',
      entityName: 'مالك العقار - شارع الزبيري جوار مستشفى نور اليمن',
      amountYER: 120000,
      imageUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=600&q=80',
      ocrExtractedText: 'سند قبض إيجار - استلمت من مركز المبرزي للبصريات مبلغ 120,000 ريال عن إيجار شهر سبتمبر 2026',
      status: 'تمت الأرشفة والاعتماد',
      approvedBy: 'المبرزي (المدير المالي)',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      uploadedBy: 'سامي الحكيمي (مشرف)',
      syncedToGoogleSheets: true,
      accountingVoucherCode: 'VCH-EXP-4401',
      timestamp: '10:00 ص',
      notes: 'إيجار الفرع الرئيسي موثق بسند رسمي',
      tags: ['مصروفات', 'إيجار', 'مرحل']
    },
    {
      id: 'doc-03',
      title: 'موافقة طبية رسمية - الشركة المتحدة للتأمين (UIC)',
      category: 'موافقات تأمين',
      documentDate: '2026/09/29',
      referenceNo: 'APPR-UIC-99201',
      entityName: 'الشركة المتحدة للتأمين - العميل: فؤاد الشامي',
      amountYER: 24000,
      imageUrl: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=600&q=80',
      ocrExtractedText: 'المتحدة للتأمين - خطاب موافقة على نظارة طبية بعدسات حماية ضد الشاشات للمريض فؤاد محمد الشامي - كود OPT-01 - نسبة التحمل 20%',
      status: 'تمت الأرشفة والاعتماد',
      approvedBy: 'المبرزي',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      uploadedBy: 'أحمد الصنعاني',
      syncedToGoogleSheets: true,
      accountingVoucherCode: 'VCH-INS-99201',
      timestamp: '09:40 ص',
      notes: 'تم فحص النظر وتجهيز العدسات والتحمل مسدد نقداً',
      tags: ['تأمين صحي', 'المتحدة للتأمين']
    },
    {
      id: 'doc-04',
      title: 'إشعار إيداع بنك الكريمي - مبيعات سماعة ReSound ONE',
      category: 'سندات إيداع بنكي',
      documentDate: '2026/09/29',
      referenceNo: 'KUR-DEP-551029',
      entityName: 'بنك الكريمي للتمويل الأصغر - الحساب: 3001899201',
      amountYER: 180000,
      imageUrl: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=600&q=80',
      ocrExtractedText: 'إشعار تحويل بنك الكريمي - إيداع نقدي لحساب مركز المبرزي للبصريات والسمعيات بمبلغ 180,000 ريال يمني',
      status: 'تمت الأرشفة والاعتماد',
      approvedBy: 'المحاسب المالي',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      uploadedBy: 'سامي الحكيمي',
      syncedToGoogleSheets: true,
      accountingVoucherCode: 'VCH-BNK-551029',
      timestamp: '01:15 ظ',
      notes: 'مطابقة الحساب البنكي مسجلة في شجرة الحسابات',
      tags: ['بنك الكريمي', 'إيداعات']
    },
    {
      id: 'doc-05',
      title: 'سند استلام إطارات تيتانيوم ونظارات شمسية Polarized',
      category: 'فواتير موردين',
      documentDate: '2026/09/28',
      referenceNo: 'SUPP-TITAN-102',
      entityName: 'مؤسسة النور لاستيراد الإطارات والنظارات الأصلية',
      amountYER: 95000,
      imageUrl: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=600&q=80',
      ocrExtractedText: 'مؤسسة النور - تسليم 25 إطار طبي تيتانيوم مرن + 15 نظارة شمسية Polarized UV400 الأصلية - المبلغ: 95,000 ريال',
      status: 'بانتظار المراجعة',
      branch: 'فرع حدة',
      uploadedBy: 'سامي الحكيمي',
      syncedToGoogleSheets: false,
      timestamp: 'أمس',
      notes: 'قيد المراجعة والمطابقة قبل الترحيل المحاسبي',
      tags: ['موردين', 'إطارات']
    }
  ]);

  // Initial Suppliers List
  const [suppliers, setSuppliers] = useState<SupplierEntity[]>([
    {
      id: 'sup-01',
      name: 'معمل الأفق البصري للعدسات النانوية',
      companyName: 'مؤسسة الأفق للبصريات المتطورة',
      phone: '777445566',
      category: 'معامل عدسات نانوية',
      totalBalanceDueYER: 45000,
      totalInvoicesCount: 18,
      accountCode: '210101-SUPP-OFQ',
      city: 'صنعاء - شارع تعز',
      status: 'نشط'
    },
    {
      id: 'sup-02',
      name: 'مؤسسة النور لاستيراد الإطارات والنظارات',
      companyName: 'وكالة النور للبصريات والأناقة',
      phone: '771889900',
      category: 'إطارات ونظارات شمسية',
      totalBalanceDueYER: 0,
      totalInvoicesCount: 12,
      accountCode: '210102-SUPP-NOOR',
      city: 'صنعاء - شارع حدة',
      status: 'نشط'
    },
    {
      id: 'sup-03',
      name: 'الوكيل الحصري لسماعات ReSound الدنماركية',
      companyName: 'مؤسسة السمع الرقمي الطبي',
      phone: '733556677',
      category: 'سماعات ReSound وملحقاتها',
      totalBalanceDueYER: 190000,
      totalInvoicesCount: 9,
      accountCode: '210103-SUPP-RESOUND',
      city: 'صنعاء - شارع الزبيري',
      status: 'نشط'
    },
    {
      id: 'sup-04',
      name: 'شركة فيجن للعدسات اللاصقة الإيطالية ومحاليل التعقيم',
      companyName: 'فيجن فارما للبصريات',
      phone: '774112233',
      category: 'عدسات لاصقة ومحاليل',
      totalBalanceDueYER: 24000,
      totalInvoicesCount: 15,
      accountCode: '210104-SUPP-VISION',
      city: 'صنعاء - التحرير',
      status: 'نشط'
    }
  ]);

  // Initial Expenses List
  const [expenses, setExpenses] = useState<ExpenseEntity[]>([
    {
      id: 'exp-01',
      title: 'إيجار مقر الفرع الرئيسي بشارع الزبيري',
      expenseCategory: 'إيجار فرع',
      amountYER: 120000,
      date: '2026/09/29',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      paidBy: 'محبوب المبرزي',
      receiptVoucherNo: 'EXP-ZUB-4401',
      hasReceiptImage: true,
      imageUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=600&q=80',
      status: 'معتمد',
      accountCode: '510101-RENT'
    },
    {
      id: 'exp-02',
      title: 'صيانة ومعايرة جهاز فحص النظر الكمبيوتري',
      expenseCategory: 'صيانة ومعدات',
      amountYER: 15000,
      date: '2026/09/28',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      paidBy: 'أحمد الصنعاني',
      receiptVoucherNo: 'EXP-MAINT-991',
      hasReceiptImage: true,
      status: 'معتمد',
      accountCode: '510202-MAINT'
    },
    {
      id: 'exp-03',
      title: 'فاتورة الكهرباء والإنترنت فائق السرعة',
      expenseCategory: 'كهرباء ومياه ونت',
      amountYER: 18500,
      date: '2026/09/27',
      branch: 'فرع حدة',
      paidBy: 'سامي الحكيمي',
      receiptVoucherNo: 'EXP-UTIL-331',
      hasReceiptImage: true,
      status: 'معتمد',
      accountCode: '510301-UTIL'
    },
    {
      id: 'exp-04',
      title: 'ضيافة عملاء ومستلزمات نظافة وتعقيم المعرض',
      expenseCategory: 'نثريات وضيافة',
      amountYER: 4500,
      date: '2026/09/29',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      paidBy: 'أحمد الصنعاني',
      receiptVoucherNo: 'EXP-PETTY-119',
      hasReceiptImage: true,
      status: 'معتمد',
      accountCode: '510401-PETTY'
    }
  ]);

  // Upload Modal State
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState<ArchivedDocCategory>('فواتير موردين');
  const [uploadEntityName, setUploadEntityName] = useState('');
  const [uploadRefNo, setUploadRefNo] = useState('');
  const [uploadAmount, setUploadAmount] = useState<number>(0);
  const [uploadBranch, setUploadBranch] = useState('الفرع الرئيسي (شارع الزبيري)');
  const [uploadNotes, setUploadNotes] = useState('');
  const [uploadedImagePreview, setUploadedImagePreview] = useState<string | null>(null);

  // Add Supplier Modal State
  const [showAddSupplierModal, setShowAddSupplierModal] = useState(false);
  const [newSupName, setNewSupName] = useState('');
  const [newSupCompany, setNewSupCompany] = useState('');
  const [newSupPhone, setNewSupPhone] = useState('');
  const [newSupCategory, setNewSupCategory] = useState<SupplierEntity['category']>('معامل عدسات نانوية');
  const [newSupAccountCode, setNewSupAccountCode] = useState('210105-SUPP');
  const [newSupCity, setNewSupCity] = useState('صنعاء - شارع الزبيري');

  // Add Expense Modal State
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const [newExpTitle, setNewExpTitle] = useState('');
  const [newExpCategory, setNewExpCategory] = useState<ExpenseEntity['expenseCategory']>('نثريات وضيافة');
  const [newExpAmount, setNewExpAmount] = useState<number>(5000);
  const [newExpBranch, setNewExpBranch] = useState('الفرع الرئيسي (شارع الزبيري)');
  const [newExpPaidBy, setNewExpPaidBy] = useState('أحمد الصنعاني');
  const [newExpVoucherNo, setNewExpVoucherNo] = useState('');

  // Add Employee Modal
  const [showAddEmployeeModal, setShowAddEmployeeModal] = useState(false);
  const [newEmpName, setNewEmpName] = useState('');
  const [newEmpPhone, setNewEmpPhone] = useState('');
  const [newEmpRole, setNewEmpRole] = useState<SystemUserRole>('sales_cashier');
  const [newEmpBranch, setNewEmpBranch] = useState('الفرع الرئيسي (شارع الزبيري)');

  // Handlers
  const handleImageFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setUploadedImagePreview(reader.result as string);
        if (!uploadTitle) {
          setUploadTitle(file.name.replace(/\.[^/.]+$/, ''));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTitle.trim()) return;

    const newDoc: ArchivedDocument = {
      id: `doc-${Date.now()}`,
      title: uploadTitle.trim(),
      category: uploadCategory,
      documentDate: '2026/09/30',
      referenceNo: uploadRefNo || `DOC-REF-${Math.floor(1000 + Math.random() * 9000)}`,
      entityName: uploadEntityName.trim() || 'غير محدد',
      amountYER: Number(uploadAmount) || undefined,
      imageUrl: uploadedImagePreview || 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=600&q=80',
      ocrExtractedText: `تمت قراءة المستند آلياً - ${uploadTitle} - الجهة: ${uploadEntityName} - المبلغ: ${Number(uploadAmount).toLocaleString()} ريال`,
      status: isAlmubarazi || isSupervisor ? 'تمت الأرشفة والاعتماد' : 'بانتظار المراجعة',
      approvedBy: isAlmubarazi ? 'المبرزي (معتمد)' : undefined,
      branch: uploadBranch,
      uploadedBy: isSalesCashier ? 'أحمد الصنعاني (بائع)' : 'مسؤول الأرشيف',
      syncedToGoogleSheets: true,
      accountingVoucherCode: `VCH-${Math.floor(10000 + Math.random() * 90000)}`,
      timestamp: 'الآن',
      notes: uploadNotes.trim() || undefined,
      tags: [uploadCategory, 'أرشيف جديد']
    };

    setDocuments((prev) => [newDoc, ...prev]);

    // If it's an expense, also record in expenses ledger
    if (uploadCategory === 'مصروفات ونثريات') {
      const newExp: ExpenseEntity = {
        id: `exp-${Date.now()}`,
        title: uploadTitle.trim(),
        expenseCategory: 'نثريات وضيافة',
        amountYER: Number(uploadAmount) || 0,
        date: '2026/09/30',
        branch: uploadBranch,
        paidBy: 'أحمد الصنعاني',
        receiptVoucherNo: newDoc.referenceNo,
        hasReceiptImage: true,
        imageUrl: newDoc.imageUrl,
        status: 'معتمد',
        accountCode: '510402-EXP'
      };
      setExpenses((prev) => [newExp, ...prev]);
    }

    setShowUploadModal(false);
    setUploadTitle('');
    setUploadEntityName('');
    setUploadRefNo('');
    setUploadAmount(0);
    setUploadedImagePreview(null);
    setUploadNotes('');
  };

  // Batch Approval & Archiving (بعد التحديد والسماح بالأرشفة)
  const handleBatchApprove = () => {
    if (selectedDocIds.length === 0) return;
    setDocuments((prev) =>
      prev.map((doc) =>
        selectedDocIds.includes(doc.id)
          ? {
              ...doc,
              status: 'تمت الأرشفة والاعتماد',
              approvedBy: 'محبوب المبرزي (المدير والمحاسب)',
              syncedToGoogleSheets: true
            }
          : doc
      )
    );
    setSelectedDocIds([]);
    setSheetsSyncSuccess(`تم اعتماد وأرشفة وتصدير (${selectedDocIds.length}) مستندات بنجاح إلى جداول Google Sheets.`);
    setTimeout(() => setSheetsSyncSuccess(null), 4000);
  };

  const handleToggleSelectDoc = (id: string) => {
    setSelectedDocIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllFiltered = () => {
    const ids = filteredDocuments.map((d) => d.id);
    if (selectedDocIds.length === ids.length) {
      setSelectedDocIds([]);
    } else {
      setSelectedDocIds(ids);
    }
  };

  // 1-Click Copy Data for Accounting Software
  const handleCopyAccountingData = () => {
    const accountingRows = documents.map((doc) => ({
      رقم_السند_المحاسبي: doc.accountingVoucherCode || `VCH-${doc.referenceNo}`,
      التاريخ: doc.documentDate,
      التصنيف: doc.category,
      الجهة_المستفيدة_أو_المورد: doc.entityName,
      المبلغ_ريال_يمني: doc.amountYER || 0,
      الفرع: doc.branch,
      حالة_الاعتماد: doc.status,
      رمز_التحقق_والأرشفة: doc.referenceNo
    }));

    const textToCopy = JSON.stringify(accountingRows, null, 2);
    navigator.clipboard.writeText(textToCopy);
    setCopySuccess('تم نسخ بيانات الأرشيف والموردين بصيغة JSON المحاسبية للحافظة!');
    setTimeout(() => setCopySuccess(null), 3000);
  };

  const handleCopyCsvAccounting = () => {
    const headers = 'رقم_السند,التاريخ,التصنيف,الجهة_أو_المورد,المبلغ_ريال,الفرع,حالة_الاعتماد\n';
    const rows = documents
      .map(
        (d) =>
          `"${d.accountingVoucherCode || d.referenceNo}","${d.documentDate}","${d.category}","${d.entityName}",${d.amountYER || 0},"${d.branch}","${d.status}"`
      )
      .join('\n');

    navigator.clipboard.writeText(headers + rows);
    setCopySuccess('تم نسخ جدول البيانات بصيغة CSV المتوافقة مع الإكسل والأنظمة المحاسبية!');
    setTimeout(() => setCopySuccess(null), 3000);
  };

  const handleAddSupplierSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSupName || !newSupPhone) return;

    const newSup: SupplierEntity = {
      id: `sup-${Date.now()}`,
      name: newSupName.trim(),
      companyName: newSupCompany.trim() || newSupName.trim(),
      phone: newSupPhone.trim(),
      category: newSupCategory,
      totalBalanceDueYER: 0,
      totalInvoicesCount: 0,
      accountCode: newSupAccountCode.trim() || '210109-SUPP',
      city: newSupCity.trim(),
      status: 'نشط'
    };

    setSuppliers((prev) => [newSup, ...prev]);
    setShowAddSupplierModal(false);
    setNewSupName('');
    setNewSupCompany('');
    setNewSupPhone('');
  };

  const handleAddExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExpTitle) return;

    const voucher = newExpVoucherNo || `EXP-${Math.floor(1000 + Math.random() * 9000)}`;
    const newExp: ExpenseEntity = {
      id: `exp-${Date.now()}`,
      title: newExpTitle.trim(),
      expenseCategory: newExpCategory,
      amountYER: Number(newExpAmount) || 0,
      date: '2026/09/30',
      branch: newExpBranch,
      paidBy: newExpPaidBy,
      receiptVoucherNo: voucher,
      hasReceiptImage: false,
      status: 'معتمد',
      accountCode: '510403-EXP'
    };

    setExpenses((prev) => [newExp, ...prev]);
    setShowAddExpenseModal(false);
    setNewExpTitle('');
    setNewExpAmount(5000);
    setNewExpVoucherNo('');
  };

  const filteredDocuments = documents.filter((doc) => {
    const matchCategory = selectedCategory === 'الكل' || doc.category === selectedCategory;
    const matchSearch =
      doc.title.includes(searchQuery) ||
      doc.entityName.includes(searchQuery) ||
      doc.referenceNo.includes(searchQuery) ||
      doc.branch.includes(searchQuery);
    return matchCategory && matchSearch;
  });

  const totalArchivedAmountYER = documents.reduce((sum, d) => sum + (d.amountYER || 0), 0);
  const totalSuppliersBalanceYER = suppliers.reduce((sum, s) => sum + s.totalBalanceDueYER, 0);
  const totalExpensesAmountYER = expenses.reduce((sum, e) => sum + e.amountYER, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-8 animate-fadeIn">
      
      {/* Top Header & Actions */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8 pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl lg:text-3xl font-bold text-white font-display flex items-center gap-2">
              <FolderArchive className="w-7 h-7 text-teal-400" />
              <span>منظومة أرشفة الصور والموردين والمصروفات والربط السحابي</span>
            </h1>
            <span className="text-xs px-3 py-1 rounded-full font-bold bg-teal-500/10 text-teal-400 border border-teal-500/30">
              Google Sheets Live Sync
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            سحب وأرشفة صور الفواتير، سندات الموردين، وإيصالات المصروفات مع التصدير المباشر لجدول Google والأنظمة المحاسبية
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowUploadModal(true)}
            className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-teal-500/20 transition-all cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            <span>سحب صورة أو مستند للأرشفة</span>
          </button>

          <button
            onClick={() => setShowSheetsConfigModal(true)}
            className="px-3.5 py-2.5 rounded-2xl bg-slate-900 border border-slate-700 hover:border-green-500 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-all"
            title="إعدادات رابط ومفتاح جدول Google Sheets"
          >
            <FileSpreadsheet className="w-4 h-4 text-green-400" />
            <span>إعدادات Google Sheets</span>
          </button>

          {isAlmubarazi && (
            <button
              onClick={() => setShowAddEmployeeModal(true)}
              className="px-3.5 py-2.5 rounded-2xl bg-slate-900 border border-slate-700 hover:border-teal-500 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-all"
            >
              <UserPlus className="w-4 h-4 text-teal-400" />
              <span>إضافة موظف</span>
            </button>
          )}
        </div>
      </div>

      {sheetsSyncSuccess && (
        <div className="mb-6 p-4 rounded-2xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{sheetsSyncSuccess}</span>
        </div>
      )}

      {copySuccess && (
        <div className="mb-6 p-4 rounded-2xl bg-teal-950/60 border border-teal-500/40 text-teal-200 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
          <Check className="w-4 h-4 text-teal-400" />
          <span>{copySuccess}</span>
        </div>
      )}

      {/* KPI Cards (Clean, concise & accountant-grade) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        
        <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400 font-semibold">المستندات المؤرشفة والمعتمدة</span>
            <ImageIcon className="w-5 h-5 text-teal-400" />
          </div>
          <div className="text-2xl font-black text-white font-mono-numbers">
            {documents.length} <span className="text-xs text-teal-400 font-normal">وثيقة</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-2">
            إجمالي مبالغ الأرشيف: <span className="text-amber-400 font-mono-numbers font-bold">{totalArchivedAmountYER.toLocaleString()} ريال</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400 font-semibold">مستحقات الموردين المؤرشفة</span>
            <Building2 className="w-5 h-5 text-blue-400" />
          </div>
          <div className="text-2xl font-black text-blue-400 font-mono-numbers">
            {totalSuppliersBalanceYER.toLocaleString()} <span className="text-xs text-blue-300 font-normal">ريال يمني</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-2">
            عبر <span className="text-white font-bold">{suppliers.length}</span> موردين معتمدين
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400 font-semibold">إجمالي المصروفات والنثريات</span>
            <Receipt className="w-5 h-5 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-amber-400 font-mono-numbers">
            {totalExpensesAmountYER.toLocaleString()} <span className="text-xs text-amber-300 font-normal">ريال يمني</span>
          </div>
          <div className="text-[11px] text-emerald-400 mt-2 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>كافة السندات مطابقة مع عهد الفروع</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400 font-semibold">شيت Google المحاسبي</span>
            <FileSpreadsheet className="w-5 h-5 text-green-400" />
          </div>
          <div className="text-xs font-bold text-green-300">
            [AlMubarazi_Optics_Archive_2026]
          </div>
          <div className="text-[11px] text-slate-400 mt-2 flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
            <span>محدث سحابياً · 1-Click Copy جاهز</span>
          </div>
        </div>

      </div>

      {/* Navigation SubTabs */}
      <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2 border-b border-slate-800">
        
        <button
          onClick={() => setActiveSubTab('gallery_archive')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
            activeSubTab === 'gallery_archive'
              ? 'bg-teal-500 text-slate-950 shadow-lg shadow-teal-500/20 font-semibold'
              : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <ImageIcon className="w-4 h-4" />
          <span>معرض الصور والوثائق المؤرشفة ({filteredDocuments.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('suppliers')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
            activeSubTab === 'suppliers'
              ? 'bg-teal-500 text-slate-950 shadow-lg shadow-teal-500/20 font-semibold'
              : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>سجل وحسابات الموردين ({suppliers.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('expenses')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
            activeSubTab === 'expenses'
              ? 'bg-teal-500 text-slate-950 shadow-lg shadow-teal-500/20 font-semibold'
              : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Receipt className="w-4 h-4" />
          <span>إيصالات المصروفات والنثريات ({expenses.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('sheets_accounting')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
            activeSubTab === 'sheets_accounting'
              ? 'bg-teal-500 text-slate-950 shadow-lg shadow-teal-500/20 font-semibold'
              : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>التصدير لـ Google Sheets والنظام المحاسبي</span>
        </button>

      </div>

      {/* SUBTAB 1: GALLERY & ARCHIVED IMAGES */}
      {activeSubTab === 'gallery_archive' && (
        <div className="space-y-6">
          
          {/* Controls Bar */}
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 flex-wrap text-xs">
            
            {/* Category Filters */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <Filter className="w-4 h-4 text-teal-400" />
              <span className="font-bold text-slate-300">التصنيف:</span>
              {['الكل', 'فواتير موردين', 'مصروفات ونثريات', 'موافقات تأمين', 'سندات إيداع بنكي', 'فواتير مبيعات'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl font-semibold transition-all ${
                    selectedCategory === cat
                      ? 'bg-teal-500 text-slate-950 font-bold'
                      : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Selection & Approval Bar */}
            <div className="flex items-center gap-2">
              {permissions.canApproveArchivedDocs && selectedDocIds.length > 0 && (
                <button
                  onClick={handleBatchApprove}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-bold flex items-center gap-1.5 shadow-md shadow-emerald-500/20 hover:bg-emerald-400 transition-all"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>اعتماد وتصدير المحدد ({selectedDocIds.length}) لـ Sheets</span>
                </button>
              )}

              <button
                onClick={handleSelectAllFiltered}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
              >
                {selectedDocIds.length === filteredDocuments.length ? 'إلغاء تحديد الكل' : 'تحديد الكل'}
              </button>

              <div className="relative w-full md:w-56">
                <input
                  type="text"
                  placeholder="بحث في الأرشيف..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-3.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 outline-none focus:border-teal-400 text-xs"
                />
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2 pointer-events-none" />
              </div>
            </div>

          </div>

          {/* Grid of Documents / Image Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredDocuments.map((doc) => {
              const isSelected = selectedDocIds.includes(doc.id);
              return (
                <div
                  key={doc.id}
                  className={`p-4 rounded-3xl bg-slate-900/90 border transition-all flex flex-col justify-between relative overflow-hidden group shadow-lg ${
                    isSelected ? 'border-teal-400 ring-1 ring-teal-400' : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  
                  <div>
                    
                    {/* Top Image Preview with Checkbox */}
                    <div className="relative h-44 rounded-2xl overflow-hidden bg-slate-950 mb-3 border border-slate-800">
                      <img
                        src={doc.imageUrl}
                        alt={doc.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 cursor-pointer"
                        onClick={() => setPreviewDoc(doc)}
                      />
                      
                      {/* Checkbox for Selection */}
                      <button
                        onClick={() => handleToggleSelectDoc(doc.id)}
                        className={`absolute top-2.5 right-2.5 w-6 h-6 rounded-lg flex items-center justify-center transition-all ${
                          isSelected
                            ? 'bg-teal-500 text-slate-950 shadow-md'
                            : 'bg-slate-950/80 text-transparent hover:text-slate-400 border border-slate-700'
                        }`}
                      >
                        <Check className="w-4 h-4 stroke-[3]" />
                      </button>

                      {/* Category Badge */}
                      <span className="absolute bottom-2.5 right-2.5 text-[10px] px-2.5 py-0.5 rounded-md font-bold bg-slate-950/90 text-teal-300 border border-teal-500/30 backdrop-blur-sm">
                        {doc.category}
                      </span>

                      {/* Reference No */}
                      <span className="absolute bottom-2.5 left-2.5 text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950/90 text-slate-300 backdrop-blur-sm">
                        {doc.referenceNo}
                      </span>
                    </div>

                    {/* Title and Entity */}
                    <h3 className="text-sm font-bold text-white mb-1 line-clamp-1">{doc.title}</h3>
                    <div className="text-xs text-slate-300 font-medium line-clamp-1 mb-2">
                      {doc.entityName}
                    </div>

                    {/* Metadata Pill */}
                    <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-1 text-xs mb-3">
                      <div className="flex justify-between text-slate-400 text-[11px]">
                        <span>تاريخ المستند:</span>
                        <span className="font-mono text-slate-200">{doc.documentDate}</span>
                      </div>
                      
                      {doc.amountYER !== undefined && (
                        <div className="flex justify-between text-slate-400 text-[11px]">
                          <span>المبلغ المالي:</span>
                          <span className="font-bold text-amber-400 font-mono-numbers">{doc.amountYER.toLocaleString()} ريال</span>
                        </div>
                      )}

                      <div className="flex justify-between text-slate-400 text-[11px]">
                        <span>الفرع / الموظف:</span>
                        <span className="text-slate-300">{doc.branch} ({doc.uploadedBy})</span>
                      </div>
                    </div>

                  </div>

                  {/* Actions & Status */}
                  <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                    
                    <span
                      className={`text-[10.5px] px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 ${
                        doc.status === 'تمت الأرشفة والاعتماد'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{doc.status}</span>
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setPreviewDoc(doc)}
                        className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                        title="معاينة وتفاصيل OCR"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => {
                          const text = `سند مؤرشف: ${doc.title} | المرجع: ${doc.referenceNo} | الجهة: ${doc.entityName} | المبلغ: ${doc.amountYER?.toLocaleString() || 0} ريال | مركز المبرزي للبصريات`;
                          navigator.clipboard.writeText(text);
                          setCopySuccess(`تم نسخ تفاصيل المستند (${doc.referenceNo}) للحافظة!`);
                          setTimeout(() => setCopySuccess(null), 3000);
                        }}
                        className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                        title="نسخ ملخص المستند"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>

                  </div>

                </div>
              );
            })}
          </div>

        </div>
      )}

      {/* SUBTAB 2: SUPPLIERS LEDGER */}
      {activeSubTab === 'suppliers' && (
        <div className="space-y-6">
          
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-3xl bg-slate-900 border border-slate-800">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Building2 className="w-5 h-5 text-teal-400" />
                <span>دليل الموردين المعتمدين وسندات التوريد</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                متابعة أرصدة موردي العدسات النانوية، الإطارات، وسماعات ReSound الدنماركية مع فواتيرهم المؤرشفة
              </p>
            </div>

            <button
              onClick={() => setShowAddSupplierModal(true)}
              className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-teal-500/20"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة مورد جديد</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {suppliers.map((sup) => (
              <div
                key={sup.id}
                className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono text-teal-400 bg-teal-950 px-2 py-0.5 rounded border border-teal-500/30">
                      {sup.accountCode}
                    </span>
                    <span className="text-[10px] text-emerald-400 font-semibold">{sup.status}</span>
                  </div>

                  <h3 className="text-sm font-bold text-white">{sup.name}</h3>
                  <div className="text-xs text-slate-400 mt-1">{sup.category}</div>
                  
                  <div className="flex items-center gap-1 text-emerald-400 text-xs font-mono-numbers font-semibold mt-2">
                    <Phone className="w-3 h-3 text-teal-400" />
                    <span>{sup.phone}</span>
                  </div>

                  <div className="text-[11px] text-slate-400 mt-1">{sup.city}</div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>الفواتير المؤرشفة:</span>
                    <span className="font-bold text-white font-mono-numbers">{sup.totalInvoicesCount} فاتورة</span>
                  </div>

                  <div className="flex justify-between text-slate-300 font-semibold pt-1 border-t border-slate-800">
                    <span>الرصيد المستحق:</span>
                    <span className="text-amber-400 font-mono-numbers font-bold">
                      {sup.totalBalanceDueYER.toLocaleString()} ريال
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

        </div>
      )}

      {/* SUBTAB 3: EXPENSES & PETTY CASH */}
      {activeSubTab === 'expenses' && (
        <div className="space-y-6">
          
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-3xl bg-slate-900 border border-slate-800">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Receipt className="w-5 h-5 text-amber-400" />
                <span>سجل المصروفات والنثريات وإيصالات الصرف</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                توثيق النثريات اليومية ومصاريف الفروع المخصومة من العهدة مع السندات المرفقة
              </p>
            </div>

            <button
              onClick={() => setShowAddExpenseModal(true)}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-amber-500/20"
            >
              <Plus className="w-4 h-4" />
              <span>تسجيل مصروف جديد</span>
            </button>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 font-semibold">
                  <tr>
                    <th className="px-6 py-4">رقم السند والبند</th>
                    <th className="px-6 py-4">التصنيف والفرع</th>
                    <th className="px-6 py-4">المبلغ بالريال</th>
                    <th className="px-6 py-4">المسدد بواسطة</th>
                    <th className="px-6 py-4">الحساب المحاسبي</th>
                    <th className="px-6 py-4 text-center">حالة السند</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {expenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-800/30 transition-colors">
                      
                      <td className="px-6 py-4">
                        <div className="font-bold text-white text-sm">{exp.title}</div>
                        <div className="text-[11px] font-mono text-teal-400">{exp.receiptVoucherNo}</div>
                      </td>

                      <td className="px-6 py-4">
                        <span className="inline-block text-[10.5px] px-2.5 py-0.5 rounded font-semibold bg-slate-800 text-slate-300 mb-0.5">
                          {exp.expenseCategory}
                        </span>
                        <div className="text-[10px] text-slate-400">{exp.branch}</div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="font-mono-numbers font-bold text-amber-400 text-sm">
                          {exp.amountYER.toLocaleString()} ريال
                        </div>
                        <div className="text-[10px] text-slate-500">{exp.date}</div>
                      </td>

                      <td className="px-6 py-4 text-slate-200">
                        {exp.paidBy}
                      </td>

                      <td className="px-6 py-4 font-mono text-slate-300">
                        {exp.accountCode}
                      </td>

                      <td className="px-6 py-4 text-center">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{exp.status}</span>
                        </span>
                      </td>

                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* SUBTAB 4: GOOGLE SHEETS & ACCOUNTING EXPORTER (1-Click Copy & Sync) */}
      {activeSubTab === 'sheets_accounting' && (
        <div className="space-y-6">
          
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-3xl bg-slate-900 border border-slate-800">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-green-400" />
                <span>مركز تكامل جداول Google والترحيل المحاسبي الفوري</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                تصدير ومشاركة بيانات الأرشيف والموردين والمصروفات بنقرة واحدة (JSON / CSV / Clipboard)
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyCsvAccounting}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center gap-1.5 transition-all border border-slate-700"
              >
                <Copy className="w-4 h-4 text-teal-400" />
                <span>نسخ كود CSV لإكسل</span>
              </button>

              <button
                onClick={handleCopyAccountingData}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-400 hover:to-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-all shadow-md"
              >
                <Share2 className="w-4 h-4" />
                <span>نسخ البيانات للنظام المحاسبي (JSON)</span>
              </button>
            </div>
          </div>

          {/* Google Sheets Live Simulation */}
          <div className="p-5 rounded-3xl bg-slate-950 border border-slate-800 font-mono text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3 text-slate-400">
              <div className="flex items-center gap-2 text-green-400 font-bold">
                <FileSpreadsheet className="w-4 h-4" />
                <span>Google Sheet: [AlMubarazi_Optics_Archive_Expenses_Suppliers_2026]</span>
              </div>
              <span className="text-[11px] text-slate-500">حالة الربط السحابي: نشط ومحدث ✓</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-900 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="p-2.5">رقم السند</th>
                    <th className="p-2.5">التاريخ</th>
                    <th className="p-2.5">التصنيف</th>
                    <th className="p-2.5">الجهة / المورد / العميل</th>
                    <th className="p-2.5">المبلغ (ريال)</th>
                    <th className="p-2.5">الفرع والموظف</th>
                    <th className="p-2.5 text-center">حالة الشيت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900">
                  {documents.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-900/50">
                      <td className="p-2.5 font-bold text-teal-400">{doc.accountingVoucherCode || doc.referenceNo}</td>
                      <td className="p-2.5 text-slate-400">{doc.documentDate}</td>
                      <td className="p-2.5">
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]">
                          {doc.category}
                        </span>
                      </td>
                      <td className="p-2.5 font-semibold text-white">{doc.entityName}</td>
                      <td className="p-2.5 font-bold text-amber-400 font-mono-numbers">
                        {doc.amountYER ? doc.amountYER.toLocaleString() : '-'}
                      </td>
                      <td className="p-2.5 text-slate-400">{doc.branch}</td>
                      <td className="p-2.5 text-center">
                        <span className="px-2 py-0.5 rounded bg-green-500/10 text-green-400 border border-green-500/30 text-[10px]">
                          Synced ✓
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* MODAL 1: UPLOAD & CAPTURE DOCUMENT FOR ARCHIVE */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 lg:p-8 max-w-lg w-full shadow-2xl animate-scaleUp my-8">
            
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-6">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">سحب وأرشفة مستند أو صورة من المعرض</h3>
                  <p className="text-[11px] text-slate-400">توثيق الفواتير وسندات الموردين والمصروفات</p>
                </div>
              </div>

              <button onClick={() => setShowUploadModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4 text-xs">
              
              {/* Image Input Area */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">
                  صورة المستند أو الفاتورة <span className="text-rose-400">*</span>
                </label>
                
                <input
                  type="file"
                  accept="image/*"
                  ref={fileInputRef}
                  onChange={handleImageFileSelect}
                  className="hidden"
                />

                {uploadedImagePreview ? (
                  <div className="relative h-44 rounded-2xl overflow-hidden bg-slate-950 border border-teal-500/40 group">
                    <img
                      src={uploadedImagePreview}
                      alt="Preview"
                      className="w-full h-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setUploadedImagePreview(null)}
                      className="absolute top-2 right-2 p-1.5 rounded-xl bg-rose-500/80 text-white hover:bg-rose-600 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full h-32 rounded-2xl border-2 border-dashed border-slate-700 hover:border-teal-400 bg-slate-950/60 flex flex-col items-center justify-center gap-2 text-slate-400 hover:text-teal-300 transition-all cursor-pointer"
                  >
                    <Upload className="w-6 h-6 text-teal-400" />
                    <span className="font-semibold">اضغط لاختيار صورة من المعرض أو التقاطها بالكاميرا</span>
                    <span className="text-[10px] text-slate-500">JPG, PNG, WebP (فواتير موردين، إيصالات، موافقات)</span>
                  </button>
                )}
              </div>

              {/* Title & Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    عنوان المستند <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: فاتورة توريد عدسات معمل الأفق"
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    تصنيف المستند <span className="text-rose-400">*</span>
                  </label>
                  <select
                    value={uploadCategory}
                    onChange={(e) => setUploadCategory(e.target.value as ArchivedDocCategory)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400"
                  >
                    <option value="فواتير موردين">فواتير موردين (عدسات / إطارات / سماعات)</option>
                    <option value="مصروفات ونثريات">مصروفات ونثريات (إيجار / صيانة / فواتير)</option>
                    <option value="موافقات تأمين">موافقات تأمين صحي</option>
                    <option value="سندات إيداع بنكي">سندات إيداع وتحويلات بنكية</option>
                    <option value="فواتير مبيعات">فواتير مبيعات وفحص نظر</option>
                  </select>
                </div>
              </div>

              {/* Entity & Ref */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">اسم المورد / العميل / الجهة</label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: معمل الأفق للبصريات"
                    value={uploadEntityName}
                    onChange={(e) => setUploadEntityName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">رقم الفاتورة / المرجع</label>
                  <input
                    type="text"
                    placeholder="INV-8819"
                    value={uploadRefNo}
                    onChange={(e) => setUploadRefNo(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400 font-mono"
                  />
                </div>
              </div>

              {/* Amount & Branch */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">المبلغ المالي (ريال يمني)</label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={uploadAmount}
                    onChange={(e) => setUploadAmount(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-amber-400 font-bold font-mono-numbers outline-none focus:border-teal-400"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">الفرع المخصص</label>
                  <select
                    value={uploadBranch}
                    onChange={(e) => setUploadBranch(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400"
                  >
                    <option value="الفرع الرئيسي (شارع الزبيري)">الفرع الرئيسي (شارع الزبيري)</option>
                    <option value="فرع حدة">فرع حدة</option>
                    <option value="فرع التحرير">فرع التحرير</option>
                    <option value="فرع الستين">فرع الستين</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">ملاحظات المستند</label>
                <input
                  type="text"
                  placeholder="ملاحظات الاستلام والفحص..."
                  value={uploadNotes}
                  onChange={(e) => setUploadNotes(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 font-semibold"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-500 text-slate-950 font-bold hover:bg-teal-400 transition-all shadow-md"
                >
                  حفظ وأرشفة المستند
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* MODAL 2: PREVIEW DOCUMENT & OCR */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden animate-scaleUp my-8">
            
            <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-teal-400" />
                <div>
                  <h3 className="text-sm font-bold text-white">{previewDoc.title}</h3>
                  <span className="text-[10.5px] text-slate-400 font-mono">{previewDoc.referenceNo}</span>
                </div>
              </div>

              <button
                onClick={() => setPreviewDoc(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              
              <div className="h-64 rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center">
                <img
                  src={previewDoc.imageUrl}
                  alt={previewDoc.title}
                  className="max-h-full max-w-full object-contain"
                />
              </div>

              {previewDoc.ocrExtractedText && (
                <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800/80 space-y-1">
                  <div className="text-teal-300 font-bold flex items-center gap-1.5 text-xs">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>النص المستخرج آلياً من الصورة (OCR Data):</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed font-mono text-[11px]">
                    {previewDoc.ocrExtractedText}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">التصنيف</div>
                  <div className="text-xs font-bold text-white mt-0.5">{previewDoc.category}</div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">المبلغ</div>
                  <div className="text-xs font-black text-amber-400 font-mono-numbers mt-0.5">
                    {previewDoc.amountYER ? `${previewDoc.amountYER.toLocaleString()} ر.ي` : 'بدون مبلغ'}
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">حالة الترحيل</div>
                  <div className="text-xs font-bold text-green-400 mt-0.5">Google Sheets ✓</div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">السند المحاسبي</div>
                  <div className="text-xs font-mono text-teal-300 mt-0.5">{previewDoc.accountingVoucherCode || 'VCH-AUTO'}</div>
                </div>
              </div>

            </div>

            <div className="p-4 bg-slate-950 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setPreviewDoc(null)}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
              >
                إغلاق
              </button>
            </div>

          </div>
        </div>
      )}

      {/* MODAL 3: ADD SUPPLIER */}
      {showAddSupplierModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl animate-scaleUp">
            
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Building2 className="w-5 h-5 text-teal-400" />
                <span>إضافة مورد معتمد جديد</span>
              </h3>
              <button onClick={() => setShowAddSupplierModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSupplierSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">اسم المورد / المسؤول</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: معمل الأفق البصري"
                  value={newSupName}
                  onChange={(e) => setNewSupName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">اسم الشركة / المعمل التجاري</label>
                <input
                  type="text"
                  placeholder="مؤسسة الأفق للبصريات"
                  value={newSupCompany}
                  onChange={(e) => setNewSupCompany(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">نوع التوريد</label>
                <select
                  value={newSupCategory}
                  onChange={(e) => setNewSupCategory(e.target.value as SupplierEntity['category'])}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400"
                >
                  <option value="معامل عدسات نانوية">معامل عدسات نانوية (ضد ليزر وكبس)</option>
                  <option value="إطارات ونظارات شمسية">إطارات ونظارات شمسية Polarized</option>
                  <option value="سماعات ReSound وملحقاتها">سماعات ReSound الدنماركية وملحقاتها</option>
                  <option value="عدسات لاصقة ومحاليل">عدسات لاصقة ومحاليل معقمة</option>
                  <option value="مستلزمات عامة">مستلزمات عامة وصيانة</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">رقم الهاتف / الواتساب</label>
                  <input
                    type="tel"
                    required
                    placeholder="770000000"
                    value={newSupPhone}
                    onChange={(e) => setNewSupPhone(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400 font-mono-numbers text-left dir-ltr"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">رقم الحساب المحاسبي</label>
                  <input
                    type="text"
                    value={newSupAccountCode}
                    onChange={(e) => setNewSupAccountCode(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none font-mono"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddSupplierModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 font-semibold"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-500 text-slate-950 font-bold hover:bg-teal-400"
                >
                  حفظ المورد
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* MODAL 4: ADD EXPENSE */}
      {showAddExpenseModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl animate-scaleUp">
            
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Receipt className="w-5 h-5 text-amber-400" />
                <span>تسجيل مصروف أو سند نثريات</span>
              </h3>
              <button onClick={() => setShowAddExpenseModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddExpenseSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">بيان المصروف</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: شراء محاليل تعقيم وضيافة المعرض"
                  value={newExpTitle}
                  onChange={(e) => setNewExpTitle(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">نوع المصروف</label>
                  <select
                    value={newExpCategory}
                    onChange={(e) => setNewExpCategory(e.target.value as ExpenseEntity['expenseCategory'])}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400"
                  >
                    <option value="نثريات وضيافة">نثريات وضيافة</option>
                    <option value="إيجار فرع">إيجار فرع</option>
                    <option value="صيانة ومعدات">صيانة ومعدات</option>
                    <option value="كهرباء ومياه ونت">كهرباء ومياه ونت</option>
                    <option value="شحن ولوجستيات">شحن ولوجستيات</option>
                    <option value="أخرى">أخرى</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">المبلغ (ريال يمني)</label>
                  <input
                    type="number"
                    min={100}
                    step={500}
                    value={newExpAmount}
                    onChange={(e) => setNewExpAmount(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-amber-400 font-bold font-mono-numbers outline-none focus:border-teal-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">الفرع</label>
                <select
                  value={newExpBranch}
                  onChange={(e) => setNewExpBranch(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400"
                >
                  <option value="الفرع الرئيسي (شارع الزبيري)">الفرع الرئيسي (شارع الزبيري)</option>
                  <option value="فرع حدة">فرع حدة</option>
                  <option value="فرع التحرير">فرع التحرير</option>
                  <option value="فرع الستين">فرع الستين</option>
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddExpenseModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 font-semibold"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold hover:bg-amber-400"
                >
                  تسجيل السند
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* MODAL 5: ADD EMPLOYEE */}
      {showAddEmployeeModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl animate-scaleUp">
            
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-teal-400" />
                <span>إضافة موظف جديد وتحديد الصلاحية</span>
              </h3>
              <button onClick={() => setShowAddEmployeeModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setShowAddEmployeeModal(false);
                setSheetsSyncSuccess(`تمت إضافة الموظف (${newEmpName}) بصلاحية (${newEmpRole}) بنجاح.`);
                setTimeout(() => setSheetsSyncSuccess(null), 3000);
              }}
              className="space-y-4 text-xs"
            >
              <div>
                <label className="block text-slate-300 font-semibold mb-1">اسم الموظف</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: منير الأهدل"
                  value={newEmpName}
                  onChange={(e) => setNewEmpName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">رقم الهاتف</label>
                <input
                  type="tel"
                  required
                  placeholder="770000000"
                  value={newEmpPhone}
                  onChange={(e) => setNewEmpPhone(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400 font-mono-numbers text-left dir-ltr"
                />
              </div>

              <div>
                <label className="block text-teal-300 font-semibold mb-1">الفرع المربوط به الموظف (التعيين) <span className="text-rose-400">*</span></label>
                <select
                  value={newEmpBranch}
                  onChange={(e) => setNewEmpBranch(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-teal-500/50 text-white outline-none focus:border-teal-400 font-semibold"
                >
                  <option value="الفرع الرئيسي (شارع الزبيري)">الفرع الرئيسي (شارع الزبيري - جوار مستشفى نور اليمن)</option>
                  <option value="فرع حدة">فرع حدة</option>
                  <option value="فرع التحرير">فرع التحرير</option>
                  <option value="فرع الستين">فرع الستين</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">الصلاحية</label>
                <select
                  value={newEmpRole}
                  onChange={(e) => setNewEmpRole(e.target.value as SystemUserRole)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-teal-400"
                >
                  <option value="sales_cashier">بائع / كاشير (مبيعات وأرشفة مستندات فقط)</option>
                  <option value="branch_supervisor">مشرف فرع (مبيعات + إخلاء عهدة + أرشفة)</option>
                  <option value="almubarazi_admin">المبرزي (المدير العام والمحاسب)</option>
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddEmployeeModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 font-semibold"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-500 text-slate-950 font-bold hover:bg-teal-400"
                >
                  حفظ الموظف
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* MODAL: GOOGLE SHEETS CONFIG */}
      {showSheetsConfigModal && (
        <GoogleSheetsConfigModal
          onClose={() => setShowSheetsConfigModal(false)}
          onSaved={() => {
            setSheetsSyncSuccess('تم تحديث إعدادات الربط والرابط ومفتاح الـ API لـ Google Sheets بنجاح');
            setTimeout(() => setSheetsSyncSuccess(null), 3500);
          }}
        />
      )}

    </div>
  );
};
