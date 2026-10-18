"""
نظام إدارة الصلاحيات الحية والتفويض لمركز "المبرزي للبصريات والسمعيات"
Backend Authorization Middleware & Permission Checker (Python)
-----------------------------------------------------------------------------
المتطلبات المطبقة:
1. الصلاحيات الحصرية للمدير (ADMIN):
   - إضافة/تعديل المستخدمين، الفروع، أو مجموعات العملاء.
   - التحكم بصلاحيات موظفي المبيعات بشكل حي وتخزينها.
2. صلاحيات موظفي المبيعات (SALES):
   - إدخال بيانات الفاتورة فقط (can_enter_invoice_data).
   - إرفاق وتصوير صورة الفاتورة للعميل (can_attach_invoice_photo).
   - توصيل وإصدار سندات القبض (can_issue_receipt_vouchers).
   - تسجيل الحركة اليومية (الإيرادات/الدخل والمصروفات) (can_record_daily_movement).
3. دوال التحقق في الخلفية (Middleware / Decorators):
   - فحص الصلاحية قبل إتاحة رفع الصور.
   - فحص الصلاحية قبل حفظ سندات القبض.
   - فحص الصلاحية قبل حفظ الحركة اليومية.
"""

from enum import Enum
from functools import wraps
from typing import Dict, Any, Optional, Callable
import json
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("AlMubaraziAuth")


# ============================================================================
# 1. تعريف الأدوار والصلاحيات (Roles & Permissions Schema)
# ============================================================================

class UserRole(str, Enum):
    ADMIN = "admin"                    # المدير العام والمحاسب المالي (صلاحيات حصرية)
    BRANCH_MANAGER = "branch_manager"  # مدير الفرع
    SALES = "sales"                    # موظف المبيعات والكاشير
    TECHNICIAN = "technician"          # فني الورشة وفاحص البصريات والسمعيات


class Permission(str, Enum):
    # صلاحيات حصرية للمدير فقط
    MANAGE_USERS = "manage_users"                      # إضافة وتعديل المستخدمين
    MANAGE_BRANCHES = "manage_branches"                # إضافة وتعديل وحذف الفروع
    MANAGE_CUSTOMER_GROUPS = "manage_customer_groups"  # إضافة وتعديل مجموعات العملاء
    UPDATE_SALES_PERMISSIONS = "update_sales_permissions"  # التحكم الحي بصلاحيات المبيعات

    # صلاحيات موظفي المبيعات (مقيدة ومضبوطة بالتدفق)
    ENTER_INVOICE_DATA = "can_enter_invoice_data"        # إدخال بيانات الفاتورة فقط
    ATTACH_INVOICE_PHOTO = "can_attach_invoice_photo"    # إرفاق وتصوير صورة الفاتورة للعميل
    ISSUE_RECEIPT_VOUCHERS = "can_issue_receipt_vouchers"# توصيل وإصدار سندات القبض
    RECORD_DAILY_MOVEMENT = "can_record_daily_movement"  # تسجيل الحركة اليومية (إيرادات ومصروفات)
    PRINT_THERMAL_VOUCHER = "can_print_thermal_voucher"  # طباعة السند الحراري


