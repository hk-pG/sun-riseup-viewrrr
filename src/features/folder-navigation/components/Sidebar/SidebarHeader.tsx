interface SidebarHeaderProps {
  /** タイトルテキスト */
  title?: string;
  /** 追加のクラス名 */
  className?: string;
}

/**
 * サイドバーのヘッダー部分
 * 将来的に検索機能やフィルタ機能を追加する際の拡張ポイント
 */
export function SidebarHeader({
  title = 'フォルダ一覧',
  className = '',
}: SidebarHeaderProps) {
  return (
    <h2
      className={`border-sidebar-border text-sidebar-foreground border-b px-2 py-1 text-xs font-medium ${className}`}
    >
      {title}
    </h2>
  );
}
