// 상품 목록과 가격
// src: K = KAMIS(농산물유통정보) 전국 평균 소매가 2026-12-24~28 조사분을 판매 단위로 환산
//      C = 한국소비자원 참가격 평균 판매가 2026년 조사분 (비슷한 규격의 상품 기준)
//      E = 공개 조사값을 찾지 못해 마트에서 흔한 수준으로 잡은 추정가
// 상품 이름은 실제 상표가 아닌 일반 이름입니다.

export const CATS = {
  veg: '채소', fruit: '과일', egg: '계란·쌀', meat: '정육', fish: '수산',
  dairy: '유제품·반찬', food: '가공식품', sauce: '양념', drink: '음료·주류',
  snack: '과자', frozen: '냉동식품', ice: '아이스크림',
};
// 부가세가 붙지 않는(면세) 미가공 식료품
const TAX_FREE = new Set(['veg', 'fruit', 'egg', 'meat', 'fish']);
const TAX_FREE_IDS = new Set(['milk', 'tofu', 'sprout', 'kimchi']);

export const PRODUCTS = [];
export const byId = {};
function P(cat, id, name, spec, price, src, model, o = {}) {
  const p = {
    cat, id, name, spec, price, src, model,
    per100: !!o.per100,           // 100g 단가로 파는 상품
    plu: cat === 'veg' || cat === 'fruit', // 바코드가 없어 캐셔가 직접 고르는 상품
    taxFree: TAX_FREE.has(cat) || TAX_FREE_IDS.has(id),
  };
  PRODUCTS.push(p); byId[id] = p;
}

