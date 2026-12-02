/* 三國演義閱讀檢測：階段一擴充資料與 API（人物小傳、百寶匣、詩箋、人物評點、課堂抽卡） */

var ASSET_CDN = 'https://raw.githubusercontent.com/s90194yeu-collab/sanguo-reading-quiz/main/assets/';
var GLB_TREASURES = ['guandao', 'spear', 'twinsword', 'halberd', 'sevenstar', 'redhare', 'seal', 'woodenox', 'crossbow', 'featherfan'];
var PORTRAIT_SLUGS = {
  '劉備': 'liubei', '關羽': 'guanyu', '張飛': 'zhangfei', '諸葛亮': 'zhugeliang',
  '曹操': 'caocao', '孫權': 'sunquan', '趙雲': 'zhaoyun', '周瑜': 'zhouyu',
  '呂布': 'lubu', '司馬懿': 'simayi', '貂蟬': 'diaochan', '董卓': 'dongzhuo',
  '袁紹': 'yuanshao', '孫策': 'sunce', '荀彧': 'xunyu', '郭嘉': 'guojia',
  '張遼': 'zhangliao', '夏侯惇': 'xiahoudun', '許褚': 'xuchu', '馬超': 'machao',
  '黃忠': 'huangzhong', '魯肅': 'lusu', '呂蒙': 'lumeng', '陸遜': 'luxun'
};
function defaultAvatar_(name) { return PORTRAIT_SLUGS[name] ? (ASSET_CDN + 'portraits/' + PORTRAIT_SLUGS[name] + '.webp') : ''; }
function glbUrl_(v) {
  v = str_(v); if (!v) return '';
  if (/^[a-z0-9_-]+\.glb$/i.test(v)) return ASSET_CDN + 'models/' + v;
  return v;
}
function loreAvatars_() {
  var m = {};
  (loreData_().bios || []).forEach(function (b) { if (b.avatar) m[b.name] = b.avatar; });
  return m;
}

