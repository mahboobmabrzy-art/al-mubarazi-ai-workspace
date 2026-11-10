import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { ProductItem } from '../../types';

interface BarcodeCameraScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: ProductItem[];
  onProductScanned: (product: ProductItem, barcode: string) => void;
  onShowToast?: (message: string, type?: 'success' | 'info' | 'error') => void;
}

// Pleasant beep audio generator using Web Audio API
const playScanBeep = () => {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1760, ctx.currentTime); // High pitch crisp beep A6
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.13);
  } catch (e) {
    // AudioContext blocked or not supported
  }
};

export const BarcodeCameraScannerModal: React.FC<BarcodeCameraScannerModalProps> = ({
  isOpen,
  onClose,
  products,
  onProductScanned,
  onShowToast
}) => {
  const [cameras, setCameras] = useState<{ id: string; label: string }[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [isScanning, setIsScanning] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');
  const [lastScannedResult, setLastScannedResult] = useState<{ product: ProductItem; code: string } | null>(null);
  const [torchOn, setTorchOn] = useState(false);
  const [hasTorch, setHasTorch] = useState(false);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const readerElementId = 'mabarzi-barcode-scanner-viewport';

  // Stop scanner safely
  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        await scannerRef.current.clear();
      } catch (err) {
        console.warn('Error clearing scanner:', err);
      }
      scannerRef.current = null;
    }
    setIsScanning(false);
    setTorchOn(false);
    setHasTorch(false);
  };

  // Find product by scanned code
  const lookupProduct = (code: string): ProductItem | null => {
    const clean = code.trim().toLowerCase();
    if (!clean) return null;

    // 1. Direct barcode match
    const byBarcode = products.find((p) => p.barcode && p.barcode.trim().toLowerCase() === clean);
    if (byBarcode) return byBarcode;

    // 2. Direct SKU match
    const bySku = products.find((p) => p.sku && p.sku.trim().toLowerCase() === clean);
    if (bySku) return bySku;

    // 3. Direct ID match
    const byId = products.find((p) => p.id.trim().toLowerCase() === clean);
    if (byId) return byId;

    // 4. Fuzzy barcode / SKU inclusion
    const byPartial = products.find(
      (p) =>
        (p.barcode && (p.barcode.includes(clean) || clean.includes(p.barcode))) ||
        (p.sku && (p.sku.toLowerCase().includes(clean) || clean.includes(p.sku.toLowerCase())))
    );
    if (byPartial) return byPartial;

    return null;
  };

  // Handle successful scan
  const handleScanSuccess = (decodedText: string) => {
    const trimmed = decodedText.trim();
    if (!trimmed) return;

    // Beep & Haptic
    playScanBeep();
    if (navigator.vibrate) {
      navigator.vibrate([40, 30, 60]);
    }

    const matched = lookupProduct(trimmed);

    if (matched) {
      setLastScannedResult({ product: matched, code: trimmed });
      if (onShowToast) {
        onShowToast(`تم مسح الباركود بنجاح: ${matched.name} (${matched.sellingPriceYER.toLocaleString()} ر.ي)`, 'success');
      }
      // Deliver result and close modal after short visual confirmation
      setTimeout(() => {
        onProductScanned(matched, trimmed);
        onClose();
      }, 700);
    } else {
      // Product not found
      if (onShowToast) {
        onShowToast(`كود الباركود (${trimmed}) غير مسجل في قائمة المنتجات الحالية`, 'info');
      }
      setLastScannedResult(null);
    }
  };

  // Start scanner
  const startScanner = async (cameraId?: string) => {
    try {
      setCameraError(null);
      await stopScanner();

      const html5QrCode = new Html5Qrcode(readerElementId);
      scannerRef.current = html5QrCode;

      const config = {
        fps: 20,
        qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
          // Responsive rectangular scanning box ideal for 1D barcodes and 2D QR codes
          const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
          const width = Math.floor(minEdge * 0.85);
          const height = Math.floor(width * 0.55);
          return { width: Math.max(220, width), height: Math.max(140, height) };
        },
        aspectRatio: 1.333,
        formatsToSupport: [
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.CODE_39,
          Html5QrcodeSupportedFormats.UPC_A,
          Html5QrcodeSupportedFormats.UPC_E,
          Html5QrcodeSupportedFormats.QR_CODE,
          Html5QrcodeSupportedFormats.DATA_MATRIX
        ]
      };

      const cameraConstraint = cameraId ? { deviceId: { exact: cameraId } } : { facingMode: 'environment' };

      await html5QrCode.start(
        cameraConstraint,
        config,
        (decodedText) => {
          handleScanSuccess(decodedText);
        },
        () => {
          // scanning frame loop
        }
      );

      setIsScanning(true);

      // Check for torch / flash capability
      try {
        const capabilities = (html5QrCode as any).getRunningTrackCapabilities?.();
        if (capabilities && 'torch' in capabilities) {
          setHasTorch(true);
        }
      } catch (e) {
        // torch check failed
      }
    } catch (err: any) {
      console.error('Camera start error:', err);
      setIsScanning(false);
      let msg = 'تعذر تشغيل كاميرا الجوال.';
      if (err?.name === 'NotAllowedError' || err?.message?.includes('Permission')) {
        msg = 'تم رفض إذن الوصول إلى الكاميرا. يرجى السماح بالوصول من إعدادات المتصفح، أو إدخال الكود يدوياً.';
      } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
        msg = 'لم يتم العثور على كاميرا متصلة بالجهاز. يمكنك إدخال الباركود يدوياً.';
      } else {
        msg = `خطأ في تشغيل الكاميرا (${err?.message || 'غير معروف'}). يمكنك إدخال الكود يدوياً بالأسفل.`;
      }
      setCameraError(msg);
    }
  };

  // Toggle torch / flash
  const toggleTorch = async () => {
    if (!scannerRef.current || !hasTorch) return;
    try {
      const next = !torchOn;
      await (scannerRef.current as any).applyVideoConstraints({
        advanced: [{ torch: next }]
      });
      setTorchOn(next);
    } catch (err) {
      console.warn('Torch toggle failed:', err);
    }
  };

  // Handle Manual Code Submission
  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;

    const matched = lookupProduct(manualCode.trim());
    if (matched) {
      playScanBeep();
      if (navigator.vibrate) navigator.vibrate([40, 30, 60]);
      setLastScannedResult({ product: matched, code: manualCode.trim() });
      if (onShowToast) {
        onShowToast(`تم العثور على الصنف: ${matched.name} (${matched.sellingPriceYER.toLocaleString()} ر.ي)`, 'success');
      }
      setTimeout(() => {
        onProductScanned(matched, manualCode.trim());
        onClose();
      }, 500);
    } else {
      if (onShowToast) {
        onShowToast(`الكود (${manualCode}) غير مطابق لأي صنف في القائمة`, 'error');
      }
    }
  };

  // Manage camera lifecycle on modal open/close
  useEffect(() => {
    if (isOpen) {
      setLastScannedResult(null);
      setManualCode('');
      setCameraError(null);

      // Enumerate cameras
      Html5Qrcode.getCameras()
        .then((devices) => {
          if (devices && devices.length > 0) {
            const list = devices.map((d) => ({
              id: d.id,
              label: d.label || `كاميرا ${devices.indexOf(d) + 1}`
            }));
            setCameras(list);
            // Prefer rear/environment camera
            const backCam = devices.find((d) => d.label.toLowerCase().includes('back') || d.label.toLowerCase().includes('rear') || d.label.toLowerCase().includes('خلف'));
            const initialId = backCam ? backCam.id : devices[0].id;
            setSelectedCameraId(initialId);
            startScanner(initialId);
          } else {
            startScanner();
          }
        })
        .catch(() => {
          // Direct fallback to facingMode: 'environment'
          startScanner();
        });
    } else {
      stopScanner();
    }

    return () => {
      stopScanner();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/85 backdrop-blur-md animate-fadeIn"
      style={{ touchAction: 'pan-y' }}
      dir="rtl"
    >
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Sticky Top Navigation Bar with Back & Close Buttons */}
        <div className="sticky top-0 z-20 flex items-center justify-between px-4 py-3 bg-slate-900/95 backdrop-blur border-b border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1 text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-700 px-3 py-1.5 rounded-xl text-xs font-bold transition active:scale-95 cursor-pointer"
          >
            <span>← رجوع</span>
          </button>

          <div className="flex items-center gap-2">
            <span className="text-base">📷</span>
            <h3 className="text-sm font-black text-white">مسح باركود المنتج بالكاميرا</h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-800/80 hover:bg-rose-900/40 text-slate-400 hover:text-rose-400 font-bold transition text-sm cursor-pointer"
            title="إغلاق"
          >
            ×
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4" style={{ touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}>
          {/* Camera Viewport & Overlay */}
          <div className="relative rounded-2xl overflow-hidden bg-black border border-slate-700/60 shadow-inner">
            {/* Scanner target viewport element */}
            <div id={readerElementId} className="w-full min-h-[240px] max-h-[320px] object-cover" />

            {/* Simulated Laser Guide Overlay when scanning */}
            {isScanning && !lastScannedResult && (
              <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
                <div className="relative w-[78%] h-[60%] border-2 border-emerald-400/80 rounded-2xl shadow-[0_0_15px_rgba(52,211,153,0.3)] flex items-center justify-center">
                  {/* Corner accents */}
                  <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-emerald-400 rounded-tl-lg" />
                  <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-emerald-400 rounded-tr-lg" />
                  <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-emerald-400 rounded-bl-lg" />
                  <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-emerald-400 rounded-br-lg" />

                  {/* Red/Emerald Laser Line Animation */}
                  <div className="w-[90%] h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_8px_#34d399] animate-pulse" />
                </div>
                <p className="mt-2 text-[11px] font-bold text-emerald-300 bg-slate-950/80 px-3 py-1 rounded-full border border-emerald-500/30">
                  وجّه الكاميرا نحو باركود النظارة أو السماعة
                </p>
              </div>
            )}

            {/* Success Scan Feedback Card */}
            {lastScannedResult && (
              <div className="absolute inset-0 z-10 bg-emerald-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center animate-fadeIn">
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-400/50 flex items-center justify-center text-2xl mb-2 animate-bounce">
                  ✓
                </div>
                <h4 className="text-white font-bold text-sm mb-1">{lastScannedResult.product.name}</h4>
                <p className="text-emerald-300 font-mono font-black text-base">
                  {lastScannedResult.product.sellingPriceYER.toLocaleString()} ر.ي
                </p>
                <span className="text-[10px] text-slate-300 bg-emerald-900/50 px-2.5 py-0.5 rounded-full mt-2 font-mono">
                  كود: {lastScannedResult.code}
                </span>
                <span className="text-[11px] text-emerald-200 mt-2 font-bold animate-pulse">
                  جاري إدراج الصنف وتحديث الفاتورة...
                </span>
              </div>
            )}

            {/* Camera Error Display */}
            {cameraError && (
              <div className="p-4 bg-rose-950/40 border border-rose-500/40 text-center space-y-2">
                <span className="text-2xl">⚠️</span>
                <p className="text-xs text-rose-300 font-medium leading-relaxed">{cameraError}</p>
                <button
                  type="button"
                  onClick={() => startScanner(selectedCameraId)}
                  className="py-1.5 px-3 bg-rose-600/30 hover:bg-rose-600/50 text-rose-200 text-xs rounded-xl font-bold border border-rose-500/50 transition cursor-pointer"
                >
                  🔄 إعادة محاولة تشغيل الكاميرا
                </button>
              </div>
            )}
          </div>

          {/* Camera Controls Bar */}
          <div className="flex items-center justify-between gap-2 flex-wrap text-xs bg-slate-950/60 p-2.5 rounded-2xl border border-slate-800">
            {/* Camera Selector */}
            {cameras.length > 1 && (
              <div className="flex items-center gap-1.5 flex-1 min-w-[160px]">
                <label className="text-slate-400 text-[11px] font-bold">الكاميرا:</label>
                <select
                  value={selectedCameraId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedCameraId(id);
                    startScanner(id);
                  }}
                  className="bg-slate-900 border border-slate-700 rounded-xl px-2 py-1 text-white text-xs cursor-pointer focus:outline-none flex-1 font-semibold"
                >
                  {cameras.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Flashlight / Torch Button */}
            {hasTorch && (
              <button
                type="button"
                onClick={toggleTorch}
                className={`py-1.5 px-3 rounded-xl font-bold transition flex items-center gap-1 text-xs cursor-pointer ${
                  torchOn ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/30' : 'bg-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                <span>💡</span>
                <span>{torchOn ? 'إطفاء الفلاش' : 'تشغيل الفلاش'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => startScanner(selectedCameraId)}
              className="py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-xl font-bold transition cursor-pointer flex items-center gap-1"
              title="إعادة تهيئة الكاميرا"
            >
              <span>🔄</span>
              <span>تحديث الكاميرا</span>
            </button>
          </div>

          {/* Manual Barcode Input Fallback */}
          <div className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <span>⌨️</span>
                <span>أو أدخل كود الباركود / SKU يدوياً:</span>
              </label>
              <span className="text-[10px] text-slate-400">للقارئ اليدوي أو الإدخال السريع</span>
            </div>

            <form onSubmit={handleManualSubmit} className="flex gap-2">
              <input
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="مثال: 628100123456 أو ZEISS-BC-420"
                className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-sky-500"
              />
              <button
                type="submit"
                className="py-2 px-4 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs transition cursor-pointer whitespace-nowrap active:scale-95"
              >
                🔍 جلب الصنف
              </button>
            </form>

            {/* Quick barcode test chips for instant touch */}
            <div className="space-y-1 pt-1 border-t border-slate-800/80">
              <span className="text-[10px] text-slate-400 block font-semibold">
                أكواد سريعة للتجربة الفورية:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {products.slice(0, 5).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      if (p.barcode) {
                        setManualCode(p.barcode);
                        const matched = lookupProduct(p.barcode);
                        if (matched) {
                          playScanBeep();
                          setLastScannedResult({ product: matched, code: p.barcode });
                          setTimeout(() => {
                            onProductScanned(matched, p.barcode!);
                            onClose();
                          }, 500);
                        }
                      }
                    }}
                    className="text-[10px] bg-slate-800 hover:bg-sky-900/40 text-slate-300 hover:text-sky-300 px-2 py-1 rounded-lg border border-slate-700/60 font-mono transition cursor-pointer"
                  >
                    🏷️ {p.barcode || p.sku} ({p.name.slice(0, 15)}...)
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Modal Sticky Footer */}
        <div className="p-3 bg-slate-900 border-t border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="py-2 px-5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
