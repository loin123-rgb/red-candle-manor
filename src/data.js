// 《紅燭白燈洋房》第一案｜沈家洋樓驚魂夜 — 自由搜證與五關解謎版資料模組
// 嚴格對齊《設計文件-第一案自由搜證與五關解謎.md》：整棟洋樓自由搜證＋五個正式小遊戲＋雙結局。

export const CHARACTERS = {
  narrator: { id: 'narrator', name: '', title: '', portrait: null },
  police: { id: 'police', name: '警察', title: '', portrait: null },
  player: { id: 'player', name: '表少爺（你）', title: '舅舅之子', portrait: null },
  uncle: { id: 'uncle', name: '父親（舅舅）', title: '慕白母家', portrait: null },
  aya: { id: 'aya', name: '阿啞', title: '守屋人', portrait: 'assets/portraits/char_aya.jpg' },
  father: { id: 'father', name: '沈老爺', title: '沈家家主', portrait: 'assets/portraits/char_father.jpg' },
  qingju: { id: 'qingju', name: '柳清菊', title: '沈府二夫人', portrait: 'assets/portraits/char_qingju.jpg' },
  jingcheng: { id: 'jingcheng', name: '沈景澄', title: '沈府次子', portrait: 'assets/portraits/char_jingcheng.jpg' },
  shopkeeper: { id: 'shopkeeper', name: '老掌櫃', title: '山麓濟仁藥鋪', portrait: 'assets/portraits/char_shopkeeper.jpg' },
  // 嚴格防劇透鎖：蘇晚秋立繪僅在第六關揭露鏡頭與雙結局解鎖顯示！
  wanqiu: { id: 'wanqiu', name: '蘇晚秋', title: '蘇氏醫家女', portrait: 'assets/portraits/char_wanqiu.jpg', spoilerLocked: true },
};

export const SCENES = {
  title: { id: 'title', name: '沈家洋樓', bg: 'assets/scenes/bg_title.jpg', ambient: 'title', fx: 'mist' },
  courtyard: { id: 'courtyard', name: '側門庭院與門房', bg: 'assets/scenes/bg_courtyard.jpg', ambient: 'manor', fx: 'mist' },
  hall: { id: 'hall', name: '一樓正廳（喜堂）', bg: 'assets/scenes/bg_hall_now.jpg', ambient: 'manor', fx: 'mist' },
  bridal: { id: 'bridal', name: '二樓喜房門外', bg: 'assets/scenes/bg_bridal_outside.jpg', ambient: 'manor', fx: 'candle' },
  pharmacy: { id: 'pharmacy', name: '東廊藥房', bg: 'assets/scenes/bg_pharmacy.jpg', ambient: 'warm', fx: 'warm' },
  shop: { id: 'shop', name: '山下老藥鋪', bg: 'assets/scenes/bg_shop.jpg', ambient: 'warm', fx: 'warm' },
  accounting: { id: 'accounting', name: '洋樓帳房', bg: 'assets/scenes/bg_accounting.jpg', ambient: 'warm', fx: 'warm' },
  cellar: { id: 'cellar', name: '地下花廳', bg: 'assets/scenes/bg_cellar.jpg', ambient: 'cellar', fx: 'cellar' },
  reveal: { id: 'reveal', name: '二樓喜房門內', bg: 'assets/scenes/bg_reveal_inside.jpg', ambient: 'climax', fx: 'candle' },
  endingGood: { id: 'endingGood', name: '好結局｜燈下無人', bg: 'assets/scenes/bg_ending_good.jpg', ambient: 'endingGood', fx: 'mist' },
  endingBad: { id: 'endingBad', name: '壞結局｜紅燭不滅', bg: 'assets/scenes/bg_ending_bad.jpg', ambient: 'endingBad', fx: 'fire' },
};

