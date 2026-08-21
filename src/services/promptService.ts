// 営業支援AIプロンプト生成サービス（仕様書準拠）
import type { BusinessCard } from '../types';

export interface PromptTemplate {
  type: 'COMPANY_OVERVIEW' | 'INDUSTRY_PAIN_POINTS' | 'APPROACH_MAIL';
  title: string;
  description: string;
  iconName: string;
  generate: (card: BusinessCard) => string;
}

export const SALES_PROMPT_TEMPLATES: PromptTemplate[] = [
  {
    type: 'COMPANY_OVERVIEW',
    title: '1. 企業分析・最新動向',
    description: '主要事業、最新ニュース、IR情報、注力分野の要約',
    iconName: 'Building2',
    generate: (card: BusinessCard) => {
      const company = card.company_name || '対象企業';
      return `${company}の直近の主要事業、ニュース、IR情報、注力分野を箇条書きで要約してください。`;
    }
  },
  {
    type: 'INDUSTRY_PAIN_POINTS',
    title: '2. 業界課題・仮説出し',
    description: '業界動向と担当者の想定課題・ビジネスニーズの抽出',
    iconName: 'TrendingUp',
    generate: (card: BusinessCard) => {
      const company = card.company_name || '貴社';
      const role = [card.department, card.position].filter(Boolean).join(' ') || 'ご担当者様';
      return `${company}が属する業界の最新動向と、${role}が直面しやすいビジネス課題・ニーズを3点挙げてください。`;
    }
  },
  {
    type: 'APPROACH_MAIL',
    title: '3. アプローチメール案',
    description: '役職・氏名に合わせた丁寧な初回商談打診メール作成',
    iconName: 'Mail',
    generate: (card: BusinessCard) => {
      const company = card.company_name || '株式会社〇〇';
      const position = card.position ? `${card.position} ` : '';
      const name = card.full_name || 'ご担当者';
      return `${company}の${position}${name}様宛ての初回アプローチメールの文面を作成してください。`;
    }
  }
];

export function generatePromptForCard(
  card: BusinessCard,
  type: 'COMPANY_OVERVIEW' | 'INDUSTRY_PAIN_POINTS' | 'APPROACH_MAIL'
): string {
  const template = SALES_PROMPT_TEMPLATES.find(t => t.type === type);
  if (!template) return '';
  return template.generate(card);
}