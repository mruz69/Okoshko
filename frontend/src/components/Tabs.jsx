import Icon from './Icon.jsx';

/* Нижняя панель клиента: спокойная навигация с контурными иконками. */
export default function Tabs({ items, tab, onTab }) {
  return (
    <nav
      className="slotly-tabs fixed bottom-0 inset-x-0 z-20 flex backdrop-blur-md"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      aria-label="Основная навигация"
    >
      {(items || []).map((it) => (
        <button
          key={it.key}
          type="button"
          onClick={() => onTab(it.key)}
          aria-current={it.key === tab ? 'page' : undefined}
          aria-label={it.label}
          className={'slotly-tab flex-1 min-w-0 min-h-[58px] flex flex-col items-center justify-center gap-1 px-0.5 py-2 text-[10px] leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset ' + (it.key === tab ? 'is-active' : '')}
        >
          <Icon name={it.icon} size={20} strokeWidth={it.key === tab ? 2.2 : 1.65} />
          <span className="truncate max-w-full">{it.label}</span>
        </button>
      ))}
    </nav>
  );
}