// 全證物卷宗（icon 皆對應 icons.js 專屬古銅金線條 SVG，零 Emoji）
export const EVIDENCE_CATALOG = {
  // === 第六關核心證物（12 件） ===
  ev_bridal_note: {
    id: 'ev_bridal_note',
    name: '喜房來信',
    tag: '核心證物',
    core: true,
    icon: 'scroll',
    source: '二樓喜房門外',
    summary: '敲門後從透著紅燭光的門縫下滑出的紙條，落款「慕白」。',
    detail: '「舅舅的心意，我領了。我很好。你回去，叫他放心。父親和二娘的事，明早再談。—— 慕白」\n\n墨色剛乾，紙角還帶著屋裡暖烘烘的紅燭氣味。屋裡分明有人，卻始終隔著厚木門，連半聲咳嗽也沒聽見。',
  },
  ev_watchman_log: {
    id: 'ev_watchman_log',
    name: '更夫巡更簿',
    tag: '核心證物',
    core: true,
    icon: 'book',
    source: '側門門房桌角',
    summary: '記下表嫂出事當夜，洋樓內外腳步與門鎖時辰的巡更冊。',
    detail: '出事當夜亥時三刻：「風緊，巡至中庭，見二少爺沈景澄未持燈籠，自東廊藥房方向疾步上二樓，約一盞茶後匆忙下樓。」\n\n這條記錄，直接戳穿了他口口聲聲「只在白天去探望過大嫂」的說詞。',
  },
  ev_meal_log: {
    id: 'ev_meal_log',
    name: '喜房送餐紀錄',
    tag: '核心證物',
    core: true,
    icon: 'tray',
    source: '二樓喜房門外托盤旁',
    summary: '逐日登記送進二樓喜房的湯藥、膳食與回收碗盞。',
    detail: '出事當夜戌時二刻：「送安神湯一碗，青釉蓋碗。」酉時過後再無廚娘上樓。\n亥時末收盤批註：「收回湯碗竟成白瓷素碗，非廚下原碗，且湯汁幾乎未動。」',
  },
  ev_medical_record: {
    id: 'ev_medical_record',
    name: '病程醫案',
    tag: '核心證物',
    core: true,
    icon: 'scroll',
    source: '東廊藥房書案',
    summary: '蘇晚秋親筆為沈慕白記下的脈象與體力變化紀錄。',
    detail: '工整小楷寫著：「初七，試停府中平日補湯三日。今日能站，脈象轉沉穩，手顫大減。」\n\n表哥並非天生病骨支離——只要不喝那碗所謂的「補湯」，他的身子便會好轉。',
  },
  ev_delivery_log: {
    id: 'ev_delivery_log',
    name: '送藥簿',
    tag: '核心證物',
    core: true,
    icon: 'book',
    source: '東廊藥房書案',
    summary: '沈府按日送補藥到慕白房裡的登記冊，多處墨色新舊不一。',
    detail: '恰就在醫案寫著「今日能站」的那一頁，送藥簿上被人用明顯較新的墨色補寫了「照常」二字；底下本該由長子或侍從簽押的領藥欄，卻是一片刺眼的空白。',
  },
  ev_wanqiu_notes: {
    id: 'ev_wanqiu_notes',
    name: '晚秋手記',
    tag: '核心證物',
    core: true,
    icon: 'scroll',
    source: '東廊藥房醫案末頁',
    summary: '夾在醫案最末頁的細字札記，記下她察覺被盯上的那一夜。',
    detail: '「二房已起疑心，我在藥房查帳的事怕是瞞不住了。今夜門外有人換了湯碗，氣味帶苦杏腥氣。若當面撕破臉，沈家定先對慕白下手。唯有服下家傳假死散脫身，再圖暗中周旋……」\n\n字尾急促記下了門外腳步停頓的時辰。',
  },
  ev_ledger_17: {
    id: 'ev_ledger_17',
    name: '第十七號原帳',
    tag: '核心證物',
    core: true,
    icon: 'seal',
    source: '帳房驗貨（第三關）',
    summary: '對外帳偽裝成「尋常藥材」的真實內帳，直指沈家高層。',
    detail: '貨號「雙桂印第十七號」實為長期蓄積之慢性毒料，十年間按月調撥入長子補湯。\n領用人簽押「陸醫生」、經手人「柳清菊」；帳頁天頭赫然是沈老爺親筆硃批二字——「照舊」。',
  },
  ev_handover_slip: {
    id: 'ev_handover_slip',
    name: '藥材交接單',
    tag: '核心證物',
    core: true,
    icon: 'scroll',
    source: '帳房驗貨（第三關）',
    summary: '核對秘料流向與領用人簽押的內部交接憑單。',
    detail: '每一批「十七號秘料」自商號撥出洋樓的日期，皆與送藥簿上的補湯加量日嚴絲合縫，全數由柳清菊名下轉手入藥房。',
  },
  ev_night_addendum: {
    id: 'ev_night_addendum',
    name: '藥房夜間附頁',
    tag: '核心證物',
    core: true,
    icon: 'candle',
    source: '帳房驗貨（第三關）',
    summary: '夾在交接底單裡的夜間開櫃登記，留下沈景澄的取貨時辰。',
    detail: '出事當夜亥時二刻：「急藥暗櫃開啟，取烈性窒息與迷魂藥粉一包。領用花押：沈景澄。」\n\n領藥時辰，恰比更夫看見他摸黑上二樓早了一刻鐘。',
  },
  ev_whistleblower_draft: {
    id: 'ev_whistleblower_draft',
    name: '未署名的檢舉信底稿',
    tag: '核心證物',
    core: true,
    icon: 'scroll',
    source: '洋樓帳房書櫃夾層',
    summary: '逐條揭露沈家商號摻假與私配毒藥的檢舉草稿，未留署名。',
    detail: '字跡清秀克制，信中所列的帳冊頁碼與「第十七號原帳」分毫不差。寫信人將沈家內帳罪證分批送往商會與官署，正是這雙看不見的手，一步步讓沈家龐大藥號徹底崩潰。',
  },
  ev_jade_clasp: {
    id: 'ev_jade_clasp',
    name: '慕白的玉扣',
    tag: '核心證物',
    core: true,
    icon: 'jade',
    source: '地下花廳開棺（第四關）',
    summary: '冰棺中紅喜服襟口緊扣著的玉扣，邊緣有一處幼時摔出的缺角。',
    detail: '這是表哥沈慕白自小貼身佩戴的玉扣，右緣那道月牙形小缺口天下無雙。\n\n冰棺裡穿著大紅喜服靜靜沉睡的人，根本不是表嫂蘇晚秋——是早已身亡的表哥沈慕白。',
  },
  ev_wanqiu_diary: {
    id: 'ev_wanqiu_diary',
    name: '晚秋的夜記',
    tag: '核心證物',
    core: true,
    icon: 'book',
    source: '地下花廳開棺（第四關）',
    summary: '壓在冰棺錦布下的手記，記下她從假死甦醒那夜的一切。',
    detail: '「假死藥效未散，我聽得見一切，身子卻如石沉海底般動彈不得。慕白以為我中了毒將死，哭著撬開我牙關，把世上僅此一瓶的百解劑全餵給了我……當夜他拿著母親的房契把父親和二房全趕出洋樓。\n\n等我終於能睜眼起身時，他已靠在冰棺旁沒了氣息。案上只剩一隻空藥瓶，和那兩顆他始終沒捨得吃的蜜餞。」',
  },

  // === 支線、輔助證物與探索道具 ===
  item_family_photo: {
    id: 'item_family_photo',
    name: '舊全家福',
    tag: '支線證物',
    core: false,
    icon: 'frame',
    source: '正廳長案茶盤下',
    summary: '反扣在茶盤下方黑框裡的老照片，可辨認沈家眾人神情。',
    detail: '前排坐著神色矜持的沈老爺與笑意溫婉卻眼底冰冷的柳清菊；後排立著清瘦的沈慕白、身著素雅嫁衣的蘇晚秋，以及眉宇浮躁的次子沈景澄。有人刻意將這張照片從牆上取下，壓在茶盤底不願再看。',
  },
  item_pharmacy_slip: {
    id: 'item_pharmacy_slip',
    name: '藥房借鑰簽',
    tag: '探索道具',
    core: false,
    icon: 'scroll',
    source: '舊全家福相框背板',
    summary: '藏在舊全家福背板裡的字簽，是晚秋留下的清秀手跡。',
    detail: '「東廊藥房備鑰，置側門門房鑰匙木格第三格。」',
  },
  item_pharmacy_key: {
    id: 'item_pharmacy_key',
    name: '東廊藥房備鑰',
    tag: '鑰匙',
    core: false,
    icon: 'key',
    source: '側門門房鑰匙木格',
    summary: '柄上刻著一枝細藥草紋的銅製備用鑰匙。',
    detail: '可開啟一樓東廊深處的沈府藥房木門。',
  },
  item_herb_codex: {
    id: 'item_herb_codex',
    name: '《百草藥經》',
    tag: '圖鑑工具',
    core: false,
    icon: 'book',
    source: '正廳書架',
    summary: '蘇家世代相傳的藥材切面與紋理辨識圖典。',
    detail: '點選畫面右上角「百草藥經」可隨時翻閱根莖、枝葉、果籽及特品篇插圖，是帳房驗貨不可或缺的依據。',
  },
  item_recipe_book: {
    id: 'item_recipe_book',
    name: '晚秋的製藥書',
    tag: '探索道具',
    core: false,
    icon: 'book',
    source: '東廊藥房書案',
    summary: '以月牙、水紋記號記載「百解劑」配伍的手抄冊。',
    detail: '書頁註記：「同紋相融，末引歸瓶，最後封籤」。末頁角落畫出藥房工作桌左腳邊的暗格木匣。\n（可帶往山下老藥鋪向掌櫃出示探問。）',
  },
  item_cracked_mortar: {
    id: 'item_cracked_mortar',
    name: '裂研缽',
    tag: '探索道具',
    core: false,
    icon: 'mortar',
    source: '東廊藥房書案',
    summary: '缽壁裂出一道深斜紋的石研缽，內殘淡青藥漬。',
    detail: '顯然是急切反覆研磨解藥時震裂的舊器。\n（可帶往山下老藥鋪向掌櫃出示探問。）',
  },
  item_old_receipt: {
    id: 'item_old_receipt',
    name: '藥鋪舊收據',
    tag: '探索線索',
    core: false,
    icon: 'scroll',
    source: '製藥書夾頁',
    summary: '印著「山麓濟仁老藥鋪」的泛黃收據，背面印章暈開。',
    detail: '拿回山下給老掌櫃核對底簿，應能查出沈家內帳對應的完整貨號。',
  },
  ev_shop_stub: {
    id: 'ev_shop_stub',
    name: '藥鋪底單（雙桂印第十七號）',
    tag: '輔助證物',
    core: false,
    icon: 'seal',
    source: '山下老藥鋪',
    summary: '老掌櫃查對舊簿抄下的關鍵貨號：「雙桂印第十七號」。',
    detail: '貨號直指沈家帳房裡那批隱秘藥料。老掌櫃另說，晚秋買這批解毒器具與藥材，從不肯記在沈家大帳上。',
  },
  item_toolset: {
    id: 'item_toolset',
    name: '製藥器具組',
    tag: '探索道具',
    core: false,
    icon: 'scale',
    source: '藥鋪殺價（第一關）',
    summary: '以 546 文實價購得的研缽、藥匙、篩網藥盞、成套小秤砝碼與藥瓶。',
    detail: '放上東廊藥房工作桌即可依記號還原百解劑樣品。',
  },
  ev_bottle_match: {
    id: 'ev_bottle_match',
    name: '原瓶籤與空瓶的對合紀錄',
    tag: '輔助證物',
    core: false,
    icon: 'bottle',
    source: '藥房還原百解劑（第二關）',
    summary: '與桌上空藥瓶頸部半截斷籤完全吻合，寫著「只留一瓶。給慕白」。',
    detail: '瓶籤正面：「只留一瓶。給慕白。藥苦，備蜜餞兩顆。」\n瓶籤背面印記：「雙桂印第十七號」。\n當年真正的百解劑始終只有那一瓶，可桌上的原瓶已經喝乾了。',
  },
  ev_return_records: {
    id: 'ev_return_records',
    name: '沈家商號的退貨記錄',
    tag: '輔助證物',
    core: false,
    icon: 'scroll',
    source: '洋樓帳房',
    summary: '各地藥行聯名退單斷交的催款函，皆註明「接獲密報查驗摻假」。',
    detail: '沈家並非單純時運不濟，而是有人拿著最致命的內帳罪證，精準打垮了沈家的根基。',
  },
  item_cellar_slip: {
    id: 'item_cellar_slip',
    name: '改往「地下花廳」的舊移交單',
    tag: '探索道具',
    core: false,
    icon: 'scroll',
    source: '洋樓帳房外櫃',
    summary: '原本寫著收件地「喜房」的舊移交單，被硃筆劃去改成「地下花廳」。',
    detail: '阿啞看見這張單子後，沉默地把一把冰冷沉重的暗鐵鑰匙留在了帳房桌上。',
  },
  item_cellar_key: {
    id: 'item_cellar_key',
    name: '地下花廳鑰匙',
    tag: '鑰匙',
    core: false,
    icon: 'key',
    source: '阿啞留在帳房桌上',
    summary: '帶著潮濕石味的沉重鐵鑰匙，可開啟後院向下的地下花廳。',
    detail: '鑰匙柄磨得發亮，顯然這段時日有人天天帶著它進出花廳。',
  },
  item_frost_ginseng: {
    id: 'item_frost_ginseng',
    name: '霜紋參',
    tag: '加試獎勵',
    core: false,
    icon: 'herb',
    source: '帳房 25 秒特殊藥材加試',
    summary: '蘇家秘藏珍稀藥材，表皮遍布銀白霜狀橫環紋。',
    detail: '帶回東廊藥房與製藥書內封籤拓印比對，可顯影晚秋藏在夾層中的一頁批註。',
  },
  ev_wanqiu_annotation: {
    id: 'ev_wanqiu_annotation',
    name: '晚秋的封籤批註',
    tag: '隱藏支線',
    core: false,
    icon: 'herb',
    source: '藥房拓印比對',
    summary: '藉霜紋參拓印顯影的密頁，寫下晚秋甘願沖喜嫁入沈家的初心。',
    detail: '「當年沈伯母為救家父而亡，這份恩情蘇家沒忘。我答應沖喜，並非為了兩家聯姻，只是想把自小護著我的慕白哥哥從藥碗裡拉出來。可惜……我算盡了藥性，卻沒算到他會把活路讓給我。」',
  },
  ev_mubai_page: {
    id: 'ev_mubai_page',
    name: '慕白衣襟藏頁',
    tag: '輔助證物',
    core: false,
    icon: 'scroll',
    source: '地下花廳開棺（第四關）',
    summary: '折在紅喜服內襟裡的最後字條，字跡發顫卻極為決絕。',
    detail: '「母親房契已驗，今夜我既逐出父親與二房，這座洋樓便再無人能害你。那瓶藥苦，記得吃我留的兩顆蜜餞。表弟若替舅舅上山，切莫說我已不在，免得二房立刻反撲。——慕白絕筆」',
  },
};

