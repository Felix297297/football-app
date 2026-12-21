import type { Lang } from '../types/football';

const COACH_DICTIONARY: Record<string, { hk: string; ja: string }> = {
  'mikel arteta': { hk: '阿迪達', ja: 'ミケル・アルテタ' },
  'pep guardiola': { hk: '哥迪奧拿', ja: 'ペップ・グアルディオラ' },
  'enzo maresca': { hk: '馬雷斯卡', ja: 'エンツォ・マレスカ' },
  'thomas tuchel': { hk: '杜曹', ja: 'トーマス・トゥヘル' },
  'hansi flick': { hk: '費歷克', ja: 'ハンジ・フリック' },
  'jose mourinho': { hk: '摩連奴', ja: 'ジョゼ・モウリーニョ' },
  'carlo ancelotti': { hk: '安察洛堤', ja: 'カルロ・アンチェロッティ' },
  'xabi alonso': { hk: '沙比阿朗素', ja: 'シャビ・アロンソ' },
  'vincent kompany': { hk: '甘賓尼', ja: 'ヴァンサン・コンパニ' },
  'luis enrique': { hk: '安歷基', ja: 'ルイス・エンリケ' },
  'ruben amorim': { hk: '艾摩廉', ja: 'ルベン・アモリム' },
  'andoni iraola': { hk: '伊拉奧拿', ja: 'アンドニ・イラオラ' },
  'arne slot': { hk: '史洛', ja: 'アルネ・スロット' },
  'unai emery': { hk: '艾馬利', ja: 'ウナイ・エメリ' },
  'diego simeone': { hk: '施蒙尼', ja: 'ディエゴ・シメオネ' },
  'simone inzaghi': { hk: '施蒙尼恩沙基', ja: 'シモーネ・インザーギ' },
  'antonio conte': { hk: '干地', ja: 'アントニオ・コンテ' },
  'didier deschamps': { hk: '迪甘斯', ja: 'ディディエ・デシャン' },
  'lionel scaloni': { hk: '史卡朗尼', ja: 'リオネル・スカローニ' },
  'julian nagelsmann': { hk: '拿格斯文', ja: 'ユリアン・ナーゲルスマン' },
  'hajime moriyasu': { hk: '森保一', ja: '森保一' },
  'luis de la fuente': { hk: '迪拉富安迪', ja: 'ルイス・デ・ラ・フエンテ' },
  'roberto martinez': { hk: '馬天尼斯', ja: 'ロベルト・マルティネス' },
  'ronald koeman': { hk: '朗奴高文', ja: 'ロナルド・クーマン' },
  'luciano spalletti': { hk: '史巴列堤', ja: 'ルチアーノ・スパレッティ' },
  'ange postecoglou': { hk: '普斯迪高古', ja: 'アンジェ・ポステコグルー' },
  'eddie howe': { hk: '艾迪賀維', ja: 'エディ・ハウ' },
  'thomas frank': { hk: '法蘭克', ja: 'トーマス・フランク' },
  'oliver glasner': { hk: '加斯拿', ja: 'オリヴァー・グラスナー' },
  'fabian hurzeler': { hk: '靴斯拿', ja: 'ファビアン・ヒュルツェラー' },
  'nuno espirito santo': { hk: '紐奴', ja: 'ヌーノ・エスピーリト・サント' },
  'marco silva': { hk: '馬高施華', ja: 'マルコ・シウバ' },
  'david moyes': { hk: '莫耶斯', ja: 'デイヴィッド・モイーズ' },
  'thiago motta': { hk: '莫達', ja: 'ティアゴ・モッタ' },
  'gian piero gasperini': { hk: '加斯柏連尼', ja: 'ジャン・ピエロ・ガスペリーニ' },
  'massimiliano allegri': { hk: '艾歷尼', ja: 'マッシミリアーノ・アッレグリ' },
  'stefano pioli': { hk: '皮奧利', ja: 'ステファノ・ピオリ' },
  'cesc fabregas': { hk: '法比加斯', ja: 'セスク・ファブレガス' },
  'niko kovac': { hk: '尼高高華', ja: 'ニコ・コヴァチ' },
  'roberto de zerbi': { hk: '迪沙比', ja: 'ロベルト・デ・ゼルビ' },
  'ernesto valverde': { hk: '華維迪', ja: 'エルネスト・バルベルデ' },
  'manuel pellegrini': { hk: '柏歷堅尼', ja: 'マヌエル・ペジェグリーニ' },
  'marcelino': { hk: '馬些連奴', ja: 'マルセリーノ' },
  'claudio ranieri': { hk: '雲尼亞里', ja: 'クラウディオ・ラニエリ' },
  'zinedine zidane': { hk: '施丹', ja: 'ジネディーヌ・ジダン' },
  'mauricio pochettino': { hk: '普捷天奴', ja: 'マウリシオ・ポチェッティーノ' },
  'zlatko dalic': { hk: '達歷', ja: 'ズラトコ・ダリッチ' },
  'hong myung-bo': { hk: '洪明甫', ja: '洪明甫' },
};

function stripDiacritics(input: string): string {
  return input.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function translateCoachName(
  englishName: string,
  lang: Lang,
  fallbackHk?: string,
  fallbackJa?: string
): string {
  if (!englishName || lang === 'en') return englishName;
  const key = stripDiacritics(englishName.trim().toLowerCase());
  const exact = COACH_DICTIONARY[key];
  if (exact) return lang === 'zh-HK' ? exact.hk : exact.ja;
  if (lang === 'zh-HK' && fallbackHk) return fallbackHk;
  if (lang === 'ja' && fallbackJa) return fallbackJa;
  return englishName;
}
