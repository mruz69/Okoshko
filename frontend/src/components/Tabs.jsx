import Icon from './Icon.jsx';

/* Нижняя панель вкладок клиента: единый набор контурных иконок вместо эмодзи. */
export default function Tabs({ items, tab, onTab }) {
  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-20 flex border-t border-gray-200 bg-white/95 backdrop-blur-md"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {(items || []).map((it) => (
        <button
          key={it.key}
          type="button"
          onClick={() => onTab(it.key)}
          aria-current={it.key === tab ? 'page' : undefined}
          className={
            'flex-1 min-w-0 flex flex-col items-center justify-center gap-1 py-2 text-[11px] transition-colors ' +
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