// 一般觀察筆記目錄（與證物、道具明確區分）
export const OBSERVATION_CATALOG = {
  obs_white_lanterns: {
    id: 'obs_white_lanterns',
    title: '簷下破損的白燈籠',
    place: '側門庭院',
    text: '簷下掛的仍是表嫂蘇晚秋過世時留下的白燈籠，有幾盞已被山風扯破、流蘇尚在。樓下白燈冷清，二樓喜房卻有人照看紅燭，兩者對照極不尋常。',
  },
  obs_wall_mark: {
    id: 'obs_wall_mark',
    title: '正廳牆上的方印與掛鉤',
    place: '一樓正廳',
    text: '長案正上方原掛著沈家全家福，如今只剩銅鉤與一塊泛白方印。相框並未離開正廳太遠，值得細查長案四周。',
  },
  obs_plaque_seal: {
    id: 'obs_plaque_seal',
    title: '沈家藥號匾上的雙桂印記',
    place: '一樓正廳',
    text: '正廳高懸的沈家藥號老匾左下角刻著「雙桂印記」，日後可與藥鋪舊底單及帳房冊子封面互相核對。',
  },
  obs_red_glow: {
    id: 'obs_red_glow',
    title: '喜房門縫透出的紅燭光',
    place: '二樓走廊',
    text: '厚重喜房木門從裡頭死死閂住，門底卻始終透出溫暖搖曳的紅燭光——屋裡確實一直有人在照看這盞燈，只是點燭人的身分還無法確認。',
  },
  obs_coffin_robe: {
    id: 'obs_coffin_robe',
    title: '冰棺縫隙露出的紅喜服',
    place: '地下花廳',
    text: '玻璃棺蓋抬起半寸即卡死，透過霜霧只見裡頭一角金線暗繡的大紅喜服，尚須解開三枚花紋盤才能驗明棺中人身分。',
  },
};