var LORE_SEED = {
  bios: [
    {
      name: '劉備', style: '字玄德・漢昭烈帝',
      quote: '勿以惡小而為之，勿以善小而不為。惟賢惟德，能服於人。',
      role: '以「仁義」與「漢室宗親」號召天下，歷經半生漂泊終成蜀漢基業。',
      stages: [
        [1, '桃園結義', '織席販履起家，見黃巾亂世與關羽、張飛於桃園結義，立誓上報國家、下安黎庶。'],
        [21, '煮酒論英雄', '寄身許都種菜韜光，面對曹操「今天下英雄，惟使君與操耳」的試探，藉雷聲掩飾驚色。'],
        [37, '三顧茅廬', '年近半百仍三度冒雪拜訪隆中，以誠意請出諸葛亮，確立《隆中對》跨有荊益之略。'],
        [65, '入主益州', '歷經赤壁、借荊州與西川苦戰，終於取得巴蜀根據地，奠定三分天下之局。'],
        [85, '白帝託孤', '為報關羽之仇東征夷陵慘敗，病危於白帝城將幼主劉禪與軍國大政全權託付諸葛亮。']
      ],
      history: '正史《三國志》稱劉備「弘毅寬厚，知人待士」，年輕時好交遊豪俠、不甚樂讀書；小說強化其哭泣與仁厚形象，並把不少戰略決策歸功於諸葛亮，其實入川與漢中大戰多由劉備親自主導。',
      avatar: ''
    },
    {
      name: '關羽', style: '字雲長・漢壽亭侯',
      quote: '玉可碎而不可改其白，竹可焚而不可毀其節。',
      role: '萬人敵名將與忠義化身，威震華夏卻亦因剛傲埋下失荊州之禍。',
      stages: [
        [1, '結義起兵', '身長九尺、髯長二尺，面如重棗，於涿郡結識劉備、張飛，從此誓死追隨。'],
        [5, '溫酒斬華雄', '以馬弓手身分請戰汜水關，曹操親斟熱酒壯行，酒尚溫而提華雄首級歸營。'],
        [27, '千里走單騎', '身在曹營心在漢，封金掛印、護送二嫂過五關斬六將，千里尋兄重聚古城。'],
        [66, '單刀赴會', '面對東吳索還荊州之局，僅攜親隨渡江赴魯肅宴席，氣勢壓倒江東群臣。'],
        [77, '水淹七軍與麥城殞落', '襄樊之戰水淹于禁七軍威震華夏，然因輕忽東吳呂蒙白衣渡江，終敗走麥城殉節。']
      ],
      history: '正史中斬華雄者為孫堅部將，並無「溫酒斬華雄」與「過五關斬六將」；但關羽確曾於白馬坡萬眾之中刺死顏良，且「掛印封金」辭別曹操、水淹七軍威震華夏皆為史實。',
      avatar: ''
    },
    {
      name: '張飛', style: '字翼德・車騎將軍',
      quote: '燕人張翼德在此！誰敢來決死戰？',
      role: '勇猛暴烈卻粗中有細的猛將，忠肝義膽，惜因鞭笞部下而遇害。',
      stages: [
        [1, '桃園三弟', '豹頭環眼、燕頷虎鬚，賣酒屠豬卻仗義疏財，變賣家產資助義軍起兵。'],
        [2, '怒鞭督郵', '見督郵索賄刁難劉備，怒將其綁於馬樁以柳條痛打，展現嫉惡如仇性格。'],
        [42, '長坂坡喝退曹軍', '率二十騎據水斷橋，大喝三聲嚇破夏侯傑膽，疑兵之計阻擋曹操大軍追擊。'],
        [63, '義釋嚴顏', '入川攻巴郡時以計智擒老將嚴顏，敬其忠勇親自鬆綁禮待，一路望風歸降。'],
        [81, '閬中遇刺', '聞關羽遇害日夜痛飲鞭打士卒，為部將范疆、張達所害，遺憾未能同伐東吳。']
      ],
      history: '正史《三國志》記載鞭打督郵者實為劉備本人；而張飛不僅勇冠三軍，史稱其「愛敬君子而不恤小人」，長坂坡斷橋退敵、義釋嚴顏皆有史實根據，且歷史上張飛並非只會蠻幹，宕渠大破張郃極具將才。',
      avatar: ''
    },
    {
      name: '諸葛亮', style: '字孔明・臥龍・武鄉侯',
      quote: '鞠躬盡瘁，死而後已。',
      role: '智慧與忠誠的象徵，一生致力興復漢室，六出祁山燃盡生命。',
      stages: [
        [38, '隆中定三分', '年僅二十七歲於茅廬分析天下大勢，提出先取荊益、聯吳抗曹的《隆中對》。'],
        [43, '舌戰群儒與借東風', '出使江東力排眾議促成孫劉聯盟，並以草船借箭、借東風助火燒赤壁。'],
        [87, '七擒孟獲', '平定南中叛亂，採「攻心為上」策略七擒七縱孟獲，使南疆心悅誠服。'],
        [95, '空城計與揮淚斬馬謖', '街亭失守後於西城彈琴退司馬懿，回漢中後忍痛依法處斬愛將馬謖並自貶三級。'],
        [104, '秋風五丈原', '連年北伐積勞成疾，於五丈原禳星不成病逝軍中，臨終仍布死諸葛走生仲達之計。']
      ],
      history: '魯迅評演義「狀諸葛之多智而近妖」：借東風、草船借箭（原型屬孫權）、空城計（原型見郭沖故事且史家多疑）多為藝術加工；正史中諸葛亮最卓越的是治國理政、法度嚴明、公忠體國，「治戎為長，奇謀為短」。',
      avatar: ''
    },
    {
      name: '曹操', style: '字孟德・魏武帝',
      quote: '寧教我負天下人，休教天下人負我。',
      role: '亂世梟雄與傑出政治家、軍事家、詩人，兼具雄才大略與多疑權謀。',
      stages: [
        [4, '獻刀刺董與誤殺呂伯奢', '借七星寶刀行刺董卓未遂逃亡，途中因多疑錯殺呂伯奢一家，喊出千古名言。'],
        [30, '官渡以少勝多', '聽從許攸之計夜襲烏巢糧倉，以弱勝強擊潰袁紹，奠定統一北方大局。'],
        [48, '橫槊賦詩', '率大軍南下長江，月夜宴飲賦〈短歌行〉抒發求賢一統之志，隨後遭赤壁火攻大敗。'],
        [68, '進爵魏王', '平定關中、漢中威勢日盛，進位魏王，確立曹魏政權根基。'],
        [78, '洛陽病逝', '頭風劇發疑華佗欲害己而殺之，臨終分香賣履、叮囑諸子，結束波瀾壯闊一生。']
      ],
      history: '正史《三國志》高度評價曹操為「非常之人，超世之傑」，屯田養民、唯才是舉、建安文學領袖皆為真實；演義立場偏向尊劉貶曹，將其奸詐多疑一面戲劇化放大。',
      avatar: ''
    },
    {
      name: '孫權', style: '字仲謀・吳大帝',
      quote: '生子當如孫仲謀！',
      role: '十八歲承繼江東基業，善於權衡時局與用人，在曹劉夾縫中稱帝東南。',
      stages: [
        [29, '碧眼紫髯承大業', '兄長孫策遇刺臨終託付江東，孫權以「內事不決問張昭，外事不決問周瑜」穩住局勢。'],
        [44, '拔劍砍案決計抗曹', '面對曹操八十萬大軍壓境與朝臣主降聲浪，拔劍砍去奏案一角，拜周瑜為大都督抗曹。'],
        [61, '合淝苦戰與守江東', '多次與曹軍於濡須口、合淝對峙，獲曹操「生子當如孫仲謀」之嘆。'],
        [75, '聯曹襲取荊州', '任用呂蒙白衣渡江奪回荊州，展現以江東利益為先的務實外交手腕。'],
        [98, '武昌稱帝', '歷經夷陵勝局後正式稱帝建國號吳，定都建業，晚年卻陷儲位之爭。']
      ],
      history: '正史中孫權是極具政治手腕的守成之主，草船借箭的原型正是建安十八年濡須之戰孫權親自乘輕舟觀曹營而歸；其晚年因二宮之爭與多疑殺戮，致使東吳國勢轉衰。',
      avatar: ''
    },
    {
      name: '趙雲', style: '字子龍・常山趙子龍',
      quote: '子龍一身都是膽也！',
      role: '忠勇兼備、膽大心細的常勝將軍，智勇俱全且深明大義。',
      stages: [
        [7, '磐河初顯威名', '本屬公孫瓚帳下，白袍銀槍於磐河救主，初逢劉備即深為敬慕。'],
        [41, '長坂坡七進七出', '於百萬曹軍中懷抱幼主阿斗衝殺突圍，斬曹營名將五十餘員，震動曹操。'],
        [55, '錦囊護主歸荊州', '陪劉備赴東吳成親，依諸葛亮三道錦囊見機行事，安全護送劉備夫婦返荊。'],
        [71, '漢水空營計', '於漢水以寡敵眾救出黃忠，大開營門偃旗息鼓退曹軍，獲劉備讚「一身都是膽」。'],
        [92, '鳳鳴山力斬五將', '七旬高齡仍隨諸葛亮北伐，於鳳鳴山連斬韓德父子五人，老當益壯。']
      ],
      history: '正史中趙雲以謹慎忠直著稱，長坂坡確實保護甘夫人與阿斗脫險，漢水空營退曹亦見《趙雲別傳》；此外趙雲在正史中更具政治遠見，曾勸劉備還田於民、勸阻東征伐吳。',
      avatar: ''
    },
    {
      name: '周瑜', style: '字公瑾・美周郎',
      quote: '既生瑜，何生亮！',
      role: '風度翩翩的江東儒將，精通音律與水戰，赤壁一把大火名留青史。',
      stages: [
        [15, '江東雙璧', '與孫策同年交好並娶小喬，輔助孫策平定江東，有「曲有誤，周郎顧」美談。'],
        [44, '力排眾議任都督', '分析曹軍四忌堅定孫權抗曹決心，總領江東水軍迎戰曹操。'],
        [49, '火燒赤壁破曹軍', '與黃蓋合演苦肉計、藉蔣幹行反間計，於赤壁大破曹軍奠定三國鼎立。'],
        [56, '三氣周瑜殞巴丘', '因爭奪荊州與假途滅虢之計屢遭諸葛亮識破，箭傷復發嘔血而逝，年僅三十六歲。']
      ],
      history: '正史《三國志》中的周瑜「性度恢廓，大率為得人」，心胸極為寬廣，連程普都嘆「與周公瑾交，若飲醇醪，不覺自醉」。「三氣周瑜」與忌妒諸葛亮皆為小說戲劇虛構。',
      avatar: ''
    },
    {
      name: '呂布', style: '字奉先・飛將',
      quote: '大丈夫生居天地間，豈能鬱鬱久居人下！',
      role: '武藝冠絕三國的無雙猛將，卻見利忘義、反覆無常，終殞命白門樓。',
      stages: [
        [3, '貪寶殺丁原', '因李肅以赤兔馬與金珠誘降，殺義父丁原歸順董卓。'],
        [5, '虎牢關三英戰呂布', '頭戴金冠、手持方天畫戟騎赤兔馬，獨戰劉關張三人絲毫不落下風。'],
        [9, '鳳儀亭與誅董卓', '中王允連環美人計，為貂蟬與董卓反目，親手於宮門刺殺董卓。'],
        [16, '轅門射戟', '為解劉備與袁術之爭，於一百五十步外一箭射中畫戟小枝，震懾諸將。'],
        [19, '白門樓殞命', '剛愎自用不納陳宮良策，下邳水淹被部下綁獻曹操，因劉備提醒丁原、董卓前事被縊殺。']
      ],
      history: '正史中呂布確是勇力過人、善射（「轅門射戟」為史實），但並無「三英戰呂布」與「貂蟬」之名（正史僅載與董卓侍婢私通）；呂布亦確實有勇無謀、反覆無信。',
      avatar: ''
    },
    {
      name: '司馬懿', style: '字仲達・晉宣帝',
      quote: '善敗者不亡，能忍人所不能忍者，方能成人所不能成之事。',
      role: '深沉老辣的曹魏權臣與戰略大師，以隱忍耗盡諸葛亮，奠定西晉根基。',
      stages: [
        [39, '鷹視狼顧出仕', '曹操察其有「狼顧之相」暗懷戒心，仍因才華徵召入仕輔佐曹丕。'],
        [95, '街亭破蜀與西城退兵', '復出抵禦蜀漢北伐，派張郃奇襲斷街亭水道，卻於西城外疑諸葛亮空城計而退。'],
        [103, '上方谷逃生與堅守五丈原', '見諸葛亮久戰利速，甘受巾幗女服羞辱亦堅守不出，終於等到對手病逝。'],
        [107, '高平陵政變', '裝病麻痺曹爽，趁曹芳謁陵發動政變奪取曹魏軍政大權，開啟司馬氏時代。']
      ],
      history: '正史中司馬懿是傑出軍事家，千里急行八日擒孟達、平定遼東公孫淵極具果斷；高平陵之變時已七十歲，其「忍」與「狠」確為三國權謀巔峰，但空城計與木偶退仲達多屬小說誇張。',
      avatar: ''
    },
    {
      name: '貂蟬', style: '四大美人之一・司徒府歌伎',
      quote: '妾雖賤微，願以身報大人厚恩，萬死不辭！',
      role: '以智勇周旋於董卓與呂布之間的奇女子，一己之力撼動東漢權奸。',
      stages: [
        [8, '拜月許連環', '見義父王允憂國忘餐，自請執行連環計，以柔弱之軀挑起董卓與呂布的權色矛盾。'],
        [9, '鳳儀亭離間', '於鳳儀亭傾訴委屈引來董卓擲戟怒逐呂布，徹底催化呂布誅董決心。']
      ],
      history: '正史《三國志》與《後漢書》皆無「貂蟬」其人，僅記呂布與董卓侍婢私通、心懷恐懼；貂蟬是由宋元話本與羅貫中共同塑造的經典文學人物。',
      avatar: ''
    },
    {
      name: '董卓', style: '字仲穎・太師',
      quote: '吾掌天下權柄，廢立之事，何敢不從？',
      role: '東漢末年權傾朝野的暴虐軍閥，廢立皇帝、火燒洛陽，徹底撕裂漢室秩序。',
      stages: [
        [3, '率兵入京廢少帝', '乘十常侍之亂進駐洛陽，吞併何進與丁原軍隊，擅廢少帝改立漢獻帝。'],
        [6, '火燒洛陽遷長安', '懼十八路諸侯討伐，焚毀洛陽二百里宮室，強迫數百萬百姓西遷長安。'],
        [9, '郿塢築巢終伏誅', '自封尚父、築郿塢囤積金銀，終因中連環計於未央宮前為呂布斬殺。']
      ],
      history: '正史中董卓的暴行幾乎與演義無異——廢少帝、殺何太后、焚洛陽、發掘皇陵皆為史實；其亂政使東漢中央權威徹底崩潰，直接開啟軍閥割據時代。',
      avatar: ''
    },
    {
      name: '袁紹', style: '字本初・四世三公',
      quote: '吾四世三公，門生故吏遍天下，豈懼一曹操哉！',
      role: '名門出身的北方霸主，曾為討董盟主，卻外寬內忌、好謀無斷，敗於官渡。',
      stages: [
        [5, '十八路諸侯盟主', '憑四世三公聲望獲推為討董聯軍盟主，號令天下豪傑。'],
        [22, '據四州威震河北', '併吞冀、青、幽、并四州，兵精糧足，勢力遠勝曹操。'],
        [30, '官渡慘敗吐血亡', '剛愎自用不納田豐、沮授諫言，又疑許攸致烏巢被燒，大敗後憂憤病逝。']
      ],
      history: '正史中袁紹並非庸主，早年果敢反董、經營河北十餘年極有成就；但晚年確因優柔寡斷、幕僚黨爭與繼承人未定，導致官渡戰敗後迅速瓦解。',
      avatar: ''
    },
    {
      name: '孫策', style: '字伯符・小霸王',
      quote: '舉江東之眾，決機於兩陣之間，與天下爭衡，卿不如我；舉賢任能，各盡其心，以保江東，我不如卿。',
      role: '英氣勃發的少年統帥，以玉璽借兵數年間橫掃江東，惜英年早逝。',
      stages: [
        [15, '玉璽借兵渡江東', '以傳國玉璽向袁術借兵三千，結周瑜、收太史慈，勢如破竹平定江東。'],
        [29, '遇刺身亡託江東', '狩獵時遭許貢門客暗算重傷，臨終將印綬託付年僅十八歲的孫權，年僅二十六歲。']
      ],
      history: '正史中孫策確有「小霸王」般的神速軍略與個人魅力；演義加上殺道士于吉遭索命的奇幻情節，正史僅載其因重傷感染不治而逝。',
      avatar: ''
    },
    {
      name: '荀彧', style: '字文若・王佐之才',
      quote: '奉天子以令不臣，修耕植，畜軍資，如此則霸王之業可成也。',
      role: '曹操首席謀臣與「吾之子房」，忠於漢室理想，終因反對曹操稱魏公而決裂。',
      stages: [
        [10, '王佐之才歸曹操', '棄袁紹投曹操，為曹操規劃迎漢獻帝都許昌、守兗州與官渡相持大計。'],
        [61, '空盒之痛殉漢節', '因堅決反對曹操晉爵魏公加九錫，收曹操所贈空食盒後心領神會，服毒自盡。']
      ],
      history: '正史《三國志》記載荀彧確實因反對曹操稱魏公而遭疏遠，於壽春憂鬱而終；「空食盒」典故出自《魏氏春秋》，廣為後世傳誦。',
      avatar: ''
    },
    {
      name: '郭嘉', style: '字奉孝・鬼才軍師',
      quote: '公有十勝，紹有十敗，紹兵雖盛，不足懼也！',
      role: '洞悉人心與局勢的奇謀軍師，算無遺策，惜年僅三十八歲病逝。',
      stages: [
        [14, '十勝十敗定軍心', '於官渡前夕精闢剖析曹袁優劣，堅定曹操迎戰強敵信心。'],
        [33, '遺計定遼東', '力諫輕騎急襲白狼山斬蹋頓，臨終留下錦囊教曹操按兵不動，果使公孫康獻袁氏首級。']
      ],
      history: '正史中郭嘉確有驚人洞察力，準確預言孫策必死於刺客之手與遼東局勢；曹操赤壁大敗後痛哭「郭奉孝在，不使孤至此」亦為史實。',
      avatar: ''
    },
    {
      name: '張遼', style: '字文遠・晉陽侯',
      quote: '勝負之機，在此一舉！',
      role: '先隨呂布後歸曹操的一代名將，威震逍遙津，讓江東小兒聞名止啼。',
      stages: [
        [19, '白門樓義降曹操', '呂布敗亡後昂然就死，因關羽與劉備求情獲曹操厚待，從此盡忠曹魏。'],
        [67, '威震逍遙津', '依曹操錦囊率八百死士衝擊孫權十萬大軍，幾擒孫權，創下合淝大捷奇蹟。']
      ],
      history: '正史《三國志》中張遼名列曹魏「五子良將」之首，白狼山斬蹋頓、合淝逍遙津八百破十萬皆為真實戰績，實至名歸。',
      avatar: ''
    },
    {
      name: '夏侯惇', style: '字元讓・獨眼名將',
      quote: '父精母血，不可棄也！',
      role: '曹操最信賴的宗室元老名將，剛烈果勇，拔矢啖睛震懾敵膽。',
      stages: [
        [18, '拔矢啖睛', '攻呂布時左目中曹性流矢，大呼「父精母血，不可棄也」，拔箭吞睛並一槍刺死曹性。'],
        [39, '博望坡中火計', '統兵十萬南征新野，輕視初出茅廬的諸葛亮，於博望坡遭火攻大敗。']
      ],
      history: '正史中夏侯惇確實左目中流矢失明（軍中號「盲夏侯」），但並無吞食眼珠記載；且博望坡之戰對手實為劉備本人，發生於諸葛亮出山之前。',
      avatar: ''
    },
    {
      name: '許褚', style: '字仲康・虎癡',
      quote: '吾乃譙國許仲康也！',
      role: '力能倒曳雙牛的曹操貼身猛將，裸衣鬥馬超展現無匹悍勇。',
      stages: [
        [12, '葛陂大戰典韋', '以巨石退黃巾餘黨，與典韋大戰數百合不分勝負，受曹操賞識收為宿衛。'],
        [59, '裸衣惡鬥馬超', '潼關之戰脫甲赤膊與西涼錦馬超惡戰二百餘合，護衛曹操渡河脫險。']
      ],
      history: '正史中許褚忠謹勇猛，渭南之戰確曾單手舉馬鞍替曹操擋箭，且單憑怒目瞪視便震懾馬超不敢輕舉妄動，深獲曹操與曹丕倚重。',
      avatar: ''
    },
    {
      name: '馬超', style: '字孟起・錦馬超',
      quote: '誓報父仇，與曹賊不共戴天！',
      role: '西涼銀甲名將，勇冠三軍、殺得曹操割鬚棄袍，後歸蜀漢位列五虎上將。',
      stages: [
        [58, '潼關殺得曹操割鬚棄袍', '起西涼羌漢聯軍伐曹報父仇，於潼關大破曹軍，逼得曹操割鬚棄袍狼狽逃命。'],
        [65, '葭萌關夜戰張飛歸劉備', '與張飛點燈夜戰數百合不分勝負，經李恢遊說歸順劉備，震懾成都劉璋投降。']
      ],
      history: '正史中馬超實先舉兵反曹，曹操之後才殺留質京師的馬騰一家，因果與演義相反；但馬超於關中確讓曹操陷入極大危機，並威名遠播羌胡。',
      avatar: ''
    },
    {
      name: '黃忠', style: '字漢升・老將',
      quote: '誰言吾老？試看吾手中大刀與寶雕弓！',
      role: '百步穿楊的老當益壯代表，定軍山一刀斬夏侯淵建下漢中首功。',
      stages: [
        [53, '長沙義戰關羽', '年近六旬箭無虛發，因感關羽不趁馬失前蹄襲擊之義，只射中關羽盔纓，後歸劉備。'],
        [71, '定軍山斬夏侯淵', '與法正配合以逸待勞，自山頂直衝曹營一刀斬殺曹魏主帥夏侯淵，奠定漢中大勝。']
      ],
      history: '正史中黃忠確在建安二十四年定軍山之戰陣斬夏侯淵，「常先登陷陣，勇毅冠三軍」，但並無長沙與關羽單挑射盔纓的故事。',
      avatar: ''
    },
    {
      name: '魯肅', style: '字子敬・東吳大都督',
      quote: '孫劉合則兩利，分則兩傷。',
      role: '高瞻遠矚的東吳戰略家，始終堅持孫劉聯盟共同抗曹。',
      stages: [
        [43, '促成孫劉聯盟', '獨排江東主降之議，赴荊州邀諸葛亮入吳，力主聯劉抗曹大計。'],
        [66, '單刀會折衝樽俎', '繼任周瑜為大都督，為大局隱忍周旋，以仁厚大度維繫吳蜀和平。']
      ],
      history: '演義把魯肅塑造成憨厚老實的配角，其實正史中的魯肅極具戰略遠見與豪傑氣度，其《榻上策》早於諸葛亮《隆中對》提出鼎立構想，且單刀會史實中是魯肅正色折服關羽。',
      avatar: ''
    },
    {
      name: '呂蒙', style: '字子明・士別三日刮目相待',
      quote: '士別三日，即更刮目相待！',
      role: '從一介武夫發憤讀書成為東吳統帥的勵志典範，白衣渡江奇襲荊州。',
      stages: [
        [54, '吳下阿蒙發憤讀書', '聽從孫權勸學博覽史籍兵書，令魯肅驚嘆「非復吳下阿蒙」。'],
        [75, '白衣渡江奪荊州', '裝病麻痺關羽，令精兵偽裝商賈白衣搖櫓偷渡長江，兵不血刃拿下荊州。']
      ],
      history: '正史中「吳下阿蒙」「刮目相待」與白衣渡江取荊州皆為史實；但呂蒙病逝係因久病不癒，演義寫作遭關羽顯靈索命乃文學渲染。',
      avatar: ''
    },
    {
      name: '陸遜', style: '字伯言・書生大都督',
      quote: '劉備連營七百里，犯兵家大忌，破之必矣！',
      role: '沉著冷靜的東吳書生名將，夷陵火燒連營七百里一戰成名。',
      stages: [
        [83, '受拜大都督忍辱待機', '面對劉備大軍壓境與老將輕視，堅守不出以耗蜀軍銳氣。'],
        [84, '火燒連營破劉備', '見蜀軍依山林結營避暑，順風縱火大破七百里連營，奠定三國長期鼎立。']
      ],
      history: '正史中陸遜出將入相、文武兼資，夷陵之戰與石亭大破曹休皆是經典戰例；晚年因捲入東吳太子之爭遭孫權連番斥責，憂憤而卒。',
      avatar: ''
    }
  ],

  treasures: [
    { id: 'guandao', name: '青龍偃月刀', cat: '神兵', ch: 1, cond: '讀完', desc: '又名冷豔鋸，重八十二斤，刀身鑲蟠龍紋，隨關羽斬華雄、誅顏良、威震華夏。', owners: '關羽 → 潘璋 → 關興', img: '', glb: '' },
    { id: 'spear', name: '丈八蛇矛', cat: '神兵', ch: 1, cond: '讀完', desc: '全長一丈八尺，矛尖如靈蛇吐信，張飛手持此矛於長坂坡喝退百萬曹軍。', owners: '張飛', img: '', glb: '' },
    { id: 'twinsword', name: '雌雄雙股劍', cat: '神兵', ch: 1, cond: '讀完', desc: '亦稱鴛鴦劍，左手雌劍、右手雄劍，劉備桃園結義時打造，伴隨征戰半生。', owners: '劉備', img: '', glb: '' },
    { id: 'halberd', name: '方天畫戟', cat: '神兵', ch: 3, cond: '讀完', desc: '戟桿彩繪、兩側月牙利刃，唯有武藝絕倫者能駕馭，呂布憑此於虎牢關獨戰三英。', owners: '呂布', img: '', glb: '' },
    { id: 'sevenstar', name: '七星寶刀', cat: '神兵', ch: 4, cond: '全對', desc: '司徒王允家傳寶刀，鑲七寶極為鋒利；曹操借以行刺董卓，險遭識破急中生智改稱獻刀。', owners: '王允 → 曹操 → 董卓', img: '', glb: '' },
    { id: 'redhare', name: '赤兔馬', cat: '名駒', ch: 3, cond: '讀完', desc: '「人中呂布，馬中赤兔」，渾身火炭紅、日行千里渡水登山如履平地，關羽殉節後絕食而亡。', owners: '董卓 → 呂布 → 曹操 → 關羽 → 馬忠', img: '', glb: '' },
    { id: 'seal', name: '傳國玉璽', cat: '重器', ch: 6, cond: '全對', desc: '以和氏璧雕成，上篆「受命於天，既壽永昌」八字；孫堅於洛陽井中尋得，引發群雄紛爭。', owners: '漢室 → 孫堅 → 孫策 → 袁術 → 曹操', img: '', glb: '' },
    { id: 'taiping', name: '太平要術', cat: '奇書', ch: 1, cond: '全對', desc: '南華老仙授與張角之三卷天書，張角藉以符水治病聚眾起義，掀開黃巾之亂序幕。', owners: '南華老仙 → 張角', img: '', glb: '' },
    { id: 'dilu', name: '的盧馬', cat: '名駒', ch: 34, cond: '讀完', desc: '額有白點傳言妨主，然檀溪危難之際一躍三丈救劉備脫險，反成護主名駒。', owners: '張武 → 劉備 → 龐統', img: '', glb: '' },
    { id: 'jueying', name: '絕影馬', cat: '名駒', ch: 16, cond: '讀完', desc: '曹操愛駒，奔馳如風無影可追；宛城張繡夜襲時身中數箭仍奮力駝曹操脫險。', owners: '曹操', img: '', glb: '' },
    { id: 'feidian', name: '爪黃飛電', cat: '名駒', ch: 20, cond: '讀完', desc: '通體雪白、四蹄微黃，氣質高貴威儀，曹操於許田打圍凱旋時常乘此駒彰顯氣勢。', owners: '曹操', img: '', glb: '' },
    { id: 'yitian', name: '倚天劍', cat: '神兵', ch: 41, cond: '讀完', desc: '曹操隨身佩帶的兩口絕世寶劍之一，取「長劍倚天外」之意，削鐵如泥。', owners: '曹操', img: '', glb: '' },
    { id: 'qinggang', name: '青釭劍', cat: '神兵', ch: 41, cond: '全對', desc: '原為曹操佩劍交由夏侯恩背負，長坂坡之戰為趙雲奪得，連砍曹軍鐵甲如切泥。', owners: '曹操 → 夏侯恩 → 趙雲', img: '', glb: '' },
    { id: 'featherfan', name: '白羽扇', cat: '神兵', ch: 38, cond: '讀完', desc: '羽扇綸巾、從容指揮若定的象徵，諸葛亮每臨大敵輕搖羽扇，展現軍師儒雅氣度。', owners: '諸葛亮', img: '', glb: '' },
    { id: 'longzhong', name: '隆中對策', cat: '奇書', ch: 38, cond: '全對', desc: '諸葛亮未出茅廬已知三分天下，於草堂一席宏論定下蜀漢數十年立國藍圖。', owners: '諸葛亮 → 劉備', img: '', glb: '' },
    { id: 'jinnang', name: '錦囊妙計', cat: '奇書', ch: 54, cond: '讀完', desc: '諸葛亮預判局勢寫就三道密計裝入錦囊交予趙雲，助劉備於東吳化險為夷、娶親而歸。', owners: '諸葛亮 → 趙雲', img: '', glb: '' },
    { id: 'mengde', name: '孟德新書', cat: '奇書', ch: 60, cond: '讀完', desc: '曹操仿《孫子兵法》所著兵書十三篇；張松過目不忘並當面背誦譏為古人陳言，曹操怒而焚之。', owners: '曹操', img: '', glb: '' },
    { id: 'dunjia', name: '遁甲天書', cat: '奇書', ch: 68, cond: '讀完', desc: '道士左慈於峨眉山所得奇書，能呼風喚雨變化莫測，在許都宴席戲弄曹操留下一段奇聞。', owners: '左慈', img: '', glb: '' },
    { id: 'woodenox', name: '木牛流馬', cat: '重器', ch: 102, cond: '讀完', desc: '諸葛亮北伐時為克服蜀道運糧艱難所創巧械，不費草料且能翻山越嶺運送軍糧。', owners: '諸葛亮 → 蜀漢軍', img: '', glb: '' },
    { id: 'crossbow', name: '諸葛連弩', cat: '重器', ch: 103, cond: '全對', desc: '又名「損益連弩」，一發十矢、射程遠威力大，於北伐戰場令魏軍聞風喪膽。', owners: '諸葛亮 → 蜀漢軍', img: '', glb: '' }
  ],

  quotes: [
    { id: 'q01', title: '分久必合，合久必分', kind: '名句', ch: 1, text: '話說天下大勢，分久必合，合久必分。', note: '全書開篇第一句，以宏觀歷史循環視角定下《三國演義》興衰滄桑的基調。', who: '羅貫中（卷首）' },
    { id: 'q02', title: '臨江仙・滾滾長江東逝水', kind: '詩詞', ch: 1, text: '滾滾長江東逝水，浪花淘盡英雄。是非成敗轉頭空，青山依舊在，幾度夕陽紅。', note: '明代楊慎所作，毛宗崗評本置於卷首，以江水青山對照英雄功業的短暫。', who: '楊慎（卷首詞）' },
    { id: 'q03', title: '桃園結義', kind: '成語', ch: 1, text: '不求同年同月同日生，只願同年同月同日死。', note: '劉備、關羽、張飛於桃園祭告天地結為異姓兄弟，成為華人文化最經典的義氣象徵。', who: '劉備、關羽、張飛' },
    { id: 'q04', title: '寧教我負天下人', kind: '名句', ch: 4, text: '寧教我負天下人，休教天下人負我。', note: '曹操誤殺呂伯奢一家後反殺呂伯奢所言，將亂世梟雄極端利己與多疑心理刻畫入骨。', who: '曹操' },
    { id: 'q05', title: '溫酒斬華雄', kind: '成語', ch: 5, text: '酒且斟下，某去便來。', note: '關羽片刻間斬殺敵將華雄、回帳時酒尚微溫，後世用以形容辦事神速、實力超群。', who: '關羽' },
    { id: 'q06', title: '三英戰呂布', kind: '成語', ch: 5, text: '呂布架隔遮攔不定，看著玄德面上，虛刺一戟，玄德急閃。', note: '虎牢關前劉關張聯手力戰無雙猛將呂布，為全書最華麗的武將對決名場面之一。', who: '劉備、關羽、張飛、呂布' },
    { id: 'q07', title: '轅門射戟', kind: '成語', ch: 16, text: '我若射中戟小枝，兩家罷兵；如射不中，各自安營，以決勝負。', note: '呂布以百步穿楊神技化解紀靈攻劉備之危，展現「以威止戰」的戲劇張力。', who: '呂布' },
    { id: 'q08', title: '望梅止渴', kind: '成語', ch: 21, text: '前有大梅林，饒子，甘酸可以解渴。', note: '行軍缺水時曹操以梅林畫餅激起士卒口津解渴，後比喻以空想安慰自己。', who: '曹操' },
    { id: 'q09', title: '煮酒論英雄', kind: '成語', ch: 21, text: '今天下英雄，惟使君與操耳！', note: '曹操青梅煮酒試探劉備雄心，兩雄交鋒表面談笑風生、內裡步步殺機。', who: '曹操、劉備' },
    { id: 'q10', title: '過五關斬六將', kind: '成語', ch: 27, text: '吾兄既在河北，吾當星夜往尋，雖千軍萬馬亦不能阻！', note: '關羽護嫂千里尋兄，連破五關斬殺六員阻路魏將，後比喻克服重重難關。', who: '關羽' },
    { id: 'q11', title: '三顧茅廬', kind: '成語', ch: 37, text: '大夢誰先覺？平生我自知。草堂春睡足，窗外日遲遲。', note: '劉備三次親赴隆中拜訪諸葛亮，後用以比喻求賢若渴、誠心邀請人才。', who: '劉備、諸葛亮' },
    { id: 'q12', title: '如魚得水', kind: '成語', ch: 43, text: '孤之有孔明，猶魚之有水也。', note: '劉備以魚水形容君臣相得之契合，勸慰心懷不平的關羽、張飛。', who: '劉備' },
    { id: 'q13', title: '草船借箭', kind: '成語', ch: 46, text: '大霧漫江，曹操多疑必不敢出兵，只管擂鼓吶喊便是。', note: '諸葛亮巧借天時大霧與曹操多疑性格，三天內向曹營借得十萬餘支羽箭。', who: '諸葛亮' },
    { id: 'q14', title: '周瑜打黃蓋', kind: '成語', ch: 46, text: '周瑜打黃蓋——一個願打，一個願挨。', note: '黃蓋於軍帳故意頂撞周瑜受重責五十脊杖，實為取信曹操詐降的「苦肉計」。', who: '周瑜、黃蓋' },
    { id: 'q15', title: '短歌行・對酒當歌', kind: '詩詞', ch: 48, text: '對酒當歌，人生幾何？……周公吐哺，天下歸心。', note: '赤壁前夕曹操橫槊賦詩，流露英雄惜時與渴望延攬天下賢才的豪邁胸懷。', who: '曹操' },
    { id: 'q16', title: '萬事俱備，只欠東風', kind: '成語', ch: 49, text: '欲破曹公，宜用火攻；萬事俱備，只欠東風。', note: '諸葛亮一語道破周瑜心病，後用以比喻各項條件皆已齊全，只差最後一個關鍵契機。', who: '諸葛亮、周瑜' },
    { id: 'q17', title: '吳下阿蒙・刮目相待', kind: '成語', ch: 54, text: '士別三日，即更刮目相待！', note: '呂蒙發憤讀書後見識大進，勸人不可用舊眼光評斷持續精進的人。', who: '呂蒙、魯肅' },
    { id: 'q18', title: '賠了夫人又折兵', kind: '成語', ch: 55, text: '周郎妙計安天下，賠了夫人又折兵！', note: '周瑜原欲以孫尚香美人計扣留劉備換荊州，反被諸葛亮弄假成真、人財兩失。', who: '周瑜' },
    { id: 'q19', title: '既生瑜，何生亮', kind: '名句', ch: 56, text: '既生瑜，何生亮！', note: '小說中周瑜臨終仰天長嘆，成為才華相當卻命運相剋的千古感嘆。', who: '周瑜' },
    { id: 'q20', title: '七步成詩', kind: '詩詞', ch: 79, text: '煮豆燃豆萁，豆在釜中泣。本是同根生，相煎何太急！', note: '曹植於七步之間以豆與豆萁暗喻兄弟相殘，字字泣血打動曹丕免去殺身之禍。', who: '曹植' },
    { id: 'q21', title: '空城計', kind: '成語', ch: 95, text: '亮平生謹慎，不曾弄險。今大開城門，必有埋伏。', note: '諸葛亮利用司馬懿多疑與自身向來謹慎的名聲，於西城焚香彈琴嚇退十五萬大軍。', who: '諸葛亮、司馬懿' },
    { id: 'q22', title: '鞠躬盡瘁，死而後已', kind: '名句', ch: 97, text: '臣鞠躬盡瘁，死而後已；至於成敗利鈍，非臣之明所能逆覩也。', note: '諸葛亮上〈後出師表〉明志，成為歷代臣子竭盡心力報國的最高寫照。', who: '諸葛亮' },
    { id: 'q23', title: '司馬昭之心，路人皆知', kind: '成語', ch: 114, text: '司馬昭之心，路人皆知也。吾不能坐受廢辱！', note: '魏帝曹髦見司馬昭篡位野心昭然若揭所發憤語，後指陰謀詭計人盡皆知。', who: '曹髦' },
    { id: 'q24', title: '樂不思蜀', kind: '成語', ch: 119, text: '此間樂，不思蜀。', note: '亡國後主劉禪於洛陽宴席答司馬昭之語，後形容人貪圖享樂而忘記故土與本心。', who: '劉禪' }
  ]
};

