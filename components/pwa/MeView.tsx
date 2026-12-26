'use client';
import { useEffect, useState, type FormEvent } from 'react';
import Icon from './Icon';
import styles from './HomeMe.module.css';
import { usePwa } from './PwaProvider';
import { useTheme, type ThemeSetting } from '@/components/ThemeProvider';
import { useAuth } from '@/components/AuthProvider';
import { clearLocalHistory, useHistory } from '@/lib/ziwei/history';

const RUNTIME_CACHE_PREFIX = 'ziwei-runtime-';
const PENDING_FORM_KEY = 'ziwei-pending-form';
const MIN_PASSWORD_LENGTH = 8;

const THEME_OPTIONS: { value: ThemeSetting; label: string }[] = [
  { value: 'dark', label: '暗色' },
  { value: 'light', label: '亮色' },
  { value: 'system', label: '系统' },
];

const INSTALL_RESULT: Record<'accepted' | 'dismissed' | 'unavailable', string> = {
  accepted: '已开始安装，可在主屏幕找到紫微命盘。',
  dismissed: '已取消安装。',
  unavailable: '当前浏览器没有可用的安装提示，请使用下方说明手动添加。',
};

function formatMb(bytes: number): string {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function MeView() {
  const { online, installed, canInstall, promptInstall } = usePwa();
  const { setting, setThemeSetting } = useTheme();
  const { user, loading: authLoading, storageConfigured, register, login, logout } = useAuth();
  const { history, loading: historyLoading, refresh: refreshHistory } = useHistory();

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Storage-backed values are read after mount so server and client render the same markup.
  const [usage, setUsage] = useState<number | null>(null);
  const [runtimeCached, setRuntimeCached] = useState<boolean | null>(null);
  const [cachesSupported, setCachesSupported] = useState(true);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [installMessage, setInstallMessage] = useState<string | null>(null);
  const [cacheMessage, setCacheMessage] = useState<string | null>(null);
  const [dataMessage, setDataMessage] = useState<string | null>(null);

  const refreshStorage = async () => {
    if (navigator.storage?.estimate) {
      const estimate = await navigator.storage.estimate();
      setUsage(estimate.usage ?? null);
    }
    if ('caches' in window) {
      const keys = await caches.keys();
      setRuntimeCached(keys.some((key) => key.startsWith(RUNTIME_CACHE_PREFIX)));
      setCachesSupported(true);
    } else {
      setCachesSupported(false);
      setRuntimeCached(false);
    }
  };

  useEffect(() => {
    refreshStorage();
  }, []);

  const handleAuthSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (authBusy) return;
    if (password.length < MIN_PASSWORD_LENGTH) {
      setAuthError(`密码至少 ${MIN_PASSWORD_LENGTH} 位。`);
      return;
    }
    setAuthBusy(true);
    setAuthError(null);
    const result = authMode === 'login'
      ? await login(email.trim(), password)
      : await register(email.trim(), password);
    setAuthBusy(false);
    if (result.ok) {
      setPassword('');
      setDataMessage(null);
    } else {
      setAuthError(result.error);
    }
  };

  const handleLogout = async () => {
    setAuthBusy(true);
    await logout();
    setAuthBusy(false);
  };

  const handleInstall = async () => {
    const outcome = await promptInstall();
    setInstallMessage(INSTALL_RESULT[outcome]);
  };

  const handleClearCache = async () => {
    if (!('caches' in window)) {
      setCacheMessage('当前浏览器不支持离线缓存管理。');
      return;
    }
    const keys = await caches.keys();
    const runtime = keys.filter((key) => key.startsWith(RUNTIME_CACHE_PREFIX));
    await Promise.all(runtime.map((key) => caches.delete(key)));
    await refreshStorage();
    setCacheMessage(runtime.length > 0 ? '已清理典籍等运行时缓存，应用外壳保留。' : '没有可清理的运行时缓存。');
  };

  const handleClearData = async () => {
    clearLocalHistory();
    try {
      localStorage.removeItem(PENDING_FORM_KEY);
    } catch {
      /* storage unavailable: nothing to remove */
    }
    setConfirmingClear(false);
    await refreshHistory();
    setDataMessage(user
      ? '已清空本机未同步的命盘，账号中的命盘不受影响。'
      : '已清空本机保存的命盘。');
  };

  const storageNote = !authLoading && !storageConfigured && !user
    ? '账号服务未启用或暂时不可用，本机模式仍可正常排盘。'
    : null;

  return (
    <div className="pwa-page pwa-narrow-page">
      <header className="pwa-page-head">
        <div>
          <p className="pwa-kicker">{user ? 'ACCOUNT · 账号' : 'LOCAL MODE · 本机模式'}</p>
          <h1 className="pwa-title">我的</h1>
          <p className="pwa-sub">{user ? '命盘保存在账号中，可跨设备使用' : '无账号 · 数据留在此设备'}</p>
        </div>
        <span className={`pwa-pill ${online ? 'pwa-pill-gold' : 'pwa-pill-lock'}`}>
          {online ? '在线' : '离线可用'}
        </span>
      </header>

      <section className={`pwa-card ${styles.authCard}`} aria-label="账号">
        {authLoading ? (
          <p className={styles.authText} role="status">正在检查登录状态…</p>
        ) : user ? (
          <div className={styles.authRow}>
            <span className={styles.rowIcon}><Icon name="user" size={16} /></span>
            <div className={styles.authBody}>
              <strong>{user.email}</strong>
              <p>已登录 · 命盘已同步到账号</p>
            </div>
            <button
              type="button"
              className="pwa-btn pwa-btn-soft pwa-btn-sm"
              onClick={handleLogout}
              disabled={authBusy}
            >
              退出登录
            </button>
          </div>
        ) : (
          <form className={styles.authForm} onSubmit={handleAuthSubmit}>
            <div className={styles.authHead}>
              <strong>登录账号</strong>
              <div className={`pwa-seg ${styles.authSeg}`} role="group" aria-label="登录或注册">
                <button
                  type="button"
                  aria-pressed={authMode === 'login'}
                  className={authMode === 'login' ? 'is-active' : undefined}
                  onClick={() => { setAuthMode('login'); setAuthError(null); }}
                  disabled={!storageConfigured}
                >
                  登录
                </button>
                <button
                  type="button"
                  aria-pressed={authMode === 'register'}
                  className={authMode === 'register' ? 'is-active' : undefined}
                  onClick={() => { setAuthMode('register'); setAuthError(null); }}
                  disabled={!storageConfigured}
                >
                  注册
                </button>
              </div>
            </div>
            <label className={styles.field}>
              <span>邮箱</span>
              <input
                className="pwa-input"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={!storageConfigured || authBusy}
                required
              />
            </label>
            <label className={styles.field}>
              <span>密码</span>
              <input
                className="pwa-input"
                type="password"
                autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                minLength={MIN_PASSWORD_LENGTH}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={!storageConfigured || authBusy}
                required
              />
            </label>
            <p className={styles.authHint}>
              密码至少 {MIN_PASSWORD_LENGTH} 位。邮箱仅作为账号标识，目前不发送验证邮件。
            </p>
            {authError && <p className={styles.feedback} role="alert">{authError}</p>}
            <button
              type="submit"
              className="pwa-btn pwa-btn-gold pwa-btn-block"
              disabled={!storageConfigured || authBusy}
            >
              {authBusy ? '请稍候…' : authMode === 'login' ? '登录' : '注册并登录'}
            </button>
          </form>
        )}
        {storageNote && <p className={styles.authHint}>{storageNote}</p>}
      </section>

      <section className={`pwa-card ${styles.meCard}`}>
        <span className={styles.meEmblem}>紫</span>
        <div>
          <strong>{user ? '账号模式' : '本机模式'}</strong>
          <p>
            {user
              ? '命盘保存在账号中；本机仅暂存尚未同步的命盘与离线缓存。'
              : '命盘、偏好与缓存只保存在当前浏览器与设备中。'}
          </p>
        </div>
      </section>

      <div className={styles.stats}>
        <div className={`pwa-card ${styles.stat}`}>
          <strong>{historyLoading ? '…' : history.length}</strong>
          <span>{user ? '账号命盘' : '已保存命盘'}</span>
        </div>
        <div className={`pwa-card ${styles.stat}`}>
          <strong>{usage === null ? '…' : formatMb(usage)}</strong>
          <span>站点占用 · 估算</span>
        </div>
      </div>

      <section className={`pwa-card ${styles.installCard} ${styles.installSection}`} aria-label="安装应用">
        <span className={styles.rowIcon}><Icon name="install" size={16} /></span>
        <div>
          <strong>安装到主屏幕</strong>
          <p>
            {installed
              ? '已安装，像应用一样打开，离线也能排盘、读典籍。'
              : canInstall
                ? '像应用一样打开，离线也能排盘、读典籍。'
                : '浏览器未提供安装按钮，可按下方说明手动添加。'}
          </p>
        </div>
        {installed ? (
          <span className="pwa-pill pwa-pill-gold">已安装</span>
        ) : canInstall ? (
          <button type="button" className={`pwa-btn pwa-btn-soft pwa-btn-sm ${styles.touchBtn}`} onClick={handleInstall}>
            安装
          </button>
        ) : null}
      </section>
      {installMessage && <p className={styles.feedback} role="status">{installMessage}</p>}
      {!installed && (
        <p className={styles.installHint}>
          iOS：Safari 底部「分享」→「添加到主屏幕」。Android / 桌面端：浏览器菜单中的「安装应用」或「添加到主屏幕」。
        </p>
      )}

      <section className={styles.group} aria-label="外观">
        <div className={styles.appearance}>
          <span className={styles.rowIcon}><Icon name="theme" size={16} /></span>
          <span>外观</span>
          <div className={`pwa-seg ${styles.seg}`} role="group" aria-label="外观模式">
            {THEME_OPTIONS.map((option) => {
              const active = setting === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  className={active ? 'is-active' : undefined}
                  onClick={() => setThemeSetting(option.value)}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className={styles.group} aria-label="离线内容">
        <div className={styles.row} role="group" aria-label="离线内容与缓存状态">
          <span className={styles.rowIcon}><Icon name="db" size={16} /></span>
          <span className={styles.rowLabel}>离线内容与缓存</span>
          <span className={styles.rowValue}>
            {!cachesSupported ? '浏览器不支持' : runtimeCached === null ? '…' : runtimeCached ? '离线可用' : '缓存已清理'}
          </span>
        </div>
        <button
          type="button"
          className={styles.row}
          onClick={handleClearCache}
          disabled={!cachesSupported}
        >
          <span className={styles.rowIcon}><Icon name="trash" size={16} /></span>
          <span className={styles.rowLabel}>清理离线缓存</span>
          <Icon name="chev" size={16} className={styles.rowChev} />
        </button>
      </section>
      {cacheMessage && <p className={styles.feedback} role="status">{cacheMessage}</p>}

      <section className={styles.group} aria-label="数据">
        <a href="/home" className={styles.row}>
          <span className={styles.rowIcon}><Icon name="lock" size={16} /></span>
          <span className={styles.rowLabel}>{user ? '账号命盘' : '本地命盘'}</span>
          <span className={styles.rowValue}>{historyLoading ? '…' : history.length} 张</span>
          <Icon name="chev" size={16} className={styles.rowChev} />
        </a>
        {confirmingClear ? (
          <div className={styles.confirmRow}>
            <button type="button" className={`pwa-btn pwa-btn-sm ${styles.touchBtn}`} onClick={() => setConfirmingClear(false)}>
              取消
            </button>
            <button
              type="button"
              className={`pwa-btn pwa-btn-sm ${styles.touchBtn} ${styles.dangerBtn}`}
              onClick={handleClearData}
            >
              确认清空
            </button>
          </div>
        ) : (
          <button type="button" className={styles.row} onClick={() => setConfirmingClear(true)}>
            <span className={styles.rowIcon}><Icon name="shield" size={16} /></span>
            <span className={styles.rowLabel}>
              <span className={styles.danger}>清空本机数据</span>
              <small className={styles.rowHint}>
                {user ? '仅清除本机未同步的命盘，不影响账号' : '清除本机保存的命盘'}
              </small>
            </span>
            <Icon name="chev" size={16} className={styles.rowChev} />
          </button>
        )}
      </section>
      {dataMessage && <p className={styles.feedback} role="status">{dataMessage}</p>}

      <section className={styles.group} aria-label="条款">
        <a href="/privacy" className={styles.row}>
          <span className={styles.rowIcon}><Icon name="doc" size={16} /></span>
          <span className={styles.rowLabel}>隐私政策</span>
          <Icon name="chev" size={16} className={styles.rowChev} />
        </a>
        <a href="/terms" className={styles.row}>
          <span className={styles.rowIcon}><Icon name="doc" size={16} /></span>
          <span className={styles.rowLabel}>服务条款</span>
          <Icon name="chev" size={16} className={styles.rowChev} />
        </a>
      </section>

      <p className={styles.versionFoot}>
        紫微命盘 · PWA v1
        <br />
        排盘引擎在本机运行
      </p>
    </div>
  );
}