// 《百草藥經》圖鑑資料
export const HERB_CODEX_ENTRIES = [
  {
    id: 'h_ginger', name: '老薑塊', category: 'root', categoryName: '根莖',
    trait: '肥厚不規則塊狀，橫切面見同心環與細纖維點，頂端帶凸起芽眼。',
    svg: `<svg viewBox="0 0 100 100"><path d="M22,62 C18,45 34,34 46,40 C52,26 70,26 74,40 C86,44 86,62 72,68 C62,74 34,76 22,62 Z" fill="#b89258" stroke="#593f1f" stroke-width="3"/><circle cx="44" cy="54" r="10" fill="#dfc48c" stroke="#7d5c2e" stroke-width="2"/><circle cx="44" cy="54" r="4" fill="none" stroke="#99733c" stroke-width="1.5" stroke-dasharray="2 2"/><circle cx="66" cy="34" r="4" fill="#6b4e27"/><circle cx="30" cy="44" r="3.5" fill="#6b4e27"/></svg>`,
  },
  {
    id: 'h_polygonatum', name: '黃精節', category: 'root', categoryName: '根莖',
    trait: '串珠狀肉質橫走根莖，明顯一節節環紋收束，圓盤狀凹陷芽痕。',
    svg: `<svg viewBox="0 0 100 100"><path d="M14,56 Q28,38 42,50 Q56,36 70,48 Q84,38 88,54 Q82,70 68,62 Q54,72 40,62 Q24,72 14,56 Z" fill="#a87d45" stroke="#4f3619" stroke-width="3"/><line x1="41" y1="48" x2="41" y2="63" stroke="#5c3f1d" stroke-width="2.5"/><line x1="69" y1="47" x2="69" y2="63" stroke="#5c3f1d" stroke-width="2.5"/><circle cx="28" cy="53" r="4" fill="#d9ba80" stroke="#5c3f1d" stroke-width="1.5"/><circle cx="55" cy="52" r="4" fill="#d9ba80" stroke="#5c3f1d" stroke-width="1.5"/></svg>`,
  },
  {
    id: 'h_qingmu', name: '青木根', category: 'root', categoryName: '根莖',
    trait: '細長彎曲主根下伸分叉鬚根，斜切面呈淡黃木質放射紋。',
    svg: `<svg viewBox="0 0 100 100"><path d="M46,16 C42,38 54,50 48,78 M48,46 C34,58 28,68 20,82 M50,52 C64,62 72,72 80,84 M44,62 L36,86" fill="none" stroke="#8c673c" stroke-width="6" stroke-linecap="round"/><ellipse cx="46" cy="18" rx="9" ry="5" fill="#dfd0a8" stroke="#593f1f" stroke-width="2"/><path d="M41,18 L51,18 M46,14 L46,22" stroke="#8c673c" stroke-width="1.2"/></svg>`,
  },
  {
    id: 'h_silverleaf', name: '銀背葉', category: 'leaf', categoryName: '枝葉',
    trait: '長橢圓單葉，主脈挺直、側脈羽狀對稱，葉背泛淡銀灰絨澤。',
    svg: `<svg viewBox="0 0 100 100"><path d="M22,78 C24,40 46,18 78,20 C76,54 56,76 22,78 Z" fill="#6f8778" stroke="#2f4237" stroke-width="3"/><path d="M16,84 L74,24" stroke="#c8d6cc" stroke-width="2.5"/><path d="M36,64 L32,48 M48,52 L44,36 M60,40 L56,28 M36,64 L52,62 M48,52 L64,48" stroke="#c8d6cc" stroke-width="1.5"/></svg>`,
  },
  {
    id: 'h_mugwort', name: '苦艾枝', category: 'leaf', categoryName: '枝葉',
    trait: '細木質莖梗上著生羽狀深裂對生葉片，枝梢略帶灰青霜感。',
    svg: `<svg viewBox="0 0 100 100"><path d="M50,86 L50,18" stroke="#4f6148" stroke-width="3.5"/><path d="M50,66 C34,64 26,56 20,48 C30,50 40,54 50,58 Z" fill="#5e7a56" stroke="#2d4029" stroke-width="2"/><path d="M50,66 C66,64 74,56 80,48 C70,50 60,54 50,58 Z" fill="#5e7a56" stroke="#2d4029" stroke-width="2"/><path d="M50,46 C36,42 30,34 26,26 C35,28 43,34 50,38 Z" fill="#6e8c65" stroke="#2d4029" stroke-width="2"/><path d="M50,46 C64,42 70,34 74,26 C65,28 57,34 50,38 Z" fill="#6e8c65" stroke="#2d4029" stroke-width="2"/></svg>`,
  },
  {
    id: 'h_tender_tip', name: '斷腸嫩梢', category: 'leaf', categoryName: '枝葉',
    trait: '三出複葉帶細密鋸齒葉緣，葉柄微紅，網狀細脈清晰。',
    svg: `<svg viewBox="0 0 100 100"><path d="M50,86 L50,52" stroke="#7d443c" stroke-width="3"/><path d="M50,54 C40,38 42,22 50,14 C58,22 60,38 50,54 Z" fill="#4f6e49" stroke="#243820" stroke-width="2.2"/><path d="M48,58 C30,56 18,48 16,36 C30,36 42,44 48,58 Z" fill="#5b7d54" stroke="#243820" stroke-width="2.2"/><path d="M52,58 C70,56 82,48 84,36 C70,36 58,44 52,58 Z" fill="#5b7d54" stroke="#243820" stroke-width="2.2"/><line x1="50" y1="50" x2="50" y2="20" stroke="#9db897" stroke-width="1.4"/></svg>`,
  },
  {
    id: 'h_blackseed', name: '烏殼籽', category: 'seed', categoryName: '果籽',
    trait: '水滴狀烏黑硬殼種籽，表面光亮微帶縱棱，尖端有淺色種臍。',
    svg: `<svg viewBox="0 0 100 100"><path d="M50,18 C68,36 74,62 64,76 C56,86 44,86 36,76 C26,62 32,36 50,18 Z" fill="#2c292b" stroke="#7a7068" stroke-width="2.5"/><path d="M43,34 Q38,54 44,72" fill="none" stroke="#666066" stroke-width="2"/><ellipse cx="50" cy="24" rx="4" ry="2.5" fill="#d9c79e"/></svg>`,
  },
  {
    id: 'h_cardamom', name: '紅砂仁', category: 'seed', categoryName: '果籽',
    trait: '三稜卵圓乾果莢，殼裂處露出密聚紅褐色多角籽粒。',
    svg: `<svg viewBox="0 0 100 100"><ellipse cx="50" cy="52" rx="28" ry="34" fill="#8f4a32" stroke="#472114" stroke-width="3"/><path d="M50,18 C40,38 40,66 50,86 M50,18 C62,38 62,66 50,86" fill="none" stroke="#592919" stroke-width="2"/><ellipse cx="50" cy="52" rx="10" ry="18" fill="#521d12"/><circle cx="48" cy="44" r="3.5" fill="#c76846"/><circle cx="53" cy="52" r="3.5" fill="#c76846"/><circle cx="48" cy="60" r="3.5" fill="#c76846"/></svg>`,
  },
  {
    id: 'h_whitekernel', name: '白霜仁', category: 'seed', categoryName: '果籽',
    trait: '扁圓薄脆淡象牙果殼，內裹雙瓣仁核，頂部一點深褐臍紋。',
    svg: `<svg viewBox="0 0 100 100"><circle cx="50" cy="52" r="28" fill="#dfd5ba" stroke="#7a6d52" stroke-width="3"/><path d="M50,24 L50,80" stroke="#9e8e6e" stroke-width="2" stroke-dasharray="4 3"/><circle cx="50" cy="28" r="4" fill="#5c462b"/><path d="M36,42 Q42,54 36,64 M64,42 Q58,54 64,64" fill="none" stroke="#b5a684" stroke-width="2"/></svg>`,
  },
];

