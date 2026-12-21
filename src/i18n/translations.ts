import type { Lang } from '../types/football';

export const TRANSLATIONS: Record<Lang, Record<string, string>> = {
  'zh-HK': {
    appName: '球壇脈搏',
    appSubtitle: '即時足球資訊・正選後備・聯賽章程',
    navMatches: '賽程比分',
    navStandings: '積分榜',
    navLeaders: '球員榜',
    navTeams: '球隊陣容',
    navNews: '足球新聞',
    navRules: '聯賽章程',
    allLeagues: '全部聯賽',
    catTop5: '歐洲五大聯賽',
    catUefa: '歐戰賽事',
    catIntl: '國際大賽',
    filterAll: '全部',
    filterLive: '進行中',
    filterUpcoming: '即將開波',
    filterFinished: '已完場',
    liveBadge: '直播中',
    ftBadge: '完場',
    htBadge: '半場',
    scheduledBadge: '未開波',
    lastUpdated: '最後更新',
    refreshNow: '更新',
    refreshing: '更新中...',
    noMatches: '此聯賽近期暫無賽事資料',
    viewLineup: '查看正選陣式與數據',
    matchDetailTitle: '賽事詳情與陣容',
    tabLineups: '正選及後備',
    tabEvents: '關鍵事件',
    tabStats: '球隊數據',
    startingLineup: '正選陣式',
    starters: '正選十一人',
    substitutes: '後備',
    formation: '陣式',
    lineupPending: '官方正選名單將於開賽前約 1 小時公布',
    loadingDetail: '正在載入即時陣容及賽況...',
    noEvents: '暫無入球或紅黃牌記錄',
    noStats: '暫無球隊技術統計',
    rank: '#',
    team: '球隊',
    played: '賽',
    won: '勝',
    drawn: '和',
    lost: '負',
    gd: '球差',
    points: '分',
    noStandings: '此賽事目前無積分榜（如單場友誼賽或休賽期）',
    squadTitle: '一隊名單',
    loadingSquad: '正在載入球隊陣容...',
    noSquad: '暫無此球隊的詳細名單資料',
    posGK: '龍門',
    posCB: '中堅',
    posLB: '左閘',
    posRB: '右閘',
    posLWB: '左翼衛',
    posRWB: '右翼衛',
    posDF: '後衛',
    posCDM: '後腰',
    posCM: '中場中',
    posCAM: '前腰',
    posLM: '左中場',
    posRM: '右中場',
    posMF: '中場',
    posLW: '左邊鋒',
    posRW: '右邊鋒',
    posSS: '輔鋒',
    posST: '中鋒',
    posFW: '前鋒',
    groupGK: '龍門',
    groupCB: '中堅',
    groupFB: '左右閘 / 翼衛',
    groupDF: '其他後衛',
    groupCDM: '後腰（防守中場）',
    groupCM: '中場中 / 左右中場',
    groupCAM: '前腰（進攻中場）',
    groupWinger: '左右邊鋒',
    groupFW: '中鋒 / 前鋒',
    searchPlaceholder: '搜尋球隊、賽事或新聞...',
    newsReadMore: '閱讀原文',
    rulesFormat: '賽制簡介',
    rulesTeams: '參賽隊數',
    rulesMatchdays: '賽程輪次',
    rulesPoints: '計分方式',
    rulesSeason: '賽季時間表',
    rulesTiebreakers: '同分排名準則',
    rulesZones: '晉級 / 降班席位',
    close: '關閉',
    subIn: '入替',
    subOut: '退下火線',
    venue: '球場',
    favTeams: '喜愛的球隊',
    manageFavs: '管理喜愛球隊',
    pickFavTitle: '揀選喜愛的球隊',
    addFavPrompt: '揀幾隊你捧嘅波，即可一鍵睇晒佢哋跨聯賽（聯賽 + 歐聯 + 國際賽）嘅賽程、積分榜、陣容同新聞！',
    searchTeamsPlaceholder: '搜尋球隊（例如：阿仙奴、皇家馬德里、日本...）',
    done: '完成',
    leadersScorers: '⚽ 射手榜',
    leadersAssists: '🎯 助攻榜',
    leadersGA: '🔥 參與入球 (G+A)',
    leadersEfficiency: '⚡ 場均入球',
    leadersSaves: '🧤 撲救榜',
    leadersGoalsPrevented: '🧱 阻止預期失球',
    leadersCleanSheets: '🛡️ 零封榜',
    leadersSavePct: '📈 撲救率榜',
    leadersTop5Note: '歐洲五大聯賽合計',
    noLeaders: '此賽事暫無球員榜單數據',
    colPlayer: '球員',
    colMatches: '場次',
    colGoals: '入球',
    colAssists: '助攻',
    colGA: 'G+A',
    colPerMatch: '場均',
    colSaves: '撲救',
    colCleanSheets: '零封',
    colSavePct: '撲救率',
    colGoalsPrevented: '阻止失球',
    colGAAllowed: '失球',
    playerStatsTitle: '球員賽季數據',
    loadingPlayerStats: '正在載入球員賽季數據...',
    noPlayerStats: '暫無此球員的賽季出場數據',
    allCompetitions: '全部賽事合計',
    statStarts: '正選出場',
    statGoals: '入球',
    statAssists: '助攻',
    statShots: '總射門',
    statSOG: '命中目標',
    statShotAcc: '射門命中率',
    statYellow: '黃牌',
    statRed: '紅牌',
    statFoulsC: '犯規',
    statFoulsS: '被侵犯',
    statOffsides: '越位',
    statCleanSheets: '零封',
    statSaves: '撲救',
    statGoalsConceded: '失球',
    statSavePct: '撲救率',
    statGoalsPrevented: '阻止預期失球',
    statGAPerMatch: '場均失球',
    compBreakdown: '各項賽事數據明細',
    colCompetition: '賽事',
    tapPlayerHint: '點擊任意球員查看詳細賽季數據',
    headCoach: '主教練 / 領隊',
    coachLabel: '主教練',
    appointedSince: '上任',
  },
  en: {
    appName: 'PitchPulse',
    appSubtitle: 'Live Football Scores, Lineups, Tables & News',
    navMatches: 'Fixtures',
    navStandings: 'Standings',
    navLeaders: 'Leaders',
    navTeams: 'Squads',
    navNews: 'News',
    navRules: 'Regulations',
    allLeagues: 'All Leagues',
    catTop5: 'Top 5 Leagues',
    catUefa: 'UEFA Cups',
    catIntl: 'International',
    filterAll: 'All',
    filterLive: 'Live',
    filterUpcoming: 'Upcoming',
    filterFinished: 'Finished',
    liveBadge: 'LIVE',
    ftBadge: 'FT',
    htBadge: 'HT',
    scheduledBadge: 'Scheduled',
    lastUpdated: 'Updated',
    refreshNow: 'Refresh',
    refreshing: 'Updating...',
    noMatches: 'No recent or upcoming fixtures for this competition.',
    viewLineup: 'Lineup Pitch & Stats',
    matchDetailTitle: 'Match Center & Lineups',
    tabLineups: 'Lineups & Bench',
    tabEvents: 'Key Events',
    tabStats: 'Team Stats',
    startingLineup: 'Starting Lineup',
    starters: 'Starting XI',
    substitutes: 'Substitutes',
    formation: 'Formation',
    lineupPending: 'Official starting XI is usually announced ~1 hour before kick-off.',
    loadingDetail: 'Fetching live lineups and match stats...',
    noEvents: 'No key events recorded yet.',
    noStats: 'No team statistics available yet.',
    rank: '#',
    team: 'Club',
    played: 'P',
    won: 'W',
    drawn: 'D',
    lost: 'L',
    gd: 'GD',
    points: 'Pts',
    noStandings: 'No standings table available for this competition.',
    squadTitle: 'First-Team Squad',
    loadingSquad: 'Loading team squad...',
    noSquad: 'Squad roster is currently unavailable for this team.',
    posGK: 'GK',
    posCB: 'CB',
    posLB: 'LB',
    posRB: 'RB',
    posLWB: 'LWB',
    posRWB: 'RWB',
    posDF: 'DF',
    posCDM: 'CDM',
    posCM: 'CM',
    posCAM: 'CAM',
    posLM: 'LM',
    posRM: 'RM',
    posMF: 'MF',
    posLW: 'LW',
    posRW: 'RW',
    posSS: 'SS',
    posST: 'ST',
    posFW: 'FW',
    groupGK: 'Goalkeepers (GK)',
    groupCB: 'Centre-Backs (CB)',
    groupFB: 'Full-Backs & Wing-Backs (LB / RB)',
    groupDF: 'Defenders',
    groupCDM: 'Defensive Midfielders (CDM)',
    groupCM: 'Central & Wide Midfielders (CM / LM / RM)',
    groupCAM: 'Attacking Midfielders (CAM)',
    groupWinger: 'Wingers (LW / RW)',
    groupFW: 'Strikers & Forwards (ST / CF)',
    searchPlaceholder: 'Search teams, fixtures or news...',
    newsReadMore: 'Read full story',
    rulesFormat: 'Competition Format',
    rulesTeams: 'Participating Teams',
    rulesMatchdays: 'Schedule / Rounds',
    rulesPoints: 'Points System',
    rulesSeason: 'Season Window',
    rulesTiebreakers: 'Tiebreaker Rules',
    rulesZones: 'Qualification & Relegation Zones',
    close: 'Close',
    subIn: 'Sub In',
    subOut: 'Sub Out',
    venue: 'Venue',
    favTeams: 'Favorites',
    manageFavs: 'Edit Favorites',
    pickFavTitle: 'Choose Favorite Teams',
    addFavPrompt: 'Pick your favorite clubs or national teams to track all their fixtures (League + UCL + International), tables, squads & news in one place!',
    searchTeamsPlaceholder: 'Search teams (e.g. Arsenal, Real Madrid, Japan...)',
    done: 'Done',
    leadersScorers: '⚽ Top Scorers',
    leadersAssists: '🎯 Top Assists',
    leadersGA: '🔥 Goals + Assists',
    leadersEfficiency: '⚡ Goals / Match',
    leadersSaves: '🧤 Top Saves',
    leadersGoalsPrevented: '🧱 Goals Prevented',
    leadersCleanSheets: '🛡️ Clean Sheets',
    leadersSavePct: '📈 Save %',
    leadersTop5Note: 'European Top 5 Leagues',
    noLeaders: 'No player leaderboard data available for this competition.',
    colPlayer: 'Player',
    colMatches: 'Apps',
    colGoals: 'G',
    colAssists: 'A',
    colGA: 'G+A',
    colPerMatch: 'G/M',
    colSaves: 'SV',
    colCleanSheets: 'CS',
    colSavePct: 'SV%',
    colGoalsPrevented: 'Prev.',
    colGAAllowed: 'GA',
    playerStatsTitle: 'Player Season Stats',
    loadingPlayerStats: 'Loading player statistics...',
    noPlayerStats: 'No season statistics recorded for this player yet.',
    allCompetitions: 'All Competitions',
    statStarts: 'Starts',
    statGoals: 'Goals',
    statAssists: 'Assists',
    statShots: 'Shots',
    statSOG: 'On Target',
    statShotAcc: 'Shot Acc.',
    statYellow: 'Yellow Cards',
    statRed: 'Red Cards',
    statFoulsC: 'Fouls',
    statFoulsS: 'Fouled',
    statOffsides: 'Offsides',
    statCleanSheets: 'Clean Sheets',
    statSaves: 'Saves',
    statGoalsConceded: 'Conceded',
    statSavePct: 'Save %',
    statGoalsPrevented: 'Goals Prevented',
    statGAPerMatch: 'GA / Match',
    compBreakdown: 'By Competition',
    colCompetition: 'Competition',
    tapPlayerHint: 'Tap any player to view full season stats',
    headCoach: 'Head Coach / Manager',
    coachLabel: 'Manager',
    appointedSince: 'Since',
  },
  ja: {
    appName: 'PitchPulse',
    appSubtitle: 'リアルタイムサッカー速報・スタメン・順位表・ニュース',
    navMatches: '日程・速報',
    navStandings: '順位表',
    navLeaders: '選手ランキング',
    navTeams: 'チーム・選手',
    navNews: 'ニュース',
    navRules: '大会規定',
    allLeagues: '全大会',
    catTop5: '欧州5大リーグ',
    catUefa: '欧州カップ戦',
    catIntl: '国際大会',
    filterAll: 'すべて',
    filterLive: '試合中',
    filterUpcoming: '試合予定',
    filterFinished: '試合終了',
    liveBadge: 'LIVE',
    ftBadge: '終了',
    htBadge: 'HT',
    scheduledBadge: '試合前',
    lastUpdated: '最終更新',
    refreshNow: '更新',
    refreshing: '更新中...',
    noMatches: 'この大会の直近・今後の試合データはありません。',
    viewLineup: 'フォーメーション・スタッツ',
    matchDetailTitle: '試合詳細・メンバー',
    tabLineups: 'スタメン・控え',
    tabEvents: '試合経過',
    tabStats: 'チームスタッツ',
    startingLineup: 'スターティングメンバー',
    starters: '先発11人',
    substitutes: '控え',
    formation: 'フォーメーション',
    lineupPending: '公式スタメンは通常キックオフ約1時間前に発表されます。',
    loadingDetail: '最新メンバーとスタッツを取得中...',
    noEvents: '得点・カード等のイベントはまだありません。',
    noStats: 'チームスタッツはまだありません。',
    rank: '順位',
    team: 'チーム',
    played: '試',
    won: '勝',
    drawn: '分',
    lost: '敗',
    gd: '差',
    points: '勝点',
    noStandings: 'この大会には現在順位表がありません。',
    squadTitle: '登録メンバー',
    loadingSquad: '選手名簿を読み込み中...',
    noSquad: 'このチームの選手名簿は現在取得できません。',
    posGK: 'GK',
    posCB: 'CB',
    posLB: 'LSB',
    posRB: 'RSB',
    posLWB: 'LWB',
    posRWB: 'RWB',
    posDF: 'DF',
    posCDM: 'DMF (ボランチ)',
    posCM: 'CMF',
    posCAM: 'OMF (トップ下)',
    posLM: 'LMF',
    posRM: 'RMF',
    posMF: 'MF',
    posLW: 'LWG',
    posRW: 'RWG',
    posSS: 'ST',
    posST: 'CF',
    posFW: 'FW',
    groupGK: 'ゴールキーパー (GK)',
    groupCB: 'センターバック (CB)',
    groupFB: 'サイドバック / WB (LSB / RSB)',
    groupDF: 'ディフェンダー (DF)',
    groupCDM: 'ボランチ (DMF)',
    groupCM: 'セントラル / サイドMF (CMF / SMF)',
    groupCAM: 'トップ下 (OMF)',
    groupWinger: 'ウイング (LWG / RWG)',
    groupFW: 'センターフォワード (CF / FW)',
    searchPlaceholder: 'チーム、試合、ニュースを検索...',
    newsReadMore: '記事を読む',
    rulesFormat: '大会方式',
    rulesTeams: '参加チーム数',
    rulesMatchdays: '試合日程・節数',
    rulesPoints: '勝点ルール',
    rulesSeason: '開催時期',
    rulesTiebreakers: '順位決定基準',
    rulesZones: '出場権・降格ライン',
    close: '閉じる',
    subIn: '途中出場',
    subOut: '途中交代',
    venue: 'スタジアム',
    favTeams: 'お気に入り',
    manageFavs: 'お気に入り編集',
    pickFavTitle: 'お気に入りチームを選択',
    addFavPrompt: 'お気に入りのクラブや代表チームを選ぶと、リーグ戦・CL・国際試合の日程、順位表、メンバー、ニュースをまとめてチェックできます！',
    searchTeamsPlaceholder: 'チームを検索（例：アーセナル、レアル、日本...）',
    done: '完了',
    leadersScorers: '⚽ 得点ランキング',
    leadersAssists: '🎯 アシスト王',
    leadersGA: '🔥 ゴール関与 (G+A)',
    leadersEfficiency: '⚡ 1試合平均得点',
    leadersSaves: '🧤 セーブ数',
    leadersGoalsPrevented: '🧱 失点阻止数',
    leadersCleanSheets: '🛡️ 無失点試合',
    leadersSavePct: '📈 セーブ率',
    leadersTop5Note: '欧州5大リーグ合計',
    noLeaders: 'この大会の個人ランキングデータはありません。',
    colPlayer: '選手',
    colMatches: '試',
    colGoals: '得点',
    colAssists: 'A',
    colGA: 'G+A',
    colPerMatch: '平均',
    colSaves: 'セーブ',
    colCleanSheets: '無失点',
    colSavePct: 'セーブ率',
    colGoalsPrevented: '失点阻止',
    colGAAllowed: '失点',
    playerStatsTitle: '選手シーズン成績',
    loadingPlayerStats: '選手スタッツを読み込み中...',
    noPlayerStats: 'この選手のシーズン出場データはまだありません。',
    allCompetitions: '全大会合計',
    statStarts: '先発出場',
    statGoals: '得点',
    statAssists: 'アシスト',
    statShots: 'シュート',
    statSOG: '枠内シュート',
    statShotAcc: '枠内率',
    statYellow: 'イエロー',
    statRed: 'レッド',
    statFoulsC: 'ファウル',
    statFoulsS: '被ファウル',
    statOffsides: 'オフサイド',
    statCleanSheets: '無失点',
    statSaves: 'セーブ',
    statGoalsConceded: '失点',
    statSavePct: 'セーブ率',
    statGoalsPrevented: '失点阻止数',
    statGAPerMatch: '平均失点',
    compBreakdown: '大会別スタッツ',
    colCompetition: '大会',
    tapPlayerHint: '選手をタップして詳細スタッツを表示',
    headCoach: '監督 / ヘッドコーチ',
    coachLabel: '監督',
    appointedSince: '就任',
  },
};

