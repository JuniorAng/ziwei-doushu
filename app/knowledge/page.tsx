/**
 * /knowledge — 知识库主页
 * 列出 14 主星，每星可看其在 13 宫位的解读
 */

import { ALL_STARS, ALL_TOPICS, getKnowledge, STAR_BRIEF_SEO, STAR_TO_SLUG } from '@/lib/seo/knowledge';
import { TOPIC_LABEL } from '@/lib/ziwei/db-analysis';
import KnowledgeFilter, { type KnowledgeStar } from './KnowledgeFilter';

export const metadata = {
  title: '紫微斗数知识库 · 14 主星 × 13 宫位 · 倪海厦正宗体系',
  description: '基于倪海厦《天纪》体系与古籍《紫微斗数全集》《骨髓赋》编纂的紫微斗数知识库。覆盖 14 主星在 13 个宫位的完整论断，含一句话定调、核心论断、命盘依据、经典出处。',
  keywords: ['紫微斗数', '倪海厦', '倪海厦紫微斗数', '紫微斗数全集', '紫微斗数全书', '14 主星', '12 宫位'],
};

export default function KnowledgeHomePage() {
  const stars: KnowledgeStar[] = ALL_STARS.map(star => ({
    name: star,
    href: `/knowledge/${STAR_TO_SLUG[star]}/overview`,
    brief: STAR_BRIEF_SEO[star] || '',
    topics: ALL_TOPICS.flatMap(t => {
      const k = getKnowledge(star, t);
      if (!k.exists) return [];
      return [{
        slug: t,
        label: TOPIC_LABEL[t],
        palace: k.palaceName,
        href: `/knowledge/${STAR_TO_SLUG[star]}/${t}`,
      }];
    }),
  }));

  return (
    <div className="pwa-page">
      <header className="pwa-page-head">
        <div>
          <p className="pwa-kicker">KNOWLEDGE BASE · 倪师方法论</p>
          <h1 className="pwa-title">紫微斗数知识库</h1>
          <p className="pwa-sub">
            14 主星速览与古籍原文检索。开源版不内置逐宫论断语料；可在古籍库中检索主星原文与引证。
          </p>
        </div>
      </header>

      <KnowledgeFilter stars={stars} />
    </div>
  );
}