export const SPECIAL_HERB_ENTRIES = [
  {
    id: 'sp_frost_ginseng', name: '霜紋參',
    trait: '主參微彎如人形，表皮遍布細密銀白「霜狀橫環紋」，參蘆頭緊實。',
    svg: `<svg viewBox="0 0 100 100"><path d="M48,18 C44,32 42,48 44,62 L32,84 M48,60 L62,84 M44,40 L26,48 M54,42 L72,48" fill="none" stroke="#c9b489" stroke-width="9" stroke-linecap="round"/><path d="M44,28 L54,28 M42,36 L55,36 M42,45 L55,45 M43,54 L54,54" stroke="#f5f8fa" stroke-width="2.2"/><circle cx="48" cy="15" r="4.5" fill="#8f7852"/></svg>`,
  },
  {
    id: 'sp_wither_root', name: '枯節根',
    trait: '焦褐扭曲乾枯老根，節瘤突出呈裂痂狀，斷口暗沉無白紋。',
    svg: `<svg viewBox="0 0 100 100"><path d="M24,78 C32,60 40,56 46,42 C52,28 66,24 78,20" fill="none" stroke="#5c4028" stroke-width="11" stroke-linecap="round"/><circle cx="40" cy="54" r="9" fill="#472f1c" stroke="#2e1d10" stroke-width="2"/><circle cx="58" cy="32" r="8" fill="#472f1c" stroke="#2e1d10" stroke-width="2"/><path d="M36,52 L44,56 M55,30 L61,34" stroke="#856042" stroke-width="2"/></svg>`,
  },
  {
    id: 'sp_stone_fruit', name: '石紋果',
    trait: '灰青堅硬球果，表面布滿不規則裂石紋路，敲擊如石子作響。',
    svg: `<svg viewBox="0 0 100 100"><circle cx="50" cy="52" r="30" fill="#778280" stroke="#3c4544" stroke-width="3"/><path d="M30,42 L46,48 L56,34 M46,48 L52,66 L70,58 M34,64 L52,66" fill="none" stroke="#363e3d" stroke-width="2.2"/><path d="M32,44 L45,49 L55,36" fill="none" stroke="#adb8b6" stroke-width="1.2"/></svg>`,
  },
];

