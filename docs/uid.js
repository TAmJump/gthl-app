(function () {
const UIC={"access": "<rect x=\"7\" y=\"14\" width=\"18\" height=\"14\" rx=\"3\"/><path d=\"M11 14V9a5 5 0 0 1 10 0v5M16 20v3\"/>", "api": "<path d=\"M11 8l-8 8 8 8M21 8l8 8-8 8M19 4l-6 24\"/>", "audit": "<rect x=\"6\" y=\"5\" width=\"20\" height=\"24\" rx=\"3\"/><path d=\"M11 5V2h10v3M11 13l2 2 4-4M11 21l2 2 4-4M20 14h3M20 22h3\"/>", "card": "<rect x=\"3\" y=\"6\" width=\"26\" height=\"20\" rx=\"3\"/><path d=\"M3 12h26M7 21h7M22 17q5 3 0 6\"/>", "certificate": "<rect x=\"4\" y=\"4\" width=\"24\" height=\"19\" rx=\"2\"/><circle cx=\"16\" cy=\"16\" r=\"5\"/><path d=\"M13 21l-2 9 5-3 5 3-2-9M9 9h14\"/>", "cloud": "<path d=\"M8 25a6 6 0 0 1-1-12 9 9 0 0 1 17-1 7 7 0 0 1 0 13z\"/>", "contract": "<path d=\"M6 3h13l7 7v19H6zM19 3v8h7M10 15h12M10 20h7M16 26l9-9\"/>", "device": "<rect x=\"7\" y=\"3\" width=\"18\" height=\"26\" rx=\"3\"/><rect x=\"10\" y=\"7\" width=\"12\" height=\"13\" rx=\"2\"/><path d=\"M14 25h4\"/>", "emergency": "<path d=\"M3 9h18v15H3zM21 15h5l3 5v4h-8M9 12v8M5 16h8\"/><circle cx=\"9\" cy=\"25\" r=\"3\"/><circle cx=\"24\" cy=\"25\" r=\"3\"/>", "employee": "<rect x=\"6\" y=\"8\" width=\"20\" height=\"20\" rx=\"3\"/><path d=\"M12 8V4h8v4\"/><circle cx=\"16\" cy=\"15\" r=\"3\"/><path d=\"M10 24c0-6 12-6 12 0\"/>", "face": "<path d=\"M4 11V5h6M22 5h6v6M28 22v5h-6M10 27H4v-5M11 13h1M20 13h1M16 14v4M12 22q4 3 8 0\"/>", "family": "<path d=\"M16 29S2 19 2 11a7 7 0 0 1 14-2 7 7 0 0 1 14 2c0 8-14 18-14 18z\"/>", "fingerprint": "<path d=\"M5 15a11 11 0 0 1 22 0v5M9 23v-8a7 7 0 0 1 14 0v11M13 27V15a3 3 0 0 1 6 0v13M5 20v5\"/>", "guarantee": "<path d=\"M16 3l12 5v9c0 6-6 10-12 13C10 27 4 23 4 17V8zM10 16l4 4 8-9\"/>", "health": "<path d=\"M3 16h7l3-8 5 16 3-8h8M16 28C-7 15 5 0 16 8 27 0 39 15 16 28z\"/>", "history": "<circle cx=\"16\" cy=\"16\" r=\"12\"/><path d=\"M16 8v9l6 3\"/>", "home": "<path d=\"M3 15L16 3l13 12M7 12v17h18V12M13 29V19h6v10\"/>", "identity": "<rect x=\"4\" y=\"6\" width=\"24\" height=\"20\" rx=\"3\"/><circle cx=\"12\" cy=\"13\" r=\"3\"/><path d=\"M7 22c0-6 10-6 10 0M20 12h5M20 17h5\"/>", "location": "<circle cx=\"16\" cy=\"16\" r=\"10\"/><circle cx=\"16\" cy=\"16\" r=\"3\"/><path d=\"M16 2v5M16 25v5M2 16h5M25 16h5\"/>", "membership": "<circle cx=\"11\" cy=\"10\" r=\"4\"/><circle cx=\"23\" cy=\"12\" r=\"3\"/><path d=\"M3 26v-4a8 8 0 0 1 16 0v4M20 19a6 6 0 0 1 9 6\"/>", "mobility": "<rect x=\"7\" y=\"3\" width=\"18\" height=\"22\" rx=\"5\"/><path d=\"M7 14h18M12 25l-4 5M20 25l4 5M12 20h1M20 20h1M12 8h8\"/>", "notification": "<path d=\"M6 23h20l-3-5v-7a7 7 0 0 0-14 0v7zM13 27h6\"/>", "palette": "<path d=\"M16 3a13 13 0 0 0 0 26c4 0 5-3 3-5s0-4 3-4h3c7-3 3-17-9-17z\"/><circle cx=\"9\" cy=\"12\" r=\"1\"/><circle cx=\"16\" cy=\"8\" r=\"1\"/><circle cx=\"23\" cy=\"12\" r=\"1\"/>", "payment": "<rect x=\"3\" y=\"7\" width=\"26\" height=\"18\" rx=\"3\"/><path d=\"M3 13h26M8 20h6M22 20h3\"/>", "pet-tag": "<path d=\"M5 12l7-8h15v15l-8 9z\"/><circle cx=\"21\" cy=\"10\" r=\"2\"/><path d=\"M12 17h7M15 14v6\"/>", "pet": "<ellipse cx=\"7\" cy=\"12\" rx=\"3\" ry=\"4\"/><ellipse cx=\"14\" cy=\"7\" rx=\"3\" ry=\"4\"/><ellipse cx=\"22\" cy=\"8\" rx=\"3\" ry=\"4\"/><ellipse cx=\"27\" cy=\"15\" rx=\"3\" ry=\"4\"/><path d=\"M7 24c0-5 6-10 10-10s10 6 10 10c0 7-7 3-10 3S7 31 7 24z\"/>", "pill": "<path d=\"M8 26a7 7 0 0 1-2-11L15 6a7 7 0 0 1 10 10l-9 9a7 7 0 0 1-8 1zM11 11l10 10\"/>", "print": "<path d=\"M8 12V3h16v9M8 24H3V12h26v12h-5M8 19h16v10H8zM23 16h2\"/>", "qr": "<path d=\"M4 4h9v9H4zM19 4h9v9h-9zM4 19h9v9H4zM19 19h4v4h-4zM25 25h3v3h-3zM19 27h3M27 18v4\"/>", "settings": "<circle cx=\"16\" cy=\"16\" r=\"6\"/><path d=\"M16 2v5M16 25v5M2 16h5M25 16h5M6 6l4 4M22 22l4 4M6 26l4-4M22 10l4-4\"/>", "support": "<path d=\"M5 19v-4a11 11 0 0 1 22 0v4M5 16h5v9H5zM22 16h5v9h-5zM27 25q0 5-11 5\"/>", "visit": "<path d=\"M16 29S5 18 5 12a11 11 0 0 1 22 0c0 6-11 17-11 17z\"/><circle cx=\"16\" cy=\"12\" r=\"4\"/>"};
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uic = (n, cls = '') => `<svg class="uic ${cls}" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${UIC[n] || ''}</svg>`;

// ---- カードデザイン（指示書 05：6色・指紋版） ----
const CARDS = [
  { k: 'black', name: 'BLACK', bg: '#20262e', fg: '#ffffff' },
  { k: 'platinum', name: 'PLATINUM', bg: '#cbd1d6', fg: '#26313b' },
  { k: 'white', name: 'WHITE', bg: '#f4f3ef', fg: '#26313b' },
  { k: 'navy', name: 'NAVY', bg: '#152e50', fg: '#ffffff' },
  { k: 'gold', name: 'GOLD', bg: '#a78a54', fg: '#ffffff' },
  { k: 'burgundy', name: 'BURGUNDY', bg: '#582c3c', fg: '#ffffff' },
];
function cardSvg(k = 'black', o = {}) {
  const c = CARDS.find((x) => x.k === k) || CARDS[0];
  const line1 = o.name ? esc(o.name).slice(0, 22) : 'PERSONAL ACCESS KEY';
  const line2 = o.sub ? esc(o.sub) : 'BATTERY FREE / BIOMETRIC + NFC · CONCEPT';
  const stamp = o.stamp ? `<g><rect x="560" y="40" width="250" height="60" rx="30" fill="${o.stampColor || '#b3261e'}"/><text x="685" y="80" font-size="26" font-weight="bold" text-anchor="middle" fill="#fff" letter-spacing="4">${esc(o.stamp)}</text></g>` : '';
  return `<svg class="uidcard" viewBox="0 0 856 540" role="img" aria-label="UNIVERSAL ID カード ${c.name}"><rect x="2" y="2" width="852" height="536" rx="40" fill="${c.bg}" stroke="#88919a" stroke-width="2"/><g font-family="Arial,sans-serif" fill="${c.fg}"><text x="55" y="88" font-size="37" font-weight="bold" letter-spacing="7">UNIVERSAL ID</text><text x="56" y="131" font-size="19" letter-spacing="5" opacity=".78">ONE ID. EVERYWHERE.</text><rect x="56" y="193" width="130" height="100" rx="18" fill="#c9b178"/><path d="M56 226h130M56 259h130M100 193v100M143 193v100" stroke="#827047" stroke-width="2"/><path d="M218 214q38 29 0 58M234 202q52 41 0 82M250 190q65 53 0 106" fill="none" stroke="${c.fg}" stroke-width="7" stroke-linecap="round"/><rect x="690" y="230" width="113" height="120" rx="12" fill="#171c22" stroke="#859099"/><g stroke="#b0c8ca" fill="none" stroke-width="4"><path d="M710 280c0-50 73-50 73 0v35M722 320v-40c0-35 48-35 48 0v48M735 328v-48c0-17 22-17 22 0v50"/></g><text x="56" y="442" font-size="27" letter-spacing="5">${line1}</text><text x="56" y="480" font-size="19" opacity=".75">${line2}</text></g>${stamp}</svg>`;
}

// ---- 状態（指示書 01：公開・限定試験・準備中） ----
const ST = {
  live: ['提供中', 'st-live', 'GOTOLIFE（GotoLink・GotoLink Animal）として実際に使える'],
  demo: ['デモ', 'st-demo', '架空データの操作デモで体験できる。実データ・実機には未接続'],
  soon: ['準備中', 'st-soon', '提携・審査・実機試験・法務確認のあとに提供。ボタンでは実行しない'],
};
const badge = (s) => `<span class="stb ${ST[s][1]}">${ST[s][0]}</span>`;

// ---- 機能（指示書 03） ----
const FEATURES = [
  { s: 'identity', ic: 'identity', n: '本人確認', st: 'live', me: '一度登録すれば、病院・施設・会社ごとに同じことを書かずに済む。', spec: '無料登録・メール確認・本人確認状態を分けて管理。氏名・ふりがな・生年月日・住所・連絡先・写真は、必要な場面ごとに集める。公的個人認証（JPKI）は準備中。12桁の個人番号は取得しない。', b2b: '本人確認事業者・行政：再入力の削減、本人確認の連携', now: '登録 → 同意 → 確認状態 → 共有の許可 → 履歴。未確認の項目は未確認と表示。', price: '個人 0円' },
  { s: 'card', ic: 'card', n: 'カード・QR・NFC', st: 'demo', me: '充電不要のカード1枚。なくしても止めて作り直せる。アカウントは生涯続く。', spec: 'カード発行の申請・紐付け・状態・再発行・失効・着せ替え。QRは照会用の不透明なトークンだけを持ち、それ自体は本人の証明ではない。', b2b: 'カードOEM・印刷・コンビニ：発行とデザインの流通', now: 'デモカードの表示、QR照会の流れ、カード停止の試験。IC カードの実発行は準備中。', price: 'カードは導入企業の実費' },
  { s: 'fingerprint', ic: 'fingerprint', n: '生体認証', st: 'soon', me: '暗証番号を覚えなくても、本人だけが使える。', spec: 'カード内の指紋照合、FIDO2／WebAuthn、顔照合＋なりすまし検知。スマホの生体認証は「端末の持ち主の確認」で、患者本人の確認とは別に扱う。', b2b: 'OEM・認証ベンダー：SDKと暗号鍵の管理', now: '生体の登録・照合は準備中。デモでも「成功」を本番の認証として扱わない。', price: '指紋カードは企業負担または任意購入' },
  { s: 'access', ic: 'access', n: '鍵・入退室', st: 'demo', me: '職場や施設ごとに鍵やカードを持ち歩かなくて済む。', spec: '施設・扉・時間帯ごとの権限、入退室の記録、失効。既存設備の管理APIやゲートウェイで接続。避難・非常時の解錠は独立させる。', b2b: '電子錠メーカー・ビル管理：発行・再発行の削減', now: '仮想の扉で権限の付与と停止を体験。実際の解錠は準備中。', price: '端末管理 100円／台・月（案）、機器・施工は別' },
  { s: 'employee', ic: 'employee', n: '社員証・勤怠', st: 'demo', me: '転職してもカードは自分のもの。会社の権限だけが付け外しされる。', spec: '法人への所属・職員資格・有効期限・役割・出退勤。退職時は所属の権限だけを削除。カードは個人が持つ。', b2b: '企業・病院：再発行の削減、入退室と勤怠の連携', now: '架空社員の招待・所属解除・記録の出力。給与連携は準備中。', price: '法人ID管理 100円／人・月（案）' },
  { s: 'membership', ic: 'membership', n: '会員証', st: 'demo', me: 'ジムや店ごとの会員カードを持たなくて済む。', spec: '施設ごとの会員番号、入会・休会・退会、有効期限、会員権限。', b2b: 'ジム・ホテル・小売：カード不要、受付の効率化', now: '架空の会員証の表示と状態変更。外部の会員DBとの接続は準備中。', price: '法人ID管理に含む（案）' },
  { s: 'payment', ic: 'payment', n: '決済', st: 'soon', me: '—', spec: 'カード会社・決済代行会社を通して接続。カード情報は自社で保存しない。本人確認と決済の認証は別に扱う。', b2b: 'カードブランド・決済代行：決済連携と手数料の契約', now: '紹介と導入相談のみ。チャージ・支払い・返金はすべて準備中。', price: '提携契約後のみ' },
  { s: 'mobility', ic: 'mobility', n: '交通', st: 'soon', me: '—', spec: '交通系ICの事業者と提携して接続。既存ICの複製はしない。改札の処理速度・オフライン・認証要件を検証。', b2b: '交通事業者：共通の媒体の提案', now: '残高・乗車・チャージは準備中。画面に実際の残高は出さない。', price: '提携契約後のみ' },
  { s: 'health', ic: 'health', n: '医療情報', st: 'soon', me: '病院が変わっても、自分の既往歴や薬を伝えやすくなる。', spec: '既往歴・手術・検査・アレルギー・服薬・健診・かかりつけ・介護の情報。出どころ（自己申告／医療機関／公的API）・更新日・確からしさを項目ごとに表示。カードには保存しない。', b2b: '病院・薬局・電子カルテ：FHIR 等の適合確認', now: '架空の医療プロフィールのみ。外部の診療情報の取得・資格確認は準備中。', price: '提携契約後に設定' },
  { s: 'emergency', ic: 'emergency', n: '救急情報', st: 'demo', me: '意識がないときでも、緊急連絡先と必要な情報が救急隊・病院に届く。', spec: '認証された医療従事者が、所属・必要性・症例を記録したうえで限られた項目だけを照会。通常時と緊急時を分け、本人の意識がないときに指紋を必須にしない。照会はすべて記録し、本人に通知。', b2b: '消防・救急・病院：照会時間の短縮、緊急連絡先', now: '架空の患者で「理由の入力 → 限定表示 → 監査記録」を体験。実際の救急連携は準備中。', price: '個人 0円' },
  { s: 'pill', ic: 'pill', n: '薬・診察券', st: 'soon', me: '診察券と薬の情報が一か所にまとまる。', spec: '薬剤名・用量・開始終了・処方元・確認日、医療機関ごとの診察券番号。自己申告と公的な取得を区別。', b2b: '薬局・クリニック：受付と薬剤照合', now: '見本の表示のみ。電子処方箋・薬局APIは準備中。', price: '提携契約後に設定' },
  { s: 'guarantee', ic: 'guarantee', n: '身元保証・終身サポート', st: 'live', me: '保証人がいなくても、入院・入居・就職で断られにくくなる。本人の費用は0円。', spec: 'GOTOLIFE。デジタル証明書、緊急連絡、生活支援（240項目）、生前・死後の希望、契約の管理。受け入れる側が費用を負担する仕組み。無料登録だけでは保証契約は成立しない。', b2b: '病院・介護施設・家主・企業：保証人がいない人の受け入れ', now: '本人登録・証明書の発行とQR照会・生活支援の申込・希望と契約の管理が使える。', price: '個人 0円／法人は個別見積', link: ['#/', 'GOTOLIFE のページへ', 'lp-life'] },
  { s: 'pet', ic: 'pet', n: 'ペット・家族', st: 'live', me: '自分に何かあっても、ペットの行き先と世話が引き継がれる。', spec: 'GotoLink Animal。ペットのプロフィール・かかりつけ・食事と投薬・緊急時の引取先・見送りの希望、引取りから返骨までの工程記録。人のIDとペットのタグは分けて管理。', b2b: '動物病院・預かり・火葬・保護団体・保険：引継ぎと工程記録', now: 'ペットの登録と希望の登録が使える。工程記録は架空データのデモ。', price: '登録 0円／手配は個別見積', link: ['pet.html', 'GotoLink Animal のページへ'] },
  { s: 'contract', ic: 'contract', n: '電子契約', st: 'demo', me: '入居や在宅サービスの何枚もの契約書に、同じことを書かなくて済む。', spec: '施設入居・訪問介護・訪問看護・訪問診療・薬局・福祉用具・身元保証・賃貸・雇用。共通の項目は自動で入り、契約ごとに説明・同意・署名・版の管理・配布。まとめて署名しても文書ごとに意思を確認。', b2b: '介護施設・契約ベンダー：入居契約の時間短縮', now: '契約の下書き・説明チェック・架空の同意。法的な電子署名・本番契約は準備中。', price: '100円／件（案）' },
  { s: 'visit', ic: 'visit', n: '訪問の記録（EVV）', st: 'demo', me: '誰が、いつ来て、いつ帰ったかが残る。', spec: '職員と利用者の両方を確認し、開始・終了・場所・サービス種別・契約・方法・例外を記録。利用者が認証できないときもサービスは止めず、例外として記録し管理者が確認。', b2b: '訪問介護・看護・診療・薬局・清掃・修理：訪問の証跡', now: '架空の訪問で開始・終了・例外・訂正を体験。実際の生体認証と請求連携は準備中。', price: '1〜5円／訪問（案）' },
  { s: 'audit', ic: 'audit', n: '監査・実施証明', st: 'demo', me: '—', spec: '署名付きの記録から、重複訪問・時間・移動・資格・契約の食い違いを検出。警告は不正の確定ではない。', b2b: '保険者・監査・事業者：確認の手間の削減', now: '架空の記録で警告・レビュー・CSV出力を体験。公的な証明としては扱わない。', price: '証跡の出力 10円（案）' },
  { s: 'certificate', ic: 'certificate', n: '資格・証明書', st: 'live', me: '資格や証明書を、相手がその場で確かめられる。', spec: '発行元・資格名・確認日・期限・失効を管理し、照会で有効性を確認。自己申告は未確認として表示。', b2b: '資格団体・企業：有効性の照会', now: 'GOTOLIFE の保証証明書は発行とQR照会が使える。外部の発行元との連携は準備中。', price: '照会 1〜10円／件（案）' },
  { s: 'family', ic: 'family', n: '代理・家族・意思表示', st: 'demo', me: '家族や代理人に、決めた範囲だけを任せられる。', spec: '代理権の根拠・範囲・期限、家族との共有、事前の意思表示・死後の希望。本人の意思と代理の同意を区別。', b2b: '家族・後見・医療介護：権限の適正な管理', now: '生前・死後の希望の登録は使える。共有範囲の設定と解除はデモ。法的な代理の確認は準備中。', price: '個人 0円' },
  { s: 'palette', ic: 'palette', n: 'デザイン変更', st: 'demo', me: 'カードの見た目を選べる。', spec: '薄いスキンで着せ替え。センサー・QR・接点は覆わない。コンビニ印刷の予約、限定デザイン。', b2b: '印刷・コンビニ・ライセンサー：印刷の流通', now: '6色の指紋版デザインを選べる。印刷の注文は準備中。', price: '100〜300円（案）、印刷費は別' },
  { s: 'history', ic: 'history', n: '履歴・紛失・プライバシー', st: 'demo', me: '誰に何を見せたかが分かり、なくしたらすぐ止められる。', spec: '認証・開示・契約・権限の履歴、カード停止、アカウントの回復、同意の撤回、訂正・削除の申請。', b2b: '事業者：失効と監査の標準化', now: '見本の履歴とカード停止を体験。実際の回復の試験は公開前に実施。', price: '個人 0円' },
];
const FS = Object.fromEntries(FEATURES.map((f) => [f.s, f]));

// ---- 料金（指示書 14） ----
const PRICES = [
  ['個人の登録・アプリ・緊急情報・身元保証の会員登録', '0円'],
  ['カード', '導入企業の実費。高機能版・再発行は条件別'],
  ['法人のID管理', '100円／人・月（案）'],
  ['端末の管理', '100円／台・月（案）。機器・施工は別'],
  ['訪問の記録（EVV）', '1〜5円／訪問（案）。証跡の出力 10円（案）'],
  ['電子契約', '100円／件（案）'],
  ['本人照会・API', '1〜10円／件（案）'],
  ['カードデザイン', '100〜300円（案）。印刷費は別'],
  ['身元保証・終身サポート（GOTOLIFE）・ペット（GotoLink Animal）', '受け入れる側の負担・必要時の個別見積'],
  ['決済・交通', '提携契約後のみ'],
];

// ---- 想定する連携先（指示書 17。提携済みではない） ----
const PARTNERS = [
  ['病院・介護施設', '社員証・鍵・診察券・入居契約・緊急情報・身元保証', '既存の端末と契約業務の調査'],
  ['訪問事業者', '訪問記録の確からしさ。今の記録ソフトはそのまま、例外の運用も', 'デモ・実証への参加'],
  ['ホテル・ジム・企業', '個人カードの再利用、権限の付与と停止、会員・勤怠', '端末の調査・見積'],
  ['電子錠・カードOEM', '既存設備の活用、カード・端末の調達、SDKと販売の連携', '技術提携'],
  ['薬局・クリニック・電子カルテ', '本人情報の連携、契約・薬剤・診療情報（準備中）', 'API仕様の協議'],
  ['決済・交通', '共通の媒体への連携（準備中）', '事業提携の協議'],
  ['動物病院・ペット施設', '飼い主不在時の引継ぎ・工程記録・家族への共有', 'GotoLink Animal の提携'],
  ['行政・保険者', '本人確認、監査の補助、情報共有の実証（準備中）', '実証・制度の確認'],
  ['印刷・コンビニ', 'カードスキンの印刷とデザインの流通（準備中）', '印刷仕様の協議'],
];

// ---- 端末の接続方式（指示書 09） ----
const OEM = [
  ['A 既存の管理API', '既存の電子錠・入退室システムの管理APIに接続。機器は買い足さない場合もある'],
  ['B ゲートウェイ', '施設の管理システムと UNIVERSAL ID の間に変換装置を置く（目標 1〜3万円／施設）'],
  ['C 読み取り端末', 'NFC・QR・指紋／顔の端末を設置（目標 3千円〜10万円、方式による）'],
];

function pubHead(active) {
  const a = (k) => (active === k ? ' class="on"' : '');
  return `<div class="grpbar"><a href="https://115en.com/">← <b>115en</b> GROUP TOP</a>${active ? '<a href="#/">← <b>GOTOLIFE</b> TOP</a>' : ''}<a href="https://npo.115en.com/">NPO法人 GO TO HAPPY LIFE</a></div>
  <header class="lphead uidhead">
    <a class="uidbrand" href="#/"><b>GOTO<i>LIFE</i></b><small>身元保証・終身サポート・後見　｜　NPO法人 GO TO HAPPY LIFE</small></a>
    <nav class="lpnav">
      <a href="#/" data-jump="lp-life">GOTOLIFEとは</a><a href="#/" data-jump="lp-link"${a('features')}>GotoLink ID</a><a href="pet.html">ペット</a>
      <a href="#/pricing"${a('pricing')}>料金</a><a href="#/partners"${a('partners')}>法人・提携</a><a href="#/demo"${a('demo')}>デモ</a>
    </nav>
    <div class="row" style="gap:8px"><a class="btn sm ghost" href="#/" data-jump="join" data-mode="login">ログイン</a><a class="btn sm cta" href="#/" data-jump="join">無料ではじめる</a></div>
  </header>`;
}
const pubFoot = () => `<section class="lp lpend uidfoot"><p class="small muted">GotoLink（UNIVERSAL ID）は構想・限定試験の段階。国の身分証明書・保険証の代替ではない。表示している連携先・端末は想定であり、提携済みを示すものではない。<br>GOTOLIFE（GotoLink／GotoLink Animal）運営：特定非営利活動法人 GO TO HAPPY LIFE／お問い合わせ info@115en.com／<a href="#/security">安全と準備中の方針</a>・<a href="terms.html">利用規約</a>・<a href="privacy.html">プライバシーポリシー</a></p></section>`;

const featureTile = (f) => `<a class="ftile" href="#/features/${f.s}">${uic(f.ic)}<b>${esc(f.n)}</b>${badge(f.st)}</a>`;

function landingBlocks() {
  return {
    link: `
  <section class="lp gl-sec" id="lp-link">
    <div class="link-grid">
      <div>
        <div class="eyebrow">GotoLink ｜ UNIVERSAL ID — ONE ID. EVERYWHERE.</div>
        <h1 class="uidh1">一人に、一つ。</h1>
        <p class="uidlead">GOTOLIFE の会員が持つ、充電のいらないカードとアプリ。本人確認・証明書・緊急連絡・契約・医療と生活の情報・ペットを、病院・施設・会社をまたいでつなぐ。カードはなくしても作り直せて、IDは生涯続く。</p>
        <div class="metrics speed">
          <div><small class="k">FEATURES</small><b>20</b><small>本人確認から決済・交通まで（提供中・デモ・準備中）</small></div>
          <div><small class="k">LIFETIME</small><b>1<span>ID</span></b><small>カードは交換でき、IDは生涯続く</small></div>
        </div>
      </div>
      <div class="cardstage"><div id="heroCard">${cardSvg('navy')}</div>
        <div class="swatch" id="heroSw">${CARDS.map((c) => `<button type="button" data-k="${c.k}" style="--c:${c.bg}" class="${c.k === 'navy' ? 'on' : ''}" aria-label="${c.name}"></button>`).join('')}<span>指紋版コンセプト・6色</span></div></div>
    </div>
    <h2 style="margin-top:44px">GotoLink でできること</h2>
    <p>いま使えるもの、デモで試せるもの、準備中のものを分けて表示。押すと、仕組み・個人のメリット・法人への提案・現在の状態が出ます。</p>
    <div class="stlegend">${Object.keys(ST).map((k) => `<span>${badge(k)}${esc(ST[k][2])}</span>`).join('')}</div>
    <div class="fgrid2">${FEATURES.map(featureTile).join('')}</div>
    <div class="row" style="gap:10px;margin-top:22px"><a class="btn cta" href="#/demo">デモを試す <span>→</span></a><a class="btn ghost" href="#/features">機能の一覧を見る</a></div>
    <p class="micro">国の身分証明書・保険証の代替ではありません。決済・交通・電子錠・医療情報・公的個人認証・生体認証は、提携・審査・実機試験・法務確認のあとに提供します。</p>
  </section>

  <section class="lp band" id="lp-uidhow">
    <div class="eyebrow">HOW IT CONNECTS.</div>
    <h1>カードは交換でき、<br>IDは生涯続く。</h1>
    <p>本人が持つのは、カードとアプリ。会社・病院・施設は、自分の範囲の権限だけを付け外しする。退職すれば会社の権限だけが外れ、カードとIDは本人の手元に残る。</p>
    <div class="how">
      <div class="hnode"><small>PERSON</small><strong>本人</strong><span>カード・アプリ<br>同意・共有の範囲を自分で決める</span><em>¥0</em></div>
      <div class="harrow">⇄<small>照会・認証</small></div>
      <div class="hnode core"><small>GotoLink</small><strong>ID・権限・同意・記録</strong><span>本人確認／権限の付与と停止<br>契約・訪問・照会の記録</span></div>
      <div class="harrow">⇄<small>権限の付与</small></div>
      <div class="hnode"><small>ORGANIZATIONS</small><strong>事業者</strong><span>病院・施設・会社<br>家主・動物病院</span><em>月額・件数</em></div>
      <div class="hins"><small>GOTOLIFE</small><strong>身元保証・終身サポート・後見／GotoLink Animal</strong><span>人の手が要る支援は GOTOLIFE が、同じIDの上で引き受ける</span></div>
    </div>
  </section>`,
    biz: `
  <section class="lp" id="lp-pricing">
    <div class="eyebrow">PRICING.</div>
    <h1>個人は無料。<br>費用は、使う事業者が。</h1>
    <p>初回のカードは導入企業が負担し、個人が持ち続ける。端末・施工は企業の負担。料金はすべて案で、導入相談で確定します。</p>
    <div class="ptable">${PRICES.map(([a, b]) => `<div><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('')}</div>
    <div class="row" style="gap:10px;margin-top:20px"><a class="btn cta" href="#/partners">導入・提携の相談 <span>→</span></a><a class="btn ghost" href="#/pricing">料金の詳細</a></div>
  </section>

  <section class="lp band" id="lp-demo">
    <div class="eyebrow">DEMO.</div>
    <h1>架空のデータで、<br>そのまま触れる。</h1>
    <p>カード → 法人の権限 → 仮想の扉 → 契約 → 訪問の記録 → 救急の限定照会 → ペットの工程。実際の認証・解錠・決済ではありません。</p>
    <a class="btn cta" href="#/demo" style="max-width:300px">デモを開く <span>→</span></a>
  </section>`,
  };
}

function bindCardSwatch(root, target, cb) {
  if (!root) return;
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-k]'); if (!b) return;
    root.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
    target.innerHTML = cardSvg(b.dataset.k, cb ? cb(b.dataset.k) : {});
    if (cb) cb(b.dataset.k, true);
  });
}

// ---- 公開ページ ----
function pageFeatures(slug) {
  const f = FS[slug];
  if (!f) return `${pubHead('features')}
  <section class="lp"><div class="eyebrow">FEATURES.</div><h1>機能の一覧</h1>
    <div class="stlegend">${Object.keys(ST).map((k) => `<span>${badge(k)}${esc(ST[k][2])}</span>`).join('')}</div>
    ${['live', 'demo', 'soon'].map((s) => `<h3 class="fgh">${badge(s)} ${FEATURES.filter((x) => x.st === s).length}件</h3><div class="fgrid2">${FEATURES.filter((x) => x.st === s).map(featureTile).join('')}</div>`).join('')}
  </section>${pubFoot()}`;
  const i = FEATURES.indexOf(f), prev = FEATURES[(i + FEATURES.length - 1) % FEATURES.length], next = FEATURES[(i + 1) % FEATURES.length];
  return `${pubHead('features')}
  <section class="lp fdetail">
    <a class="small" href="#/features">← 機能の一覧</a>
    <div class="fdh">${uic(f.ic, 'lg')}<div><div class="eyebrow">/features/${f.s}</div><h1>${esc(f.n)}</h1>${badge(f.st)}</div></div>
    <dl class="kv big">
      ${f.me !== '—' ? `<dt>個人のメリット</dt><dd>${esc(f.me)}</dd>` : ''}
      <dt>仕組み</dt><dd>${esc(f.spec)}</dd>
      <dt>法人・提携先への提案</dt><dd>${esc(f.b2b)}</dd>
      <dt>現在できること</dt><dd>${esc(f.now)}</dd>
      <dt>料金（案）</dt><dd>${esc(f.price)}</dd>
    </dl>
    <div class="row" style="gap:10px;margin-top:22px">
      ${f.link ? `<a class="btn cta" href="${f.link[0]}"${f.link[2] ? ` data-jump="${f.link[2]}"` : ''}>${esc(f.link[1])} <span>→</span></a>` : ''}
      ${f.st !== 'soon' ? `<a class="btn ${f.link ? 'ghost' : 'cta'}" href="#/demo">デモを試す</a>` : ''}
      <a class="btn ghost" href="#/partners?f=${f.s}">導入・提携の相談</a>
    </div>
    <div class="fnav"><a href="#/features/${prev.s}">← ${esc(prev.n)}</a><a href="#/features/${next.s}">${esc(next.n)} →</a></div>
  </section>${pubFoot()}`;
}

function pagePricing() {
  return `${pubHead('pricing')}
  <section class="lp"><div class="eyebrow">PRICING.</div><h1>料金（案）</h1>
    <p>一般の利用者は無料。初回のカードは導入企業がスポンサーとして負担し、個人が持ち続ける。退職すれば所属の権限だけが外れる。指紋カードが高価な場合は企業負担または任意購入。無料のカードが高い保証水準を装うことはしない。</p>
    <div class="ptable">${PRICES.map(([a, b]) => `<div><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('')}</div>
    <h3 style="margin-top:28px">端末の接続方式</h3>
    <div class="ptable">${OEM.map(([a, b]) => `<div><span>${esc(a)}</span><b style="font-weight:500">${esc(b)}</b></div>`).join('')}</div>
    <p class="small muted" style="margin-top:14px">端末・カードの価格は目標値・過去の公開情報の参考で、正式な見積ではない。NFCに対応していることと、安全な本人認証ができることは別。指紋必須にできるのは、実機でカード内の認証と暗号の検証が確認できた構成のみ。</p>
    <a class="btn cta" href="#/partners" style="max-width:300px;margin-top:10px">導入の相談 <span>→</span></a>
  </section>${pubFoot()}`;
}

function pagePartners() {
  const qf = new URLSearchParams(location.hash.split('?')[1] || '').get('f');
  const f = FS[qf];
  return `${pubHead('partners')}
  <section class="lp"><div class="eyebrow">FOR ORGANIZATIONS.</div><h1>法人・提携先の方へ</h1>
    <p>下の業種は連携を想定する相手先で、提携済みを示すものではありません。</p>
    <div class="ptner">${PARTNERS.map(([a, b, c]) => `<div><h3>${esc(a)}</h3><p>${esc(b)}</p><small>相談の入口：${esc(c)}</small></div>`).join('')}</div>
  </section>
  <section class="lp band" id="lead">
    <div class="eyebrow">CONTACT.</div><h1>導入・提携の相談</h1>
    <p>送信するとメールソフトが開きます。医療・生体・患者の情報は書かないでください。</p>
    <form id="leadf" class="card leadf stack">
      <div class="grid2"><label class="f">法人名<input name="org" required></label><label class="f">ご担当者<input name="person" required></label></div>
      <div class="grid2"><label class="f">連絡先（メール・電話）<input name="contact" required></label><label class="f">業種<input name="industry" placeholder="例：病院、訪問介護、管理会社"></label></div>
      <div class="grid2"><label class="f">利用人数<input name="users" inputmode="numeric"></label><label class="f">施設数・扉数<input name="doors"></label></div>
      <label class="f">既存の端末メーカー・型番（分かれば）<input name="vendor"></label>
      <label class="f">関心のある機能<input name="feature" value="${f ? esc(f.n) : ''}"></label>
      <label class="f">課題・導入希望時期<textarea name="memo" rows="3"></textarea></label>
      <label class="check"><input type="checkbox" required><span>入力した内容を、相談への回答のために使うことに同意する</span></label>
      <button class="btn cta" type="submit">メールで送る <span>↗</span></button>
    </form>
  </section>${pubFoot()}`;
}

function pageSecurity() {
  const rows = [
    ['しないこと', '12桁の個人番号・カード番号を保存しない。指紋の原本をクラウドに保存しない。提携済み・法的に証明済み・保険証の代替といった未確認の表示をしない。デモの成功を実際の認証として表示しない。'],
    ['QR', 'QRは照会用のトークンだけを持ち、個人情報を載せない。それ自体は本人の証明ではなく、解錠や決済には使わない。失効すれば照会できなくなる。'],
    ['権限', '本人・代理人・法人管理者・職員・医療職・ペット提携先・運営者・監査者で、見られる範囲を分ける。法人管理者は医療情報を見られない。'],
    ['救急', '医療職が所属・資格・目的・症例を記録したうえで、限られた項目だけを期限付きで照会。照会はすべて記録し、本人に通知する。'],
    ['個人情報', '利用目的・第三者提供・委託を明示し、開示・訂正・削除・同意の撤回に応じる。健診結果・前歴・障害などは、項目ごとに本人が見せる範囲を選ぶ。'],
    ['身元保証', '契約の状態・範囲・連絡先のみを照会に使う。医療の同意権や金銭の保証を自動では付けない。金銭面は保険会社の商品で対応。'],
    ['準備中の機能', '決済・交通・電子錠・医療情報・公的個人認証・生体認証・電子署名は、画面でもサーバーでも実行しない。'],
  ];
  return `${pubHead('security')}
  <section class="lp"><div class="eyebrow">SECURITY & POLICY.</div><h1>安全と準備中の方針</h1>
    <dl class="kv big">${rows.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
  </section>${pubFoot()}`;
}

// ---- デモ（指示書 16：営業デモの順序） ----
const DEMO_TABS = [['card', 'カード'], ['org', '法人の権限'], ['contract', '契約'], ['visit', '訪問の記録'], ['emergency', '救急の照会'], ['pet', 'ペットの工程']];
const PET_STEPS = [['依頼受付', '飼い主の入院連絡、ケース番号'], ['現地確認', '安否・写真・入室の取り決め'], ['引取り', 'ペットID・タグ・受渡しの確認'], ['移送', '出発・到着・担当者'], ['一時預かり', '食事・投薬・日々の記録'], ['終生飼養／譲渡／帰宅', '同意・新しい預け先'], ['看取り／火葬', '提携先・個別／合同'], ['返骨／完了', '返却確認・家族への共有']];
const demoState = () => ({ design: 'black', active: true, door: false, member: true, contracts: [false, false, false], agreed: false, visit: 0, flag: false, emOpen: false, pet: 2, log: [['09:00', 'デモ開始']] });
let D = demoState();
function dlog(m) { const t = new Date(); D.log.unshift([`${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`, m]); }
function pageDemo() {
  const tab = new URLSearchParams(location.hash.split('?')[1] || '').get('t') || 'card';
  return `${pubHead('demo')}
  <div class="demobar">デモ：登場する人物・法人・データはすべて架空。実際の認証・解錠・決済・医療照会ではありません。実在の情報は入力しないでください。</div>
  <section class="lp demo">
    <div class="eyebrow">DEMO.</div><h1>デモ</h1>
    <div class="dtabs">${DEMO_TABS.map(([k, n], i) => `<a href="#/demo?t=${k}" class="${k === tab ? 'on' : ''}"><b>${i + 1}</b>${n}</a>`).join('')}</div>
    <div class="dgrid"><div class="dmain" id="dmain">${demoPane(tab)}</div>
      <aside class="dlog"><h3>記録（デモ）</h3><ol id="dlog">${D.log.map(([t, m]) => `<li><time>${t}</time>${esc(m)}</li>`).join('')}</ol><button class="btn sm ghost" id="dreset">最初からやり直す</button></aside></div>
  </section>${pubFoot()}`;
}
function demoPane(t) {
  if (t === 'card') return `<h3>山田 花子（架空）のカード</h3>
    <div class="dcard">${cardSvg(D.design, { name: 'HANAKO YAMADA · DEMO', sub: 'ID: DEMO-0001 · SIMULATED', stamp: D.active ? '' : '停止中' })}</div>
    <div class="swatch" id="dsw">${CARDS.map((c) => `<button type="button" data-k="${c.k}" style="--c:${c.bg}" class="${c.k === D.design ? 'on' : ''}" aria-label="${c.name}"></button>`).join('')}</div>
    <p>状態：<b>${D.active ? '有効' : '停止中'}</b></p>
    <div class="row" style="gap:8px"><button class="btn sm ${D.active ? 'ghost' : 'cta'}" data-act="toggleCard">${D.active ? 'カードを停止する（紛失）' : '再発行して有効にする'}</button><button class="btn sm ghost" disabled>生体認証で確認（準備中）</button></div>
    <p class="small muted">停止すると、扉・契約・照会のすべてで使えなくなる。アカウントと記録は残る。</p>`;
  if (t === 'org') return `<h3>架空法人「みどり病院」の管理画面</h3>
    <table class="dt"><tr><th>職員</th><th>所属</th><th>仮想の扉 A（職員通用口）</th></tr>
    <tr><td>山田 花子（架空）</td><td>${D.member ? '看護部' : '<i>所属解除</i>'}</td><td>${D.door && D.member && D.active ? '許可（8:00〜20:00）' : '権限なし'}</td></tr></table>
    <div class="row" style="gap:8px;margin-top:12px"><button class="btn sm cta" data-act="grant" ${D.member ? '' : 'disabled'}>${D.door ? '扉の権限を外す' : '扉の権限を付ける'}</button><button class="btn sm ghost" data-act="leave">${D.member ? '退職（所属を解除）' : '再入職'}</button><button class="btn sm ghost" data-act="tap">扉にかざす（仮想）</button></div>
    <p class="small muted">退職すると会社の権限だけが外れ、カードとアカウントは本人に残る。実際の電子錠は動かない。</p>`;
  if (t === 'contract') { const names = ['施設入居契約（架空）', '訪問看護契約（架空）', '身元保証（GOTOLIFE）契約（架空）'];
    return `<h3>入居に必要な契約のまとめ</h3><p class="small muted">氏名・生年月日・連絡先は共通項目から自動で入る。文書ごとに説明と意思を確認。</p>
    <table class="dt"><tr><th>契約</th><th>版</th><th>重要事項の説明</th></tr>${names.map((n, i) => `<tr><td>${n}</td><td>v1.0</td><td><label class="check"><input type="checkbox" data-c="${i}" ${D.contracts[i] ? 'checked' : ''}><span>説明を受けた</span></label></td></tr>`).join('')}</table>
    <div class="row" style="gap:8px;margin-top:12px"><button class="btn sm cta" data-act="agree" ${D.contracts.every(Boolean) && D.active && !D.agreed ? '' : 'disabled'}>${D.agreed ? '同意済み（デモ）' : '3件に同意する（デモ）'}</button><button class="btn sm ghost" disabled>電子署名（準備中）</button></div>
    <p class="small muted">${D.active ? '' : 'カードが停止中のため同意できない。'}法的な電子署名・本番の契約は準備中。</p>`; }
  if (t === 'visit') { const st = ['予定', '開始', '終了', '確定'][D.visit];
    return `<h3>訪問看護の記録（架空）</h3>
    <div class="vsteps">${['予定', '開始', '終了', '確定'].map((s, i) => `<span class="${i <= D.visit ? 'on' : ''}">${s}</span>`).join('')}</div>
    <p>状態：<b>${st}</b>${D.flag ? '　<span class="stb st-soon">例外：利用者の認証不可（管理者確認待ち）</span>' : ''}</p>
    <div class="row" style="gap:8px">${D.visit === 0 ? '<button class="btn sm cta" data-act="vstart">訪問を開始（職員と利用者を確認）</button><button class="btn sm ghost" data-act="vexc">利用者が認証できない</button>' : D.visit === 1 ? '<button class="btn sm cta" data-act="vend">訪問を終了</button>' : D.visit === 2 ? '<button class="btn sm cta" data-act="vfix">記録を確定</button>' : '<button class="btn sm ghost" data-act="vnew">次の訪問</button>'}</div>
    <p class="small muted">認証できないときもサービスは止めず、例外として記録する。開始・終了の記録は、ケアの質までは証明しない。認証方法：SIMULATED。</p>`; }
  if (t === 'emergency') return `<h3>救急の限定照会（架空の医療職）</h3>
    ${D.emOpen ? `<dl class="kv"><dt>氏名</dt><dd>山田 花子（架空）</dd><dt>緊急連絡先</dt><dd>GOTOLIFE 24時間窓口（架空）</dd><dt>アレルギー</dt><dd>ペニシリン（自己申告・確認日 2026-11-01）</dd><dt>服薬</dt><dd>降圧薬（自己申告）</dd><dt>意思表示</dt><dd>延命治療の希望あり（本人登録・確認日 2026-10-15）</dd><dt>身元保証</dt><dd>GOTOLIFE 契約中（範囲：緊急連絡・入院手続き）</dd></dl><p class="small muted">表示は限られた項目のみ。照会は記録され、本人に通知される。血液型は輸血前検査の代わりにならない。</p><button class="btn sm ghost" data-act="emclose">照会を終える</button>`
    : `<form id="emf" class="stack" style="max-width:460px"><label class="f">所属（架空）<input value="みどり病院 救急外来" required></label><label class="f">照会の理由<select required><option value="">選ぶ</option><option>意識障害で本人確認ができない</option><option>緊急連絡先の確認</option><option>アレルギー・服薬の確認</option></select></label><label class="f">症例番号<input value="DEMO-ER-0412" required></label><button class="btn cta" ${D.active ? '' : 'disabled'}>限定照会する（デモ）</button></form>${D.active ? '' : '<p class="small muted">カード停止中。実運用では救急時の例外手順に従う。</p>'}`}`;
  if (t === 'pet') return `<h3>ペット「ポチ」（架空）の工程記録</h3>
    <ol class="petsteps">${PET_STEPS.map(([a, b], i) => `<li class="${i < D.pet ? 'done' : i === D.pet ? 'now' : ''}"><b>${i + 1}</b><span>${a}</span><small>${b}</small></li>`).join('')}</ol>
    <div class="row" style="gap:8px"><button class="btn sm cta" data-act="petnext" ${D.pet >= PET_STEPS.length ? 'disabled' : ''}>${D.pet >= PET_STEPS.length ? '完了' : `「${PET_STEPS[D.pet][0]}」をQRで記録（デモ）`}</button><a class="btn sm ghost" href="pet.html">GotoLink Animal を見る</a></div>
    <p class="small muted">QRだけで個体を断定せず、写真・特徴・担当者と受渡し双方の確認を組み合わせる。</p>`;
  return '';
}
function bindDemo(root, rerender) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); const sw = e.target.closest('#dsw button');
    if (sw) { D.design = sw.dataset.k; dlog(`カードのデザインを ${sw.getAttribute('aria-label')} に変更`); return rerender(); }
    if (e.target.id === 'dreset') { D = demoState(); return rerender(); }
    if (!b) return;
    const a = b.dataset.act;
    if (a === 'toggleCard') { D.active = !D.active; dlog(D.active ? 'カードを再発行し有効化' : 'カードを停止（紛失の届出）'); }
    if (a === 'grant') { D.door = !D.door; dlog(D.door ? 'みどり病院：扉Aの権限を付与' : 'みどり病院：扉Aの権限を削除'); }
    if (a === 'leave') { D.member = !D.member; if (!D.member) D.door = false; dlog(D.member ? 'みどり病院に再所属' : 'みどり病院の所属を解除（カードは本人に残る）'); }
    if (a === 'tap') dlog(D.active && D.member && D.door ? '扉A：通行許可（仮想）' : `扉A：通行不可（${!D.active ? 'カード停止中' : !D.member ? '所属なし' : '権限なし'}）`);
    if (a === 'agree') { D.agreed = true; dlog('契約3件に同意（デモ・版 v1.0）'); }
    if (a === 'vstart') { D.visit = 1; dlog('訪問開始：職員・利用者を確認（SIMULATED）'); }
    if (a === 'vexc') { D.visit = 1; D.flag = true; dlog('訪問開始：利用者の認証不可 → 例外として記録'); }
    if (a === 'vend') { D.visit = 2; dlog('訪問終了'); }
    if (a === 'vfix') { D.visit = 3; dlog(D.flag ? '記録確定（例外は管理者の確認待ち）' : '記録確定'); }
    if (a === 'vnew') { D.visit = 0; D.flag = false; }
    if (a === 'emclose') { D.emOpen = false; dlog('救急照会を終了'); }
    if (a === 'petnext') { dlog(`ペット工程：${PET_STEPS[D.pet][0]}`); D.pet += 1; }
    rerender();
  });
  root.addEventListener('change', (e) => { const c = e.target.closest('[data-c]'); if (c) { D.contracts[c.dataset.c] = c.checked; dlog(`契約${+c.dataset.c + 1}：説明${c.checked ? '済み' : 'を取消'}`); rerender(); } });
  root.addEventListener('submit', (e) => { if (e.target.id === 'emf') { e.preventDefault(); D.emOpen = true; dlog('救急照会：理由・症例を記録し限定表示（本人へ通知）'); rerender(); } });
}

