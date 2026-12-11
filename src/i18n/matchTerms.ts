import type { Lang } from '../types/football';

const STAT_LABELS: Record<string, { hk: string; ja: string }> = {
  // Match stats
  'fouls': { hk: '犯規', ja: 'ファウル' },
  'fouls committed': { hk: '犯規', ja: 'ファウル' },
  'yellow cards': { hk: '黃牌', ja: 'イエローカード' },
  'red cards': { hk: '紅牌', ja: 'レッドカード' },
  'offsides': { hk: '越位', ja: 'オフサイド' },
  'corner kicks': { hk: '角球', ja: 'コーナーキック' },
  'won corners': { hk: '角球', ja: 'コーナーキック' },
  'saves': { hk: '撲救', ja: 'セーブ' },
  'possession': { hk: '控球率 (%)', ja: 'ボール支配率 (%)' },
  'possession %': { hk: '控球率 (%)', ja: 'ボール支配率 (%)' },
  'possessionpct': { hk: '控球率 (%)', ja: 'ボール支配率 (%)' },
  'shots': { hk: '總射門', ja: 'シュート数' },
  'total shots': { hk: '總射門', ja: 'シュート数' },
  'shotsummary': { hk: '總射門', ja: 'シュート数' },
  'on goal': { hk: '命中目標', ja: '枠内シュート' },
  'shots on target': { hk: '命中目標', ja: '枠内シュート' },
  'shotsontarget': { hk: '命中目標', ja: '枠内シュート' },
  'on target %': { hk: '射門命中率', ja: '枠内シュート率' },
  'shot accuracy': { hk: '射門命中率', ja: '枠内シュート率' },
  'shotpct': { hk: '射門命中率', ja: '枠内シュート率' },
  'penalty goals': { hk: '十二碼入球', ja: 'PK得点' },
  'penalty kicks taken': { hk: '十二碼次數', ja: 'PK獲得数' },
  'passes': { hk: '傳球次數', ja: 'パス数' },
  'accurate passes': { hk: '成功傳球', ja: 'パス成功数' },
  'pass %': { hk: '傳球成功率', ja: 'パス成功率' },
  'passpct': { hk: '傳球成功率', ja: 'パス成功率' },
  'tackles': { hk: '鏟截', ja: 'タックル' },
  'interceptions': { hk: '攔截', ja: 'インターセプト' },
  'clearances': { hk: '解圍', ja: 'クリア' },
  'blocked shots': { hk: '封阻射門', ja: 'ブロックシュート' },
  'crosses': { hk: '傳中', ja: 'クロス' },
  'accurate crosses': { hk: '成功傳中', ja: 'クロス成功' },
  'long balls': { hk: '長傳', ja: 'ロングボール' },
  'expected goals': { hk: '預期入球 (xG)', ja: 'ゴール期待値 (xG)' },

  // Pre-match / Season comparison stats
  'goal difference': { hk: '得失球差', ja: '得失点差' },
  'goal differential': { hk: '得失球差', ja: '得失点差' },
  'goaldifference': { hk: '得失球差', ja: '得失点差' },
  'total goals': { hk: '總入球', ja: '総得点' },
  'goals for': { hk: '總入球', ja: '総得点' },
  'goals': { hk: '入球', ja: '得点' },
  'assists': { hk: '助攻', ja: 'アシスト' },
  'goals against': { hk: '失球', ja: '失点' },
  'goals conceded': { hk: '失球', ja: '失点' },
  'games played': { hk: '已賽場次', ja: '試合数' },
  'appearances': { hk: '出場次數', ja: '出場数' },
  'wins': { hk: '勝場', ja: '勝利' },
  'draws': { hk: '和波', ja: '引分' },
  'ties': { hk: '和波', ja: '引分' },
  'losses': { hk: '負場', ja: '敗戦' },
  'points': { hk: '積分', ja: '勝点' },
  'clean sheets': { hk: '零封場次', ja: 'クリーンシート' },
  'shots per game': { hk: '場均射門', ja: '1試合平均シュート' },
  'goals per game': { hk: '場均入球', ja: '1試合平均得点' },
  'win %': { hk: '勝率', ja: '勝率' },
  'home record': { hk: '主場戰績', ja: 'ホーム成績' },
  'away record': { hk: '作客戰績', ja: 'アウェイ成績' },
};

const EVENT_TYPE_LABELS: Record<string, { hk: string; ja: string }> = {
  'goal': { hk: '⚽ 入球', ja: '⚽ ゴール' },
  'goal - header': { hk: '⚽ 頭槌入球', ja: '⚽ ヘディングゴール' },
  'goal - free-kick': { hk: '⚽ 罰球直接入球', ja: '⚽ 直接FKゴール' },
  'goal - volley': { hk: '⚽ 窩利入球', ja: '⚽ ボレーゴール' },
  'penalty - scored': { hk: '⚽ 十二碼入球', ja: '⚽ PK成功' },
  'penalty - missed': { hk: '❌ 射失十二碼', ja: '❌ PK失敗' },
  'penalty - saved': { hk: '🧤 十二碼被撲出', ja: '🧤 PKセーブ' },
  'own goal': { hk: '⚽ 烏龍球', ja: '⚽ オウンゴール' },
  'yellow card': { hk: '🟨 黃牌', ja: '🟨 イエローカード' },
  'red card': { hk: '🟥 紅牌', ja: '🟥 レッドカード' },
  'second yellow card': { hk: '🟨🟥 兩黃一紅', ja: '🟨🟥 2枚目警告・退場' },
  'substitution': { hk: '🔄 換人', ja: '🔄 選手交代' },
  'kickoff': { hk: '開波', ja: 'キックオフ' },
  'halftime': { hk: '⏸ 半場休息', ja: '⏸ ハーフタイム' },
  'start 2nd half': { hk: '▶ 下半場開始', ja: '▶ 後半開始' },
  'full time': { hk: '🏁 全場完', ja: '🏁 試合終了' },
  'end regular time': { hk: '🏁 法定時間完', ja: '🏁 後半終了' },
  'var decision': { hk: '📺 VAR 判決', ja: '📺 VAR判定' },
  'goal disallowed': { hk: '🚫 入球無效', ja: '🚫 ゴール取消' },
};