// 第一關｜正廳找碴 3 處精準座標（對應 2K Flow 油畫 bg_hall_memory.jpg / bg_hall_now.jpg）
export const STAGE1_DIFFS = [
  { id: 'diff_lantern', label: '簷下第二盞白燈籠破損（流蘇仍在）', xPct: 14.5, yPct: 39.2, rPct: 6.5 },
  { id: 'diff_portrait', label: '長案上方全家福消失，只留掛鉤與方印', xPct: 58.1, yPct: 37.4, rPct: 11.5 },
  { id: 'diff_teatray', label: '長案右端茶盤被黑框墊高，露出一截麻繩', xPct: 70.7, yPct: 58.1, rPct: 9.0 },
];

export const STAGE2_ITEMS = [
  { id: 'mortar', name: '石研缽', rule: '原價 100 文，先漲兩成，再打八折', answer: 96 },
  { id: 'spoons', name: '藥匙（兩支）', rule: '每支 80 文，第二支半價', answer: 120 },
  { id: 'sieve_cup', name: '篩網與藥盞', rule: '篩網 55 文、藥盞 45 文', answer: 100 },
  { id: 'scale_set', name: '小秤與砝碼', rule: '小秤 95 文、砝碼 65 文，成套 140 文（選較便宜的買法）', answer: 140 },
  { id: 'bottles', name: '藥瓶（兩只）', rule: '每只 50 文，買兩只合計減 10 文', answer: 90 },
];

export const STAGE3_MATERIALS = {
  mat_mist_leaf: { id: 'mat_mist_leaf', name: '霧葉', symbol: '月牙紋', symbolMark: '☽' },
  mat_white_star: { id: 'mat_white_star', name: '白星籽', symbol: '月牙紋', symbolMark: '☽' },
  mat_blue_stone: { id: 'mat_blue_stone', name: '青紋石', symbol: '水紋', symbolMark: '〰' },
  mat_amber_bead: { id: 'mat_amber_bead', name: '琥珀珠', symbol: '水紋', symbolMark: '〰' },
  mat_seal_label: { id: 'mat_seal_label', name: '定方封籤', symbol: '定方印', symbolMark: '✦' },
  mid_powder: { id: 'mid_powder', name: '初成藥末', symbol: '合劑紋', symbolMark: '◎' },
  mid_catalyst: { id: 'mid_catalyst', name: '澄清藥引', symbol: '合劑紋', symbolMark: '◎' },
  mid_unsealed: { id: 'mid_unsealed', name: '未封的百解劑', symbol: '待封口', symbolMark: '✦' },
  final_antidote: { id: 'final_antidote', name: '完整百解劑還原樣品', symbol: '還原完成', symbolMark: '★' },
};

export const STAGE3_RECIPES = [
  { pair: ['mat_mist_leaf', 'mat_white_star'], result: 'mid_powder' },
  { pair: ['mat_blue_stone', 'mat_amber_bead'], result: 'mid_catalyst' },
  { pair: ['mid_powder', 'mid_catalyst'], result: 'mid_unsealed' },
  { pair: ['mid_unsealed', 'mat_seal_label'], result: 'final_antidote' },
];

export const STAGE5_CLUES = [
  {
    id: 'clue_pillow',
    spot: '棺頭旁牆龕的瓷枕',
    motif: '雙桂',
    xPct: 23,
    yPct: 54,
    desc: '伸手拭去冷霧，青釉瓷枕枕面陰刻著兩枝並蒂桂花，對準冰棺棺頭的卡榫。記下花紋：【雙桂】。',
  },
  {
    id: 'clue_silk',
    spot: '冰棺側面紅錦摺痕下的繡花',
    motif: '海棠',
    xPct: 51,
    yPct: 62,
    desc: '借著氣窗微光從側面細看，那角大紅喜服的摺痕深處，金線暗繡著一朵垂絲海棠，對應棺座正中。記下花紋：【海棠】。',
  },
  {
    id: 'clue_tiles',
    spot: '棺尾矮凳下的移棺圖與地磚',
    motif: '彎月',
    xPct: 79,
    yPct: 80,
    desc: '輕挪棺尾那只暗木矮凳，底下青磚刻著當夜移棺的方位線，線尾收束成一彎冷月，對應棺尾。記下花紋：【彎月】。',
  },
];