/** 合併預設資料與試算表自訂資料（試算表有同鍵則覆蓋或新增） */
function loreData_() {
  var hit = cacheGet_('lore');
  if (hit) return hit;

  // 1. 人物小傳
  var bioMap = {}, bioOrder = [];
  LORE_SEED.bios.forEach(function (b) {
    var x = JSON.parse(JSON.stringify(b));
    if (!x.avatar) x.avatar = defaultAvatar_(x.name);
    bioMap[b.name] = x; bioOrder.push(b.name);
  });
  rows_(SHEET.BIO).forEach(function (r) {
    var name = str_(r[0]); if (!name) return;
    var stages = str_(r[4]).split(/\n+/).map(function (ln) {
      var a = ln.split('|'); if (a.length < 3) return null;
      return [Number(a[0]) || 1, str_(a[1]), a.slice(2).join('|').trim()];
    }).filter(Boolean);
    var cur = bioMap[name] || { name: name, style: '', quote: '', role: '', stages: [], history: '', avatar: defaultAvatar_(name) };
    if (str_(r[1])) cur.style = str_(r[1]);
    if (str_(r[2])) cur.quote = str_(r[2]);
    if (str_(r[3])) cur.role = str_(r[3]);
    if (stages.length) cur.stages = stages;
    if (str_(r[5])) cur.history = str_(r[5]);
    if (str_(r[6])) cur.avatar = imgUrl_(r[6]);
    if (!bioMap[name]) bioOrder.push(name);
    bioMap[name] = cur;
  });

  // 2. 百寶匣
  var trMap = {}, trOrder = [];
  LORE_SEED.treasures.forEach(function (t) {
    var x = JSON.parse(JSON.stringify(t));
    if (!x.img) x.img = ASSET_CDN + 'treasures/' + x.id + '.webp';
    if (!x.glb && GLB_TREASURES.indexOf(x.id) >= 0) x.glb = ASSET_CDN + 'models/' + x.id + '.glb';
    trMap[t.id] = x; trOrder.push(t.id);
  });
  rows_(SHEET.TREASURE).forEach(function (r) {
    var id = str_(r[0]) || str_(r[1]); if (!id) return;
    var cur = trMap[id] || { id: id, name: str_(r[1]) || id, cat: '重器', ch: 1, cond: '讀完', desc: '', owners: '', img: '', glb: '' };
    if (str_(r[1])) cur.name = str_(r[1]);
    if (str_(r[2])) cur.cat = str_(r[2]);
    if (Number(r[3])) cur.ch = Number(r[3]);
    if (str_(r[4])) cur.cond = str_(r[4]);
    if (str_(r[5])) cur.desc = str_(r[5]);
    if (str_(r[6])) cur.owners = str_(r[6]);
    if (str_(r[7])) cur.img = imgUrl_(r[7]);
    if (str_(r[8])) cur.glb = glbUrl_(r[8]);
    if (!trMap[id]) trOrder.push(id);
    trMap[id] = cur;
  });

  // 3. 詩箋
  var qMap = {}, qOrder = [];
  LORE_SEED.quotes.forEach(function (q) { qMap[q.id] = JSON.parse(JSON.stringify(q)); qOrder.push(q.id); });
  rows_(SHEET.QUOTE).forEach(function (r) {
    var id = str_(r[0]) || str_(r[1]); if (!id) return;
    var cur = qMap[id] || { id: id, title: str_(r[1]) || id, kind: '名句', ch: 1, text: '', note: '', who: '' };
    if (str_(r[1])) cur.title = str_(r[1]);
    if (str_(r[2])) cur.kind = str_(r[2]);
    if (Number(r[3])) cur.ch = Number(r[3]);
    if (str_(r[4])) cur.text = str_(r[4]);
    if (str_(r[5])) cur.note = str_(r[5]);
    if (str_(r[6])) cur.who = str_(r[6]);
    if (!qMap[id]) qOrder.push(id);
    qMap[id] = cur;
  });

  var out = {
    bios: bioOrder.map(function (k) { return bioMap[k]; }),
    treasures: trOrder.map(function (k) { return trMap[k]; }),
    quotes: qOrder.map(function (k) { return qMap[k]; })
  };
  cachePut_('lore', out, 600);
  return out;
}

