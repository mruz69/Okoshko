import Icon from './Icon.jsx';

/* Нижняя панель вкладок клиента: единый набор контурных иконок вместо эмодзи. */
export default function Tabs({ items, tab, onTab }) {
  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-20 flex border-t border-gray-200 bg-white/95 backdrop-blur-md shadow-[0_-4px_18px_rgba(15,23,42,0.04)]"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {(items || []).map((it) => (
        <button
          key={it.key}
          type="button"
          onClick={() => onTab(it.key)}
          aria-current={it.key === tab ? 'page' : undefined}\n          aria-label={it.label}
          className={
            'flex-1 min-w-0 min-h-[56px] flex flex-col items-center justify-center gap-1 px-0.5 py-2 text-[11px] leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-inset ' +
            (it.key === tab ? 'text-blue-700 font-semibold' : 'text-gray-500')
          }
        >
          <Icon name={it.icon} size={21} strokeWidth={it.key === tab ? 2.1 : 1.7} />
          <span className="truncate max-w-full">{it.label}</span>
        </button>
      ))}
    </nav>
  );
}
