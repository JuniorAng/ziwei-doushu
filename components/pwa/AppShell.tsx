'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Icon from './Icon';
import { usePwa } from './PwaProvider';
import { useAuth } from '@/components/AuthProvider';

const RAIL_LINKS = [
  { href: '/home', label: '命盘', icon: 'chart', match: ['/home', '/chart'] },
  { href: '/heming', label: '合盘', icon: 'heming', match: ['/heming'] },
  { href: '/knowledge', label: '知识库', icon: 'book', match: ['/knowledge'] },
  { href: '/library', label: '古籍', icon: 'doc', match: ['/library'] },
  { href: '/me', label: '我的', icon: 'user', match: ['/me'] },
];

const TAB_LINKS = [
  { href: '/home', label: '命盘', icon: 'chart', match: ['/home', '/chart'] },
  { href: '/heming', label: '合盘', icon: 'heming', match: ['/heming'] },
  { href: '/knowledge', label: '典籍', icon: 'book', match: ['/knowledge', '/library'] },
  { href: '/me', label: '我的', icon: 'user', match: ['/me'] },
];

function isActive(pathname: string, matches: string[]): boolean {
  return matches.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '';
  const { online, updateAvailable, applyUpdate, dismissUpdate } = usePwa();
  const { user } = useAuth();
  const isStudy = pathname.startsWith('/knowledge') || pathname.startsWith('/library');
  const isLibrary = pathname.startsWith('/library');

  // Offline navigation uses full page loads so the service worker can serve cached HTML.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (navigator.onLine || event.defaultPrevented) return;
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target as Element | null;
      const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      event.preventDefault();
      event.stopPropagation();
      window.location.assign(url.pathname + url.search + url.hash);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  return (
    <div className="pwa-shell">
      <a className="pwa-skip" href="#pwa-main">跳到主要内容</a>

      <aside className="pwa-rail" aria-label="应用导航">
        <a href="/home" className="pwa-brand">
          <span className="pwa-brand-seal"><Icon name="compass" size={22} /></span>
          <span>
            <span className="pwa-brand-kicker">{user ? 'ZI WEI · ACCOUNT' : 'ZI WEI · LOCAL'}</span>
            <strong>紫微命盘</strong>
          </span>
        </a>

        <nav className="pwa-rail-nav">
          {RAIL_LINKS.map((link) => {
            const active = isActive(pathname, link.match);
            return (
              <a
                key={link.href}
                href={link.href}
                className={`pwa-rail-link${active ? ' is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon name={link.icon} size={18} />
                <span>{link.label}</span>
              </a>
            );
          })}
        </nav>

        <a href="/chart" className="pwa-btn pwa-btn-gold pwa-rail-new">
          <Icon name="plus" size={16} />
          新建命盘
        </a>

        <div className="pwa-rail-foot">
          <span className="pwa-rail-status"><i className={`pwa-dot${online ? '' : ' is-offline'}`} />{online ? (user ? '账号同步 · 在线' : '本地模式 · 离线可用') : '当前离线'}</span>
          <p>{user ? <>命盘保存在账号中<br />可跨设备同步</> : <>未登录：命盘只存此设备<br />登录后可永久保存</>}</p>
        </div>
      </aside>

      <div className="pwa-body">
        {!online && (
          <div className="pwa-offline-banner" role="status">
            <Icon name="offline" size={15} />
            <span>离线模式 · 排盘与已缓存典籍可用，AI 解读不可用</span>
          </div>
        )}

        {isStudy && (
          <nav className="pwa-study-tabs" aria-label="典籍切换">
            <a href="/knowledge" className={`pwa-study-tab${!isLibrary ? ' is-active' : ''}`} aria-current={!isLibrary ? 'page' : undefined}>
              <Icon name="book" size={15} />
              知识库
            </a>
            <a href="/library" className={`pwa-study-tab${isLibrary ? ' is-active' : ''}`} aria-current={isLibrary ? 'page' : undefined}>
              <Icon name="doc" size={15} />
              古籍
            </a>
          </nav>
        )}

        <main id="pwa-main" className="pwa-main">
          {children}
        </main>
      </div>

      <nav className="pwa-tabbar" aria-label="底部导航">
        {TAB_LINKS.map((link) => {
          const active = isActive(pathname, link.match);
          return (
            <a
              key={link.href}
              href={link.href}
              className={`pwa-tab${active ? ' is-active' : ''}`}
              aria-current={active ? 'page' : undefined}
            >
              <Icon name={link.icon} size={21} />
              <span>{link.label}</span>
            </a>
          );
        })}
      </nav>

      {updateAvailable && (
        <div className="pwa-update-toast" role="status">
          <span>新版本已就绪</span>
          <button type="button" className="pwa-btn pwa-btn-sm pwa-btn-gold" onClick={applyUpdate}>立即更新</button>
          <button type="button" className="pwa-update-close" aria-label="稍后更新" onClick={dismissUpdate}>×</button>
        </div>
      )}
    </div>
  );
}