function ensureSheet_(name) {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    if (HEAD[name]) {
      sh.getRange(1, 1, 1, HEAD[name].length).setValues([HEAD[name]]).setFontWeight('bold').setBackground('#efe4cc');
      sh.setFrozenRows(1);
    }
  }
  return sh;
}

/** 公開讀取人物評點（依回次或人物篩選；僅顯示狀態非「隱藏」者） */
function apiComments(ch, person) {
  ch = Number(ch) || 0; person = str_(person);
  return rows_(SHEET.COMMENT).filter(function (r) {
    if (!str_(r[0]) || str_(r[9]) === '隱藏') return false;
    if (ch && Number(r[6]) !== ch) return false;
    if (person && str_(r[7]) !== person) return false;
    return true;
  }).map(function (r) {
    return { id: str_(r[0]), time: str_(r[1]), name: str_(r[3]), cls: str_(r[4]), school: str_(r[5]) || DEFAULT_SCHOOL,
      ch: Number(r[6]) || 0, person: str_(r[7]), text: str_(r[8]) };
  }).reverse().slice(0, 60);
}

/** 登入學生或教師發表一句人物短評（<= 60 字） */
function apiAddComment(token, ch, person, text) {
  var p = authAny_(token);
  ch = Number(ch) || 0;
  person = str_(person).slice(0, 16);
  text = str_(text).replace(/[\r\n]+/g, ' ').slice(0, 60);
  if (!person) throw new Error('請選擇或輸入要評點的人物');
  if (text.length < 2) throw new Error('請寫下至少 2 個字的想法');
  var who = { name: '教師', cls: '', school: p.sc || '' };
  if (p.r !== 't') {
    var st = findStudent_(p.a);
    if (st) { var u = userObj_(st.r); who = { name: u.name, cls: u.cls, school: u.school }; }
  }
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var sh = ensureSheet_(SHEET.COMMENT);
    var id = 'C' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    sh.appendRow([id, now_(), p.a, who.name, who.cls, who.school, ch || '', person, text, '顯示']);
    SpreadsheetApp.flush();
    return { ok: true, id: id, list: apiComments(ch, person) };
  } finally { lock.releaseLock(); }
}

