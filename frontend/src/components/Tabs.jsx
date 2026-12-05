/* Нижняя панель вкладок клиентского приложения.
   Закреплена внизу окна; отступ под системную полосу iPhone задаёт safe-area. */
export default function Tabs({ items, tab, onTab }) {
  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-20 border-t border-gray-200 bg-white"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      data-testid="tabs"
    >
      <div className="max-w-md mx-auto flex">
        {items.map((it) => {
          const on = it.key === tab;
          return (
            <button
              key={it.key}
              onClick={() => onTab(it.key)}
              aria-current={on ? 'page' : undefined}
              data-testid={'tab-' + it.key}
              className={
                'flex-1 min-w-0 flex flex-col items-center gap-0.5 py-2 text-[11px] ' +
                (on ? 'text-blue-600 font-semibold' : 'text-gray-500')
              }
            >
              <span className="text-xl leading-none">{it.icon}</span>
              <span className="truncate max-w-full px-1">{it.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
// конец файла Tabs.jsx
