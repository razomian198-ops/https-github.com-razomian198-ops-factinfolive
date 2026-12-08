import React, { useEffect, useState } from 'react';
import { DisplayAdSettings } from '../../server/services/types.ts';

interface AdBannerProps {
  slot: 'headerBillboard' | 'inArticle' | 'sidebarRail' | 'footerSticky';
  className?: string;
}

export const AdBanner: React.FC<AdBannerProps> = ({ slot, className = '' }) => {
  const [settings, setSettings] = useState<DisplayAdSettings | null>(null);
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(`ad-dismissed-${slot}`) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    fetch('/api/monetization/settings')
      .then((res) => res.json())
      .then((data) => {
        if (data?.displayAds) {
          setSettings(data.displayAds);
        }
      })
      .catch(() => {});
  }, []);

  // Only ever render a REAL, configured ad. Test-mode / "awaiting credentials" placeholders are never shown to readers.
  const isConfigured = Boolean(settings?.adClient && settings.adClient.startsWith('ca-pub-'));
  if (!settings || !settings.enabled || !settings.slots[slot] || !isConfigured || settings.testMode || dismissed) {
    return null;
  }

  return (
    <aside className={`my-4 text-center ${className}`} aria-label="Advertisement">
      <div className="flex items-center justify-center gap-2 text-[11px] uppercase font-semibold text-slate-500 dark:text-slate-400 tracking-wider mb-1">
        <span>Advertisement</span>
        <button
          onClick={() => {
            setDismissed(true);
            try {
              sessionStorage.setItem(`ad-dismissed-${slot}`, '1');
            } catch {
              /* ignore */
            }
          }}
          className="min-h-11 px-2 normal-case font-medium underline cursor-pointer"
        >
          Hide
        </button>
      </div>
      <ins
        className="adsbygoogle"
        style={{ display: 'block', textAlign: 'center' }}
        data-ad-client={settings.adClient}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
};
