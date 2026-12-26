export const metadata = { title: '隐私政策 · 紫微命盘', description: '紫微命盘隐私政策' };

export default function PrivacyPage() {
  return (
    <>
      <header style={{ position: 'sticky', top: 0, zIndex: 50, background: 'var(--bg-0)', borderBottom: '1px solid var(--bdr)', padding: '14px 24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
        <a href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--tx-3)', textDecoration: 'none' }}>
          <span style={{ fontSize: '16px' }}>‹</span>
          <span>返回首页</span>
        </a>
        <div style={{ width: '1px', height: '20px', background: 'var(--bdr-med)' }} />
        <span style={{ fontSize: '12px', color: 'var(--ac)', letterSpacing: '0.2em' }}>紫微命盘</span>
      </header>
      <main style={{ maxWidth: 800, margin: '0 auto', padding: '60px 24px 80px', color: 'var(--tx-1)', lineHeight: 1.8 }}>
        <h1 style={{ fontSize: 28, fontWeight: 600, marginBottom: 8 }}>隐私政策</h1>
        <p style={{ fontSize: 12, color: 'var(--tx-3)', marginBottom: 32 }}>最后更新：2026年12月</p>

      <h2 style={{ fontSize: 18, marginTop: 32, marginBottom: 12 }}>1. 我们收集的信息</h2>
      <p>为提供紫微命盘排盘、解读与账号同步服务，我们可能收集以下信息：</p>
      <ul style={{ paddingLeft: 24 }}>
        <li><strong>命盘必要信息</strong>：姓名（选填）、出生公历年月日、出生时间、性别、出生地与经度</li>
        <li><strong>账号信息（注册后）</strong>：邮箱地址，以及不可逆的密码哈希（使用 scrypt 加盐，不保存明文密码）</li>
        <li><strong>本地信息（未登录也可用）</strong>：主题偏好、当前浏览器保存的命盘缓存、离线待同步记录</li>
      </ul>

      <h2 style={{ fontSize: 18, marginTop: 32, marginBottom: 12 }}>2. 我们如何使用信息</h2>
      <ul style={{ paddingLeft: 24 }}>
        <li>命盘信息用于排盘展示、你账号下的历史命盘保存与跨设备同步</li>
        <li>邮箱用于注册与登录，不会用于营销，也不用于发送验证邮件</li>
        <li>你主动请求 AI 解读时，命盘事实与当前问题会发送给你配置的 AI 服务提供方</li>
      </ul>

      <h2 style={{ fontSize: 18, marginTop: 32, marginBottom: 12 }}>3. 信息共享与第三方</h2>
      <p>除以下情形外，我们不会向第三方共享你的个人信息：</p>
      <ul style={{ paddingLeft: 24 }}>
        <li>服务器与数据库托管服务：保存账号与已登录用户的命盘</li>
        <li>AI 解读服务：处理你主动发起的命盘解读与合盘请求</li>
        <li>司法机关或政府部门基于法律法规的合法要求</li>
      </ul>

      <h2 style={{ fontSize: 18, marginTop: 32, marginBottom: 12 }}>4. 信息安全</h2>
      <p>密码使用 scrypt 加盐哈希保存；登录会话使用 HttpOnly cookie，数据库中只保存会话令牌哈希。我们采取访问权限控制等措施，但互联网传输无法保证 100% 安全。</p>

      <h2 style={{ fontSize: 18, marginTop: 32, marginBottom: 12 }}>5. 你的权利</h2>
      <ul style={{ paddingLeft: 24 }}>
        <li><strong>查询</strong>：登录后可在首页查看账号下的全部命盘</li>
        <li><strong>删除</strong>：登录后可在应用内删除单张命盘，或随时退出登录</li>
        <li><strong>账号数据</strong>：如需删除账号或导出数据，请联系站点维护者</li>
      </ul>

      <h2 style={{ fontSize: 18, marginTop: 32, marginBottom: 12 }}>6. Cookie 与本地存储</h2>
      <p>登录后使用 HttpOnly cookie（ziwei_session，最长 30 天）维持会话；localStorage 用于保存主题偏好、当前浏览器命盘缓存和离线待同步记录。清理浏览器会移除本地缓存与主题设置，但已登录账号的命盘保存在服务器数据库，重新登录即可恢复。</p>

      <h2 style={{ fontSize: 18, marginTop: 32, marginBottom: 12 }}>7. 未成年人</h2>
      <p>本平台命理内容面向 18 岁以上成年用户。未成年人请在监护人同意下使用，并不得将解读用于重大人生决策。</p>

      <h2 style={{ fontSize: 18, marginTop: 32, marginBottom: 12 }}>8. 政策变更</h2>
      <p>本政策可能不定期更新。重大变更将以显著方式通知。继续使用即表示同意更新后的版本。</p>

        <p style={{ marginTop: 48, fontSize: 12, color: 'var(--tx-3)' }}>
          <a href="/terms" style={{ color: 'var(--ac)' }}>服务条款</a> · <a href="/" style={{ color: 'var(--ac)' }}>返回首页</a>
        </p>
      </main>
    </>
  );
}