// ── 채소
P('veg', 'cabbage', '배추', '1포기', 3250, 'K', ['cabbage']);
P('veg', 'radish', '무', '1개', 1870, 'K', ['radish']);
P('veg', 'leek', '대파', '1단(1kg)', 3290, 'K', ['leek']);
P('veg', 'onion', '양파', '1kg', 2420, 'K', ['balls', 0xc9853f, .062, 5]);
P('veg', 'carrot', '당근', '1kg', 4590, 'K', ['carrot']);
P('veg', 'zucchini', '애호박', '1개', 3030, 'K', ['long', 0x7fb04a, .042, .26, 1]);
P('veg', 'cucumber', '오이', '3개', 6430, 'K', ['long', 0x3f8a3a, .026, .28, 3]);
P('veg', 'spinach', '시금치', '200g', 2250, 'K', ['leaf', 0x2f7d32]);
P('veg', 'lettuce', '적상추', '100g', 1870, 'K', ['leaf', 0x8a3f4a]);
P('veg', 'perilla', '깻잎', '50g', 1950, 'K', ['leaf', 0x3f7f3a]);
P('veg', 'chili', '청양고추', '100g', 2250, 'K', ['long', 0x2f8f2f, .013, .13, 7]);
P('veg', 'garlic', '깐마늘', '200g', 2110, 'K', ['tray', 0xf3e9cf, 'balls']);
P('veg', 'paprika', '파프리카', '1개', 2000, 'K', ['paprika']);
P('veg', 'broccoli', '브로콜리', '1개', 2180, 'K', ['broccoli']);
P('veg', 'kale', '양배추', '1포기', 3710, 'K', ['balls', 0xb9d68a, .125, 1]);
P('veg', 'ctomato', '방울토마토', '1kg', 7200, 'K', ['tray', 0xd8342a, 'balls']);
// ── 과일
P('fruit', 'apple', '사과(후지)', '5개', 9990, 'K', ['balls', 0xd2322d, .058, 5]);
P('fruit', 'pear', '배(신고)', '3개', 8890, 'K', ['balls', 0xd9ad5b, .072, 3]);
P('fruit', 'mandarin', '감귤', '10개', 3260, 'K', ['balls', 0xf28c1e, .042, 10]);
P('fruit', 'banana', '바나나', '1송이(1.2kg)', 3720, 'K', ['banana']);
P('fruit', 'strawberry', '딸기(설향)', '500g', 13010, 'K', ['tray', 0xe0263a, 'berries']);
P('fruit', 'grape', '샤인머스캣', '700g', 5150, 'K', ['grape']);
P('fruit', 'persimmon', '단감', '5개', 6950, 'K', ['balls', 0xf07a1a, .055, 5]);
P('fruit', 'lemon', '레몬', '3개', 2770, 'K', ['balls', 0xf5d61e, .043, 3]);
P('fruit', 'hallabong', '한라봉', '5개', 14290, 'K', ['balls', 0xf59a12, .06, 5]);
P('fruit', 'pineapple', '파인애플', '1개', 6940, 'K', ['pineapple']);
P('fruit', 'avocado', '아보카도', '1개', 1880, 'K', ['balls', 0x3d5226, .055, 1]);
// ── 계란·쌀
P('egg', 'egg30', '계란(특란)', '30구', 7130, 'K', ['eggs', 5, 6]);
P('egg', 'egg10', '계란', '10구', 4050, 'K', ['eggs', 2, 5]);
P('egg', 'rice', '햅쌀', '10kg', 33900, 'E', ['bag', .34, .46, .16, '#f4ecd8', '#2e6b34', 'grain']);
// ── 정육 (100g 단가)
const W = { per100: true };
P('meat', 'pbelly', '국내산 삼겹살', '100g', 2770, 'K', ['meat', 0xe58c86, 0xf8e3d8, 'strip'], W);
P('meat', 'pneck', '국내산 목살', '100g', 2580, 'K', ['meat', 0xd9736d, 0xf3d9cf, 'slab'], W);
P('meat', 'pleg', '국내산 앞다리살', '100g', 1590, 'K', ['meat', 0xd06a64, 0xe9c0b5, 'cube'], W);
P('meat', 'pbelly2', '수입 삼겹살', '100g', 1560, 'K', ['meat', 0xdb8f84, 0xf5e6da, 'strip'], W);
P('meat', 'hsirloin', '한우 등심(1등급)', '100g', 10410, 'K', ['meat', 0xb0262a, 0xf3cfc6, 'slab'], W);
P('meat', 'hbrisket', '한우 국거리 양지', '100g', 6990, 'K', ['meat', 0xa8302f, 0xe6b3a6, 'cube'], W);
P('meat', 'beefrib', '미국산 갈비살', '100g', 5860, 'K', ['meat', 0xa93634, 0xefc4b8, 'strip'], W);
P('meat', 'chicken', '생닭', '1마리(1kg)', 4900, 'K', ['chicken']);
// ── 수산
P('fish', 'mackerel', '고등어', '1마리(대)', 4750, 'K', ['fish', 0x35566e, 0xd9dfe2, .32, .05]);
P('fish', 'hairtail', '제주 갈치', '1마리(대)', 14180, 'K', ['fish', 0xc9d0d8, 0xe9edf0, .5, .03]);
P('fish', 'samchi', '삼치', '1마리(대)', 7670, 'K', ['fish', 0x4f6b80, 0xdfe5e8, .42, .045]);
P('fish', 'squid', '물오징어', '1마리(대)', 7290, 'K', ['squid']);
P('fish', 'crab', '꽃게', '100g', 1740, 'K', ['crab'], W);
P('fish', 'shrimp', '흰다리새우', '10마리', 5380, 'K', ['tray', 0xe8a58c, 'shrimp']);
P('fish', 'clam', '바지락', '100g', 1050, 'K', ['tray', 0xa89578, 'balls'], W);
P('fish', 'abalone', '완도 전복', '5마리', 12760, 'K', ['tray', 0x5e5140, 'abalone']);
P('fish', 'oyster', '생굴', '100g', 1910, 'K', ['tray', 0xd5d3c6, 'balls'], W);
// ── 유제품·반찬 냉장
P('dairy', 'milk', '흰우유', '1L', 2970, 'C', ['carton', '#ffffff', '#1467b3', 'cow']);
P('dairy', 'yogurt', '떠먹는 요구르트', '4개입', 3990, 'C', ['box', .2, .09, .18, '#ffd9e4', '#c2254f', 'berry']);
P('dairy', 'cheese', '슬라이스 치즈', '14매', 8420, 'C', ['box', .16, .15, .06, '#ffd23a', '#8a4b00', 'cheese']);
P('dairy', 'tofu', '찌개두부', '300g', 1570, 'C', ['tub', .17, .09, .13, '#e9f3e3', '#2e7d32', 'bean']);
P('dairy', 'sprout', '콩나물', '300g', 1900, 'E', ['bag', .18, .22, .08, '#eaf3c9', '#5d7a12', 'bean']);
P('dairy', 'kimchi', '포기김치', '2kg', 19900, 'E', ['bag', .24, .28, .12, '#d8352a', '#ffffff', 'leaf']);
P('dairy', 'fishcake', '사각어묵', '200g', 1690, 'C', ['bag', .2, .18, .05, '#f6b642', '#7c1f14', 'fish']);
P('dairy', 'crabstick', '맛살', '216g', 1990, 'C', ['bag', .2, .17, .05, '#ffffff', '#d3222a', 'fish']);
P('dairy', 'vienna', '비엔나 소시지', '560g', 9930, 'C', ['bag', .2, .24, .09, '#8c1d18', '#ffe9b8', 'sausage']);
P('dairy', 'bacon', '베이컨', '330g', 9650, 'C', ['box', .2, .2, .04, '#3a2418', '#ffb59b', 'sausage']);
// ── 가공식품
P('food', 'ramen', '매운라면', '5개입', 4590, 'C', ['bag', .27, .2, .13, '#d4141c', '#ffffff', 'bowl']);
P('food', 'udon', '해물우동라면', '5개입', 5210, 'C', ['bag', .27, .2, .13, '#e8632a', '#fff3cf', 'bowl']);
P('food', 'cup', '큰사발 컵라면', '114g', 1460, 'C', ['cup', .085, .11, '#c8161d', '#ffffff', 'bowl']);
P('food', 'instrice', '즉석밥', '210g', 1930, 'C', ['tub', .16, .07, .16, '#ffffff', '#d2232a', 'grain']);
P('food', 'instrice6', '즉석밥 묶음', '6개입', 8510, 'C', ['box', .3, .2, .16, '#f7f7f4', '#d2232a', 'grain']);
P('food', 'somen', '소면', '900g', 3610, 'C', ['box', .11, .29, .07, '#f1e3b9', '#1d4e89', 'grain']);
P('food', 'bread', '우유식빵', '420g', 3300, 'C', ['bag', .2, .17, .13, '#f0c98a', '#6b3a12', 'bread']);
P('food', 'pancake', '부침가루', '1kg', 3660, 'C', ['bag', .19, .27, .09, '#ffe27a', '#b3261e', 'bowl']);
P('food', 'tuna', '참치캔', '150g', 3520, 'C', ['can', .055, .06, '#e5262b', '#ffe23d', 'fish']);
P('food', 'ham', '캔햄', '200g', 5360, 'C', ['box', .12, .1, .08, '#123c7c', '#ffd83d', 'sausage']);
P('food', 'curry', '카레가루', '100g', 2480, 'C', ['box', .14, .19, .04, '#f7b500', '#a3230f', 'bowl']);
P('food', 'gim', '도시락김', '12봉', 7480, 'C', ['bag', .3, .2, .14, '#164a2c', '#ffe9a8', 'leaf']);
P('food', 'coffee', '커피믹스', '180개입', 24090, 'C', ['box', .3, .24, .18, '#f3b61f', '#5a2a0c', 'cup']);
// ── 양념
P('sauce', 'oil', '식용유', '900ml', 4860, 'C', ['bottle', .05, .28, 0xf0c63c, '#e8f0c8', '#24702f', 'drop']);
P('sauce', 'sesame', '참기름', '320ml', 8510, 'C', ['bottle', .035, .22, 0x6a3312, '#ffcf3f', '#7a1d0e', 'grain']);
P('sauce', 'soy', '진간장', '860ml', 7780, 'C', ['bottle', .048, .28, 0x2a130c, '#ffffff', '#b01c1c', 'drop']);
P('sauce', 'gochujang', '고추장', '500g', 12420, 'C', ['tub', .14, .13, .12, '#c3161c', '#ffffff', 'chili']);
P('sauce', 'doenjang', '된장', '1kg', 8920, 'C', ['tub', .17, .15, .15, '#8a5a22', '#fff0cc', 'bean']);
P('sauce', 'ssamjang', '쌈장', '500g', 4580, 'C', ['tub', .14, .13, .12, '#2f7d3a', '#ffffff', 'leaf']);
P('sauce', 'ketchup', '토마토케첩', '500g', 3760, 'C', ['bottle', .042, .22, 0xd8201c, '#ffffff', '#c9181e', 'berry']);
P('sauce', 'mayo', '마요네즈', '500g', 5980, 'C', ['bottle', .046, .22, 0xf7f0cf, '#f9d423', '#17457c', 'egg']);
P('sauce', 'sugar', '하얀설탕', '1kg', 2410, 'C', ['bag', .17, .24, .08, '#ffffff', '#1f6fb5', 'star']);
P('sauce', 'salt', '구운소금', '500g', 2370, 'C', ['bag', .15, .21, .07, '#dfeefa', '#234a78', 'star']);
// ── 음료·주류
P('drink', 'cola', '콜라', '1.8L', 3190, 'C', ['bottle', .062, .36, 0x35140d, '#d8101a', '#ffffff', 'star']);
P('drink', 'cider', '사이다', '1.5L', 3110, 'C', ['bottle', .058, .35, 0x7fc98f, '#12813c', '#ffffff', 'star']);
P('drink', 'water', '생수', '2L', 1360, 'C', ['bottle', .062, .35, 0xbfe3f5, '#1b7fc4', '#ffffff', 'drop']);
P('drink', 'orange', '오렌지주스', '1.5L', 4310, 'C', ['bottle', .06, .33, 0xf6961d, '#ff8a00', '#ffffff', 'fruit']);
P('drink', 'beer', '캔맥주', '500ml', 2380, 'C', ['can', .042, .19, '#e9eef2', '#1a4fa0', 'star']);
P('drink', 'soju', '소주', '360ml', 1560, 'C', ['bottle', .036, .26, 0x2f9a57, '#ffffff', '#157a3b', 'drop']);
// ── 과자
P('snack', 'shrimpchip', '새우맛 과자', '90g', 1460, 'C', ['bag', .2, .27, .09, '#e4352b', '#ffe14a', 'shrimp']);
P('snack', 'potato', '감자칩', '66g', 1550, 'C', ['bag', .19, .26, .09, '#1f8a3b', '#ffffff', 'potato']);
P('snack', 'potatoL', '감자칩 대용량', '125g', 2630, 'C', ['bag', .23, .31, .11, '#f0b400', '#7a1c10', 'potato']);
P('snack', 'chocopie', '초코파이', '18개입', 6510, 'C', ['box', .3, .17, .16, '#c4161c', '#ffffff', 'choco']);
P('snack', 'chococake', '초코케이크', '12개입', 5780, 'C', ['box', .27, .16, .15, '#3a1b10', '#ffd26a', 'choco']);
P('snack', 'cracker', '참깨크래커', '280g', 3340, 'C', ['box', .25, .15, .08, '#f3d9a0', '#a34712', 'bread']);
P('snack', 'choco', '판초콜릿', '110g', 4400, 'C', ['box', .11, .2, .025, '#6a1220', '#f7d58a', 'choco']);
P('snack', 'gummy', '곰돌이 젤리', '250g', 6610, 'C', ['bag', .18, .23, .06, '#ffd000', '#0a5fb4', 'fruit']);
P('snack', 'worm', '꿈틀 젤리', '67g', 900, 'C', ['bag', .14, .18, .04, '#6fd04a', '#d02a7a', 'fruit']);
P('snack', 'energy', '견과 에너지바', '4개입', 4450, 'C', ['box', .2, .15, .07, '#355e3b', '#ffe6a8', 'grain']);
P('snack', 'gum', '민트껌', '26g', 1050, 'C', ['box', .12, .09, .03, '#0c8f6b', '#ffffff', 'leaf']);
P('snack', 'yakgwa', '약과', '200g', 3080, 'C', ['bag', .19, .19, .06, '#e5b35c', '#6a2f0a', 'choco']);
P('snack', 'yugwa', '조청유과', '200g', 7890, 'C', ['bag', .22, .27, .1, '#fbf3df', '#a5361d', 'grain']);
P('snack', 'chocobar', '초코바', '36g', 1060, 'C', ['box', .15, .06, .035, '#8a1c1c', '#ffffff', 'choco']);
P('snack', 'candy', '목캔디', '217g', 4900, 'C', ['bag', .16, .22, .06, '#0f5a4b', '#e4ffe9', 'star']);
// ── 냉동식품
P('frozen', 'mandu', '왕교자 만두', '1.12kg', 11370, 'C', ['bag', .27, .33, .1, '#17396b', '#ffffff', 'dumpling']);
P('frozen', 'mandu2', '고기만두', '900g', 8380, 'C', ['bag', .26, .31, .1, '#d95a1f', '#ffffff', 'dumpling']);
P('frozen', 'cutlet', '등심 돈까스', '450g', 9920, 'C', ['box', .27, .21, .07, '#f0a32a', '#5d2208', 'bread']);
P('frozen', 'hotdog', '모짜 핫도그', '5개입', 10200, 'E', ['box', .28, .2, .09, '#ffcf24', '#b0171c', 'sausage']);
P('frozen', 'pizza', '콤비네이션 피자', '415g', 6980, 'E', ['box', .28, .28, .04, '#1d1d1d', '#ff7a3d', 'pizza']);
P('frozen', 'nugget', '치킨너겟', '540g', 7980, 'E', ['bag', .24, .29, .1, '#f6c21c', '#8c1c13', 'potato']);
P('frozen', 'friedrice', '새우볶음밥', '4인분', 8480, 'E', ['bag', .25, .3, .09, '#e9512e', '#fff4d0', 'bowl']);
P('frozen', 'fries', '감자튀김', '1kg', 5480, 'E', ['bag', .24, .31, .1, '#c81e25', '#ffe05a', 'potato']);
P('frozen', 'patty', '동그랑땡', '1kg', 8980, 'E', ['bag', .24, .3, .1, '#7a3b1b', '#ffe6b5', 'potato']);
P('frozen', 'blueberry', '냉동 블루베리', '1kg', 12710, 'K', ['bag', .23, .28, .09, '#3b2f7d', '#ffffff', 'berry']);
P('frozen', 'fillet', '순살 고등어', '1kg', 19130, 'K', ['bag', .26, .27, .07, '#2b6f94', '#ffffff', 'fish']);
P('frozen', 'tteok', '냉동 떡볶이', '2인분', 5980, 'E', ['bag', .23, .27, .09, '#e02a2a', '#ffffff', 'chili']);
// ── 아이스크림
P('ice', 'melonbar', '메론맛 바', '75ml', 950, 'C', ['bag', .1, .22, .035, '#9ddc6a', '#ffffff', 'fruit']);
P('ice', 'cookiebar', '딸기쿠키 바', '70ml', 930, 'C', ['bag', .1, .22, .035, '#8c2f2a', '#ffc6d0', 'berry']);
P('ice', 'chestnutbar', '밤맛 바', '70ml', 930, 'C', ['bag', .1, .22, .035, '#e0b777', '#5a2e10', 'grain']);
P('ice', 'cone', '바닐라 콘', '160ml', 1740, 'C', ['cone', '#fff3d0', '#b5651d', 'cone']);
P('ice', 'cone2', '초코 콘', '160ml', 1660, 'C', ['cone', '#5a2a18', '#ffd98a', 'cone']);
P('ice', 'bunge', '붕어 아이스크림', '150ml', 1660, 'C', ['bag', .17, .15, .045, '#f6c36b', '#8a2b0e', 'fish']);
P('ice', 'tub', '바닐라 대용량', '900ml', 7340, 'C', ['cup', .1, .15, '#fff8e2', '#b5121b', 'cone']);

export const won = (n) => n.toLocaleString('ko-KR') + '원';
// 한 품목(1개 또는 grams 그램)의 실제 판매가. 10원 단위 반올림.
export const linePrice = (p, grams) => (p.per100 && grams ? Math.round((p.price * grams) / 1000) * 10 : p.price);
export const itemLabel = (p, grams) => (p.per100 && grams ? `${p.name} ${grams}g` : `${p.name} ${p.spec}`);
