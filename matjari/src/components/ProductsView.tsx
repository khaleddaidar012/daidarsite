import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Plus,
  Edit2,
  Trash2,
  Image as ImageIcon,
  Check,
  X,
  Search,
  AlertCircle,
  Upload,
  CheckCircle2,
  WifiOff,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Copy,
  Star,
} from 'lucide-react';
import { Product, ProductBadgeId, Store, Subscription } from '../types';
import { ProductCsvImportModal } from './ProductCsvImportModal';
import { api } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { getStorePlan, STORE_PLANS } from '../../lib/subscription-plans';
import {
  DEFAULT_MAX_PRODUCT_IMAGES,
  resolveProductImages,
} from '../../../shared/product-images';
import {
  PRODUCT_BADGE_IDS,
  PRODUCT_BADGES,
  isDailyBadgeExpired,
  productBadgeLabel,
  resolveEffectiveProductBadge,
} from '../../../shared/product-badges';

interface ProductsViewProps {
  products: Product[];
  store: Store | null;
  subscription?: Subscription | null;
  onRefresh: () => Promise<void>;
  autoOpenAdd?: boolean;
  onAutoOpenHandled?: () => void;
  isOnline?: boolean;
  storeActive?: boolean;
  onPreviewStore?: () => void;
  onCopyStoreLink?: () => void;
}

