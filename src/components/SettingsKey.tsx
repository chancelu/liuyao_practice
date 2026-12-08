// 全局助教设置入口：右上角 ⚙ 按钮（外壳轻量占位，点击或收到 open-tutor-settings 事件后才懒加载弹窗）
import { Suspense, lazy, useEffect, useState } from 'react';
import { useI18n } from '../lib/i18n';

const TutorSettingsModal = lazy(() =>
  import('./SettingsKeyModal').then((m) => ({ default: m.TutorSettingsModal })),
);

export function TutorSettings() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener('open-tutor-settings', onOpen);
    return () => window.removeEventListener('open-tutor-settings', onOpen);
  }, []);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        title={t('settings.title')}
        className="flex items-center justify-center w-9 h-9 rounded-full border border-[#c9a962]/35 text-[#c9a962] hover:bg-[#c9a962]/10 hover:border-[#c9a962]/60 transition-colors"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      </button>

      {open && (
        <Suspense fallback={null}>
          <TutorSettingsModal onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