export function t(lang: Lang, key: string): string {
  return TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.en[key] ?? key;
}

export type DetailedPositionCode =
  | 'GK'
  | 'CB'
  | 'LB'
  | 'RB'
  | 'LWB'
  | 'RWB'
  | 'DF'
  | 'CDM'
  | 'CM'
  | 'CAM'
  | 'LM'
  | 'RM'
  | 'MF'
  | 'LW'
  | 'RW'
  | 'SS'
  | 'ST'
  | 'FW';

export function normalizePositionCode(pos: string): DetailedPositionCode {
  const p = (pos || '').trim().toUpperCase();
  if (!p) return 'MF';

  if (p === 'G' || p === 'GK' || p.includes('GOAL')) return 'GK';
  if (p === 'LWB' || p.includes('LEFT WING-BACK') || p.includes('LEFT WINGBACK')) return 'LWB';
  if (p === 'RWB' || p.includes('RIGHT WING-BACK') || p.includes('RIGHT WINGBACK')) return 'RWB';
  if (p === 'LB' || p.includes('LEFT-BACK') || p.includes('LEFT BACK')) return 'LB';
  if (p === 'RB' || p.includes('RIGHT-BACK') || p.includes('RIGHT BACK')) return 'RB';
  if (
    p === 'CB' ||
    p === 'CD' ||
    p === 'CD-L' ||
    p === 'CD-R' ||
    p === 'CB-L' ||
    p === 'CB-R' ||
    p === 'LCB' ||
    p === 'RCB' ||
    p.includes('CENTRE-BACK') ||
    p.includes('CENTER-BACK') ||
    p.includes('CENTER BACK') ||
    p.includes('CENTRAL DEF')
  ) {
    return 'CB';
  }
  if (p === 'D' || p === 'DF' || p.includes('DEFEND')) return 'DF';

  if (
    p === 'DM' ||
    p === 'DM-L' ||
    p === 'DM-R' ||
    p === 'LDM' ||
    p === 'RDM' ||
    p === 'CDM' ||
    p === 'CDM-L' ||
    p === 'CDM-R' ||
    p.includes('DEFENSIVE MID')
  ) {
    return 'CDM';
  }
  if (
    p === 'AM-L' ||
    p === 'LW' ||
    p === 'LF' ||
    p === 'F-L' ||
    p === 'CF-L' ||
    p === 'LCF' ||
    p.includes('LEFT WING') ||
    p.includes('LEFT FORWARD')
  ) {
    return 'LW';
  }
  if (
    p === 'AM-R' ||
    p === 'RW' ||
    p === 'RF' ||
    p === 'F-R' ||
    p === 'CF-R' ||
    p === 'RCF' ||
    p.includes('RIGHT WING') ||
    p.includes('RIGHT FORWARD')
  ) {
    return 'RW';
  }
  if (p === 'AM' || p === 'CAM' || p.includes('ATTACKING MID')) return 'CAM';
  if (p === 'LM' || p.includes('LEFT MID')) return 'LM';
  if (p === 'RM' || p.includes('RIGHT MID')) return 'RM';
  if (
    p === 'CM' ||
    p === 'CM-L' ||
    p === 'CM-R' ||
    p === 'LCM' ||
    p === 'RCM' ||
    p.includes('CENTRAL MID')
  ) {
    return 'CM';
  }
  if (p === 'M' || p === 'MF' || p.includes('MIDFIELD')) return 'MF';

  if (p === 'SS' || p.includes('SECOND STRIK')) return 'SS';
  if (
    p === 'ST' ||
    p === 'CF' ||
    p.includes('CENTRE-FORWARD') ||
    p.includes('CENTER-FORWARD') ||
    p.includes('CENTER FORWARD') ||
    p.includes('STRIKER')
  ) {
    return 'ST';
  }
  if (p === 'F' || p === 'FW' || p.includes('FORWARD')) return 'FW';

  return 'MF';
}