export const ProductsView: React.FC<ProductsViewProps> = ({
  products,
  store,
  subscription = null,
  onRefresh,
  autoOpenAdd = false,
  onAutoOpenHandled,
  isOnline = true,
  storeActive = false,
  onPreviewStore,
  onCopyStoreLink,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('__all__');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'available' | 'unavailable'>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [toastMsg, setToastMsg] = useState('');
  const [lastSavedProduct, setLastSavedProduct] = useState<{ name: string; isNew: boolean } | null>(null);
  const [showOptionalFields, setShowOptionalFields] = useState(false);
  const saveLockRef = useRef(false);
  const modalRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const modalTriggerRef = useRef<HTMLElement | null>(null);
  const modalWasOpenRef = useRef(false);
  const initialFormRef = useRef({ name: '', price: '', category: '', description: '', imagesKey: '', isAvailable: true, badge: '' as ProductBadgeId | '' });
  const { t, isArabic } = useLanguage();

  // Form states (preserved intact on network or upload errors)
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [isAvailable, setIsAvailable] = useState(true);
  const [badge, setBadge] = useState<ProductBadgeId | ''>('');
  const [refreshingBadgeId, setRefreshingBadgeId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadStage, setUploadStage] = useState<string>('');
  const [formError, setFormError] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const currency = store?.currency || (isArabic ? 'ج.م' : '$');
  const activeProductCount = products.filter(product => product.is_available === 1).length;
  let recordedPlanId: unknown;
  try {
    const notes = JSON.parse(subscription?.notes || '{}') as { plan_id?: unknown; features?: unknown[] };
    recordedPlanId = notes.plan_id ?? notes.features?.find((feature): feature is string => typeof feature === 'string' && feature.startsWith('store_plan:'))?.slice('store_plan:'.length);
  } catch {
    recordedPlanId = undefined;
  }
  const recordedPlan = getStorePlan(recordedPlanId);
  const quotaPlan = recordedPlan ?? (subscription?.is_paid ? null : STORE_PLANS.basic);
  const maxImagesPerProduct = quotaPlan?.imagesPerProduct ?? DEFAULT_MAX_PRODUCT_IMAGES;
  const isUnmappedPaidLegacy = subscription?.is_paid === true && subscription.status === 'active' && !recordedPlan;
  const isOverProductLimit = Boolean(quotaPlan && activeProductCount > quotaPlan.activeProductLimit);
  const defaultCat = isArabic ? 'عام' : 'General';

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((curr) => (curr === msg ? '' : curr)), 2800);
  };

  const rememberModalTrigger = () => {
    const activeElement = document.activeElement;
    modalTriggerRef.current = activeElement instanceof HTMLElement && activeElement !== document.body
      ? activeElement
      : null;
  };

  const hasUnsavedChanges = () => {
    const initial = initialFormRef.current;
    return name !== initial.name || price !== initial.price || category !== initial.category ||
      description !== initial.description || JSON.stringify(images) !== initial.imagesKey || isAvailable !== initial.isAvailable || badge !== initial.badge || uploadProgress > 0;
  };

  const requestCloseModal = () => {
    if (isSaving) return;
    if (hasUnsavedChanges()) {
      const confirmed = window.confirm(
        isArabic
          ? 'لديك تغييرات غير محفوظة. هل تريد إغلاق النافذة وفقدانها؟'
          : 'You have unsaved changes. Close this window and discard them?'
      );
      if (!confirmed) return;
    }
    setIsModalOpen(false);
  };

  const handleModalKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      requestCloseModal();
      return;
    }
    if (event.key !== 'Tab' || !modalRef.current) return;

    const focusableElements = Array.from(
      modalRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((element) => element.getAttribute('aria-hidden') !== 'true' && element.getClientRects().length > 0);
    if (!focusableElements.length) {
      event.preventDefault();
      modalRef.current.focus();
      return;
    }

    const first = focusableElements[0];
    const last = focusableElements[focusableElements.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || !modalRef.current.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || !modalRef.current.contains(active))) {
      event.preventDefault();
      first.focus();
    }
  };

  useEffect(() => {
    if (isModalOpen) {
      modalWasOpenRef.current = true;
      nameInputRef.current?.focus({ preventScroll: true });
      return;
    }

    if (modalWasOpenRef.current) {
      modalWasOpenRef.current = false;
      const trigger = modalTriggerRef.current;
      modalTriggerRef.current = null;
      if (trigger?.isConnected) window.requestAnimationFrame(() => trigger.focus());
    }
  }, [isModalOpen]);

  const openAddModal = () => {
    rememberModalTrigger();
    initialFormRef.current = { name: '', price: '', category: '', description: '', imagesKey: '[]', isAvailable: true, badge: '' };
    setEditingProduct(null);
    setName('');
    setPrice('');
    setCategory('');
    setDescription('');
    setImages([]);
    setIsAvailable(true);
    setBadge('');
    setShowOptionalFields(false);
    setUploadProgress(0);
    setUploadStage('');
    setFormError('');
    setIsModalOpen(true);
  };

  useEffect(() => {
    if (autoOpenAdd && store?.is_active !== 0) {
      openAddModal();
      onAutoOpenHandled?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpenAdd]);

  const openEditModal = (p: Product) => {
    rememberModalTrigger();
    const initialBadge = (p.badge || '') as ProductBadgeId | '';
    const existingImages = resolveProductImages(p).slice(0, maxImagesPerProduct);
    initialFormRef.current = {
      name: p.name,
      price: String(p.price),
      category: p.category || '',
      description: p.description || '',
      imagesKey: JSON.stringify(existingImages),
      isAvailable: Boolean(p.is_available),
      badge: initialBadge,
    };
    setEditingProduct(p);
    setName(p.name);
    setPrice(String(p.price));
    setCategory(p.category || '');
    setDescription(p.description || '');
    setImages(existingImages);
    setIsAvailable(Boolean(p.is_available));
    setBadge(initialBadge);
    setShowOptionalFields(Boolean((p.description && p.description.trim()) || (p.category && p.category !== defaultCat)));
    setUploadProgress(0);
    setUploadStage('');
    setFormError('');
    setIsModalOpen(true);
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files ? Array.from(event.target.files) : [];
    event.target.value = '';
    if (files.length) void loadImages(files);
  };

  const compressImageFile = async (file: File): Promise<string> => {
    if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
      throw new Error(isArabic ? 'اختر ملف صورة بصيغة PNG أو JPG أو WebP.' : 'Choose a PNG, JPG, or WebP image.');
    }
    if (file.size > 12 * 1024 * 1024) {
      throw new Error(isArabic ? 'حجم الصورة أكبر من ١٢ ميجابايت.' : 'Image must be smaller than 12 MB.');
    }
    const bitmap = await createImageBitmap(file);
    const maxDimension = 1400;
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) {
      bitmap.close();
      throw new Error(isArabic ? 'تعذر معالجة الصورة.' : 'Could not process image.');
    }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    let compressed: Blob | null = null;
    for (const quality of [0.84, 0.76, 0.66, 0.56, 0.46]) {
      compressed = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/webp', quality)
      );
      if (compressed && compressed.size <= 700 * 1024) break;
    }
    if (!compressed || compressed.size > 700 * 1024) {
      throw new Error(
        isArabic
          ? 'تعذر ضغط الصورة لحجم مناسب. جرّب صورة أصغر (بياناتك المدخلة لم تُفقد).'
          : 'Could not compress the image enough. Try a smaller photo (your form data is kept).'
      );
    }

    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (typeof event.target?.result === 'string') resolve(event.target.result);
        else reject(new Error(isArabic ? 'تعذر قراءة الصورة.' : 'Could not read image.'));
      };
      reader.onerror = () => reject(new Error(isArabic ? 'تعذر قراءة الصورة.' : 'Could not read image.'));
      reader.readAsDataURL(compressed!);
    });
  };

  const loadImages = async (files: File[]) => {
    const remainingSlots = maxImagesPerProduct - images.length;
    if (remainingSlots <= 0) {
      setFormError(
        isArabic
          ? `وصلت للحد الأقصى (${maxImagesPerProduct} صور لكل منتج). احذف صورة لإضافة أخرى.`
          : `Maximum reached (${maxImagesPerProduct} images per product). Remove one to add another.`
      );
      return;
    }

    const batch = files.slice(0, remainingSlots);
    const exceeded = files.length > remainingSlots;
    const added: string[] = [];
    let firstErr = '';

    try {
      setFormError('');
      for (let i = 0; i < batch.length; i++) {
        setUploadProgress(Math.round(((i + 0.4) / batch.length) * 100));
        setUploadStage(
          isArabic
            ? `جارٍ تجهيز الصورة ${i + 1} من ${batch.length}…`
            : `Preparing photo ${i + 1} of ${batch.length}…`
        );
        try {
          const dataUrl = await compressImageFile(batch[i]);
          added.push(dataUrl);
        } catch (err: any) {
          if (!firstErr) firstErr = err?.message || (isArabic ? 'تعذر فتح إحدى الصور.' : 'Could not open an image.');
        }
      }

      if (added.length) {
        setImages((prev) => [...prev, ...added].slice(0, maxImagesPerProduct));
        setUploadProgress(100);
        setUploadStage(
          isArabic
            ? `تم تجهيز ${added.length} صورة بنجاح`
            : `Prepared ${added.length} photo(s)`
        );
      } else {
        setUploadProgress(0);
        setUploadStage('');
      }

      if (firstErr) {
        setFormError(firstErr);
      } else if (exceeded) {
        setFormError(
          isArabic
            ? `تمت إضافة ${added.length} صورة فقط لأن الحد الأقصى هو ${maxImagesPerProduct} صور لكل منتج.`
            : `Added ${added.length} photo(s) only — maximum is ${maxImagesPerProduct} images per product.`
        );
      }
    } catch {
      setUploadProgress(0);
      setUploadStage('');
      setFormError(
        isArabic
          ? 'تعذر فتح الصورة. جرّب ملف PNG أو JPG أو WebP آخر.'
          : 'Could not open the image. Try another PNG, JPG, or WebP file.'
      );
    }
  };

  const moveImage = (fromIdx: number, toIdx: number) => {
    setImages((prev) => {
      if (toIdx < 0 || toIdx >= prev.length || fromIdx === toIdx) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  };

  const removeImageAt = (idx: number) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
    setFormError('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saveLockRef.current || isSaving) return;
    if (!isOnline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      setFormError(
        isArabic
          ? 'أنت غير متصل بالإنترنت حاليًا. احتفظنا ببيانات المنتج المدخلة — أعد المحاولة فور عودة الاتصال.'
          : 'You are offline. Your entered product details are preserved — retry once back online.'
      );
      return;
    }
    if (!name.trim()) {
      setFormError(isArabic ? 'يرجى كتابة اسم المنتج' : 'Please enter product name');
      return;
    }
    const numPrice = parseFloat(price);
    if (isNaN(numPrice) || numPrice <= 0) {
      setFormError(isArabic ? 'يرجى تحديد سعر صالح للمنتج (أكبر من صفر)' : 'Please enter a valid price greater than zero');
      return;
    }
    if (images.length > maxImagesPerProduct) {
      setFormError(
        isArabic
          ? `الحد الأقصى للصور هو ${maxImagesPerProduct} صور لكل منتج حسب الباقة.`
          : `Maximum is ${maxImagesPerProduct} images per product.`
      );
      return;
    }

    try {
      saveLockRef.current = true;
      setIsSaving(true);
      setFormError('');

      if (editingProduct) {
        await api.updateProduct(editingProduct.id, {
          name: name.trim(),
          price: numPrice,
          category: category.trim() || defaultCat,
          description: description.trim(),
          image_data: images[0] || '',
          images,
          is_available: isAvailable ? 1 : 0,
          badge: badge || null,
        });
      } else {
        await api.createProduct({
          store_id: store?.id || 'store-default',
          name: name.trim(),
          price: numPrice,
          category: category.trim() || defaultCat,
          description: description.trim(),
          image_data: images[0] || '',
          images,
          is_available: isAvailable ? 1 : 0,
          badge: badge || null,
          dedupe: true,
        });
      }

      const savedName = name.trim();
      const wasNew = !editingProduct;
      await onRefresh();
      setIsModalOpen(false);
      setLastSavedProduct({ name: savedName, isNew: wasNew });
      showToast(
        wasNew
          ? isArabic
            ? 'تم حفظ المنتج بنجاح'
            : 'Product saved'
          : isArabic
            ? 'تم تحديث المنتج بنجاح'
            : 'Product updated'
      );
    } catch (err: any) {
      setFormError(
        err.message ||
          (isArabic
            ? 'تعذر حفظ المنتج بسبب ضعف الشبكة أو خطأ في الخادم. بياناتك ما زالت محفوظة بالأسفل — حاول مرة أخرى.'
            : 'Could not save product. Your entered data is still here — please retry.')
      );
    } finally {
      setIsSaving(false);
      saveLockRef.current = false;
    }
  };

  const handleDelete = async (id: string) => {
    if (!isOnline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      showToast(isArabic ? 'يلزم اتصال بالإنترنت لحذف المنتج' : 'Internet connection required');
      return;
    }
    if (
      window.confirm(
        isArabic
          ? 'هل أنت متأكد من حذف هذا المنتج نهائياً؟'
          : 'Are you sure you want to permanently delete this product?'
      )
    ) {
      try {
        setDeletingId(id);
        await api.deleteProduct(id);
        await onRefresh();
        showToast(isArabic ? 'تم حذف المنتج' : 'Product deleted');
      } catch (err: any) {
        showToast(err.message || (isArabic ? 'تعذر حذف المنتج' : 'Error deleting product'));
      } finally {
        setDeletingId(null);
      }
    }
  };

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category || defaultCat))),
    [products, defaultCat]
  );

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      const cat = p.category || defaultCat;
      if (selectedCategory !== '__all__' && cat !== selectedCategory) return false;
      if (availabilityFilter === 'available' && !p.is_available) return false;
      if (availabilityFilter === 'unavailable' && p.is_available) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        cat.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q)
      );
    });
  }, [products, searchTerm, selectedCategory, availabilityFilter, defaultCat]);

  return (
    <div className="space-y-4 sm:space-y-6 animate-fadeIn">
      {/* Floating Toast */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-24 lg:bottom-6 inset-x-4 sm:inset-x-auto sm:start-1/2 sm:-translate-x-1/2 z-[65] mx-auto max-w-sm rounded-2xl bg-[#071B33] text-white px-4 py-3 text-xs font-extrabold shadow-2xl border border-sky-400/30 flex items-center justify-center gap-2 animate-sheetUp"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Post-Save Quick Next Actions Card (M08) */}
      {lastSavedProduct && (
        <div
          role="status"
          className="rounded-3xl border border-emerald-200 bg-emerald-50/90 dark:bg-emerald-950/40 dark:border-emerald-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
        >
          <div className="flex items-start gap-3 min-w-0">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-emerald-600 text-white">
              <CheckCircle2 className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-black text-emerald-950 dark:text-emerald-100 truncate">
                {lastSavedProduct.isNew
                  ? isArabic
                    ? `تم حفظ «${lastSavedProduct.name}» بنجاح`
                    : `"${lastSavedProduct.name}" saved`
                  : isArabic
                    ? `تم تحديث «${lastSavedProduct.name}»`
                    : `"${lastSavedProduct.name}" updated`}
              </p>
              {!storeActive && (
                <p className="text-xs font-bold text-emerald-900/80 dark:text-emerald-200/80 mt-0.5">
                  {isArabic
                    ? 'يمكنك معاينة متجرك الآن؛ نسخ الرابط العام يُفعّل بعد نشر المتجر.'
                    : 'You can preview your store now; public link copying unlocks once published.'}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openAddModal}
              className="min-h-[42px] px-4 rounded-xl bg-[#0084d6] hover:bg-[#0074bd] text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isArabic ? 'إضافة منتج آخر' : 'Add another product'}</span>
            </button>
            {onPreviewStore && (
              <button
                type="button"
                onClick={onPreviewStore}
                className="min-h-[42px] px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{isArabic ? 'معاينة متجرك' : 'Preview store'}</span>
              </button>
            )}
            {storeActive && onCopyStoreLink && (
              <button
                type="button"
                onClick={onCopyStoreLink}
                className="min-h-[42px] px-3.5 rounded-xl bg-[#071B33] text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{isArabic ? 'انسخ الرابط' : 'Copy link'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setLastSavedProduct(null)}
              aria-label={isArabic ? 'إغلاق الإشعار' : 'Dismiss'}
              className="p-2 text-emerald-700 hover:text-emerald-950 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Top Header Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 p-4 sm:p-6 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3.5">
        <div>
          <h2 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white">
            {t('products_title')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {isArabic
              ? `${products.length.toLocaleString('ar-EG')} منتج مسجل · ${activeProductCount.toLocaleString('ar-EG')} متاح`
              : `${products.length} products · ${activeProductCount} available`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {store && quotaPlan?.csvImport && (
            <button
              type="button"
              onClick={() => setIsCsvModalOpen(true)}
              disabled={store?.is_active === 0}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 font-black text-sm transition-all cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-4 h-4" />
              <span>{isArabic ? 'استيراد CSV' : 'Import CSV'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={openAddModal}
            disabled={store?.is_active === 0}
            className={`inline-flex min-h-[46px] items-center justify-center gap-2 px-5 py-3 rounded-2xl font-black text-sm shadow-md transition-all shrink-0 ${
              store?.is_active === 0
                ? 'bg-slate-300 dark:bg-slate-700 text-slate-500 dark:text-slate-400 cursor-not-allowed opacity-70'
                : 'bg-[#0084d6] hover:bg-[#0074bd] active:scale-[0.98] text-white shadow-sky-600/20 cursor-pointer'
            }`}
          >
            <Plus className="w-5 h-5" />
            <span>{t('add_product')}</span>
          </button>
        </div>
      </div>

      {store && (
        <ProductCsvImportModal
          open={isCsvModalOpen}
          storeId={store.id}
          isArabic={isArabic}
          onClose={() => setIsCsvModalOpen(false)}
          onImported={async () => {
            await onRefresh();
            showToast(isArabic ? 'تم تحديث قائمة المنتجات بعد الاستيراد' : 'Catalog updated after CSV import');
          }}
        />
      )}

      {isUnmappedPaidLegacy ? (
        <div role="status" className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-xs font-bold text-sky-900 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-200">
          {isArabic
            ? 'اشتراكك من الباقات السابقة ولم يُراجع تصنيفه بعد. منتجاتك وحقوقك المحفوظة كما هي، ولن يُطبّق حد الباقة الأساسية الجديدة تلقائيًا.'
            : 'Your subscription uses a legacy plan that has not been mapped yet. Existing products and recorded benefits are preserved; the new Basic limit is not applied automatically.'}
        </div>
      ) : null}

      {isOverProductLimit && quotaPlan ? (
        <div role="status" aria-live="polite" className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs font-bold text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          {isArabic
            ? `لديك ${activeProductCount.toLocaleString('ar-EG')} منتجًا متاحًا، وحد باقتك ${quotaPlan.activeProductLimit}. المنتجات الحالية محفوظة. اجعل المنتجات الزائدة «غير متاحة» لأرشفتها قبل إضافة أو إعادة تفعيل منتجات.`
            : `You have ${activeProductCount} available products; your plan limit is ${quotaPlan.activeProductLimit}. Existing products are preserved. Mark extra products unavailable to archive them before adding or reactivating products.`}
        </div>
      ) : null}

      {/* Inactive Notice Banner */}
      {store?.is_active === 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 text-xs font-bold flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>
            {isArabic
              ? 'متجرك حالياً بانتظار التفعيل. يمكنك التعديل وإضافة المنتجات فور تفعيل الاشتراك.'
              : 'Your store is pending activation. Adding or editing products unlocks once activated.'}
          </span>
        </div>
      )}

      {/* Search + Category & Availability Filters */}
      <div className="space-y-2.5">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 px-3.5 py-2.5 shadow-sm flex items-center gap-2.5">
          <Search className="w-5 h-5 text-slate-400 shrink-0" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={t('search_products')}
            className="w-full min-h-[36px] text-base sm:text-sm font-medium text-slate-800 dark:text-slate-100 placeholder-slate-400 bg-transparent focus:outline-none"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="min-h-[36px] px-2 text-xs font-bold text-slate-500 hover:text-slate-700"
            >
              {isArabic ? 'مسح' : 'Clear'}
            </button>
          )}
        </div>

        {/* Horizontal Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {[
            { id: 'all' as const, label: isArabic ? 'الكل' : 'All' },
            { id: 'available' as const, label: isArabic ? 'متاح' : 'Available' },
            { id: 'unavailable' as const, label: isArabic ? 'غير متاح' : 'Unavailable' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setAvailabilityFilter(f.id)}
              className={`shrink-0 min-h-[38px] rounded-full px-3.5 text-xs font-extrabold border transition-colors cursor-pointer ${
                availabilityFilter === f.id
                  ? 'bg-[#071B33] text-white border-[#071B33]'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              {f.label}
            </button>
          ))}

          {categories.length > 1 && (
            <>
              <span className="h-5 w-px bg-slate-200 dark:bg-slate-700 shrink-0" />
              <button
                type="button"
                onClick={() => setSelectedCategory('__all__')}
                className={`shrink-0 min-h-[38px] rounded-full px-3.5 text-xs font-extrabold border transition-colors cursor-pointer ${
                  selectedCategory === '__all__'
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {isArabic ? 'كل الأقسام' : 'All categories'}
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`shrink-0 min-h-[38px] rounded-full px-3.5 text-xs font-extrabold border transition-colors cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </>
          )}
        </div>
      </div>

      {/* Products List / Grid */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 p-8 sm:p-12 text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center text-slate-400">
            <ImageIcon className="w-8 h-8" />
          </div>
          <h3 className="text-base font-black text-slate-800 dark:text-slate-200">
            {products.length === 0
              ? t('no_products')
              : isArabic
                ? 'لا توجد منتجات مطابقة للبحث أو التصفية'
                : 'No matching products'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-sm mx-auto leading-relaxed">
            {products.length === 0
              ? isArabic
                ? 'ابدأ بإضافة أول منتج لمتجرك مع صورته وسعره ليظهر لعملائك فورًا.'
                : 'Start adding products with photos and prices to showcase in your store.'
              : isArabic
                ? 'جرّب تغيير كلمات البحث أو اختيار «الكل».'
                : 'Try adjusting your search or filter.'}
          </p>
          {products.length === 0 && (
            <button
              type="button"
              onClick={openAddModal}
              className="mt-5 inline-flex min-h-[44px] items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#0084d6] text-white text-xs font-black hover:bg-[#0074bd]"
            >
              <Plus className="w-4 h-4" />
              <span>{t('add_first_product')}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-5">
          {filteredProducts.map((p) => (
            <article
              key={p.id}
              className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-md transition-all flex sm:flex-col group"
            >
              {/* Mobile Thumbnail (Side) / Desktop Image (Top) */}
              <div className="relative w-28 sm:w-full shrink-0 sm:aspect-[4/3] bg-slate-100 dark:bg-slate-800 overflow-hidden sm:border-b border-slate-100 dark:border-slate-800">
                {(() => {
                  const pImages = resolveProductImages(p);
                  return (
                    <>
                      {pImages[0] ? (
                        <img
                          src={pImages[0]}
                          alt={p.name}
                          loading="lazy"
                          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400">
                          <ImageIcon className="w-8 h-8" />
                        </div>
                      )}
                      {pImages.length > 1 && (
                        <span
                          className={`absolute bottom-2 ${isArabic ? 'left-2' : 'right-2'} inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-950/75 text-white backdrop-blur-sm`}
                        >
                          <ImageIcon className="w-3 h-3" />
                          <span>{pImages.length}</span>
                        </span>
                      )}
                    </>
                  );
                })()}
                <span
                  className={`absolute top-2 ${isArabic ? 'right-2' : 'left-2'} text-[10px] font-black px-2 py-0.5 rounded-full shadow-sm ${
                    p.is_available ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-white'
                  }`}
                >
                  {p.is_available ? t('available') : t('unavailable')}
                </span>
              </div>

              {/* Info & Touch Actions */}
              <div className="p-3.5 sm:p-5 flex-1 min-w-0 flex flex-col justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <span className="text-[10.5px] font-extrabold text-sky-700 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60 px-2 py-0.5 rounded-md truncate">
                      {p.category || defaultCat}
                    </span>
                    {(() => {
                      const activeBadge = resolveEffectiveProductBadge(p.effective_badge ?? p.badge, p.badge_date);
                      const dailyExpired = isDailyBadgeExpired(p.badge, p.badge_date);
                      if (activeBadge) {
                        return (
                          <span className={`text-[10.5px] font-black px-2 py-0.5 rounded-full ${PRODUCT_BADGES[activeBadge].pillClass}`}>
                            {productBadgeLabel(activeBadge, isArabic)}
                          </span>
                        );
                      }
                      if (dailyExpired) {
                        return (
                          <button
                            type="button"
                            disabled={refreshingBadgeId === p.id || store?.is_active === 0}
                            onClick={async () => {
                              try {
                                setRefreshingBadgeId(p.id);
                                await api.updateProduct(p.id, {
                                  name: p.name,
                                  price: p.price,
                                  category: p.category || defaultCat,
                                  description: p.description || '',
                                  is_available: p.is_available,
                                  badge: 'available_today',
                                });
                                await onRefresh();
                                showToast(isArabic ? 'تم تجديد شارة «متوفر اليوم» لليوم الحالي' : 'Refreshed "Available Today" for today');
                              } catch (err: any) {
                                showToast(err?.message || (isArabic ? 'تعذر تجديد الشارة' : 'Could not refresh badge'));
                              } finally {
                                setRefreshingBadgeId(null);
                              }
                            }}
                            className="text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 cursor-pointer disabled:opacity-50"
                          >
                            {refreshingBadgeId === p.id
                              ? (isArabic ? 'جارٍ التجديد…' : 'Refreshing…')
                              : (isArabic ? 'انتهت «متوفر اليوم» • تجديد' : '"Available Today" expired • Refresh')}
                          </button>
                        );
                      }
                      return null;
                    })()}
                  </div>
                  <h3 className="font-black text-slate-900 dark:text-white text-sm sm:text-base leading-snug line-clamp-2">
                    {p.name}
                  </h3>
                  {!!p.variants?.length && (p.variants.length>1 || p.variants[0].name) && (
                    <details className="mt-2 text-sm">
                      <summary className="cursor-pointer py-2 font-bold text-cyan-800 dark:text-cyan-300">{isArabic?'الأسعار والمتغيرات':'Prices and variants'} ({p.variants.length})</summary>
                      {p.variants.map(v=><div key={v.id} className="flex flex-wrap justify-between gap-2 py-1">
                        <span className="break-words">{v.name || (isArabic?'الأساسي':'Standard')}</span>
                        <bdi>{v.price} {currency}</bdi>
                      </div>)}
                    </details>
                  )}
                  {p.description && (
                    <p className="hidden sm:line-clamp-2 text-xs text-slate-500 dark:text-slate-400 leading-relaxed mt-1">
                      {p.description}
                    </p>
                  )}
                </div>

                <div className="pt-2 sm:pt-3 sm:border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-base sm:text-lg font-black text-[#0084d6] dark:text-sky-400 whitespace-nowrap">
                    {Number(p.price).toLocaleString(isArabic ? 'ar-EG' : 'en-US')}{' '}
                    <span className="text-[11px] font-bold">{currency}</span>
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(p)}
                      className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-extrabold text-slate-700 dark:text-slate-200 hover:border-sky-300 hover:bg-sky-50 active:scale-95 transition-all cursor-pointer"
                      aria-label={`${isArabic ? 'تعديل' : 'Edit'} ${p.name}`}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>{isArabic ? 'تعديل' : 'Edit'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === p.id}
                      onClick={() => handleDelete(p.id)}
                      className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/40 px-2.5 text-xs font-extrabold text-rose-700 dark:text-rose-300 hover:bg-rose-100 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                      aria-label={`${isArabic ? 'حذف' : 'Delete'} ${p.name}`}
                      title={t('delete')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Mobile Bottom Sheet / Desktop Modal: Add or Edit Product */}
      {isModalOpen && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="matjari-product-modal-title"
          aria-describedby="matjari-product-modal-description"
          tabIndex={-1}
          ref={modalRef}
          onKeyDown={handleModalKeyDown}
          onClick={(event) => {
            if (event.target === event.currentTarget) requestCloseModal();
          }}
          className="fixed inset-0 z-[70] flex items-stretch justify-center bg-slate-950/65 backdrop-blur-sm p-0 sm:items-center sm:p-4 font-cairo"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="min-h-0 h-[100dvh] max-h-[100dvh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl w-full flex flex-col overflow-hidden sm:h-auto sm:max-h-[92dvh] sm:max-w-xl sm:rounded-3xl sm:animate-sheetUp"
          >
            {/* Sticky Modal Header */}
            <div className="px-5 pt-[max(env(safe-area-inset-top),1rem)] pb-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
              <div>
                <h3 id="matjari-product-modal-title" className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  {editingProduct ? (isArabic ? 'تعديل بيانات المنتج' : 'Edit Product') : t('add_product')}
                </h3>
                <p id="matjari-product-modal-description" className="text-xs text-slate-500 mt-0.5">
                  {isArabic ? 'أدخل بيانات المنتج وصورته ليظهر فورًا في متجرك.' : 'Add details and photo to publish.'}
                </p>
              </div>
              <button
                type="button"
                onClick={requestCloseModal}
                disabled={isSaving}
                aria-label={isArabic ? 'إغلاق' : 'Close'}
                className="h-10 w-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0 disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form
              id="matjari-product-form"
              onSubmit={handleSave}
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 space-y-4"
            >
              {!isOnline && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold flex items-center gap-2">
                  <WifiOff className="w-4 h-4 shrink-0" />
                  <span>
                    {isArabic
                      ? 'لا يوجد اتصال بالإنترنت حاليًا — يمكنك تجهيز البيانات وسيتم الحفظ فور عودة الشبكة.'
                      : 'Offline — you can fill fields now and save once reconnected.'}
                  </span>
                </div>
              )}

              {formError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 space-y-3"
                onDragOver={(event) => { if (event.dataTransfer.types.includes('Files')) event.preventDefault(); }}
                onDrop={(event) => {
                  event.preventDefault();
                  const files = Array.from(event.dataTransfer.files || []);
                  if (files.length) void loadImages(files);
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-200">
                    {isArabic ? 'معرض صور المنتج (حتى ٣ صور)' : `Product Gallery (up to ${maxImagesPerProduct} photos)`}
                  </label>
                  <span className="rounded-full bg-sky-100 dark:bg-sky-950 px-2.5 py-0.5 text-[11px] font-black text-sky-800 dark:text-sky-300">
                    {images.length} / {maxImagesPerProduct}
                  </span>
                </div>

                {images.length > 0 && (
                  <div className="grid grid-cols-3 gap-2.5">
                    {images.map((src, idx) => (
                      <div
                        key={`${idx}-${src.slice(0, 32)}`}
                        className={`relative rounded-xl border overflow-hidden bg-white dark:bg-slate-900 ${
                          idx === 0 ? 'border-[#0084d6] ring-2 ring-[#0084d6]/20' : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <div className="aspect-square w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                          <img
                            src={src}
                            alt={isArabic ? `صورة المنتج ${idx + 1}` : `Product photo ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        {idx === 0 && (
                          <span className="absolute top-1.5 start-1.5 inline-flex items-center gap-0.5 rounded-full bg-[#0084d6] px-1.5 py-0.5 text-[9.5px] font-black text-white shadow">
                            <Star className="w-2.5 h-2.5 fill-current" />
                            <span>{isArabic ? 'رئيسية' : 'Main'}</span>
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeImageAt(idx)}
                          aria-label={isArabic ? `إزالة الصورة ${idx + 1}` : `Remove photo ${idx + 1}`}
                          className="absolute top-1.5 end-1.5 h-6 w-6 rounded-full bg-rose-600/90 hover:bg-rose-700 text-white flex items-center justify-center shadow cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                        <div className="flex items-center justify-between gap-1 px-1.5 py-1 bg-white/95 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveImage(idx, idx - 1)}
                            aria-label={isArabic ? 'تقديم الصورة' : 'Move earlier'}
                            className="h-6 w-6 rounded-md border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-30 cursor-pointer"
                          >
                            {isArabic ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
                          </button>
                          {idx > 0 ? (
                            <button
                              type="button"
                              onClick={() => moveImage(idx, 0)}
                              className="text-[10px] font-extrabold text-[#0084d6] hover:underline cursor-pointer"
                            >
                              {isArabic ? 'اجعلها رئيسية' : 'Set main'}
                            </button>
                          ) : (
                            <span className="text-[10px] font-bold text-slate-400">#1</span>
                          )}
                          <button
                            type="button"
                            disabled={idx === images.length - 1}
                            onClick={() => moveImage(idx, idx + 1)}
                            aria-label={isArabic ? 'تأخير الصورة' : 'Move later'}
                            className="h-6 w-6 rounded-md border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-30 cursor-pointer"
                          >
                            {isArabic ? <ChevronLeft className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    multiple
                    disabled={images.length >= maxImagesPerProduct}
                    onChange={handleImageUpload}
                    id="upload-product-img"
                    className="hidden"
                  />
                  <label
                    htmlFor="upload-product-img"
                    className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-black transition-colors ${
                      images.length >= maxImagesPerProduct
                        ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                        : 'border-sky-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-sky-50 text-sky-700 dark:text-sky-300 cursor-pointer'
                    }`}
                  >
                    <Upload className="w-4 h-4 shrink-0" />
                    <span>
                      {images.length >= maxImagesPerProduct
                        ? (isArabic ? `اكتمل الحد (${maxImagesPerProduct} صور)` : `Limit reached (${maxImagesPerProduct})`)
                        : images.length > 0
                          ? (isArabic ? `إضافة صورة أخرى (${maxImagesPerProduct - images.length} متبقي)` : `Add another photo (${maxImagesPerProduct - images.length} left)`)
                          : t('choose_image')}
                    </span>
                  </label>
                  <input
                    type="file"
                    id="capture-product-img"
                    accept="image/*"
                    capture="environment"
                    disabled={images.length >= maxImagesPerProduct}
                    onChange={handleImageUpload}
                    className="sr-only peer"
                  />
                  <label
                    htmlFor="capture-product-img"
                    className={`inline-flex min-h-[44px] items-center justify-center px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold ${
                      images.length >= maxImagesPerProduct
                        ? 'text-slate-400 cursor-not-allowed'
                        : 'text-sky-700 dark:text-sky-300 bg-white dark:bg-slate-800 hover:bg-sky-50 cursor-pointer'
                    }`}
                  >
                    {isArabic ? 'التقط بالموبايل' : 'Camera'}
                  </label>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isArabic
                    ? `يمكنك رفع حتى ${maxImagesPerProduct} صور (PNG / JPG / WebP) وترتيبها، والصورة الأولى تظهر كصورة رئيسية.`
                    : `Upload up to ${maxImagesPerProduct} photos (PNG / JPG / WebP) and reorder them. The first photo is the main cover.`}
                </p>

                {uploadProgress > 0 && (
                  <div className="mt-3 space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      <span>{uploadStage}</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          uploadProgress === 100 ? 'bg-emerald-500' : 'bg-[#0084d6]'
                        }`}
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Product Name */}
              <div>
                <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-200 mb-1.5">
                  {t('product_name')} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  ref={nameInputRef}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={isArabic ? 'مثال: عطر عود فاخر، قميص قطن...' : 'e.g. Classic Cotton Shirt...'}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:border-[#0084d6] focus:ring-2 focus:ring-sky-100 text-base sm:text-sm font-medium"
                  required
                />
              </div>

              {/* Required Price Field */}
              <div>
                <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-200 mb-1.5">
                  {t('price_label')} ({currency}) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  min="1"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="0.00"
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:border-[#0084d6] focus:ring-2 focus:ring-sky-100 text-base sm:text-sm font-black font-mono"
                  required
                />
              </div>

              {/* Product Badge Selector (Task 81) */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                    {isArabic ? 'شارة المنتج للزبائن' : 'Customer Product Badge'}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400">
                    {isArabic ? 'اختياري' : 'Optional'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={isArabic ? 'شارة المنتج' : 'Product badge'}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={badge === ''}
                    onClick={() => setBadge('')}
                    className={`min-h-[38px] rounded-full px-3.5 text-xs font-extrabold border transition-colors cursor-pointer ${
                      badge === ''
                        ? 'bg-[#071B33] text-white border-[#071B33]'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {isArabic ? 'بدون شارة' : 'No badge'}
                  </button>
                  {PRODUCT_BADGE_IDS.map((badgeId) => {
                    const meta = PRODUCT_BADGES[badgeId];
                    const selected = badge === badgeId;
                    return (
                      <button
                        key={badgeId}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setBadge(badgeId)}
                        className={`min-h-[38px] rounded-full px-3.5 text-xs font-extrabold border transition-colors cursor-pointer ${
                          selected
                            ? `${meta.pillClass} shadow-sm`
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                        }`}
                      >
                        {isArabic ? meta.labelAr : meta.labelEn}
                      </button>
                    );
                  })}
                </div>
                {badge && (
                  <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 font-semibold">
                    {isArabic ? PRODUCT_BADGES[badge].helperAr : PRODUCT_BADGES[badge].helperEn}
                  </p>
                )}
              </div>

              {/* Optional Expandable Details (Category + Description) */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                <button
                  type="button"
                  aria-expanded={showOptionalFields}
                  onClick={() => setShowOptionalFields((v) => !v)}
                  className="w-full px-4 py-3 bg-slate-50/80 dark:bg-slate-800/60 flex items-center justify-between gap-2 text-xs font-black text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <span>{isArabic ? 'تفاصيل إضافية (اختياري: التصنيف والوصف)' : 'Optional details (category & description)'}</span>
                  <ChevronDown className={`w-4 h-4 text-[#0084d6] transition-transform ${showOptionalFields ? 'rotate-180' : ''}`} />
                </button>
                {showOptionalFields && (
                  <div className="p-4 space-y-3.5 bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800">
                    <div>
                      <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-200 mb-1.5">
                        {t('category')} <span className="text-slate-400 font-semibold">({isArabic ? 'اختياري' : 'Optional'})</span>
                      </label>
                      <input
                        type="text"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        placeholder={isArabic ? 'أزياء، عطور، إلكترونيات...' : 'Fashion, Perfumes...'}
                        className="w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:border-[#0084d6] focus:ring-2 focus:ring-sky-100 text-base sm:text-sm font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-200 mb-1.5">
                        {t('description')} <span className="text-slate-400 font-semibold">({isArabic ? 'اختياري' : 'Optional'})</span>
                      </label>
                      <textarea
                        rows={3}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder={isArabic ? 'وصف ومميزات المنتج...' : 'Product details and highlights...'}
                        className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:border-[#0084d6] focus:ring-2 focus:ring-sky-100 text-base sm:text-sm font-medium"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Availability Switch Row */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3.5 space-y-1.5">
                <label
                  htmlFor="product-available"
                  className="flex items-center justify-between gap-3 cursor-pointer"
                >
                  <span className="text-sm font-extrabold text-slate-800 dark:text-slate-200">
                    {isArabic ? 'متاح للطلب في المتجر' : 'Available for ordering'}
                  </span>
                  <input
                    type="checkbox"
                    id="product-available"
                    checked={isAvailable}
                    onChange={(e) => setIsAvailable(e.target.checked)}
                    className="w-5 h-5 rounded text-[#0084d6] focus:ring-sky-200 border-slate-300"
                  />
                </label>
                {!storeActive && (
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 leading-relaxed">
                    {isArabic
                      ? 'إتاحة المنتج تجهّزه للعرض داخل متجرك، ولا تعني نشر مسودة المتجر أو بدء أي تجربة تلقائيًا.'
                      : 'Making a product available prepares it inside your catalog; it does not publish a draft store or start any trial.'}
                  </p>
                )}
              </div>
            </form>

            {/* Sticky Bottom Action Bar (Always reachable above mobile keyboard) */}
            <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur flex items-center gap-3 shrink-0 pb-[max(env(safe-area-inset-bottom),0.875rem)]">
              <button
                type="button"
                onClick={requestCloseModal}
                disabled={isSaving}
                className="min-h-[48px] px-4 rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-bold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                form="matjari-product-form"
                disabled={isSaving}
                aria-busy={isSaving}
                className="flex-1 min-h-[48px] px-5 rounded-2xl bg-[#0084d6] hover:bg-[#0074bd] text-white text-sm font-black shadow-lg shadow-sky-600/20 flex items-center justify-center gap-2 disabled:opacity-70 active:scale-[0.98] transition-all cursor-pointer"
              >
                {isSaving ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>
                      {isAvailable
                        ? isArabic
                          ? 'حفظ وإتاحة للطلب'
                          : 'Save & make available'
                        : isArabic
                          ? 'حفظ بدون إتاحة للطلب'
                          : 'Save without making available'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