// ---- マイID（ログイン後） ----
function pageMyId(me, design) {
  return `
    <div class="mycard">${cardSvg(design, { name: (me && me.name) ? `${me.name}` : 'PERSONAL ACCESS KEY', sub: 'GOTOLIFE 会員 · 実カード発行は準備中' })}</div>
    <div class="swatch" id="mysw">${CARDS.map((c) => `<button type="button" data-k="${c.k}" style="--c:${c.bg}" class="${c.k === design ? 'on' : ''}" aria-label="${c.name}"></button>`).join('')}<span>デザインを選ぶ（見本）</span></div>
    <p class="small muted">いまは画面上の見本です。ICカードの発行・印刷は準備中。照会用のQRは「デジタル証明書」から発行できます。</p>
    <h3 style="margin-top:24px">このIDで使える機能</h3>
    ${['live', 'demo', 'soon'].map((s) => `<h4 class="fgh">${badge(s)}</h4><div class="fgrid2 sm">${FEATURES.filter((x) => x.st === s).map(featureTile).join('')}</div>`).join('')}`;
}

window.UIDX = { CARDS, FEATURES, cardSvg, uic, badge, landingBlocks, bindCardSwatch, pubHead, pageFeatures, pagePricing, pagePartners, pageSecurity, pageDemo, bindDemo, pageMyId };
})();
