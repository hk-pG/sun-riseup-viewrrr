'use client';

import {
  type MouseEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ImageContainer } from '@/features/image-viewer/types/ImageContainer';
import type { ImageSource } from '@/features/image-viewer/types/ImageSource';
import type {
  ActionType,
  KeyboardMapping,
  ViewerSettings,
} from '@/features/image-viewer/types/viewerTypes';
import { useImages } from '@/shared/hooks/data/useImages';
import { useControlsVisibility } from '../hooks/useControlsVisibility';
import { useKeyboardHandler } from '../hooks/useKeyboardHandler';
import { useViewerActions } from '../hooks/useViewerActions';
import {
  createCustomKeyboardMapping,
  createDefaultKeyboardMapping,
} from '../keyboard/keyboardUtils';
import { ImageDisplay } from './ImageDisplay';
import { ViewerControls } from './ViewerControls';

/**
 * ImageViewerProps: 画像コンテナまたはフォルダパスを受け取り、その中の画像を表示するビューアのprops
 */
export interface ImageViewerProps {
  container?: ImageContainer;
  initialIndex?: number;
  settings?: Partial<ViewerSettings>;
  keyboardMapping?: KeyboardMapping;
  callbacks?: {
    onImageChange?: (index: number, image: ImageSource) => void;
    onZoomChange?: (zoom: number) => void;
    onRotationChange?: (rotation: number) => void;
    onSettingsChange?: (settings: Partial<ViewerSettings>) => void;
    onCustomAction?: (action: string, event: KeyboardEvent) => void;
    onImageLoad?: (image: ImageSource) => void;
    onImageError?: (error: Error, image: ImageSource) => void;
  };
  className?: string;
}

const stageLabelClass = 'text-lg text-white/55';

export function ImageViewer({
  container,
  initialIndex = 0,
  settings: userSettings,
  keyboardMapping: keyboardMappingProp,
  callbacks,
  className = '',
}: ImageViewerProps) {
  const { images = [], isLoading, error } = useImages(container);
  const [loading, setLoading] = useState(true);

  const { currentIndex, dispatch, settings } = useViewerActions({
    images,
    initialIndex,
    userSettings,
  });
  const containerRef = useRef<HTMLDivElement>(null);

  const currentImage = images[currentIndex];

  const {
    isVisible: hudVisible,
    handleMouseMove,
    reveal,
  } = useControlsVisibility(
    settings.showControls,
    settings.autoHideControls,
    settings.controlsTimeout,
  );

  const turnPage = useCallback(
    (action: 'nextImage' | 'previousImage') => {
      dispatch(action);
      reveal();
    },
    [dispatch, reveal],
  );

  const handleAction = useCallback(
    (action: ActionType, event: KeyboardEvent) => {
      switch (action) {
        case 'nextImage':
        case 'previousImage':
          turnPage(action);
          break;
        case 'firstImage':
        case 'lastImage':
          reveal();
          dispatch(action);
          break;
        case 'zoomIn':
        case 'zoomOut':
        case 'resetZoom':
          dispatch(action);
          break;
        default:
          callbacks?.onCustomAction?.(action, event);
      }
    },
    [turnPage, dispatch, reveal, callbacks],
  );

  const previousIndex = useRef(currentIndex);
  useEffect(() => {
    if (previousIndex.current === currentIndex) return;
    previousIndex.current = currentIndex;
    if (currentImage) callbacks?.onImageChange?.(currentIndex, currentImage);
  }, [callbacks, currentImage, currentIndex]);

  const previousZoom = useRef(settings.zoom);
  useEffect(() => {
    if (previousZoom.current === settings.zoom) return;
    previousZoom.current = settings.zoom;
    callbacks?.onZoomChange?.(settings.zoom);
  }, [callbacks, settings.zoom]);

  const builtInMapping = useMemo(() => {
    const base = createDefaultKeyboardMapping(handleAction);
    return createCustomKeyboardMapping(
      {
        nextImage: [
          { key: 'ArrowLeft', description: '次の画像', preventDefault: true },
          {
            key: ' ',
            description: '次の画像（スペース）',
            preventDefault: true,
          },
          { key: 'j', description: '次の画像', preventDefault: true },
        ],
        previousImage: [
          { key: 'ArrowRight', description: '前の画像', preventDefault: true },
          { key: 'k', description: '前の画像', preventDefault: true },
        ],
        zoomIn: [
          { key: '+', description: 'ズームイン', preventDefault: true },
          { key: '=', description: 'ズームイン', preventDefault: true },
        ],
        zoomOut: [
          { key: '-', description: 'ズームアウト', preventDefault: true },
        ],
        resetZoom: [
          { key: '0', description: 'ズームリセット', preventDefault: true },
        ],
      },
      handleAction,
      base,
    );
  }, [handleAction]);

  const keyboardMapping = keyboardMappingProp ?? builtInMapping;

  useKeyboardHandler(keyboardMapping, containerRef);

  const handleStageClick = (event: MouseEvent<HTMLDivElement>) => {
    if (images.length === 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    if (x < rect.width / 2) {
      turnPage('nextImage');
    } else {
      turnPage('previousImage');
    }
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      if (event.deltaY > 0) {
        turnPage('nextImage');
      } else if (event.deltaY < 0) {
        turnPage('previousImage');
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
    };
  }, [turnPage]);

  useEffect(() => {
    containerRef.current?.focus();
  }, []);

  useEffect(() => {
    setLoading(isLoading);
  }, [isLoading]);

  let stageBody: ReactNode;
  if (loading) {
    stageBody = <div className={stageLabelClass}>読み込み中...</div>;
  } else if (error) {
    stageBody = <div className="text-destructive text-lg">{String(error)}</div>;
  } else if (images.length === 0 || !currentImage) {
    stageBody = <div className={stageLabelClass}>画像が選択されていません</div>;
  } else {
    stageBody = (
      <>
        <ImageDisplay
          image={currentImage}
          settings={settings}
          onLoad={() => callbacks?.onImageLoad?.(currentImage)}
          onError={(err) => callbacks?.onImageError?.(err, currentImage)}
          className="h-full w-full"
          transitionType="fade"
        />
        <ViewerControls
          currentIndex={currentIndex}
          totalImages={images.length}
          isVisible={hudVisible}
        />
      </>
    );
  }

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: useKeyboardHandler supplies equivalent page navigation on this element.
    <div
      ref={containerRef}
      role="application"
      className={`relative flex h-full w-full items-center justify-center ${className}`}
      style={{ backgroundColor: settings.backgroundColor }}
      onMouseMove={handleMouseMove}
      onClick={handleStageClick}
      onPointerDown={() => {
        containerRef.current?.focus();
      }}
      tabIndex={-1}
    >
      {stageBody}
    </div>
  );
}