# جدول الصلاحيات الافتراضية لكل دور
DEFAULT_ROLE_PERMISSIONS: Dict[UserRole, Dict[str, bool]] = {
    UserRole.ADMIN: {
        # المدير يمتلك كافة الصلاحيات بدون استثناء
        Permission.MANAGE_USERS: True,
        Permission.MANAGE_BRANCHES: True,
        Permission.MANAGE_CUSTOMER_GROUPS: True,
        Permission.UPDATE_SALES_PERMISSIONS: True,
        Permission.ENTER_INVOICE_DATA: True,
        Permission.ATTACH_INVOICE_PHOTO: True,
        Permission.ISSUE_RECEIPT_VOUCHERS: True,
        Permission.RECORD_DAILY_MOVEMENT: True,
        Permission.PRINT_THERMAL_VOUCHER: True,
    },
    UserRole.BRANCH_MANAGER: {
        Permission.MANAGE_USERS: False,
        Permission.MANAGE_BRANCHES: False,
        Permission.MANAGE_CUSTOMER_GROUPS: True,
        Permission.UPDATE_SALES_PERMISSIONS: False,
        Permission.ENTER_INVOICE_DATA: True,
        Permission.ATTACH_INVOICE_PHOTO: True,
        Permission.ISSUE_RECEIPT_VOUCHERS: True,
        Permission.RECORD_DAILY_MOVEMENT: True,
        Permission.PRINT_THERMAL_VOUCHER: True,
    },
    UserRole.SALES: {
        # موظف المبيعات - مقيد بالتدفق المحدد
        Permission.MANAGE_USERS: False,            # حصري للمدير
        Permission.MANAGE_BRANCHES: False,         # حصري للمدير
        Permission.MANAGE_CUSTOMER_GROUPS: False,  # حصري للمدير
        Permission.UPDATE_SALES_PERMISSIONS: False,# حصري للمدير
        Permission.ENTER_INVOICE_DATA: True,       # 1. إدخال بيانات الفاتورة فقط
        Permission.ATTACH_INVOICE_PHOTO: True,     # 2. إرفاق وتصوير صورة الفاتورة
        Permission.ISSUE_RECEIPT_VOUCHERS: True,   # 3. توصيل وإصدار سندات القبض
        Permission.RECORD_DAILY_MOVEMENT: True,    # 4. تسجيل الحركة اليومية
        Permission.PRINT_THERMAL_VOUCHER: True,
    },
    UserRole.TECHNICIAN: {
        Permission.MANAGE_USERS: False,
        Permission.MANAGE_BRANCHES: False,
        Permission.MANAGE_CUSTOMER_GROUPS: False,
        Permission.UPDATE_SALES_PERMISSIONS: False,
        Permission.ENTER_INVOICE_DATA: False,
        Permission.ATTACH_INVOICE_PHOTO: False,
        Permission.ISSUE_RECEIPT_VOUCHERS: False,
        Permission.RECORD_DAILY_MOVEMENT: False,
        Permission.PRINT_THERMAL_VOUCHER: False,
    }
}


# مخزن حي للصلاحيات المخصصة لموظفي المبيعات (يمكن تحديثه لحظياً عبر المدير)
LIVE_SALES_OVERRIDE_PERMISSIONS: Dict[str, bool] = {
    Permission.ENTER_INVOICE_DATA: True,
    Permission.ATTACH_INVOICE_PHOTO: True,
    Permission.ISSUE_RECEIPT_VOUCHERS: True,
    Permission.RECORD_DAILY_MOVEMENT: True,
}


# ============================================================================
# 2. استثناءات منع الوصول (Authorization Exceptions)
# ============================================================================

class ForbiddenError(Exception):
    """استثناء يطلق عند محاولة إجراء عملية دون امتلاك الصلاحية اللازمة"""
    def __init__(self, message: str, required_permission: str, user_role: str):
        super().__init__(message)
        self.status_code = 403
        self.message = message
        self.required_permission = required_permission
        self.user_role = user_role

    def to_dict(self) -> Dict[str, Any]:
        return {
            "success": False,
            "status": 403,
            "error": "Forbidden: Permission Denied",
            "message_ar": self.message,
            "required_permission": self.required_permission,
            "user_role": self.user_role,
            "system": "المبرزي للبصريات والسمعيات - نظام الرقابة والصلاحيات"
        }


# ============================================================================
# 3. محرك فحص الصلاحيات (Permission Engine)
# ============================================================================

class AuthorizationEngine:
    """محرك فحص وتحديث الصلاحيات الحية لمركز المبرزي"""

    @staticmethod
    def check_user_permission(user: Dict[str, Any], required_permission: Permission) -> bool:
        """
        فحص هل يمتلك المستخدم الصلاحية المطلوبة مع مراعاة التحديث الحي لموظفي المبيعات
        """
        role_str = user.get("role", "")
        try:
            role = UserRole(role_str)
        except ValueError:
            return False

        # المدير يمتلك كافة الصلاحيات دائماً
        if role == UserRole.ADMIN:
            return True

        # العمليات الحصرية للمدير: رفض فوري لغير المدير
        exclusive_admin_permissions = [
            Permission.MANAGE_USERS,
            Permission.MANAGE_BRANCHES,
            Permission.MANAGE_CUSTOMER_GROUPS,
            Permission.UPDATE_SALES_PERMISSIONS
        ]
        if required_permission in exclusive_admin_permissions:
            return False

        # لموظف المبيعات: فحص جدول الصلاحيات الحية المخصص
        if role == UserRole.SALES:
            return LIVE_SALES_OVERRIDE_PERMISSIONS.get(required_permission.value, False)

        # الأدوار الأخرى: العودة للجدول الافتراضي
        role_table = DEFAULT_ROLE_PERMISSIONS.get(role, {})
        return role_table.get(required_permission, False)

    @classmethod
    def update_live_sales_permissions(cls, admin_user: Dict[str, Any], new_permissions: Dict[str, bool]) -> Dict[str, Any]:
        """
        دالة حصرية للمدير لتحديث صلاحيات موظف المبيعات بشكل حي عبر مربعات الاختيار (Checkboxes)
        """
        if admin_user.get("role") != UserRole.ADMIN.value:
            raise ForbiddenError(
                message="عذراً، صلاحية تعديل صلاحيات الموظفين حصرية لمدير المركز فقط.",
                required_permission=Permission.UPDATE_SALES_PERMISSIONS.value,
                user_role=admin_user.get("role", "unknown")
            )

        for perm_key, is_enabled in new_permissions.items():
            if perm_key in LIVE_SALES_OVERRIDE_PERMISSIONS:
                LIVE_SALES_OVERRIDE_PERMISSIONS[perm_key] = bool(is_enabled)
                logger.info(f"تم تحديث الصلاحية الحية: {perm_key} -> {is_enabled}")

        return {
            "success": True,
            "message": "تم تحديث وحفظ صلاحيات موظف المبيعات فورياً بنجاح.",
            "current_permissions": LIVE_SALES_OVERRIDE_PERMISSIONS
        }


