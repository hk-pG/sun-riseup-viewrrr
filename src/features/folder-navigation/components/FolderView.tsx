import { LucideFolder } from 'lucide-react';
import { useState } from 'react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { useThumbnail } from '../hooks/useThumbnail';
import type { FolderViewProps } from '../types/folderTypes';

export function FolderView({
  folder,
  isSelected = false,
  onClick,
  onDoubleClick,
  showImageCount = true,
  className = '',
}: FolderViewProps) {
  const { thumbnail, isLoading } = useThumbnail(folder.path);
  const [imgError, setImgError] = useState(false);

  const handleClick = () => {
    onClick(folder);
  };

  const handleDoubleClick = () => {
    if (onDoubleClick) {
      onDoubleClick(folder);
    }
  };

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      className={cn(
        'hover:bg-sidebar-accent flex w-full cursor-pointer flex-col gap-1.5 p-1.5 text-left transition-colors',
        isSelected && 'bg-sidebar-accent ring-sidebar-ring ring-1 ring-inset',
        className,
      )}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
    >
      <div className="bg-muted aspect-[2/3] w-full overflow-hidden">
        {(() => {
          if (isLoading) {
            return (
              <div
                data-testid="thumbnail-loading"
                className="bg-muted-foreground/20 h-full w-full animate-pulse"
              />
            );
          }

          if (thumbnail && !imgError) {
            return (
              <img
                src={thumbnail.assetUrl}
                alt={`${folder.name}のサムネイル`}
                className="h-full w-full object-cover object-top"
                onError={() => setImgError(true)}
              />
            );
          }

          return (
            <div className="text-muted-foreground flex h-full w-full items-center justify-center">
              <LucideFolder className="size-8" />
            </div>
          );
        })()}
      </div>

      <div className="w-full min-w-0 px-1">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <p className="text-sidebar-foreground cursor-help truncate text-sm leading-tight">
                {folder.name}
              </p>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-xs break-words">
              {folder.name}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        {showImageCount && folder.imageCount !== undefined && (
          <p className="text-muted-foreground text-xs">{folder.imageCount}枚</p>
        )}
      </div>
    </button>
  );
}