export const STAGE5_MOTIFS = ['雙桂', '海棠', '彎月', '青蓮', '祥雲', '竹節'];
export const STAGE5_SOLUTION = ['雙桂', '海棠', '彎月'];

export const STAGE6_BOARDS = [
  {
    id: 'board_soup',
    title: '一、十年的補湯',
    question: '沈慕白並非天生體弱。是誰長年在他補湯裡下毒，又有誰在背後默許？請接起四件關鍵證物。',
    required: ['ev_medical_record', 'ev_delivery_log', 'ev_handover_slip', 'ev_ledger_17'],
  },
  {
    id: 'board_night',
    title: '二、晚秋出事那夜',
    question: '沈景澄堅稱只在白天探望過大嫂。當夜究竟是誰暗中換湯下藥？請接起四件關鍵證物。',
    required: ['ev_watchman_log', 'ev_meal_log', 'ev_wanqiu_notes', 'ev_night_addendum'],
  },
  {
    id: 'board_who',
    title: '三、誰留在洋樓',
    question: '冰棺裡究竟躺著誰？二樓喜房門下遞出紙條、又讓沈家商號崩盤的人到底是誰？請接起四件關鍵證物。',
    required: ['ev_jade_clasp', 'ev_wanqiu_diary', 'ev_bridal_note', 'ev_whistleblower_draft'],
  },
];

// ==========================================================
// 深度劇情腳本：序章（含章節幕卡、人物交鋒、互動選項）
// ==========================================================
export const PROLOGUE_SCRIPT = [
  {
    scene: 'title',
    chapterCard: { num: '序章', title: '側門入山', sub: '白燈籠掛滿飛簷，唯獨二樓喜房紅燭不滅' },
    speaker: 'narrator',
    text: '秋末的一場寒雨，把昔日風光無限的沈家藥號淋得一敗塗地。退貨單像雪片般壓垮商號，不過兩個月，沈家便債臺高築，連城裡的宅邸都抵了出去。',
  },
  {
    scene: 'title',
    speaker: 'qingju',
    voice: 'assets/voices/qingju_01.mp3',
    text: '「舅老爺，您評評理……老爺一輩子心血全砸在藥號裡，如今連個落腳處都沒了。半山腰那座洋樓空著也是空著，慕白那孩子打小就心軟聽話，就算一時在氣頭上，難道真忍心看親爹淋雨嗎？」',
  },
  {
    scene: 'title',
    speaker: 'father',
    voice: 'assets/voices/father_01.mp3',
    text: '（沈老爺低咳一聲，眼角微垂，語氣卻仍帶著幾分家主的矜持）「當夜不過是一場父子誤會。只要舅兄肯替我們說句公道話，讓慕白開門，沈家還是一家人。」',
  },
  {
    scene: 'title',
    speaker: 'uncle',
    voice: 'assets/voices/uncle_01.mp3',
    text: '（父親放下青瓷茶盞，目光冷得像階前秋水）「沈老弟，當年你靠亡妹娘家的本錢起家，我一直沒多嘴。可半山那座洋樓，是亡妹白紙黑字留給慕白的陪嫁房契。能不能進門，得由慕白親口點頭。」',
  },
  {
    scene: 'title',
    speaker: 'narrator',
    text: '沈老爺與柳清菊灰頭土臉離開後，書房裡靜得只剩簷前滴水聲。父親望著窗外陰沉的山色，長嘆了一口氣。',
  },
  {
    scene: 'title',
    speaker: 'uncle',
    voice: 'assets/voices/uncle_02.mp3',
    text: '「我始終放心不下你表哥。他打小沒了娘，柳清菊嘴上句句順著他、天天送補湯，把他哄得以為自己天生體弱，連句重話都捨不得說。我怕他一人在沈家孤立無援，才託人借『沖喜』之名，把世醫蘇家的女兒晚秋娶進門照料他……」',
  },
  {
    scene: 'title',
    speaker: 'uncle',
    sfx: 'clue',
    voice: 'assets/voices/uncle_03.mp3',
    text: '（父親將一把微涼的暗鐵鑰匙放進你掌心）「誰料晚秋竟走得那麼突然，慕白當夜更是破天荒拿著房契把親爹和二房全趕了出去，此後音訊全無。你拿著側門鑰匙先上山看看表哥還好不好——若他不願見那一家子，誰也別想逼他開門。」',
  },
  {
    scene: 'courtyard',
    sfx: 'creak',
    speaker: 'narrator',
    text: '暮色漫過松林，你獨自走上濕滑山道，轉動鑰匙推開沈家洋樓的鐵製側門。鐵鏈摩擦聲在寂靜的院落裡格外刺耳。',
  },
  {
    scene: 'courtyard',
    speaker: 'narrator',
    text: '冷霧順著石階爬上廊柱。抬眼望去，洋樓簷下竟還掛著當年表嫂蘇晚秋過世時的白燈籠——紙面泛黃，其中幾盞早已被山風撕破，只剩灰白流蘇在夜風裡孤零零地晃著。',
  },
  {
    scene: 'courtyard',
    speaker: 'aya',
    text: '（左側門房的微光動了動，一個身穿粗布青衫的精瘦男子提著油燈迎出來。是多年照看屋子的阿啞。他看見你，並未露出半分驚訝，只垂眼微微欠身，卻沒有帶你去客房安頓的意思。）',
    choices: [
      {
        label: '「阿啞，表哥這陣子身子還好嗎？」',
        reply: [
          { speaker: 'aya', text: '（阿啞沒有張口，也沒有替屋裡人傳話。他只將手裡那盞昏黃油燈微微抬高，目光落在二樓緊閉的木窗上——那扇窗後，正透著一抹與滿院白燈截然不同的濃紅微光。）' },
        ],
      },
      {
        label: '「表嫂都過世這麼久了，簷下怎麼還掛著白燈籠？」',
        reply: [
          { speaker: 'aya', text: '（阿啞順著你的視線望了眼那盞破損的白燈籠，指節在燈柄上微微收緊，隨即沉默轉身，提燈指向通往二樓的木梯。）' },
        ],
      },
    ],
  },
  {
    scene: 'bridal',
    speaker: 'narrator',
    text: '木梯踩起來發出低沉的呻吟。二樓走廊盡頭，那間喜房的雕花木門上竟還貼著褪色的大紅「囍」字。木門從裡頭死死閂住，門縫底下卻淌出一道溫熱而詭異的紅燭光。',
  },
  {
    scene: 'bridal',
    sfx: 'knock',
    speaker: 'player',
    voice: 'assets/voices/player_01.mp3',
    text: '「慕白表哥，是我。父親實在放心不下，叫我趁雨勢未大先上山看看你……表哥，你開開門，咱們兄弟說幾句話吧？」',
  },
  {
    scene: 'bridal',
    sfx: 'paper',
    speaker: 'narrator',
    text: '門後靜得像一口深井，聽不見半聲咳嗽，也聽不見腳步。過了足足十息，一張折得方正的宣紙條，無聲無息地從那道紅光門縫底下滑了出來。',
  },
  {
    scene: 'bridal',
    speaker: 'narrator',
    isLetter: true,
    text: '「舅舅的心意，我領了。\n我很好。你回去，叫他放心。\n父親和二娘的事，明早再談。\n—— 慕白」',
  },
  {
    scene: 'bridal',
    speaker: 'player',
    text: '墨跡還沒乾透……屋裡明明有人守著長明紅燭，表哥為何連門也不開、連一句話也不肯親口說？明早沈老爺與二娘就要上山要答覆了，今晚，我絕不能糊裡糊塗下山。',
  },
];

