import { NavItem } from 'epubjs'

interface TableOfContentsProps {
  items: NavItem[]
  onNavigate: (href: string) => void
  level?: number
}

export function TableOfContents({ items, onNavigate, level = 0 }: TableOfContentsProps) {
  if (!items || items.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center">
        <svg
          className="w-12 h-12 text-muted-foreground/30 mb-3"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
        <p className="text-sm text-muted-foreground">
          İçindekiler bulunamadı
        </p>
      </div>
    )
  }

  return (
    <nav className="p-4 animate-fade-in">
      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4 px-3">
        İçindekiler
      </h3>
      <ul className="space-y-0.5">
        {items.map((item, index) => (
          <TocItem
            key={`${item.id}-${index}`}
            item={item}
            onNavigate={onNavigate}
            level={level}
          />
        ))}
      </ul>
    </nav>
  )
}

interface TocItemProps {
  item: NavItem
  onNavigate: (href: string) => void
  level: number
}

function TocItem({ item, onNavigate, level }: TocItemProps) {
  return (
    <li>
      <button
        onClick={() => onNavigate(item.href)}
        className="w-full text-left px-3 py-2.5 text-sm rounded-xl
                   text-foreground/70 hover:text-foreground hover:bg-muted/50
                   transition-all duration-200 group"
        style={{ paddingLeft: `${12 + level * 16}px` }}
      >
        <span className="flex items-center gap-2">
          {level > 0 && (
            <span className="w-1 h-1 rounded-full bg-muted-foreground/30
                           group-hover:bg-primary transition-colors" />
          )}
          <span className="line-clamp-1">{item.label}</span>
        </span>
      </button>
      {item.subitems && item.subitems.length > 0 && (
        <ul className="space-y-0.5">
          {item.subitems.map((subitem, index) => (
            <TocItem
              key={`${subitem.id}-${index}`}
              item={subitem}
              onNavigate={onNavigate}
              level={level + 1}
            />
          ))}
        </ul>
      )}
    </li>
  )
}