/** 教師後台：列出所有人物評點（含已隱藏） */
function apiTeacherComments(token) {
  verify_(token, 't');
  return rows_(SHEET.COMMENT).filter(function (r) { return str_(r[0]); }).map(function (r) {
    return { id: str_(r[0]), time: str_(r[1]), account: str_(r[2]), name: str_(r[3]), cls: str_(r[4]),
      school: str_(r[5]) || DEFAULT_SCHOOL, ch: Number(r[6]) || 0, person: str_(r[7]), text: str_(r[8]), status: str_(r[9]) || '顯示' };
  }).reverse();
}

/** 教師後台：隱藏／恢復／刪除一則人物評點 */
function apiTeacherModComment(token, id, action) {
  verify_(token, 't');
  id = str_(id); action = str_(action);
  var sh = sh_(SHEET.COMMENT);
  if (!sh || sh.getLastRow() < 2) return [];
  var data = rows_(SHEET.COMMENT);
  for (var i = data.length - 1; i >= 0; i--) {
    if (str_(data[i][0]) !== id) continue;
    if (action === 'del') sh.deleteRow(i + 2);
    else sh.getRange(i + 2, 10).setValue(action === 'hide' ? '隱藏' : '顯示');
    break;
  }
  return apiTeacherComments(token);
}

/** 教師課堂抽卡：取得人物小傳、百寶匣、詩箋與已建置回目清單 */
function apiTeacherCards(token) {
  verify_(token, 't');
  var lore = loreData_();
  return { bios: lore.bios, treasures: lore.treasures, quotes: lore.quotes, chapters: catalog_() };
}
