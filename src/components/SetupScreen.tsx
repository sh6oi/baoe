import { Film, RefreshCw } from 'lucide-react';

const HERO_BACKDROP = '/src/assets/images/cinema_hero_backdrop_1798542124375.jpg';

interface SetupScreenProps {
  errorCode?: string;
  message?: string;
  onRetry: () => void;
  loading: boolean;
}

export function SetupScreen({ errorCode, message, onRetry, loading }: SetupScreenProps) {
  const isMissingKey = errorCode === 'TMDB_NOT_CONFIGURED';

  return (
    <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden bg-[#0A0B0E] px-4 sm:px-6 pt-24 pb-16">
      <img
        src={HERO_BACKDROP}
        alt="قاعة سينما حديثة مظلمة"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-50"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#0A0B0E] via-[#0A0B0E]/70 to-[#0A0B0E]/75"
      />

      <div className="relative z-10 w-full max-w-2xl rounded-2xl bg-[#14161C]/90 backdrop-blur-md border border-white/10 p-6 sm:p-10 space-y-6">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#E5A00D]/15 text-[#E5A00D]">
          <Film className="w-6 h-6" aria-hidden="true" />
        </div>

        <div className="space-y-2.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            {isMissingKey
              ? 'ربط مكتبة Plex عبر TMDB'
              : 'تعذر تحميل البيانات من TMDB'}
          </h1>
          <p className="text-sm sm:text-base leading-relaxed text-[#A1A7B3]">
            {isMissingKey
              ? 'يعرض هذا الموقع الأفلام والمسلسلات المتاحة فعلياً على منصة Plex (معرف المزود 538) تلقائياً من TMDB API. لتشغيل المكتبة الحية، أضف مفتاح API في ملف البيئة على الخادم:'
              : message || 'حدث خطأ أثناء الاتصال بخدمة TMDB. يرجى التأكد من صحة المفتاح وإعادة المحاولة.'}
          </p>
        </div>

        {isMissingKey && (
          <div className="rounded-xl bg-[#0A0B0E] border border-white/10 p-4 sm:p-5 space-y-3 text-sm">
            <div className="flex items-center justify-between text-[#A1A7B3]">
              <span>ملف <span className="text-white font-semibold">.env.local</span> (أو قائمة Secrets)</span>
            </div>
            <pre
              dir="ltr"
              className="text-left text-xs sm:text-sm text-[#E5A00D] overflow-x-auto leading-relaxed font-mono"
            >{`TMDB_API_KEY="your_tmdb_v3_api_key"\nTMDB_REGION="US"`}</pre>
            <ol className="list-decimal list-inside space-y-1.5 text-[#D4D8DF] pt-1 leading-relaxed">
              <li>أنشئ حساباً مجانياً على موقع themoviedb.org واطلب مفتاح API من إعدادات الحساب.</li>
              <li>أضف المتغير <span dir="ltr" className="font-mono text-white">TMDB_API_KEY</span> داخل إعدادات الأسرار (Secrets) أو ملف <span dir="ltr" className="font-mono text-white">.env.local</span> محلياً.</li>
              <li>أعد تشغيل الخادم ثم اضغط على زر تحديث الصفحة أدناه.</li>
            </ol>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onRetry}
            disabled={loading}
            className="inline-flex items-center gap-2 h-11 px-6 rounded-lg bg-[#E5A00D] hover:bg-[#F2B429] disabled:opacity-60 text-[#0A0B0E] font-bold text-sm transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{loading ? 'جاري التحقق...' : 'إعادة المحاولة'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