# ============================================================================
# 4. دالة التحقق والديكوريتور (Backend Authorization Decorator)
# ============================================================================

def require_permission(required_permission: Permission):
    """
    ديكوريتور يفحص صلاحيات المستخدم قبل تنفيذ دالة المسار في الخلفية
    (متوافق مع Flask, FastAPI, أو الدوال المستقلة)
    """
    def decorator(func: Callable):
        @wraps(func)
        def wrapper(*args, **kwargs):
            # استخراج المستخدم من المعاملات (kwargs أو سياق الطلب)
            current_user = kwargs.get("current_user")
            if not current_user:
                raise ForbiddenError(
                    message="لم يتم توفير بيانات مصادقة المستخدم (مطلوب تسجيل الدخول).",
                    required_permission=required_permission.value,
                    user_role="anonymous"
                )

            # التحقق عبر محرك الصلاحيات
            has_perm = AuthorizationEngine.check_user_permission(current_user, required_permission)

            if not has_perm:
                error_msg = f"عفواً، لا تملك صلاحية [{required_permission.value}] المعتمدة لدى مركز المبرزي للبصريات والسمعيات."
                logger.warning(
                    f"محاولة وصول محظورة: المستخدم {current_user.get('name')} (الدور: {current_user.get('role')}) "
                    f"طلب الصلاحية {required_permission.value}"
                )
                raise ForbiddenError(
                    message=error_msg,
                    required_permission=required_permission.value,
                    user_role=current_user.get("role", "unknown")
                )

            # السماح بالتنفيذ إذا كانت الصلاحية متوفرة
            return func(*args, **kwargs)
        return wrapper
    return decorator


# ============================================================================
# 5. دوال الخدمات والمسارات المحمية (Protected Business Endpoints)
# ============================================================================

# مسار 1: إدخال بيانات الفاتورة فقط
@require_permission(Permission.ENTER_INVOICE_DATA)
def create_invoice_entry(invoice_data: Dict[str, Any], current_user: Dict[str, Any]) -> Dict[str, Any]:
    """حفظ مسودة أو بيانات فاتورة المبيعات الجديدة"""
    return {
        "status": "success",
        "message": f"تم إدخال بيانات الفاتورة بنجاح بواسطة {current_user.get('name')}",
        "invoice_number": invoice_data.get("invoice_number", "INV-2026-001"),
        "customer_name": invoice_data.get("customer_name")
    }


# مسار 2: إرفاق وتصوير صورة الفاتورة للعميل
@require_permission(Permission.ATTACH_INVOICE_PHOTO)
def upload_invoice_photo(invoice_id: str, photo_file_url: str, current_user: Dict[str, Any]) -> Dict[str, Any]:
    """إرفاق وتصوير صورة الفاتورة الموقعة أو كرت الضمان للعميل"""
    return {
        "status": "success",
        "message": f"تم إرفاق صورة الفاتورة بنجاح وحفظها بسجل العميل.",
        "invoice_id": invoice_id,
        "photo_url": photo_file_url,
        "uploaded_by": current_user.get("name")
    }


# مسار 3: توصيل وإصدار سندات القبض
@require_permission(Permission.ISSUE_RECEIPT_VOUCHERS)
def issue_receipt_voucher(voucher_data: Dict[str, Any], current_user: Dict[str, Any]) -> Dict[str, Any]:
    """إصدار سند قبض للمبالغ الواصلة نقداً أو عبر البنك"""
    return {
        "status": "success",
        "message": f"تم إصدار سند القبض بمبلغ {voucher_data.get('amount_yer', 0):,} ر.ي بنجاح.",
        "voucher_number": voucher_data.get("voucher_number", "RCV-2026-999"),
        "issued_by": current_user.get("name")
    }


