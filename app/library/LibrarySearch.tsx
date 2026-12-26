/**
 * 古籍库搜索框 — 普通 GET 表单，提交到 /library/search?q=xxx
 *
 * 无客户端状态，Enter 直接提交，走标准导航。
 */

export default function LibrarySearch({ defaultValue = '' }: { defaultValue?: string }) {
  return (
    <form action="/library/search" method="GET" role="search" className="pwa-card" style={{ display: 'flex', gap: '8px', padding: '6px' }}>
      <input
        type="search"
        name="q"
        required
        defaultValue={defaultValue}
        placeholder="搜索古籍原文，如：七杀朝斗 / 双禄朝垣 / 化忌"
        aria-label="搜索古籍原文"
        className="pwa-input"
        style={{ flex: 1, minWidth: 0, border: 'none', background: 'transparent', minHeight: '40px' }}
      />
      <button type="submit" className="pwa-btn pwa-btn-gold pwa-btn-sm">搜索</button>
    </form>
  );
}