// 各場景「首次踏入」的沉浸式劇情過場（只播放一次，讓每個新場景都有劇本殺章節感）
export const ROOM_INTRO_SCRIPTS = {
  hall: [
    {
      scene: 'hall',
      speaker: 'narrator',
      text: '推門步入一樓正廳，迎面是一股久未生火的涼氣。昔日沈家高朋滿座的紅木長案如今落滿微塵，唯獨長案正上方那片青灰粉牆格外刺眼——當年端端正正掛著沈家全家福的地方，如今空空蕩蕩，只剩一枚冷清的銅鉤與淺淺方印。',
    },
    {
      scene: 'hall',
      speaker: 'player',
      text: '我記得上回隨父親來作客時，這廳裡不是這副模樣……走近點看看，究竟少了什麼，又動了什麼。',
    },
  ],
  pharmacy: [
    {
      scene: 'pharmacy',
      chapterCard: { num: '其一', title: '藥香與補湯', sub: '東廊藥房裡，藏著十年未癒的真正病根' },
      speaker: 'narrator',
      sfx: 'creak',
      text: '銅鑰匙旋開門鎖，一股沉鬱微苦的陳年草藥氣息頓時撲面而來。靠牆的高大百子藥櫃安靜矗立，書案油燈旁散落著醫案、藥簿，還有一只震裂了口子的石研缽。',
    },
    {
      scene: 'pharmacy',
      speaker: 'player',
      text: '表嫂蘇晚秋出身行醫世家，嫁進沈家後幾乎大半時間都守在這間藥房裡。書案上這些冊子，定然留著她生前最後查到的事。',
    },
  ],
  shop: [
    {
      scene: 'shop',
      speaker: 'narrator',
      sfx: 'abacus',
      text: '沿著濕滑山徑下到山麓，夜霧深處唯獨「濟仁老藥鋪」還懸著一盞暖黃油燈。剛掀開布簾，算盤珠子清脆一響，戴著圓框老花鏡的老掌櫃從櫃台後抬起眼，目光溫和裡帶著老商人的精明。',
    },
    {
      scene: 'shop',
      speaker: 'shopkeeper',
      voice: 'assets/voices/shop_01.mp3',
      text: '「這麼晚一身山霧氣……少爺是從半山腰沈家洋樓下來的吧？唉，沈家藥號風光了半輩子，這兩個月竟說垮就垮，街坊都說邪門得很。您今夜上門，是要照方抓藥，還是替洋樓裡那位打聽舊事？」',
    },
  ],
  accounting: [
    {
      scene: 'accounting',
      chapterCard: { num: '其二', title: '雙桂第十七號', sub: '對外寫作尋常藥材，內帳卻沾著十年寒意' },
      speaker: 'narrator',
      text: '洋樓帳房裡滿架藍皮線裝帳冊泛著舊紙味。然而令你心頭一震的是，書案右側竟已整齊擺好三只竹編篩盤與一疊交接單，彷彿屋裡一直有人在等一個肯替表哥翻出內帳的親人。',
    },
    {
      scene: 'accounting',
      speaker: 'aya',
      text: '（回頭望去，阿啞正靜靜立在門框暗影裡，對著桌上那三只竹盤微微點了一下頭，隨後無聲退開半步，替你把住門口。）',
    },
  ],
  cellar: [
    {
      scene: 'cellar',
      chapterCard: { num: '其三', title: '冰棺寒霧', sub: '寒氣漫過青磚，玻璃蓋下露出一角大紅喜服' },
      speaker: 'narrator',
      sfx: 'creak',
      text: '暗鐵鑰匙轉動生鏽鎖芯，厚重地下石門緩緩洞開，一陣刺骨白霧瞬間貼著腳踝漫了出來。',
    },
    {
      scene: 'cellar',
      sfx: 'heartbeat',
      speaker: 'narrator',
      text: '冷月從高處鐵柵窗斜斜瀉落，正好照在花廳正中那口雕花寒冰棺上。玻璃棺蓋不知被誰撬開半寸便死死卡住，透過結霜的玻璃縫隙，只隱約看見裡頭一角以金線暗繡的大紅喜服……',
    },
    {
      scene: 'cellar',
      speaker: 'player',
      text: '（呼吸在冷空氣裡凝成白霧）為什麼要把停靈的冰棺悄悄移到地下花廳？棺座這三枚卡榫……又在藏著什麼人？',
    },
  ],
};
