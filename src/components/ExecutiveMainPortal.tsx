import React, { useState } from 'react';
import {
  SystemUserRole,
  BranchInfo,
  AppTab,
  ROLE_PERMISSIONS_CONFIG,
  SupplierEntity,
  ExpenseEntity,
  HighMarginProduct,
  CustomerGroupType,
  EmployeeInfo
} from '../types';
import { EmployeeManagementHub } from './EmployeeManagementHub';
import {
  Users,
  Truck,
  UserCheck,
  Receipt,
  Package,
  Search,
  Phone,
  MessageCircle,
  Plus,
  ArrowUpRight,
  TrendingUp,
  Building2,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  Sparkles,
  ShoppingBag,
  DollarSign,
  Filter,
  Eye,
  Volume2,
  HeartPulse,
  Layers,
  MapPin,
  Calendar,
  AlertCircle,
  Edit2,
  Trash2,
  Send,
  Copy,
  Check,
  Share2,
  Megaphone,
  CheckSquare,
  Square,
  X
} from 'lucide-react';

interface ExecutiveMainPortalProps {
  currentUserType: SystemUserRole;
  branches: BranchInfo[];
  onAddBranch?: (branch: BranchInfo) => void;
  onUpdateBranch?: (branch: BranchInfo) => void;
  onDeleteBranch?: (branchId: string) => void;
  onNavigateToTab: (tab: AppTab) => void;
}

interface CustomerItem {
  id: string;
  name: string;
  phone: string;
  group: string;
  branch: string;
  lastOrder: string;
  totalSpentYER: number;
  status: 'نشط' | 'متردد' | 'VIP';
  lastVisit: string;
}

interface EmployeeItem {
  id: string;
  name: string;
  phone: string;
  role: SystemUserRole;
  roleTitle: string;
  branch: string;
  status: 'نشط' | 'في إجازة';
  hireDate: string;
  specialty: string;
}

interface CustomerGroupItem {
  id: string;
  name: string;
  category: CustomerGroupType;
  discountPercent: number;
  description: string;
  customersCount: number;
}

