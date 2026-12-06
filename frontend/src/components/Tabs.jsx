/* Нижняя панель вкладок клиента.
   items: [{key, icon, label}], tab: активный key, onTab(key). */
export default function Tabs({ items, tab, onTab }) {
  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-20 flex border-t border-gray-200 bg-white"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {(items || []).map((it) => (
        <button
          key={it.key}
          type="button"
          onClick={() => onTab(it.key)}
          className={
            'flex-1 flex flex-col items-center gap-0.5 py-2 text-xs ' +
            (it.key === tab ? 'text-blue-600 font-medium' : 'text-gray-500')
          }
        >
          <span className="text-xl leading-none">{it.icon}</span>
          <span>{it.label}</span>
        </button>
      ))}
    </nav>
  );
}
// конец файла Tabs.jsx
