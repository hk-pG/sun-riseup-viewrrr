import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import type { ImageSource } from '../types/ImageSource';
import type { ActionType, ViewerSettings } from '../types/viewerTypes';

const defaultSettings: ViewerSettings = {
  fitMode: 'both',
  zoom: 1,
  rotation: 0,
  backgroundColor: 'var(--viewer-bg, oklch(0.13 0 0))',
  showControls: true,
  autoHideControls: true,
  controlsTimeout: 1200,
};

export function useViewerActions({
  images,
  initialIndex,
  userSettings,
}: {
  images: ImageSource[];
  initialIndex: number;
  userSettings?: Partial<ViewerSettings>;
}) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [settings, setSettings] = useState<ViewerSettings>({
    ...defaultSettings,
    ...userSettings,
  });

  // 重い処理（ズーム）を非ブロッキングで実行、軽量操作（画像切り替え）には使用しない
  const [, startTransition] = useTransition();

  const previousUserSettings = useRef(userSettings);
  useEffect(() => {
    const previous = previousUserSettings.current;
    previousUserSettings.current = userSettings;
    if (!userSettings) return;

    const keys = Object.keys(userSettings) as (keyof ViewerSettings)[];
    if (keys.some((key) => !Object.is(userSettings[key], previous?.[key]))) {
      setSettings((current) => ({ ...current, ...userSettings }));
    }
  }, [userSettings]);

  const lastIndex = images.length - 1;
  const dispatch = useCallback(
    (action: ActionType) => {
      switch (action) {
        case 'nextImage':
          setCurrentIndex((previous) =>
            previous < lastIndex ? previous + 1 : previous,
          );
          break;
        case 'previousImage':
          setCurrentIndex((previous) =>
            previous > 0 ? previous - 1 : previous,
          );
          break;
        case 'firstImage':
          if (lastIndex >= 0) setCurrentIndex(0);
          break;
        case 'lastImage':
          if (lastIndex >= 0) setCurrentIndex(lastIndex);
          break;
        case 'zoomIn':
          startTransition(() => {
            setSettings((previous) =>
              previous.zoom >= 5
                ? previous
                : { ...previous, zoom: Math.min(previous.zoom * 1.2, 5) },
            );
          });
          break;
        case 'zoomOut':
          startTransition(() => {
            setSettings((previous) =>
              previous.zoom <= 0.1
                ? previous
                : { ...previous, zoom: Math.max(previous.zoom / 1.2, 0.1) },
            );
          });
          break;
        case 'resetZoom':
          startTransition(() => {
            setSettings((previous) =>
              previous.zoom === 1 ? previous : { ...previous, zoom: 1 },
            );
          });
          break;
        default:
          break;
      }
    },
    [lastIndex],
  );

  return { dispatch, currentIndex, settings };
}