export const ExecutiveMainPortal: React.FC<ExecutiveMainPortalProps> = ({
  currentUserType,
  branches,
  onAddBranch,
  onUpdateBranch,
  onDeleteBranch,
  onNavigateToTab
}) => {
  const [activeSection, setActiveSection] = useState<'customers' | 'marketing_broadcast' | 'suppliers' | 'employees' | 'branches' | 'customer_groups' | 'expenses' | 'inventory'>('customers');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBranchFilter, setSelectedBranchFilter] = useState('الكل');

  const permissions = ROLE_PERMISSIONS_CONFIG[currentUserType];
  const isAlmubarazi = currentUserType === 'almubarazi_admin';
  const isSupervisor = currentUserType === 'branch_supervisor';

  // 1. Customers State
  const [customersList, setCustomersList] = useState<CustomerItem[]>([
    {
      id: 'cust-1',
      name: 'د. مروان الشامي',
      phone: '771234567',
      group: 'تأمين صحي (الشركة المتحدة)',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      lastOrder: 'عدسات حماية شاشات Blue-Cut نانوية',
      totalSpentYER: 45000,
      status: 'VIP',
      lastVisit: '2026/09/29'
    },
    {
      id: 'cust-2',
      name: 'الحاجة / فاطمة عبدالملك',
      phone: '770987654',
      group: 'تأمين صحي (التأمين الإسلامي)',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      lastOrder: 'سماعة ReSound LiNX Quattro رقمية',
      totalSpentYER: 160000,
      status: 'VIP',
      lastVisit: '2026/09/28'
    },
    {
      id: 'cust-3',
      name: 'المهندس / عبدالكريم المؤيد',
      phone: '733445566',
      group: 'كبار العملاء VIP',
      branch: 'فرع حدة',
      lastOrder: 'عدسات بولي كربونايت ضد الكسر والصدمات',
      totalSpentYER: 32000,
      status: 'VIP',
      lastVisit: '2026/09/30'
    },
    {
      id: 'cust-4',
      name: 'أ. يحيى الحيمي',
      phone: '774556677',
      group: 'نقداً',
      branch: 'فرع التحرير',
      lastOrder: 'نظارة شمسية مستقطبة Polarized UV400',
      totalSpentYER: 24000,
      status: 'نشط',
      lastVisit: '2026/09/27'
    },
    {
      id: 'cust-5',
      name: 'د. سهى عبدالكريم',
      phone: '733887766',
      group: 'دفعات وأقساط',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      lastOrder: 'عدسات لاصقة تجميلية ملونة مسامية',
      totalSpentYER: 18000,
      status: 'نشط',
      lastVisit: '2026/09/26'
    },
    {
      id: 'cust-6',
      name: 'الكابتن / طارق باعباد',
      phone: '770112233',
      group: 'كبار العملاء VIP',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      lastOrder: 'عدسات Hi-Index مضغوطة + إطار رياضي',
      totalSpentYER: 38000,
      status: 'VIP',
      lastVisit: '2026/09/25'
    }
  ]);

  // 2. Employees State
  const [employeesList, setEmployeesList] = useState<EmployeeItem[]>([
    {
      id: 'emp-1',
      name: 'د. وليد المبرزي',
      phone: '770375650',
      role: 'almubarazi_admin',
      roleTitle: 'المبرزي (المدير والمحاسب العام)',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      status: 'نشط',
      hireDate: '2020/01/01',
      specialty: 'إدارة عامة واستشارات بصريات'
    },
    {
      id: 'emp-2',
      name: 'سامي الحكيمي',
      phone: '772114455',
      role: 'branch_supervisor',
      roleTitle: 'مشرف فرع حدة',
      branch: 'فرع حدة',
      status: 'نشط',
      hireDate: '2023/06/15',
      specialty: 'إدارة مبيعات وإخلاء عهدة'
    },
    {
      id: 'emp-3',
      name: 'أحمد الصنعاني',
      phone: '774558899',
      role: 'sales_cashier',
      roleTitle: 'بائع وكاشير',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      status: 'نشط',
      hireDate: '2024/02/10',
      specialty: 'خدمة عملاء وفواتير حرارية'
    },
    {
      id: 'emp-4',
      name: 'أ. كمال الرازحي',
      phone: '773322114',
      role: 'branch_supervisor',
      roleTitle: 'أخصائي السمعيات وتخطيط السمع',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      status: 'نشط',
      hireDate: '2023/09/01',
      specialty: 'تخطيط السمع وبرمجة ReSound'
    },
    {
      id: 'emp-5',
      name: 'د. أسامة الفقيه',
      phone: '775588221',
      role: 'sales_cashier',
      roleTitle: 'فاحص بصريات معتمد',
      branch: 'فرع التحرير',
      status: 'نشط',
      hireDate: '2024/04/01',
      specialty: 'فحص النظر الكمبيوتري والعدسات'
    }
  ]);

  // 3. Customer Groups State
  const [customerGroups, setCustomerGroups] = useState<CustomerGroupItem[]>([
    {
      id: 'grp-1',
      name: 'نقداً (عملاء المعرض المباشر)',
      category: 'نقداً',
      discountPercent: 0,
      description: 'المبيعات اليومية النقدية مع إمكانية منح هدايا مجانية ومحاليل تعقيم',
      customersCount: 140
    },
    {
      id: 'grp-2',
      name: 'تأمين صحي معتمد (شركات ومؤسسات)',
      category: 'تأمين صحي',
      discountPercent: 15,
      description: 'خصم التأمين المتفق عليه مع احتساب نسبة التحمل النقدية والمطالبات',
      customersCount: 85
    },
    {
      id: 'grp-3',
      name: 'كبار العملاء VIP ونقابة الأطباء',
      category: 'نقداً',
      discountPercent: 20,
      description: 'خصم خاص 20% لكبار الشخصيات والأطباء والمهندسين وأعضاء النقابات',
      customersCount: 42
    },
    {
      id: 'grp-4',
      name: 'دفعات وأقساط ميسرة',
      category: 'دفعات وأقساط',
      discountPercent: 5,
      description: 'سداد دفعة أولى عند الفحص والمتبقي عند استلام وتجربة النظارة أو السماعة',
      customersCount: 28
    },
    {
      id: 'grp-5',
      name: 'آجل / حسابات مدينة وشركات ضامنة',
      category: 'آجل / حسابات مدينة',
      discountPercent: 10,
      description: 'حسابات آجلة معتمدة للشركات والمستشفيات تسدد شهرياً بموجب كشف حساب',
      customersCount: 19
    }
  ]);

  // 4. Suppliers State
  const [suppliersList, setSuppliersList] = useState<SupplierEntity[]>([
    {
      id: 'sup-1',
      name: 'معمل الصنعاني للعدسات النانوية والقص الآلي',
      companyName: 'مؤسسة الصنعاني للبصريات التخصصية',
      phone: '777112233',
      category: 'معامل عدسات نانوية',
      totalBalanceDueYER: 340000,
      totalInvoicesCount: 42,
      accountCode: '210101-LAB-SANAA',
      city: 'صنعاء - شارع الزبيري',
      status: 'نشط'
    },
    {
      id: 'sup-2',
      name: 'وكالة ReSound العالمية للحلول السمعية (اليمن)',
      companyName: 'GN Hearing Denmark - وكيل اليمن',
      phone: '771445566',
      category: 'سماعات ReSound وملحقاتها',
      totalBalanceDueYER: 890000,
      totalInvoicesCount: 18,
      accountCode: '210102-RESOUND-YE',
      city: 'صنعاء - حدة',
      status: 'نشط'
    },
    {
      id: 'sup-3',
      name: 'المورد الإيطالي للإطارات المرنة والتيتانيوم',
      companyName: 'مجموعة النخبة للمستلزمات البصرية',
      phone: '733889900',
      category: 'إطارات ونظارات شمسية',
      totalBalanceDueYER: 180000,
      totalInvoicesCount: 25,
      accountCode: '210103-FRAMES-LUX',
      city: 'صنعاء - الدائري',
      status: 'نشط'
    },
    {
      id: 'sup-4',
      name: 'المؤسسة الوطنية للمحاليل الطبية المعقمة',
      companyName: 'الوطنية للمستلزمات الطبية',
      phone: '770998877',
      category: 'عدسات لاصقة ومحاليل',
      totalBalanceDueYER: 65000,
      totalInvoicesCount: 14,
      accountCode: '210104-SOLUTIONS-NAT',
      city: 'صنعاء - شارع التحرير',
      status: 'نشط'
    }
  ]);

  // 5. Expenses State
  const [expensesList, setExpensesList] = useState<ExpenseEntity[]>([
    {
      id: 'exp-1',
      title: 'شراء ضيافة ومشروبات لمعرض فرع الزبيري',
      expenseCategory: 'نثريات وضيافة',
      amountYER: 4500,
      date: '2026/09/30',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      paidBy: 'أحمد الصنعاني',
      receiptVoucherNo: 'EXP-PETTY-120',
      hasReceiptImage: true,
      status: 'معتمد',
      accountCode: '510401-PETTY'
    },
    {
      id: 'exp-2',
      title: 'شراء ورق طباعة إيصالات حرارية 80mm',
      expenseCategory: 'نثريات وضيافة',
      amountYER: 6000,
      date: '2026/09/29',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      paidBy: 'أحمد الصنعاني',
      receiptVoucherNo: 'EXP-PETTY-119',
      hasReceiptImage: true,
      status: 'معتمد',
      accountCode: '510402-PRINT'
    },
    {
      id: 'exp-3',
      title: 'صيانة جهاز فحص النظر الكمبيوتري (Auto-Refractometer)',
      expenseCategory: 'صيانة ومعدات',
      amountYER: 25000,
      date: '2026/09/28',
      branch: 'فرع حدة',
      paidBy: 'سامي الحكيمي',
      receiptVoucherNo: 'EXP-MAINT-441',
      hasReceiptImage: true,
      status: 'معتمد',
      accountCode: '510403-MAINT'
    },
    {
      id: 'exp-4',
      title: 'سداد فاتورة الإنترنت فايبر والكهرباء',
      expenseCategory: 'كهرباء ومياه ونت',
      amountYER: 18000,
      date: '2026/09/27',
      branch: 'الفرع الرئيسي (شارع الزبيري)',
      paidBy: 'د. وليد المبرزي',
      receiptVoucherNo: 'EXP-UTIL-881',
      hasReceiptImage: true,
      status: 'معتمد',
      accountCode: '510404-UTIL'
    }
  ]);

  // 6. High Margin Products State
  const [inventoryList, setInventoryList] = useState<HighMarginProduct[]>([
    {
      id: 'prod-1',
      name: 'عدسات Anti-Laser & Blue-Cut النانوية',
      category: 'ضد الليزر والشاشات',
      description: 'حماية كاملة 100% من الأشعة الزرقاء الصادرة من الشاشات وأشعة الليزر مع طبقة طاردة للغبار والماء',
      costPriceYER: 6500,
      sellingPriceYER: 24000,
      profitMarginPercent: 72.9,
      targetAudience: 'المبرمجين، مستخدمي الهواتف والحواسيب، الطلاب، وموظفي البنوك',
      sellingPitch: 'احمِ شبكية عينك من الصداع وجفاف العين بنفاذية ضوء 99.8%',
      warranty: 'ضمان سنة ضد الخدش وتغير اللون',
      bundleSuggestion: 'إطار تيتانيوم مرن + بخاخ نانو معقم مجاني'
    },
    {
      id: 'prod-2',
      name: 'عدسات Polycarbonate فائقة التحمل (ضد الكسر)',
      category: 'ضد الكسر والصدمات',
      description: 'مادة بولي كربونايت مضغوطة غير قابلة للكسر حتى تحت الصدمات الشديدة وحوادث السير',
      costPriceYER: 8000,
      sellingPriceYER: 28000,
      profitMarginPercent: 71.4,
      targetAudience: 'الأطفال، الرياضيين، المهندسين الميدانيين، والعسكريين',
      sellingPitch: 'أمان بصري مطلق لعينيك لا ينكسر ولا يتشظى أبداً',
      warranty: 'ضمان سنتين شامل ضد الكسر',
      bundleSuggestion: 'إطار رياضي سيليكون مع حزام تثبيت'
    },
    {
      id: 'prod-3',
      name: 'سماعات ReSound ONE الدنماركية الرقمية المخفية',
      category: 'سماعات ReSound',
      description: 'تقنية ميكروفون داخل الأذن M&RIE مع فلترة ضوضاء ذكية وبلوتوث مباشر للهواتف الذكية',
      costPriceYER: 75000,
      sellingPriceYER: 195000,
      profitMarginPercent: 61.5,
      targetAudience: 'كبار السن، ذوي الضعف السمعي الحسي العصبي، ورجال الأعمال',
      sellingPitch: 'استعد صوت الحياة الطبيعي بدقة متناهية وسماعة غير مرئية للآخرين',
      warranty: 'ضمان سنتين مع صيانة وبرمجة دورية مجانية',
      bundleSuggestion: 'شاحن سريع + بطاريات إضافية + فحص تخطيط سمع دوري'
    }
  ]);

  // Bulk WhatsApp Marketing State
  const [broadcastTargetGroup, setBroadcastTargetGroup] = useState('الكل');
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<string[]>(customersList.map(c => c.id));
  const [broadcastMessage, setBroadcastMessage] = useState(
    `عروض حصرية من مركز المبرزي للبصريات والسمعيات (صنعاء - شارع الزبيري) 👓👂\n\n` +
    `نقدم لكم فحص نظر كمبيوتري دقيق وتخطيط سمع نقي مجاناً مع كل طلب، بالإضافة إلى خصم خاص 25% على عدسات Blue-Cut لحماية العين من الشاشات وسماعات ReSound الدنماركية المخفية.\n\n` +
    `📍 موقعنا: صنعاء - شارع الزبيري (جوار مستشفى نور اليمن للعيون)\n` +
    `📞 هاتف: 733367588 | واتساب: 770375650\n` +
    `نتشرف بزيارتكم دائماً!`
  );
  const [copiedBroadcast, setCopiedBroadcast] = useState(false);
  const [copiedPhones, setCopiedPhones] = useState(false);
  const [broadcastSentStatus, setBroadcastSentStatus] = useState<string | null>(null);

  // Marketing AIDA Templates
  const aidaTemplates = [
    {
      title: 'عرض حماية الشاشات (Blue-Cut)',
      text: `عانيت من الصداع وإجهاد العين أمام الشاشات؟ 💻📱\nفي مركز المبرزي للبصريات والسمعيات (شارع الزبيري)، نوفر لك عدسات Blue-Cut النانوية الأصلية التي تحجب 100% من الأشعة الزرقاء الضارة مع وضوح رؤية فائق.\nاحصل الآن على فحص نظر كمبيوتري مجاني + خصم 30% على الإطار المرن!\n📍 صنعاء - شارع الزبيري جوار مستشفى نور اليمن\n📞 واتساب: 770375650`
    },
    {
      title: 'عرض سماعات ReSound الدنماركية',
      text: `صوت العائلة لا يُعوض.. استعد متعة السمع بوضوح تام! 👂❤️\nسماعات ReSound ONE الدنماركية الرقمية المخفية كلياً داخل الأذن، مع فلترة ذكية للضوضاء وضمان سنتين وصيانة دورية مجانية لدى مركز المبرزي.\nتفضل بزيارتنا لإجراء تخطيط سمع مجاني وتجربة السماعة فوراً!\n📍 صنعاء - شارع الزبيري\n📞 واتساب: 770375650`
    },
    {
      title: 'عرض كبار العملاء VIP والأطباء',
      text: `تحية خاصة من إدارة مركز المبرزي للبصريات والسمعيات 🌟\nيسرنا دعوتكم للاستفادة من عرض الـ VIP الحصري بخصم 20% على كافة النظارات الشمسية المستقطبة UV400 والعدسات الطبية المضغوطة Hi-Index.\nخدمة الفحص السريع وتركيب العدسات خلال 30 دقيقة فقط في فرع شارع الزبيري.\n📞 تواصل معنا مباشرة: 770375650`
    }
  ];

  // Modals Management
  const [editingEmployee, setEditingEmployee] = useState<EmployeeItem | null>(null);
  const [editingBranch, setEditingBranch] = useState<BranchInfo | null>(null);
  const [editingGroup, setEditingGroup] = useState<CustomerGroupItem | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<CustomerItem | null>(null);
  const [deleteConfirmItem, setDeleteConfirmItem] = useState<{ type: 'employee' | 'branch' | 'group' | 'customer'; id: string; name: string } | null>(null);

  // Quick Add Branch Modal
  const [showAddBranchModal, setShowAddBranchModal] = useState(false);
  const [newBranchName, setNewBranchName] = useState('');
  const [newBranchAddress, setNewBranchAddress] = useState('');
  const [newBranchPhone, setNewBranchPhone] = useState('770000000');
  const [newBranchWhatsapp, setNewBranchWhatsapp] = useState('770375650');

  // Quick Add Employee Modal
  const [showAddEmployeeModal, setShowAddEmployeeModal] = useState(false);
  const [newEmpName, setNewEmpName] = useState('');
  const [newEmpPhone, setNewEmpPhone] = useState('');
  const [newEmpBranch, setNewEmpBranch] = useState(branches[0]?.name || 'الفرع الرئيسي (شارع الزبيري)');
  const [newEmpRole, setNewEmpRole] = useState<SystemUserRole>('sales_cashier');
  const [newEmpSpecialty, setNewEmpSpecialty] = useState('بصريات وخدمة عملاء');

  // Handlers for Employees
  const handleSaveEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingEmployee) {
      setEmployeesList(prev => prev.map(emp => emp.id === editingEmployee.id ? editingEmployee : emp));
      setEditingEmployee(null);
    } else if (newEmpName && newEmpPhone) {
      const newEmp: EmployeeItem = {
        id: `emp-${Date.now()}`,
        name: newEmpName.trim(),
        phone: newEmpPhone.trim(),
        branch: newEmpBranch,
        role: newEmpRole,
        roleTitle: newEmpRole === 'almubarazi_admin' ? 'مدير عام ومحاسب' : newEmpRole === 'branch_supervisor' ? 'مشرف فرع' : 'بائع وكاشير',
        status: 'نشط',
        hireDate: new Date().toLocaleDateString('ar-YE'),
        specialty: newEmpSpecialty
      };
      setEmployeesList(prev => [...prev, newEmp]);
      setShowAddEmployeeModal(false);
      setNewEmpName('');
      setNewEmpPhone('');
    }
  };

  // Handlers for Branches
  const handleSaveBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingBranch) {
      if (onUpdateBranch) onUpdateBranch(editingBranch);
      setEditingBranch(null);
    } else if (newBranchName && newBranchAddress) {
      const newBr: BranchInfo = {
        id: `br-${Date.now()}`,
        name: newBranchName.trim(),
        address: newBranchAddress.trim(),
        phone: newBranchPhone.trim(),
        whatsapp: newBranchWhatsapp.trim(),
        isMainBranch: false,
        staffCount: 2,
        activeOrdersCount: 0
      };
      if (onAddBranch) onAddBranch(newBr);
      setShowAddBranchModal(false);
      setNewBranchName('');
      setNewBranchAddress('');
    }
  };

  // Handlers for Customer Groups
  const handleSaveGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingGroup) {
      setCustomerGroups(prev => prev.map(g => g.id === editingGroup.id ? editingGroup : g));
      setEditingGroup(null);
    }
  };

  // Handlers for Customers
  const handleSaveCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCustomer) {
      setCustomersList(prev => prev.map(c => c.id === editingCustomer.id ? editingCustomer : c));
      setEditingCustomer(null);
    }
  };

  // Delete Confirm Action
  const handleConfirmDelete = () => {
    if (!deleteConfirmItem) return;
    const { type, id } = deleteConfirmItem;

    if (type === 'employee') {
      setEmployeesList(prev => prev.filter(e => e.id !== id));
    } else if (type === 'branch') {
      if (onDeleteBranch) onDeleteBranch(id);
    } else if (type === 'group') {
      setCustomerGroups(prev => prev.filter(g => g.id !== id));
    } else if (type === 'customer') {
      setCustomersList(prev => prev.filter(c => c.id !== id));
    }
    setDeleteConfirmItem(null);
  };

  // Copy Broadcast Text
  const handleCopyBroadcastText = () => {
    navigator.clipboard.writeText(broadcastMessage);
    setCopiedBroadcast(true);
    setTimeout(() => setCopiedBroadcast(false), 2000);
  };

  // Copy Selected Phone Numbers
  const handleCopyPhoneNumbers = () => {
    const selectedPhones = customersList
      .filter(c => selectedCustomerIds.includes(c.id))
      .map(c => c.phone)
      .join(', ');
    navigator.clipboard.writeText(selectedPhones);
    setCopiedPhones(true);
    setTimeout(() => setCopiedPhones(false), 2000);
  };

  // Toggle selection for bulk marketing
  const handleToggleSelectCustomer = (id: string) => {
    setSelectedCustomerIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleSelectAllCustomers = () => {
    if (selectedCustomerIds.length === filteredCustomers.length) {
      setSelectedCustomerIds([]);
    } else {
      setSelectedCustomerIds(filteredCustomers.map(c => c.id));
    }
  };

  // Filter lists
  const filteredCustomers = customersList.filter(c => 
    (selectedBranchFilter === 'الكل' || c.branch.includes(selectedBranchFilter)) &&
    (broadcastTargetGroup === 'الكل' || c.group.includes(broadcastTargetGroup)) &&
    (c.name.includes(searchQuery) || c.phone.includes(searchQuery) || c.group.includes(searchQuery))
  );

  const filteredEmployees = employeesList.filter(e =>
    (selectedBranchFilter === 'الكل' || e.branch.includes(selectedBranchFilter)) &&
    (e.name.includes(searchQuery) || e.phone.includes(searchQuery) || e.roleTitle.includes(searchQuery))
  );

  const filteredBranches = branches.filter(b =>
    b.name.includes(searchQuery) || b.address.includes(searchQuery) || b.phone.includes(searchQuery)
  );

  const filteredGroups = customerGroups.filter(g =>
    g.name.includes(searchQuery) || g.description.includes(searchQuery)
  );

  const filteredSuppliers = suppliersList.filter(s =>
    s.name.includes(searchQuery) || s.category.includes(searchQuery) || s.companyName.includes(searchQuery)
  );

  const filteredExpenses = expensesList.filter(x =>
    (selectedBranchFilter === 'الكل' || x.branch.includes(selectedBranchFilter)) &&
    (x.title.includes(searchQuery) || x.expenseCategory.includes(searchQuery) || x.paidBy.includes(searchQuery))
  );

  const totalExpenseYER = expensesList.reduce((acc, curr) => acc + curr.amountYER, 0);
  const totalSuppliersBalanceYER = suppliersList.reduce((acc, curr) => acc + curr.totalBalanceDueYER, 0);

  return (
    <div className="py-6 px-4 max-w-7xl mx-auto space-y-8 animate-fadeIn">
      
      {/* Top Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-teal-950/50 to-slate-900 border border-teal-500/30 p-6 lg:p-8 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>الواجهة الرئيسية الشاملة والميسرة لإدارة مركز المبرزي (صنعاء)</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-display font-extrabold text-white tracking-tight">
              مركز المبرزي للبصريات والسمعيات
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              تحكم كامل وتعديل وحذف لـ <strong>العملاء، الفروع، الموظفين، فئات العملاء، الموردين، والمصروفات</strong> مع إطلاق حملات ورسائل تسويقية جماعية بالواتساب.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigateToTab('operations')}
              className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-400 hover:from-teal-400 hover:to-emerald-300 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-teal-500/20 transition-all cursor-pointer"
            >
              <Receipt className="w-4 h-4" />
              <span>نقطة البيع السريعة (POS)</span>
            </button>

            <button
              onClick={() => setActiveSection('marketing_broadcast')}
              className="px-4 py-2.5 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer"
            >
              <Megaphone className="w-4 h-4 text-emerald-400" />
              <span>حملة واتساب جماعية</span>
            </button>

            <button
              onClick={() => onNavigateToTab('insurance')}
              className="px-4 py-2.5 rounded-2xl bg-slate-900/90 hover:bg-slate-800 text-teal-300 border border-teal-500/30 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer"
            >
              <HeartPulse className="w-4 h-4" />
              <span>سجلات التأمين الطبي</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Pillars Navigation Tabs */}
      <div className="bg-slate-900/90 p-2 rounded-2xl border border-slate-800 shadow-xl">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          
          <button
            onClick={() => {
              if (activeSection === 'suppliers' || activeSection === 'inventory' || activeSection === 'expenses' || activeSection === 'employees') {
                setActiveSection('branches');
              }
            }}
            className={`px-4 py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              activeSection === 'branches' || activeSection === 'customers' || activeSection === 'customer_groups' || activeSection === 'marketing_broadcast'
                ? 'bg-gradient-to-r from-teal-500 to-emerald-400 text-slate-950 shadow-md font-black'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60 bg-slate-950/60'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>1. المبيعات والفروع والعملاء</span>
          </button>

          <button
            onClick={() => setActiveSection('suppliers')}
            className={`px-4 py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              activeSection === 'suppliers' || activeSection === 'inventory'
                ? 'bg-gradient-to-r from-teal-500 to-emerald-400 text-slate-950 shadow-md font-black'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60 bg-slate-950/60'
            }`}
          >
            <Truck className="w-4 h-4" />
            <span>2. المشتريات والموردين</span>
          </button>

          <button
            onClick={() => setActiveSection('expenses')}
            className={`px-4 py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              activeSection === 'expenses'
                ? 'bg-gradient-to-r from-teal-500 to-emerald-400 text-slate-950 shadow-md font-black'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60 bg-slate-950/60'
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>3. المصروفات والنثريات</span>
          </button>

          <button
            onClick={() => setActiveSection('employees')}
            className={`px-4 py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              activeSection === 'employees'
                ? 'bg-gradient-to-r from-teal-500 to-emerald-400 text-slate-950 shadow-md font-black'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60 bg-slate-950/60'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>4. شؤون الموظفين والدوام</span>
          </button>

        </div>

        {/* Sub-Tabs for Sales Pillar */}
        {(activeSection === 'branches' || activeSection === 'customers' || activeSection === 'customer_groups' || activeSection === 'marketing_broadcast') && (
          <div className="mt-3 pt-3 border-t border-slate-800/80 flex items-center gap-1.5 overflow-x-auto text-xs">
            <button
              onClick={() => setActiveSection('branches')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeSection === 'branches'
                  ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>فروع المركز ({branches.length})</span>
            </button>

            <button
              onClick={() => setActiveSection('customers')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeSection === 'customers'
                  ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>العملاء والمراجعين ({customersList.length})</span>
            </button>

            <button
              onClick={() => setActiveSection('customer_groups')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeSection === 'customer_groups'
                  ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>فئات ومجموعات العملاء ({customerGroups.length})</span>
            </button>

            <button
              onClick={() => setActiveSection('marketing_broadcast')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeSection === 'marketing_broadcast'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Megaphone className="w-3.5 h-3.5" />
              <span>رسائل وتسويق واتساب جماعي</span>
            </button>

            <button
              onClick={() => onNavigateToTab('operations')}
              className="px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 text-teal-400 hover:text-teal-300 mr-auto whitespace-nowrap"
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>شاشة نقاط البيع السريعة POS ←</span>
            </button>
          </div>
        )}

        {/* Sub-Tabs for Purchases Pillar */}
        {(activeSection === 'suppliers' || activeSection === 'inventory') && (
          <div className="mt-3 pt-3 border-t border-slate-800/80 flex items-center gap-1.5 overflow-x-auto text-xs">
            <button
              onClick={() => setActiveSection('suppliers')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeSection === 'suppliers'
                  ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Truck className="w-3.5 h-3.5" />
              <span>الموردين ومعامل العدسات ({suppliersList.length})</span>
            </button>

            <button
              onClick={() => setActiveSection('inventory')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeSection === 'inventory'
                  ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>المخزون والمنتجات عالية الهامش ({inventoryList.length})</span>
            </button>
          </div>
        )}
      </div>

      {/* Control Bar: Search & Branch Filter */}
      {activeSection !== 'marketing_broadcast' && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900/60 border border-slate-800">
          <div className="relative flex-1 max-w-md">
            <input
              type="text"
              placeholder="بحث فوري بالاسم، رقم الهاتف، الصنف أو الفرع..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2.5 pl-10 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-teal-400 font-sans"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto text-xs">
            <span className="text-slate-400 shrink-0 font-semibold">تصفية الفرع:</span>
            {['الكل', 'الزبيري', 'حدة', 'التحرير', 'الستين'].map(br => (
              <button
                key={br}
                onClick={() => setSelectedBranchFilter(br)}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all shrink-0 ${
                  selectedBranchFilter === br
                    ? 'bg-teal-500 text-slate-950 shadow-sm'
                    : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
                }`}
              >
                {br}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 1: CUSTOMERS */}
      {activeSection === 'customers' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-teal-400" />
              <span>دليل العملاء والمرضى (إمكانية التعديل، الحذف، والمراسلة)</span>
            </h3>
            <button
              onClick={() => onNavigateToTab('operations')}
              className="text-xs text-teal-400 hover:text-teal-300 font-semibold flex items-center gap-1"
            >
              <span>تسجيل فاتورة جديدة في POS</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCustomers.map(cust => (
              <div key={cust.id} className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-white text-sm">{cust.name}</h4>
                      <span className="text-[11px] text-teal-300 font-medium block mt-0.5">{cust.branch}</span>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded-md font-semibold bg-slate-800 text-teal-300 border border-slate-700">
                      {cust.group}
                    </span>
                  </div>

                  <div className="text-xs space-y-1 mt-3 pt-2 border-t border-slate-800/80 text-slate-400">
                    <div className="flex justify-between">
                      <span>آخر طلب:</span>
                      <span className="text-slate-200 font-medium truncate max-w-[180px]">{cust.lastOrder}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>إجمالي التعاملات:</span>
                      <span className="text-amber-300 font-bold font-mono-numbers">{cust.totalSpentYER.toLocaleString()} ر.ي</span>
                    </div>
                    <div className="flex justify-between">
                      <span>تاريخ الزيارة:</span>
                      <span className="font-mono-numbers">{cust.lastVisit}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-800/60">
                  <div className="flex items-center gap-2">
                    <a
                      href={`https://wa.me/967${cust.phone}?text=${encodeURIComponent(`أهلاً بك عميلنا العزيز ${cust.name} من مركز المبرزي للبصريات والسمعيات (صنعاء - شارع الزبيري).`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 py-1.5 px-3 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 font-bold text-xs flex items-center justify-center gap-1.5 transition-all border border-emerald-500/30"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>واتساب ({cust.phone})</span>
                    </a>

                    <a
                      href={`tel:${cust.phone}`}
                      className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                      title="اتصال هاتفي"
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  {/* Edit & Delete Customer Buttons */}
                  <div className="flex items-center justify-end gap-1.5 text-xs pt-1 border-t border-slate-800/40">
                    <button
                      onClick={() => setEditingCustomer(cust)}
                      className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-teal-300 flex items-center gap-1 font-semibold text-[11px]"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>تعديل</span>
                    </button>
                    <button
                      onClick={() => setDeleteConfirmItem({ type: 'customer', id: cust.id, name: cust.name })}
                      className="px-2 py-1 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 flex items-center gap-1 font-semibold text-[11px] border border-rose-800/40"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>حذف</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION: BULK WHATSAPP MARKETING BROADCAST */}
      {activeSection === 'marketing_broadcast' && (
        <div className="space-y-6">
          <div className="p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-emerald-400" />
                  <span>مركز إطلاق الرسائل والحملات التسويقية الجماعية بالواتساب (AIDA)</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  إرسال عروض ترويجية محسوبة العائد (ROI) لكافة أرقام الهواتف المحفوظة مع إمكانية الفلترة بنقرة واحدة
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyPhoneNumbers}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-teal-300 font-bold text-xs flex items-center gap-1.5 transition-all border border-slate-700"
                >
                  {copiedPhones ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span>نسخ أرقام العملاء ({selectedCustomerIds.length})</span>
                </button>
                <button
                  onClick={handleCopyBroadcastText}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 font-bold text-xs flex items-center gap-1.5 transition-all border border-slate-700"
                >
                  {copiedBroadcast ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span>نسخ نص الإعلان</span>
                </button>
              </div>
            </div>

            {/* AIDA Ready Templates Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2">قوالب تسويقية جاهزة ومعتمدة (صيغ AIDA لمركز المبرزي):</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {aidaTemplates.map((tpl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setBroadcastMessage(tpl.text)}
                    className="p-3 rounded-2xl bg-slate-950 border border-slate-800 hover:border-teal-500/50 text-right space-y-1 transition-all group"
                  >
                    <span className="font-bold text-xs text-teal-300 block group-hover:text-teal-200">✨ {tpl.title}</span>
                    <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">{tpl.text}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Message Box */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">نص الرسالة التسويقية الموجهة:</label>
              <textarea
                rows={5}
                value={broadcastMessage}
                onChange={(e) => setBroadcastMessage(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-2xl p-4 text-xs text-white leading-relaxed focus:outline-none focus:border-teal-400 font-sans"
              />
            </div>

            {/* Customer Audience Filter */}
            <div className="space-y-3 pt-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-300">الجمهور المستهدف:</span>
                  <select
                    value={broadcastTargetGroup}
                    onChange={(e) => setBroadcastTargetGroup(e.target.value)}
                    className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-teal-300 font-semibold focus:outline-none focus:border-teal-400"
                  >
                    <option value="الكل">كافة فئات العملاء ({customersList.length})</option>
                    <option value="تأمين صحي">عملاء التأمين الصحي</option>
                    <option value="كبار العملاء VIP">كبار العملاء VIP</option>
                    <option value="نقداً">عملاء الدفع النقدي</option>
                    <option value="دفعات وأقساط">عملاء الأقساط</option>
                  </select>
                </div>

                <button
                  onClick={handleSelectAllCustomers}
                  className="text-xs text-teal-400 font-semibold hover:underline"
                >
                  {selectedCustomerIds.length === filteredCustomers.length ? 'إلغاء تحديد الكل' : 'تحديد جميع العملاء'}
                </button>
              </div>

              {/* Selected Customers Chips */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-1">
                {filteredCustomers.map(cust => (
                  <div
                    key={cust.id}
                    onClick={() => handleToggleSelectCustomer(cust.id)}
                    className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-all ${
                      selectedCustomerIds.includes(cust.id)
                        ? 'bg-emerald-950/40 border-emerald-500/50 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {selectedCustomerIds.includes(cust.id) ? (
                        <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-500 shrink-0" />
                      )}
                      <div>
                        <span className="font-bold text-xs block">{cust.name}</span>
                        <span className="text-[10px] text-slate-400 font-mono">{cust.phone}</span>
                      </div>
                    </div>

                    <a
                      href={`https://wa.me/967${cust.phone}?text=${encodeURIComponent(broadcastMessage)}`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="p-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/40 text-emerald-300 text-[10px] font-bold shrink-0"
                      title="إرسال فوري لهذا الرقم"
                    >
                      إرسال ↗
                    </a>
                  </div>
                ))}
              </div>
            </div>

            {/* Launch Action */}
            <div className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="text-xs text-slate-400 font-mono-numbers">
                تم تحديد <strong className="text-emerald-400 font-bold">{selectedCustomerIds.length}</strong> أرقام هواتف لإطلاق الحملة
              </span>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={() => {
                    const firstPhone = customersList.find(c => selectedCustomerIds.includes(c.id))?.phone || '770375650';
                    window.open(`https://wa.me/967${firstPhone}?text=${encodeURIComponent(broadcastMessage)}`, '_blank');
                    setBroadcastSentStatus('تم بدء إرسال الحملة التسويقية عبر نافذة الواتساب بنجاح.');
                    setTimeout(() => setBroadcastSentStatus(null), 4000);
                  }}
                  className="flex-1 sm:flex-initial py-3 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>بدء إرسال الحملة الجماعية عبر الواتساب</span>
                </button>
              </div>
            </div>

            {broadcastSentStatus && (
              <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{broadcastSentStatus}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 2: BRANCHES */}
      {activeSection === 'branches' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Building2 className="w-5 h-5 text-teal-400" />
                <span>فروع مركز المبرزي في صنعاء (إمكانية التعديل والإضافة والحذف)</span>
              </h3>
              <p className="text-xs text-slate-400">إدارة فروع المركز وعناوينها وأرقام التواصل المباشر</p>
            </div>

            {(isAlmubarazi || isSupervisor) && (
              <button
                onClick={() => setShowAddBranchModal(true)}
                className="px-3.5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-teal-500/20"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة فرع جديد</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredBranches.map(br => (
              <div key={br.id} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-white text-base">{br.name}</h4>
                      <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                        <span>{br.address}</span>
                      </p>
                    </div>
                    {br.isMainBranch && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-amber-950 text-amber-300 border border-amber-800">
                        الفرع الرئيسي
                      </span>
                    )}
                  </div>

                  <div className="text-xs space-y-1.5 mt-4 pt-3 border-t border-slate-800 font-mono-numbers">
                    <div className="flex justify-between text-slate-400">
                      <span>الهاتف:</span>
                      <a href={`tel:${br.phone}`} className="text-teal-300 font-bold hover:underline">{br.phone}</a>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>الواتساب:</span>
                      <a href={`https://wa.me/967${br.whatsapp}`} target="_blank" rel="noreferrer" className="text-emerald-400 font-bold hover:underline">{br.whatsapp}</a>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                  <a
                    href={`https://wa.me/967${br.whatsapp}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-teal-300 text-xs font-semibold text-center block transition-colors border border-slate-800"
                  >
                    واتساب الفرع
                  </a>

                  {isAlmubarazi && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setEditingBranch(br)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-teal-300 transition-colors"
                        title="تعديل بيانات الفرع"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeleteConfirmItem({ type: 'branch', id: br.id, name: br.name })}
                        className="p-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 transition-colors border border-rose-800/40"
                        title="حذف الفرع"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION: EMPLOYEES & HR HUB */}
      {activeSection === 'employees' && (
        <EmployeeManagementHub
          currentUserType={currentUserType}
          branches={branches}
          employees={employeesList.map(e => ({
            id: e.id,
            name: e.name,
            phone: e.phone,
            role: e.role,
            branch: e.branch,
            status: e.status,
            hireDate: e.hireDate,
            baseSalaryYER: 130000
          }))}
          onAddEmployee={(newEmp) => {
            const newItem: EmployeeItem = {
              id: newEmp.id,
              name: newEmp.name,
              phone: newEmp.phone,
              role: newEmp.role,
              roleTitle: newEmp.role === 'almubarazi_admin' ? 'مدير عام ومحاسب' : newEmp.role === 'branch_supervisor' ? 'مشرف فرع' : 'بائع وكاشير',
              branch: newEmp.branch,
              status: newEmp.status,
              hireDate: newEmp.hireDate,
              specialty: 'بصريات وخدمة عملاء'
            };
            setEmployeesList(prev => [...prev, newItem]);
          }}
          onUpdateEmployee={(updated) => {
            setEmployeesList(prev => prev.map(e => e.id === updated.id ? {
              ...e,
              name: updated.name,
              phone: updated.phone,
              role: updated.role,
              roleTitle: updated.role === 'almubarazi_admin' ? 'مدير عام ومحاسب' : updated.role === 'branch_supervisor' ? 'مشرف فرع' : 'بائع وكاشير',
              branch: updated.branch,
              status: updated.status,
              hireDate: updated.hireDate
            } : e));
          }}
          onDeleteEmployee={(empId) => {
            setEmployeesList(prev => prev.filter(e => e.id !== empId));
          }}
        />
      )}

      {/* SECTION 4: CUSTOMER GROUPS */}
      {activeSection === 'customer_groups' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Layers className="w-5 h-5 text-teal-400" />
                <span>فئات ومجموعات العملاء وطرق السداد (إمكانية التعديل والحذف)</span>
              </h3>
              <p className="text-xs text-slate-400">تحديد نسب الخصم المعتمدة والمعالجة المحاسبية لكل فئة</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredGroups.map(grp => (
              <div key={grp.id} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-start justify-between">
                    <h4 className="font-bold text-white text-base">{grp.name}</h4>
                    <span className="text-xs font-black text-amber-300 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-800 font-mono-numbers">
                      خصم {grp.discountPercent}%
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-2 leading-relaxed">{grp.description}</p>
                  
                  <div className="mt-4 pt-2 border-t border-slate-800 flex justify-between text-xs text-slate-400">
                    <span>طريقة المعاملة:</span>
                    <span className="text-teal-300 font-semibold">{grp.category}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2">
                  <button
                    onClick={() => setEditingGroup(grp)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-teal-300 flex items-center gap-1 font-semibold text-xs"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>تعديل الفئة</span>
                  </button>
                  {isAlmubarazi && (
                    <button
                      onClick={() => setDeleteConfirmItem({ type: 'group', id: grp.id, name: grp.name })}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 flex items-center gap-1 font-semibold text-xs border border-rose-800/40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 5: SUPPLIERS */}
      {activeSection === 'suppliers' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Truck className="w-5 h-5 text-teal-400" />
                <span>معامل العدسات والوكالات والموردين المعتمدين</span>
              </h3>
              <p className="text-xs text-slate-400">إجمالي أرصدة الذمم المستحقة للموردين: <span className="text-amber-400 font-bold font-mono-numbers">{totalSuppliersBalanceYER.toLocaleString()} ريال يمني</span></p>
            </div>
            <button
              onClick={() => onNavigateToTab('archive')}
              className="text-xs text-teal-400 hover:text-teal-300 font-semibold flex items-center gap-1"
            >
              <span>فتح سجل الأرشفة والموردين</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredSuppliers.map(sup => (
              <div key={sup.id} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] text-teal-400 font-mono bg-teal-950/60 px-2 py-0.5 rounded border border-teal-500/30">
                        {sup.accountCode}
                      </span>
                      <h4 className="font-bold text-white text-base mt-1">{sup.name}</h4>
                      <p className="text-xs text-slate-400">{sup.companyName} - {sup.city}</p>
                    </div>
                    <span className="text-xs px-2.5 py-1 rounded-lg font-semibold bg-slate-800 text-slate-300">
                      {sup.category}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-slate-800 text-xs">
                    <div className="p-2.5 rounded-xl bg-slate-950">
                      <span className="text-slate-400 block text-[11px]">الرصيد المستحق (دائن):</span>
                      <span className="text-amber-400 font-bold font-mono-numbers text-sm">
                        {sup.totalBalanceDueYER.toLocaleString()} ر.ي
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-950">
                      <span className="text-slate-400 block text-[11px]">الطلبيات المسجلة:</span>
                      <span className="text-white font-bold font-mono-numbers text-sm">
                        {sup.totalInvoicesCount} طلبية
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <a
                    href={`https://wa.me/967${sup.phone}?text=${encodeURIComponent(`أهلاً بكم من مركز المبرزي للبصريات والسمعيات، استفسار بشأن مطابقة حساب وتوريد طلبيات المعمل.`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 py-2 rounded-xl bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-all border border-teal-500/30"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>مراسلة المورد واتساب ({sup.phone})</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 6: EXPENSES */}
      {activeSection === 'expenses' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Receipt className="w-5 h-5 text-teal-400" />
                <span>المصروفات وسندات النثريات اليومية للفروع</span>
              </h3>
              <p className="text-xs text-slate-400">إجمالي المصروفات والنثريات المسجلة: <span className="text-rose-400 font-bold font-mono-numbers">{totalExpenseYER.toLocaleString()} ريال يمني</span></p>
            </div>
            <button
              onClick={() => onNavigateToTab('archive')}
              className="text-xs text-teal-400 hover:text-teal-300 font-semibold flex items-center gap-1"
            >
              <span>تسجيل وأرشفة سند مصروف جديد</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 font-semibold">
                  <tr>
                    <th className="px-5 py-3.5">رقم السند والبيان</th>
                    <th className="px-5 py-3.5">النوع والتصنيف</th>
                    <th className="px-5 py-3.5">الفرع والمسؤول</th>
                    <th className="px-5 py-3.5">المبلغ</th>
                    <th className="px-5 py-3.5">التاريخ والحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredExpenses.map(exp => (
                    <tr key={exp.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-white">{exp.title}</div>
                        <div className="text-[10.5px] font-mono text-teal-400">{exp.receiptVoucherNo}</div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-300 border border-slate-700 font-medium text-[11px]">
                          {exp.expenseCategory}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="text-slate-200 font-medium">{exp.branch}</div>
                        <div className="text-[10px] text-slate-500">المصروف بواسطة: {exp.paidBy}</div>
                      </td>
                      <td className="px-5 py-3.5 font-bold text-rose-400 font-mono-numbers text-sm">
                        {exp.amountYER.toLocaleString()} ر.ي
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="text-slate-300 font-mono-numbers">{exp.date}</div>
                        <span className="text-[10px] text-emerald-400 font-semibold">✓ {exp.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 7: INVENTORY */}
      {activeSection === 'inventory' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Package className="w-5 h-5 text-teal-400" />
                <span>المخزون والمنتجات التخصصية عالية الهامش الربحي</span>
              </h3>
              <p className="text-xs text-slate-400">المنتجات الأكثر مبيعاً وربحية في البصريات النانوية وسماعات ReSound</p>
            </div>
            <button
              onClick={() => onNavigateToTab('products')}
              className="text-xs text-teal-400 hover:text-teal-300 font-semibold flex items-center gap-1"
            >
              <span>فتح مركز المنتجات والأسعار والتكلفة</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {inventoryList.map(prod => (
              <div key={prod.id} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-start justify-between">
                    <span className="text-[10px] px-2 py-0.5 rounded font-semibold bg-teal-950 text-teal-300 border border-teal-500/30">
                      {prod.category}
                    </span>
                    {isAlmubarazi ? (
                      <span className="text-xs font-black text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/30 font-mono-numbers">
                        ربح +{prod.profitMarginPercent}%
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800 flex items-center gap-1">
                        <ShieldCheck className="w-2.5 h-2.5 text-teal-400" />
                        <span>صنف معتمد</span>
                      </span>
                    )}
                  </div>

                  <h4 className="font-bold text-white text-base mt-2">{prod.name}</h4>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">{prod.description}</p>

                  <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-slate-800 text-xs">
                    <div className="p-2 rounded-xl bg-slate-950">
                      <span className="text-slate-500 block text-[10px]">
                        {isAlmubarazi ? 'سعر التكلفة:' : 'التكلفة والأرباح:'}
                      </span>
                      {isAlmubarazi ? (
                        <span className="text-slate-300 font-bold font-mono-numbers">
                          {prod.costPriceYER.toLocaleString()} ر.ي
                        </span>
                      ) : (
                        <span className="text-amber-400/90 font-bold text-[11px] flex items-center gap-1">
                          🔒 محجوب للمبرزي
                        </span>
                      )}
                    </div>
                    <div className="p-2 rounded-xl bg-teal-950/40 border border-teal-500/30">
                      <span className="text-teal-400 block text-[10px] font-semibold">سعر البيع للزبون:</span>
                      <span className="text-white font-black font-mono-numbers">
                        {prod.sellingPriceYER.toLocaleString()} ر.ي
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-800/60 space-y-1">
                  <div>
                    <span className="text-teal-300 font-semibold">الضمان:</span> {prod.warranty}
                  </div>
                  <div className="line-clamp-1">
                    <span className="text-amber-300 font-semibold">العرض:</span> {prod.bundleSuggestion}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL: EDIT / ADD EMPLOYEE */}
      {(editingEmployee || showAddEmployeeModal) && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-teal-400" />
                <span>{editingEmployee ? 'تعديل بيانات الموظف' : 'إضافة موظف جديد وتعيينه بالفرع'}</span>
              </h3>
              <button
                onClick={() => {
                  setEditingEmployee(null);
                  setShowAddEmployeeModal(false);
                }}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEmployee} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">اسم الموظف الكامل <span className="text-rose-400">*</span>:</label>
                <input
                  type="text"
                  required
                  value={editingEmployee ? editingEmployee.name : newEmpName}
                  onChange={(e) => editingEmployee ? setEditingEmployee({ ...editingEmployee, name: e.target.value }) : setNewEmpName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-teal-400 outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">رقم الهاتف / الواتساب <span className="text-rose-400">*</span>:</label>
                <input
                  type="tel"
                  required
                  value={editingEmployee ? editingEmployee.phone : newEmpPhone}
                  onChange={(e) => editingEmployee ? setEditingEmployee({ ...editingEmployee, phone: e.target.value }) : setNewEmpPhone(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-emerald-400 font-mono focus:border-teal-400 outline-none"
                />
              </div>

              <div>
                <label className="block text-teal-300 font-semibold mb-1">الفرع المربوط به الموظف (التعيين) <span className="text-rose-400">*</span>:</label>
                <select
                  value={editingEmployee ? editingEmployee.branch : newEmpBranch}
                  onChange={(e) => editingEmployee ? setEditingEmployee({ ...editingEmployee, branch: e.target.value }) : setNewEmpBranch(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-teal-500/50 text-white font-bold focus:border-teal-400 outline-none"
                >
                  {branches.map(b => (
                    <option key={b.id} value={b.name}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">مستوى الصلاحية:</label>
                  <select
                    value={editingEmployee ? editingEmployee.role : newEmpRole}
                    onChange={(e) => {
                      const val = e.target.value as SystemUserRole;
                      if (editingEmployee) {
                        setEditingEmployee({
                          ...editingEmployee,
                          role: val,
                          roleTitle: val === 'almubarazi_admin' ? 'مدير عام ومحاسب' : val === 'branch_supervisor' ? 'مشرف فرع' : 'بائع وكاشير'
                        });
                      } else {
                        setNewEmpRole(val);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-teal-400 outline-none"
                  >
                    <option value="sales_cashier">بائع / كاشير</option>
                    <option value="branch_supervisor">مشرف فرع</option>
                    <option value="almubarazi_admin">مدير عام (المبرزي)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">التخصص والمهام:</label>
                  <input
                    type="text"
                    value={editingEmployee ? editingEmployee.specialty : newEmpSpecialty}
                    onChange={(e) => editingEmployee ? setEditingEmployee({ ...editingEmployee, specialty: e.target.value }) : setNewEmpSpecialty(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-teal-400 outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setEditingEmployee(null);
                    setShowAddEmployeeModal(false);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold hover:bg-slate-700"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold"
                >
                  حفظ البيانات
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT / ADD BRANCH */}
      {(editingBranch || showAddBranchModal) && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <Building2 className="w-5 h-5 text-teal-400" />
                <span>{editingBranch ? 'تعديل بيانات الفرع' : 'إضافة فرع جديد في صنعاء'}</span>
              </h3>
              <button
                onClick={() => {
                  setEditingBranch(null);
                  setShowAddBranchModal(false);
                }}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBranch} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">اسم الفرع <span className="text-rose-400">*</span>:</label>
                <input
                  type="text"
                  required
                  value={editingBranch ? editingBranch.name : newBranchName}
                  onChange={(e) => editingBranch ? setEditingBranch({ ...editingBranch, name: e.target.value }) : setNewBranchName(e.target.value)}
                  placeholder="مثال: فرع شميلة"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-teal-400 outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">العنوان والموقع في صنعاء <span className="text-rose-400">*</span>:</label>
                <input
                  type="text"
                  required
                  value={editingBranch ? editingBranch.address : newBranchAddress}
                  onChange={(e) => editingBranch ? setEditingBranch({ ...editingBranch, address: e.target.value }) : setNewBranchAddress(e.target.value)}
                  placeholder="صنعاء - شارع..."
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-teal-400 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">تلفون الفرع:</label>
                  <input
                    type="tel"
                    value={editingBranch ? editingBranch.phone : newBranchPhone}
                    onChange={(e) => editingBranch ? setEditingBranch({ ...editingBranch, phone: e.target.value }) : setNewBranchPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono focus:border-teal-400 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">واتساب الفرع:</label>
                  <input
                    type="tel"
                    value={editingBranch ? editingBranch.whatsapp : newBranchWhatsapp}
                    onChange={(e) => editingBranch ? setEditingBranch({ ...editingBranch, whatsapp: e.target.value }) : setNewBranchWhatsapp(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-emerald-400 font-mono focus:border-teal-400 outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setEditingBranch(null);
                    setShowAddBranchModal(false);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold hover:bg-slate-700"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold"
                >
                  حفظ الفرع
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT CUSTOMER GROUP */}
      {editingGroup && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <Layers className="w-5 h-5 text-teal-400" />
                <span>تعديل فئة ومجموعة العملاء</span>
              </h3>
              <button onClick={() => setEditingGroup(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveGroup} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">اسم الفئة:</label>
                <input
                  type="text"
                  required
                  value={editingGroup.name}
                  onChange={(e) => setEditingGroup({ ...editingGroup, name: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-teal-400 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">نوع المعاملة:</label>
                  <select
                    value={editingGroup.category}
                    onChange={(e) => setEditingGroup({ ...editingGroup, category: e.target.value as CustomerGroupType })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-teal-400 outline-none"
                  >
                    <option value="نقداً">نقداً مع خصم</option>
                    <option value="تأمين صحي">تأمين صحي</option>
                    <option value="دفعات وأقساط">دفعات وأقساط</option>
                    <option value="آجل / حسابات مدينة">آجل وحسابات مدينة</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">نسبة الخصم %:</label>
                  <input
                    type="number"
                    value={editingGroup.discountPercent}
                    onChange={(e) => setEditingGroup({ ...editingGroup, discountPercent: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-amber-300 font-bold focus:border-teal-400 outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">الوصف والشروط:</label>
                <textarea
                  rows={2}
                  value={editingGroup.description}
                  onChange={(e) => setEditingGroup({ ...editingGroup, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-teal-400 outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingGroup(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold hover:bg-slate-700"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold"
                >
                  حفظ التعديل
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT CUSTOMER */}
      {editingCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <Users className="w-5 h-5 text-teal-400" />
                <span>تعديل بيانات العميل</span>
              </h3>
              <button onClick={() => setEditingCustomer(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomer} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">اسم العميل الكامل:</label>
                <input
                  type="text"
                  required
                  value={editingCustomer.name}
                  onChange={(e) => setEditingCustomer({ ...editingCustomer, name: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-teal-400 outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">رقم الهاتف (الواتساب):</label>
                <input
                  type="tel"
                  required
                  value={editingCustomer.phone}
                  onChange={(e) => setEditingCustomer({ ...editingCustomer, phone: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-emerald-400 font-mono focus:border-teal-400 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">فئة العميل:</label>
                  <select
                    value={editingCustomer.group}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, group: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-teal-400 outline-none"
                  >
                    <option value="نقداً">نقداً</option>
                    <option value="كبار العملاء VIP">كبار العملاء VIP</option>
                    <option value="تأمين صحي (الشركة المتحدة)">تأمين صحي (الشركة المتحدة)</option>
                    <option value="تأمين صحي (التأمين الإسلامي)">تأمين صحي (التأمين الإسلامي)</option>
                    <option value="دفعات وأقساط">دفعات وأقساط</option>
                    <option value="آجل / حسابات مدينة">آجل / حسابات مدينة</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">الفرع التابع له:</label>
                  <select
                    value={editingCustomer.branch}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, branch: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-teal-400 outline-none"
                  >
                    {branches.map(b => (
                      <option key={b.id} value={b.name}>{b.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingCustomer(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold hover:bg-slate-700"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold"
                >
                  حفظ البيانات
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: DELETE CONFIRMATION */}
      {deleteConfirmItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-900/60 rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4 animate-scaleUp text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-950/80 text-rose-400 border border-rose-800/60 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div>
              <h3 className="font-bold text-white text-base">تأكيد عملية الحذف</h3>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                هل أنت متأكد من رغبتك في حذف <strong className="text-rose-300">«{deleteConfirmItem.name}»</strong>؟ لن تتمكن من التراجع عن هذه الخطوة.
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmItem(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-semibold text-xs hover:bg-slate-700"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg shadow-rose-950/40"
              >
                تأكيد الحذف
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