# مسار 4: تسجيل الحركة اليومية (الإيرادات/الدخل والمصروفات)
@require_permission(Permission.RECORD_DAILY_MOVEMENT)
def record_daily_cash_movement(movement_data: Dict[str, Any], current_user: Dict[str, Any]) -> Dict[str, Any]:
    """تسجيل حركة الصندوق اليومية (إيرادات المقبوضات أو مصروفات النثريات)"""
    return {
        "status": "success",
        "message": f"تم قيد الحركة اليومية ({movement_data.get('movement_type')}) في صندوق الفرع بنجاح.",
        "amount_yer": movement_data.get("amount_yer", 0),
        "recorded_by": current_user.get("name")
    }


# مسار حصري 5: إدارة الفروع ومجموعات العملاء (للمدير فقط)
@require_permission(Permission.MANAGE_BRANCHES)
def add_new_branch(branch_data: Dict[str, Any], current_user: Dict[str, Any]) -> Dict[str, Any]:
    """إضافة فرع جديد (صلاحية حصرية للمدير فقط)"""
    return {
        "status": "success",
        "message": f"تمت إضافة الفرع '{branch_data.get('name')}' بنجاح بواسطة المدير {current_user.get('name')}."
    }


# ============================================================================
# 6. سيناريو تجريبي للاختبار والتحقق (Self-Test Demonstration)
# ============================================================================

if __name__ == "__main__":
    print("=" * 70)
    print("بدء اختبار نظام الصلاحيات الحية لمركز المبرزي للبصريات والسمعيات")
    print("=" * 70)

    # 1. نماذج المستخدمين
    admin_user = {
        "id": "usr-001",
        "name": "محسن المبرزي (المدير والمحاسب المالي)",
        "role": UserRole.ADMIN.value
    }

    sales_user = {
        "id": "usr-002",
        "name": "أحمد الصالحي (موظف مبيعات وكاشير)",
        "role": UserRole.SALES.value
    }

    # 2. اختبار تدفق موظف المبيعات الأساسي:
    print("\n--- 1. اختبار تدفق موظف المبيعات (المصرح به) ---")
    
    # أ) إدخال الفاتورة
    inv_res = create_invoice_entry(
        {"invoice_number": "INV-MBR-2026", "customer_name": "عبدالله اليماني"},
        current_user=sales_user
    )
    print("[نجاح إدخال الفاتورة]:", inv_res["message"])

    # ب) إرفاق وتصوير صورة الفاتورة
    photo_res = upload_invoice_photo(
        "INV-MBR-2026",
        "https://cdn.almubarazi.ye/invoices/photo-2026.jpg",
        current_user=sales_user
    )
    print("[نجاح إرفاق الصورة]:", photo_res["message"])

    # ج) إصدار سند القبض
    vouch_res = issue_receipt_voucher(
        {"voucher_number": "RCV-5541", "amount_yer": 45000},
        current_user=sales_user
    )
    print("[نجاح سند القبض]:", vouch_res["message"])

    # د) قيد الحركة اليومية
    daily_res = record_daily_cash_movement(
        {"movement_type": "إيراد مبيعات نظارات", "amount_yer": 45000},
        current_user=sales_user
    )
    print("[نجاح الحركة اليومية]:", daily_res["message"])

    # 3. اختبار الصلاحيات الحصرية للمدير ومنع موظف المبيعات:
    print("\n--- 2. اختبار حظر العمليات الحصرية للمدير (إضافة فروع) ---")
    try:
        add_new_branch({"name": "فرع الحديدة شارع الميناء"}, current_user=sales_user)
    except ForbiddenError as err:
        print("[تم الحظر بنجاح كما هو متوقع 403]:", json.dumps(err.to_dict(), ensure_ascii=False, indent=2))

    # 4. اختبار تحكم المدير الحي بالصلاحيات (إلغاء صلاحية تصوير الفاتورة مؤقتاً):
    print("\n--- 3. اختبار تعطيل صلاحية حية بواسطة المدير ---")
    AuthorizationEngine.update_live_sales_permissions(
        admin_user=admin_user,
        new_permissions={Permission.ATTACH_INVOICE_PHOTO.value: False}
    )

    try:
        upload_invoice_photo(
            "INV-MBR-2026",
            "https://cdn.almubarazi.ye/invoices/photo-new.jpg",
            current_user=sales_user
        )
    except ForbiddenError as err:
        print("[تم رفض رفع الصورة بعد تعديل المدير الحي 403]:", err.message)

    print("\n" + "=" * 70)
    print("اكتملت جميع اختبارات نظام الرقابة والصلاحيات بنجاح 100%!")
    print("=" * 70)
