export function Footer() {
  return (
    <footer className="border-t border-white/10 mt-20">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-[#A1A7B3]">
        <div className="space-y-1">
          <p className="font-bold text-white">
            شاشة <span className="text-[#E5A00D]">بلكس</span>
          </p>
          <p className="text-xs leading-relaxed">
            تُجلب البيانات تلقائياً من TMDB مع فلترة حصرية للأعمال المتوفرة على منصة Plex (معرف المزود 538).
          </p>
        </div>

        <p className="text-xs text-[#7D8492]">
          هذا المنتج يستخدم واجهة TMDB API ولكنه غير معتمد أو مصادق عليه من قبل TMDB أو Plex.
        </p>
      </div>
    </footer>
  );
}
