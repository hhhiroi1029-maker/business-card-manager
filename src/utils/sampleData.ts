import type { BusinessCard, AiResearch } from '../types';
import { generateGoogleMapsUrl } from './formatters';

// 初期投入用のサンプル名刺データ（仕様書のサンプル準拠 + FAX番号）
export const INITIAL_SAMPLE_CARDS: BusinessCard[] = [
  {
    card_id: 'BC-20260821-0001',
    company_name: '株式会社ネクストイノベーション',
    company_kana: 'カブシキガイシャネクストイノベーション',
    department: 'DXソリューション事業部',
    position: '部長',
    full_name: '佐藤 健一',
    full_name_kana: 'サトウ ケンイチ',
    postal_code: '101-0021',
    address: '東京都千代田区外神田1-2-3 秋葉原テックビル 8F',
    map_url: generateGoogleMapsUrl('東京都千代田区外神田1-2-3 秋葉原テックビル 8F'),
    tel_company: '03-5555-0123',
    tel_direct: '090-1111-2222',
    fax: '03-5555-0124',
    email: 'k-sato@next-innovation.example.jp',
    website_url: 'https://next-innovation.example.jp',
    image_url: null,
    input_source: 'MOBILE_CAMERA',
    ocr_status: 'COMPLETED',
    memo: '2026年秋のDX展示会ブースにて名刺交換。基幹システム刷新案件について関心あり。',
    created_at: '2026-08-21 10:15:00',
    updated_at: '2026-08-21 10:15:00',
    box_2d: [120, 50, 480, 460]
  },
  {
    card_id: 'BC-20260821-0002',
    company_name: 'グローバルロジスティクス合同会社',
    company_kana: 'グローバルロジスティクスゴウドウガイシャ',
    department: '海外統括本部',
    position: 'シニアディレクター',
    full_name: '鈴木 エリカ',
    full_name_kana: 'スズキ エリカ',
    postal_code: '231-0005',
    address: '神奈川県横浜市中区本町4-5-6 横浜ポートタワー 12F',
    map_url: generateGoogleMapsUrl('神奈川県横浜市中区本町4-5-6 横浜ポートタワー 12F'),
    tel_company: '045-666-7890',
    tel_direct: null,
    fax: '045-666-7899',
    email: 'erika.suzuki@globallogistics.example.com',
    website_url: 'https://globallogistics.example.com',
    image_url: null,
    input_source: 'PC_JPEG',
    ocr_status: 'NEEDS_REVIEW',
    memo: 'サプライチェーン効率化の共同実証実験について次回Webミーティング調整予定。',
    created_at: '2026-08-21 11:00:00',
    updated_at: '2026-08-21 11:00:00',
    box_2d: [520, 510, 890, 930]
  },
  {
    card_id: 'BC-20260821-0003',
    company_name: '株式会社フューチャー・フィナンシャル',
    company_kana: 'カブシキガイシャフューチャーフィナンシャル',
    department: '情報システム統括部 セキュリティ課',
    position: '課長代理',
    full_name: '高橋 涼介',
    full_name_kana: 'タカハシ リョウスケ',
    postal_code: '100-0005',
    address: '東京都千代田区丸の内2-4-1 丸の内ビジネスセンター 15F',
    map_url: generateGoogleMapsUrl('東京都千代田区丸の内2-4-1 丸の内ビジネスセンター 15F'),
    tel_company: '03-3333-8888',
    tel_direct: '080-9999-7777',
    fax: '03-3333-8889',
    email: 'r.takahashi@future-fin.example.com',
    website_url: 'https://future-fin.example.com',
    image_url: null,
    input_source: 'PC_PDF',
    ocr_status: 'COMPLETED',
    memo: 'クラウド移行に伴うID統合管理（SSO）ツールを検討中。',
    created_at: '2026-08-21 11:20:00',
    updated_at: '2026-08-21 11:20:00',
    box_2d: [50, 50, 450, 450]
  }
];

export const INITIAL_SAMPLE_RESEARCHES: AiResearch[] = [
  {
    research_id: 'RES-20260821-0001',
    card_id: 'BC-20260821-0001',
    prompt_type: 'COMPANY_OVERVIEW',
    generated_prompt: '株式会社ネクストイノベーションの直近の主要事業、ニュース、IR情報、注力分野を箇条書きで要約してください。',
    ai_response: `【株式会社ネクストイノベーション 企業概要要約】
・主要事業: 製造業・物流業向けクラウド型DXソリューションの開発および導入コンサルティング。
・直近のニュース: 2026年Q2にAI搭載の自動在庫最適化エンジンを発表し、大手流通企業3社に先行導入。
・注力分野: 生成AIを活用した業務自動化・レガシーマイグレーション事業の拡大。`,
    created_at: '2026-08-21 10:20:00'
  },
  {
    research_id: 'RES-20260821-0002',
    card_id: 'BC-20260821-0001',
    prompt_type: 'INDUSTRY_PAIN_POINTS',
    generated_prompt: '株式会社ネクストイノベーションが属する業界の最新動向と、DXソリューション事業部 部長が直面しやすいビジネス課題・ニーズを3点挙げてください。',
    ai_response: `【DX業界動向と課題分析】
1. クラウド移行と既存レガシーシステムの連携複雑化に伴う工期長期化。
2. 顧客社内でのAI活用人材不足と、導入後の定着支援（チェンジマネジメント）の要求増大。
3. セキュリティ基準（SOC2/ISO27001）厳格化に伴う開発・運用コストの増大。`,
    created_at: '2026-08-21 10:25:00'
  }
];