export function translateStatLabel(label: string, name: string, lang: Lang): string {
  if (lang === 'en') return label || name;
  const lKey = (label || '').trim().toLowerCase();
  const nKey = (name || '').trim().toLowerCase();
  const byLabel = STAT_LABELS[lKey];
  if (byLabel) return lang === 'zh-HK' ? byLabel.hk : byLabel.ja;
  const byName = STAT_LABELS[nKey];
  if (byName) return lang === 'zh-HK' ? byName.hk : byName.ja;
  return label || name;
}

export function translateEventType(type: string, lang: Lang): string {
  if (!type || lang === 'en') return type;
  const key = type.trim().toLowerCase();
  const exact = EVENT_TYPE_LABELS[key];
  if (exact) return lang === 'zh-HK' ? exact.hk : exact.ja;
  if (key.includes('goal')) return lang === 'zh-HK' ? '⚽ 入球' : '⚽ ゴール';
  if (key.includes('yellow')) return lang === 'zh-HK' ? '🟨 黃牌' : '🟨 イエローカード';
  if (key.includes('red')) return lang === 'zh-HK' ? '🟥 紅牌' : '🟥 レッドカード';
  if (key.includes('sub')) return lang === 'zh-HK' ? '🔄 換人' : '🔄 選手交代';
  if (key.includes('var')) return lang === 'zh-HK' ? '📺 VAR 覆核' : '📺 VAR判定';
  return type;
}

export function translateEventText(text: string, lang: Lang): string {
  if (!text || lang === 'en') return text;
  let out = text;

  if (lang === 'zh-HK') {
    out = out
      .replace(/^Goal!\s*/i, '入球！')
      .replace(/^Own Goal by /i, '烏龍球：')
      .replace(/^Substitution,\s*/i, '換人：')
      .replace(/\breplaces\b/gi, '入替')
      .replace(/\bbecause of an injury\.?/gi, '（傷出）')
      .replace(/\bis shown the yellow card for a bad foul\.?/gi, '因粗野攔截領黃牌。')
      .replace(/\bis shown the yellow card\.?/gi, '領黃牌。')
      .replace(/\bis shown the red card\.?/gi, '領紅牌被逐。')
      .replace(/\bAssisted by\b/gi, '助攻：')
      .replace(/\bwith a cross\b/gi, '傳中')
      .replace(/\bwith a through ball\b/gi, '直線傳送')
      .replace(/\bwith a headed pass\b/gi, '頭槌二傳')
      .replace(/\bfollowing a corner\b/gi, '（角球攻勢）')
      .replace(/\bfollowing a fast break\b/gi, '（快速反擊）')
      .replace(/\bright footed shot\b/gi, '右腳射門')
      .replace(/\bleft footed shot\b/gi, '左腳射門')
      .replace(/\bheader\b/gi, '頭槌')
      .replace(/\bconverts the penalty\b/gi, '主射十二碼中鵠')
      .replace(/\bFirst Half begins\.?/gi, '上半場開始。')
      .replace(/\bFirst Half ends,?\s*/gi, '上半場結束，')
      .replace(/\bSecond Half begins\s*/gi, '下半場開始，')
      .replace(/\bSecond Half ends,?\s*/gi, '下半場結束，')
      .replace(/\bMatch ends,?\s*/gi, '全場比賽結束，');
  } else if (lang === 'ja') {
    out = out
      .replace(/^Goal!\s*/i, 'ゴール！')
      .replace(/^Own Goal by /i, 'オウンゴール：')
      .replace(/^Substitution,\s*/i, '交代：')
      .replace(/\breplaces\b/gi, '← 交代出場（退場：')
      .replace(/\bis shown the yellow card for a bad foul\.?/gi, 'にイエローカード（ラフプレー）。')
      .replace(/\bis shown the yellow card\.?/gi, 'にイエローカード。')
      .replace(/\bis shown the red card\.?/gi, 'にレッドカード（退場）。')
      .replace(/\bAssisted by\b/gi, 'アシスト：')
      .replace(/\bright footed shot\b/gi, '右足シュート')
      .replace(/\bleft footed shot\b/gi, '左足シュート')
      .replace(/\bheader\b/gi, 'ヘディング')
      .replace(/\bconverts the penalty\b/gi, 'がPKを成功')
      .replace(/\bFirst Half begins\.?/gi, '前半キックオフ。')
      .replace(/\bFirst Half ends,?\s*/gi, '前半終了、')
      .replace(/\bSecond Half begins\s*/gi, '後半開始、')
      .replace(/\bSecond Half ends,?\s*/gi, '後半終了、')
      .replace(/\bMatch ends,?\s*/gi, '試合終了、');
  }

  return out;
}