export function translatePosition(pos: string, lang: Lang): string {
  const code = normalizePositionCode(pos);
  return t(lang, `pos${code}`);
}

const NATIONALITIES: Record<string, { hk: string; ja: string }> = {
  'england': { hk: '英格蘭', ja: 'イングランド' },
  'spain': { hk: '西班牙', ja: 'スペイン' },
  'france': { hk: '法國', ja: 'フランス' },
  'germany': { hk: '德國', ja: 'ドイツ' },
  'italy': { hk: '意大利', ja: 'イタリア' },
  'brazil': { hk: '巴西', ja: 'ブラジル' },
  'argentina': { hk: '阿根廷', ja: 'アルゼンチン' },
  'portugal': { hk: '葡萄牙', ja: 'ポルトガル' },
  'netherlands': { hk: '荷蘭', ja: 'オランダ' },
  'belgium': { hk: '比利時', ja: 'ベルギー' },
  'uruguay': { hk: '烏拉圭', ja: 'ウルグアイ' },
  'croatia': { hk: '克羅地亞', ja: 'クロアチア' },
  'morocco': { hk: '摩洛哥', ja: 'モロッコ' },
  'turkey': { hk: '土耳其', ja: 'トルコ' },
  'türkiye': { hk: '土耳其', ja: 'トルコ' },
  'ivory coast': { hk: '科特迪瓦', ja: 'コートジボワール' },
  "côte d'ivoire": { hk: '科特迪瓦', ja: 'コートジボワール' },
  'japan': { hk: '日本', ja: '日本' },
  'south korea': { hk: '南韓', ja: '韓国' },
  'korea republic': { hk: '南韓', ja: '韓国' },
  'norway': { hk: '挪威', ja: 'ノルウェー' },
  'sweden': { hk: '瑞典', ja: 'スウェーデン' },
  'denmark': { hk: '丹麥', ja: 'デンマーク' },
  'switzerland': { hk: '瑞士', ja: 'スイス' },
  'austria': { hk: '奧地利', ja: 'オーストリア' },
  'poland': { hk: '波蘭', ja: 'ポーランド' },
  'ukraine': { hk: '烏克蘭', ja: 'ウクライナ' },
  'scotland': { hk: '蘇格蘭', ja: 'スコットランド' },
  'wales': { hk: '威爾斯', ja: 'ウェールズ' },
  'ireland': { hk: '愛爾蘭', ja: 'アイルランド' },
  'republic of ireland': { hk: '愛爾蘭', ja: 'アイルランド' },
  'northern ireland': { hk: '北愛爾蘭', ja: '北アイルランド' },
  'colombia': { hk: '哥倫比亞', ja: 'コロンビア' },
  'ecuador': { hk: '厄瓜多爾', ja: 'エクアドル' },
  'chile': { hk: '智利', ja: 'チリ' },
  'paraguay': { hk: '巴拉圭', ja: 'パラグアイ' },
  'venezuela': { hk: '委內瑞拉', ja: 'ベネズエラ' },
  'peru': { hk: '秘魯', ja: 'ペルー' },
  'mexico': { hk: '墨西哥', ja: 'メキシコ' },
  'united states': { hk: '美國', ja: 'アメリカ' },
  'usa': { hk: '美國', ja: 'アメリカ' },
  'canada': { hk: '加拿大', ja: 'カナダ' },
  'senegal': { hk: '塞內加爾', ja: 'セネガル' },
  'nigeria': { hk: '尼日利亞', ja: 'ナイジェリア' },
  'ghana': { hk: '加納', ja: 'ガーナ' },
  'cameroon': { hk: '喀麥隆', ja: 'カメルーン' },
  'egypt': { hk: '埃及', ja: 'エジプト' },
  'algeria': { hk: '阿爾及利亞', ja: 'アルジェリア' },
  'mali': { hk: '馬里', ja: 'マリ' },
  'guinea': { hk: '畿內亞', ja: 'ギニア' },
  'burkina faso': { hk: '布基納法索', ja: 'ブルキナファソ' },
  'serbia': { hk: '塞爾維亞', ja: 'セルビア' },
  'czechia': { hk: '捷克', ja: 'チェコ' },
  'czech republic': { hk: '捷克', ja: 'チェコ' },
  'slovakia': { hk: '斯洛伐克', ja: 'スロバキア' },
  'slovenia': { hk: '斯洛文尼亞', ja: 'スロベニア' },
  'hungary': { hk: '匈牙利', ja: 'ハンガリー' },
  'romania': { hk: '羅馬尼亞', ja: 'ルーマニア' },
  'greece': { hk: '希臘', ja: 'ギリシャ' },
  'georgia': { hk: '格魯吉亞', ja: 'ジョージア' },
  'bosnia and herzegovina': { hk: '波斯尼亞', ja: 'ボスニア' },
  'montenegro': { hk: '黑山', ja: 'モンテネグロ' },
  'albania': { hk: '阿爾巴尼亞', ja: 'アルバニア' },
  'iceland': { hk: '冰島', ja: 'アイスランド' },
  'finland': { hk: '芬蘭', ja: 'フィンランド' },
  'australia': { hk: '澳洲', ja: 'オーストラリア' },
  'new zealand': { hk: '新西蘭', ja: 'ニュージーランド' },
  'iran': { hk: '伊朗', ja: 'イラン' },
  'china': { hk: '中國', ja: '中国' },
  'hong kong': { hk: '香港', ja: '香港' },
  'jamaica': { hk: '牙買加', ja: 'ジャマイカ' },
  'dr congo': { hk: '剛果民主共和國', ja: 'コンゴ民主共和国' },
  'angola': { hk: '安哥拉', ja: 'アンゴラ' },
  'tunisia': { hk: '突尼斯', ja: 'チュニジア' },
  'israel': { hk: '以色列', ja: 'イスラエル' },
  'armenia': { hk: '亞美尼亞', ja: 'アルメニア' },
  'russia': { hk: '俄羅斯', ja: 'ロシア' },
  'costa rica': { hk: '哥斯達黎加', ja: 'コスタリカ' },
};

export function translateNationality(country: string | undefined, lang: Lang): string {
  if (!country) return '';
  if (lang === 'en') return country;
  const key = country.trim().toLowerCase();
  const entry = NATIONALITIES[key];
  if (entry) return lang === 'zh-HK' ? entry.hk : entry.ja;
  return country;
}
