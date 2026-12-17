(() => {
'use strict';
let API = window.GTHL_API;
let LINE_LOGIN = false;   // LINEログインが使えるか（API の /api/status で判定）
const CONSENT = window.GTHL_CONSENT;
const $ = (s, el = document) => el.querySelector(s);
const view = $('#view');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const yen = (n) => Number(n || 0).toLocaleString('ja-JP') + '円';
const dt = (s) => (s ? new Date(s).toLocaleString('ja-JP', { year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
const d = (s) => (s ? new Date(s).toLocaleDateString('ja-JP') : '—');
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};
// ログイン状態は HttpOnly の Cookie で持つ（画面側に認証トークンを保存しない）。'cookie' は Cookie 認証中の印
// 従来の接続先へ切り替わった時だけ、トークンをメモリに置く（再読み込みで消える）
let token = null;
const LEGACY_TOKEN = store.get('gthl-token');
let me = null;
let catalog = null;

function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}

// token が 'cookie' のときは、LINEログインのセッションCookie（HttpOnly）で認証する。値は画面に置かない
async function api(path, opt = {}) {
  const init = {
    method: opt.method || 'GET',
    // Cookie は独自ドメインのAPIにだけ送る（従来の接続先は Cookie を使わない）
    credentials: API === window.GTHL_API ? 'include' : 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(token && token !== 'cookie' ? { Authorization: 'Bearer ' + token } : {}) },
    body: opt.body ? JSON.stringify(opt.body) : undefined,
  };
  let res;
  try { res = await fetch(API + path, init); }
  catch (e) {
    // 独自ドメインがまだ使えないときは、従来の接続先へ切り替える（LINEログインは使えない）
    if (!window.GTHL_API_FALLBACK || API === window.GTHL_API_FALLBACK) throw e;
    API = window.GTHL_API_FALLBACK; LINE_LOGIN = false;
    res = await fetch(API + path, { ...init, credentials: 'same-origin' });
  }
  let data = {};
  try { data = await res.json(); } catch {}
  if (res.status === 401 && token && !opt.noLogout) { signOut(true); throw new Error(data.error || 'ログインしてください'); }
  if (!res.ok) throw new Error(data.error || '通信に失敗しました');
  return data;
}

function signOut(silent) {
  if (token && (!silent || token === 'cookie')) api('/api/auth/logout', { method: 'POST', noLogout: true }).catch(() => {});
  token = null; me = null;
  store.del('gthl-token'); store.del('gthl-cert');
  location.hash = '#/';
  render();
}

async function loadCatalog() {
  if (!catalog) catalog = await (await fetch('catalog.json')).json();
  return catalog;
}

function formData(form) {
  const o = {};
  new FormData(form).forEach((v, k) => (o[k] = v));
  form.querySelectorAll('input[type=checkbox]').forEach((c) => (o[c.name] = c.checked));
  return o;
}

function bindSubmit(form, fn) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('[type=submit]');
    if (btn) btn.disabled = true;
    try { await fn(formData(form)); } catch (err) { toast(err.message); } finally { if (btn) btn.disabled = false; }
  });
}

function modal(html, onMount) {
  const m = document.createElement('div');
  m.className = 'modal';
  m.innerHTML = `<div class="sheet" role="dialog">${html}</div>`;
  m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) m.remove(); });
  document.body.appendChild(m);
  if (onMount) onMount(m);
  return m;
}

const ICONS = {
  home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>',
  cert: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="11" r="2"/><path d="M6 16.5c.6-1.6 1.7-2.3 3-2.3s2.4.7 3 2.3M14.5 10h4M14.5 13.5h4"/>',
  support: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  pets: '<circle cx="6.5" cy="10" r="1.7"/><circle cx="10" cy="6.3" r="1.7"/><circle cx="14" cy="6.3" r="1.7"/><circle cx="17.5" cy="10" r="1.7"/><path d="M8 17.2c0-2.6 1.9-4.7 4-4.7s4 2.1 4 4.7c0 1.8-1.8 2.3-4 2.3s-4-.5-4-2.3z"/>',
  wishes: '<path d="M5 19c0-8 6-14 14-14 0 8-6 14-14 14z"/><path d="M5 19l8.5-8.5"/>',
  contracts: '<path d="M8 3h7l4 4v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M15 3v4h4M9.5 11h6M9.5 14.5h6M9.5 18h3"/>',
  donate: '<circle cx="12" cy="7.5" r="3.5"/><path d="M3.5 20c1.8-2.8 4.6-4 8.5-4s6.7 1.2 8.5 4"/><path d="M12 6v3"/>',
  account: '<circle cx="12" cy="8" r="3.8"/><path d="M4.8 20c1.2-3.6 3.9-5.2 7.2-5.2s6 1.6 7.2 5.2"/>',
  menu: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>',
  arrow: '<path d="M5 12h13M13 6l6 6-6 6"/>',
};
const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
document.querySelectorAll('[data-ic]').forEach((el) => (el.outerHTML = icon(el.dataset.ic)));
// 画像スロット。img/ に画像が無いときは色ブロックだけを表示する
const art = (name, cls = '', style = '') =>
  `<span class="art ${cls}" style="${style}"><img src="img/${name}.png" alt="" onerror="this.style.display='none';this.parentNode.classList.add('noimg')"></span>`;
// 21分野のピクトグラム（img/pict/01〜21.png を型にして、色はCSSのグラデーションで塗る）
const FIELDS = ['医療・入退院', '介護・施設', '住宅・居住', '日常生活', '緊急対応・見守り', '行政・社会保障', '金銭・財産・法律', '社会参加・孤立防止', '終末期・死後事務', '就労・一般契約', '子育て・家庭', '教育・学生生活', '外国人・在留', '言語・通訳', '海外・国際生活', '社会復帰', '障害・権利擁護', 'DV・虐待・安全', '災害', 'デジタル生活', 'ペット'];
// 115en. アイコン集（img/icons/01〜24.png・墨＋コーラルの2色）
// 01医療 02救急 03介護 04入院・療養 05生活支援 06買い物・日用品 07緊急連絡 08身元保証 09弁護士 10司法書士 11税理士 12社労士
// 13行政・手続き 14契約・委任 15財産管理 16遺言・相続 17相談 18連絡・メッセージ 19海外・在留 20転居・住まい 21見守り・支援 22個人情報保護 23学び・就労支援 24ペット支援
const FIELD_ICON = ['04', '03', '05', '06', '07', '13', '15', '17', '16', '14', '12', '23', '19', '18', '19', '20', '09', '22', '02', '18', '24'];
const hueOf = (i) => i;
const pict = (file, c, cls = '') => `<img class="pict pi ${cls}" src="img/icons/${file}.png" alt="">`;
const fieldPict = (f, cls = '') => { const i = FIELDS.indexOf(f); return i < 0 ? '' : pict(FIELD_ICON[i], i, cls); };
const PAGE_PICT = { cert: ['08', 0], support: ['21', 0], pets: ['24', 0], wishes: ['16', 0], estate: ['05', 0], contracts: ['14', 0], donate: ['17', 0], account: ['12', 0], menu: ['06', 0] };
const PAGE = { cert: ['01', 'cert', 'var(--coral-soft)'], support: ['02', 'support', 'var(--teal-soft)'], pets: ['03', 'pets', 'var(--plum-soft)'],
  wishes: ['04', 'wishes', 'var(--gold-soft)'], estate: ['04', 'estate', 'var(--gold-soft)'], contracts: ['05', 'contracts', 'var(--teal-soft)'], donate: ['06', 'donate', 'var(--rose-soft)'],
  account: ['07', '', ''], menu: ['', '', ''] };
let currentKey = 'home';
const head = (eyebrow, title, lead = '') => {
  const [no, img, blk] = PAGE[currentKey] || ['', '', ''];
  return `<div class="topbrand"><b>GOTO<i>LIFE</i></b><span class="small muted">GotoLink ID ｜ 運営：NPO法人 GO TO HAPPY LIFE</span><span data-gl-slot></span></div>
   <div class="pagehead"><div><div class="no">${no ? no + ' / ' : ''}${eyebrow}</div><h1>${title}</h1>${lead ? `<p class="muted">${lead}</p>` : ''}</div>
   ${PAGE_PICT[currentKey] ? `<span class="headpict">${pict(PAGE_PICT[currentKey][0], PAGE_PICT[currentKey][1], 'xl')}</span>` : ''}</div>`;
};

// ---------------- 未ログイン ----------------
// 分野ごとのサービス詳細（ログイン前でも閲覧可）
async function openField(field) {
  const cat = await loadCatalog();
  const list = cat.filter((c) => c.field === field);
  const m = modal(`
    <div class="row" style="justify-content:space-between;align-items:flex-start;gap:12px">
      <div class="row" style="gap:14px">${fieldPict(field, 'lg')}<div><div class="eyebrow">${list.length} SERVICES</div><h2 style="margin:6px 0 0">${esc(field)}</h2></div></div>
      <button class="btn sm ghost" data-close>閉じる</button>
    </div>
    <p class="small muted" style="margin:14px 0 12px">サービスを選ぶと、対応方法と費用の考え方を表示します。</p>
    <div class="svc" id="svc">${list.map((c, i) => `<button type="button" data-i="${i}">${esc(c.name)}</button>`).join('')}</div>
    <div class="svcd" id="svcd"><p class="muted small" style="margin:0">上のサービスを選んでください。</p></div>
    <div class="note" style="margin-top:16px">申込の時点では料金は発生しません。担当者が内容を確認して見積を提示し、同意をいただいてから対応します。</div>
    <div class="row" style="margin-top:16px">${token ? '<a class="btn cta" href="#/support?f=' + encodeURIComponent(field) + '" data-close>この分野で申し込む <span>↗</span></a>' : '<button class="btn cta" id="tojoin">無料登録して申し込む <span>↗</span></button>'}</div>`, (el) => {
    const show = (i) => {
      const c = list[i];
      el.querySelectorAll('#svc button').forEach((b) => b.classList.toggle('on', Number(b.dataset.i) === i));
      $('#svcd', el).innerHTML = `<h3 style="margin:0 0 10px">${esc(c.name)}</h3>
        <dl class="svcdl"><dt>対応</dt><dd>${esc(c.how)}</dd><dt>費用の負担</dt><dd>${esc(c.payer)}</dd><dt>備考</dt><dd>${esc(c.note)}</dd></dl>`;
    };
    $('#svc', el).onclick = (e) => { const b = e.target.closest('button'); if (b) show(Number(b.dataset.i)); };
    if (list.length) show(0);
    const tj = $('#tojoin', el);
    if (tj) tj.onclick = () => { el.remove(); document.getElementById('join').scrollIntoView({ behavior: 'smooth' }); };
  });
  return m;
}

// 登録フォーム：パスワード自動作成・規約の読了チェック
function strongPassword(n = 16) {
  const sets = ['abcdefghijkmnpqrstuvwxyz', 'ABCDEFGHJKLMNPQRSTUVWXYZ', '23456789', '!@#$%&*?-_'];
  const all = sets.join('');
  const r = (max) => crypto.getRandomValues(new Uint32Array(1))[0] % max;
  const pw = sets.map((x) => x[r(x.length)]);
  while (pw.length < n) pw.push(all[r(all.length)]);
  for (let i = pw.length - 1; i > 0; i--) { const j = r(i + 1); [pw[i], pw[j]] = [pw[j], pw[i]]; }
  return pw.join('');
}
function bindRegisterExtras() {
  const pw = $('#pw'), msg = $('#pwmsg');
  $('#pwshow').onclick = () => { pw.type = pw.type === 'password' ? 'text' : 'password'; $('#pwshow').textContent = pw.type === 'password' ? '表示' : '隠す'; };
  $('#pwgen').onclick = () => {
    pw.value = strongPassword(); pw.type = 'text'; $('#pwshow').textContent = '隠す';
    navigator.clipboard?.writeText(pw.value).then(() => (msg.textContent = 'コピー済み。パスワード管理アプリ等に保存してください'), () => (msg.textContent = '表示中のパスワードを控えてください'));
  };
  $('#readterms').onclick = openTerms;
}
async function openTerms() {
  const load = async (u) => { const t = await (await fetch(u)).text(); const d = new DOMParser().parseFromString(t, 'text/html'); return d.querySelector('.card')?.innerHTML || ''; };
  const [terms, privacy] = await Promise.all([load('terms.html'), load('privacy.html')]);
  modal(`
    <div class="row" style="justify-content:space-between"><h2>利用規約・プライバシーポリシー</h2><button class="btn sm ghost" data-close>閉じる</button></div>
    <div class="termsbox" id="tb" data-gl-skip><h3>利用規約</h3>${terms}<h3 style="margin-top:28px">プライバシーポリシー</h3>${privacy}<p class="small muted" style="margin-top:24px">以上</p></div>
    <p class="small muted" id="tbmsg" style="margin:12px 0 0">最後までスクロールすると、同意できるようになります。</p>
    <div class="row" style="margin-top:12px"><button class="btn cta" id="tbok" disabled>同意する <span>↗</span></button></div>`, (m) => {
    const tb = $('#tb', m), ok = $('#tbok', m);
    const check = () => { if (tb.scrollTop + tb.clientHeight >= tb.scrollHeight - 8) { ok.disabled = false; $('#tbmsg', m).textContent = '最後まで確認済み。'; } };
    tb.addEventListener('scroll', check); check();
    ok.onclick = () => {
      const a = $('#agree'); a.disabled = false; a.checked = true;
      $('#agreelbl').innerHTML = '<a href="terms.html" target="_blank">利用規約</a>・<a href="privacy.html" target="_blank">プライバシーポリシー</a>に同意する';
      m.remove();
    };
  });
}

const SCENES = [
  { k: '入院・手術', ic: '04', who: '病院', ask: '緊急連絡、治療方針の相談、支払い、退院時の引取り', we: '24時間の連絡窓口、入退院の付き添い・手続き、意思表示の記録を医療機関へ伝達', pay: '病院（受け入れ拒否と未収金・退院調整の負担を減らすため）' },
  { k: '施設入所', ic: '03', who: '介護施設・グループホーム・障害者施設', ask: '緊急連絡、退所・死亡時の引取り、遺品', we: '緊急連絡、入退所の手続き、死後事務（契約に基づく）', pay: '施設（空床を埋め、職員の事務負担を減らすため）' },
  { k: '賃貸入居', ic: '20', who: '家主・管理会社', ask: '家賃の支払い、孤独死時の対応、残置物', we: '見守り、緊急連絡、残置物の整理と解約手続き。家賃は保険で補填', pay: '家主・管理会社（空室の解消と事故物件化の防止のため）' },
  { k: '就職・入社', ic: '23', who: '雇用主', ask: '身元の確認、緊急連絡先、損害時の補填', we: '本人確認証明書、緊急連絡先の代わり、在職中の入院・生活支援', pay: '雇用主（福利厚生。採用の幅と定着のため）' },
  { k: '進学・留学', ic: '23', who: '学校・寮', ask: '緊急連絡、学費・寮費の支払い', we: '緊急連絡、生活の立ち上げ支援、寮・住居の手続き', pay: '学校・自治体・支援団体' },
  { k: '在留・外国人雇用', ic: '19', who: '受入れ企業・登録支援機関', ask: '生活の立ち上げ、住居・通信の契約、緊急時の対応', we: '多言語の連絡窓口、住居・行政手続きの支援、入院時の付き添い', pay: '受入れ企業（人材の確保と定着のため）' },
  { k: '死亡・死後', ic: '16', who: '病院・施設・家主・自治体', ask: '遺体の引取り、葬儀・納骨、解約、ペット', we: '死後事務（葬儀・納骨・遺品整理・解約）、ペットの余生', pay: '死後事務契約（本人の遺産・保険金、または福利厚生）' },
];
const PEOPLE = [
  { k: '高齢者', ic: '03', why: '家族が遠方・高齢。入院・入所で保証人を求められる', sys: '終身サポート事業者ガイドライン、成年後見、日常生活自立支援事業', we: '緊急連絡・入退院支援・死後事務。後見へのつなぎ' },
  { k: '若年・単身', ic: '05', why: '親と疎遠・親が高齢。急な入院や賃貸で困る', sys: '専用の制度はほぼない', we: '入社時の福利厚生として登録。緊急連絡先の代わり' },
  { k: '外国人', ic: '19', why: '国内に親族がいない。言語の壁', sys: '登録支援機関、自治体の外国人相談窓口', we: '受入れ企業の負担で登録。多言語の連絡窓口' },
  { k: '障害のある人', ic: '09', why: '親亡きあとの住まいと手続き', sys: '相談支援事業所、成年後見、居住支援', we: '親が元気なうちの登録。施設・賃貸での緊急連絡' },
  { k: '施設を退所した人', ic: '05', why: '児童養護施設等の退所後、就職・賃貸で保証人がいない', sys: '身元保証人確保対策事業', we: '制度の期間後の連絡先。入院時の支援' },
  { k: 'DV・虐待の被害者', ic: '22', why: '家族を連絡先にできない。所在を知られたくない', sys: '配偶者暴力相談支援センター、住民票の閲覧制限', we: '家族に代わる連絡先。所在情報は開示しない運用' },
  { k: '刑務所を出所した人', ic: '23', why: '前歴を理由に保証人・住居を得にくい', sys: '法務省の身元保証制度（最長1年）、協力雇用主への奨励金', we: '制度の1年後の連絡先・生活支援。協力雇用主と連携' },
  { k: '暴力団を離脱した人', ic: '09', why: '離脱後も一定期間は契約が難しい', sys: '警察・暴追センターの離脱支援、社会復帰対策協議会', we: '警察・暴追センターが離脱を確認した人に限り受ける' },
  { k: 'LGBTQ・事実婚', ic: '18', why: 'パートナーが「家族」と扱われない場面がある', sys: '自治体のパートナーシップ制度', we: '本人が指名した人を連絡先・意思の伝達先として記録' },
  { k: '生活が苦しい人', ic: '17', why: '住居・入院で保証人も費用もない', sys: '生活困窮者自立支援、居住支援法人', we: '本人¥0で登録。費用は家主・施設・自治体が負担' },
];
const PACKS = [
  { k: '福利厚生', ic: '12', to: '企業・医療法人', what: '入社時健診＋本人確認証明書、緊急連絡先、入院時の支援、ペットの余生、死後事務', gain: '給与以外の「選ばれる理由」。定着と、採用できる人の幅' },
  { k: '入院・入所', ic: '04', to: '病院・介護施設・障害者施設', what: '緊急連絡、入退院・入退所の手続き、意思表示の記録、死亡時の引取り、未払いの保険', gain: '受け入れ拒否を避ける。空床の解消と事務負担の軽減' },
  { k: '賃貸', ic: '20', to: '家主・管理会社', what: '見守り、緊急連絡、残置物の整理、解約手続き、家賃の保険', gain: '空室の解消。事故物件化の防止' },
  { k: '就労支援', ic: '23', to: '協力雇用主・支援団体・自治体', what: '公的制度の期間後の連絡先・生活支援、雇用主との連携', gain: '制度が切れた後も雇用を続けられる' },
];
const pick = (list, i, render) => `<div class="pick">${list.map((s, j) => `<button type="button" data-i="${j}" class="${j === i ? 'on' : ''}">${pict(s.ic, 0, 'sm')}<span>${esc(s.k)}</span></button>`).join('')}</div><div class="pickd">${render(list[i])}</div>`;
const sceneD = (s) => `<dl class="kv"><dt>求める側</dt><dd>${esc(s.who)}</dd><dt>求められること</dt><dd>${esc(s.ask)}</dd><dt>GOTOLIFEがすること</dt><dd>${esc(s.we)}</dd><dt>費用</dt><dd><b class="zero">本人 ¥0</b>　${esc(s.pay)}</dd></dl>`;
const personD = (s) => `<dl class="kv"><dt>よくある事情</dt><dd>${esc(s.why)}</dd><dt>既存の制度</dt><dd>${esc(s.sys)}</dd><dt>GOTOLIFEの役割</dt><dd>${esc(s.we)}</dd></dl>`;
function bindPick(root, list, render) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('.pick button'); if (!b) return;
    const i = Number(b.dataset.i);
    root.querySelectorAll('.pick button').forEach((x) => x.classList.toggle('on', x === b));
    root.querySelector('.pickd').innerHTML = render(list[i]);
  });
}

const MI = {
  reg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
  talk: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/></svg>',
  cert: '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h4"/><circle cx="16" cy="16" r="2"/></svg>',
  doc: '<svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h6M9 16h6"/></svg>',
  pet: '<svg viewBox="0 0 24 24"><circle cx="7" cy="9" r="2"/><circle cx="12" cy="6" r="2"/><circle cx="17" cy="9" r="2"/><path d="M8 17c0-3 2-5 4-5s4 2 4 5c0 2-2 3-4 2-2 1-4 0-4-2z"/></svg>',
  svc: '<svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M12 16s-3.5-2.2-3.5-4.4A1.9 1.9 0 0 1 12 10.5a1.9 1.9 0 0 1 3.5 1.1C15.5 13.8 12 16 12 16z"/></svg>',
  mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
  id: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="12" r="2.5"/><path d="M14 10h4M14 14h4"/></svg>'
};
// 誰が払うか（内容によって負担する側が変わる）
const FEES = [
  ['登録・本人確認・基本の証明書', '無料', 'free', '本人の登録、本人確認、GOTOLIFE 会員の証明は費用なし'],
  ['入院・入所のときの身元保証', '受け入れる病院・施設', '', '受入先と引受契約を結び、緊急連絡・手続き・退院退所時の対応を引き受ける'],
  ['賃貸の保証（緊急連絡・退去時の手続き）', '家主・管理会社', '', '契約の内容によっては本人と分担。家賃の金銭保証は提携する保険会社の商品で行う'],
  ['就職・雇用のときの身元保証', '雇用する会社', '', '社員の身元保証・緊急連絡先として。福利厚生として会社単位でも契約できる'],
  ['生活支援（付き添い・手続きの代行・見守り）', '本人', '', '使った分だけの都度払い。内容と単価は事前に書面で提示'],
  ['死後事務（葬儀・納骨・役所の手続き・遺品の整理）', '本人', '', '預託金で前もって準備。運営資金とは分けて管理し、使った内訳を報告する'],
  ['後見（任意後見・見守り契約・財産管理）', '本人', '', '受任や手続きは弁護士・司法書士と連携。専門職の報酬は専門職との契約による'],
  ['ペットの引受け・預かり・見送り', '本人', '', 'GotoLink Animal。ペット保険や預託金での準備もできる']
];
function renderLanding() {
  document.body.classList.add('guest');
  const V = window.VX, go = (h) => (token ? h : '#/join?next=' + h.slice(2));
  view.innerHTML = `<div class="vx">
  ${V.head('life')}
  <section class="vhero" id="top">
    <div class="vin">
      <div>
        <p class="eye">NERIMA → JAPAN — by GO TO HAPPY LIFE</p>
        <h1>GOTO<span>LIFE.</span></h1>
        <p class="ja">あなたの存在に、<br>保証人は必要ですか。</p>
        <span class="vtag">練馬区から｜身元保証・終身サポート・後見</span>
        <div class="vacts">
          ${V.lineBtn()}
          <a class="login-btn" href="#/join">登録・ログイン</a>
          <span class="status">受付開始の準備中</span>
        </div>
      </div>
      <div class="mark">
        <ul class="trio" aria-label="事業領域">
          <li><img src="img/guarantee.svg" alt="" width="640" height="540"><b>GUARANTEE</b><small>身元保証</small></li>
          <li><img src="img/lifelong.svg" alt="" width="640" height="540"><b>LIFE SUPPORT</b><small>終身サポート</small></li>
          <li><img src="img/guardian.svg" alt="" width="640" height="540"><b>GUARDIAN</b><small>後見</small></li>
        </ul>
      </div>
    </div>
    ${V.pulse}
  </section>

  <section class="vsec" id="about">
    <div class="vin">
      <div class="vhead"><h2>ABOUT<small>GOTOLIFE について</small></h2><p>病院・施設・家主・会社に「保証人は？」と聞かれたときの窓口。家族の代わりに必要な対応を、NPO法人 GO TO HAPPY LIFE が引き受ける。</p></div>
      <p class="vlead">人を保証するのではなく、<br><em>必要な対応</em>を保証する。</p>
      <div class="vflow">
        <div><b>01</b><strong>登録する</strong><span>LINEかこのサイトから無料で登録。本人確認まで。</span></div>
        <div><b>02</b><strong>相談する</strong><span>求められた場面（入院・入所・賃貸・就職）と、必要な範囲を選ぶ。</span></div>
        <div><b>03</b><strong>契約する</strong><span>重要事項を書面で説明してから契約。契約書と証明書をアプリで発行。</span></div>
        <div><b>04</b><strong>支える</strong><span>緊急連絡、入退院・入退所の手続き、生活支援、死後事務。記録はアプリで共有。</span></div>
      </div>
    </div>
  </section>

  <section class="vsec" id="services" style="padding-top:0">
    <div class="vin">
      <div class="vhead"><h2>SERVICE<small>GOTOLIFE でできること</small></h2><p>身元保証・終身サポート・後見の3つ。本人を確かめる仕組みが GotoLink ID、ペットの分野が GotoLink Animal。</p></div>
      <div class="vsvc">
        <div><img src="img/guarantee.svg" alt=""><small>GUARANTEE</small><b>身元保証</b><span>入院・入所・賃貸・就職で求められる保証を、緊急連絡・手続き・支援に分けて引き受ける。金銭の保証は提携する保険会社の商品で。</span></div>
        <div><img src="img/lifelong.svg" alt=""><small>LIFE SUPPORT</small><b>終身サポート</b><span>入退院の付き添いと手続き、見守り、生活支援。生前・死後の希望を記録し、死後事務まで。</span></div>
        <div><img src="img/guardian.svg" alt=""><small>GUARDIAN</small><b>後見</b><span>任意後見・見守り契約・財産管理の相談。受任や登記の手続きは弁護士・司法書士と連携。</span></div>
        <div class="wide">
          <a href="id.html">${MI.id.replace('<svg', '<svg style="width:44px;height:44px;stroke:#0A4369;fill:none;stroke-width:2;flex:none"')}<div><b>GotoLink ID</b><br><span>一人に一つのID。本人確認・証明書・緊急連絡をつなぐ &rarr;</span></div></a>
          <a href="pet.html">${MI.pet.replace('<svg', '<svg style="width:44px;height:44px;stroke:#0A4369;fill:none;stroke-width:2;flex:none"')}<div><b>GotoLink ANIMAL</b><br><span>飼い主に何かあったときのペットの行き先 &rarr;</span></div></a>
          <a href="#/estate"><img src="img/icons/05.png" alt="" style="width:44px;height:44px;flex:none"><div><b>家財の承継</b><br><span>転居・施設入居・もしものときの家財の行き先を事前に記録。売却の場（UNKNOWN.・仮称）は準備中 &rarr;</span></div></a>
        </div>
      </div>
    </div>
  </section>

  <section class="vsec" id="fees" style="padding-top:0">
    <div class="vin">
      <div class="vhead"><h2>FEES<small>誰が払うか</small></h2><p>費用を負担する側は、サービスの内容で変わる。保証を求める側が負担するものと、本人が使った分を払うものに分かれる。</p></div>
      <table class="fees"><tbody>
        ${FEES.map((f) => `<tr><th>${f[0]}</th><td><b class="${f[2]}">${f[1]}</b><span>${f[3]}</span></td></tr>`).join('')}
      </tbody></table>
      <p class="fnote">金額は、契約の前に重要事項説明書でお知らせします。寄付や遺贈を契約の条件にすることはありません。</p>
    </div>
  </section>

  <section class="vsec band" id="join-cond">
    <div class="vin">
      <div class="vhead"><h2>JOIN<small>利用できる方</small></h2></div>
      <div class="conds">
        <div><small>AREA</small><b>練馬区から<br>開始</b><span>練馬区に住んでいる・働いている・入院入所先が練馬区。順次全国へ。</span></div>
        <div><small>ANYONE</small><b>年齢・国籍を<br>問いません</b><span>家族がいてもいなくても。日本語が話せなくても。</span></div>
        <div><small>FREE</small><b>登録・本人確認<br>無料</b><span>基本の証明書まで、本人の費用はかかりません。</span></div>
        <div><small>PARTNER</small><b>病院・施設・<br>家主・会社も</b><span>受け入れる側の登録・契約も受け付けます。</span></div>
      </div>
    </div>
  </section>

  <section class="vsec" id="menu">
    <div class="vin">
      <div class="vhead"><h2>MENU<small>メニュー</small></h2><p>LINEのメニューと同じ6つの入口。</p></div>
      <div class="menu">
        <a href="#/services">${MI.svc}<b>SERVICES</b><span>サービス案内</span><em>OPEN &rarr;</em></a>
        <a href="${token ? '#/account' : '#/join'}">${MI.reg}<b>REGISTER</b><span>登録・ログイン</span><em>OPEN &rarr;</em></a>
        <a href="${go('#/support')}">${MI.talk}<b>CONSULT</b><span>相談・申込</span><em>OPEN &rarr;</em></a>
        <a href="${go('#/cert')}">${MI.cert}<b>CERTIFICATE</b><span>証明書発行</span><em>OPEN &rarr;</em></a>
        <a href="${go('#/docs')}">${MI.doc}<b>DOCUMENTS</b><span>契約書・書類</span><em>OPEN &rarr;</em></a>
        <a href="#/contact">${MI.mail}<b>CONTACT</b><span>お問い合わせ</span><em>OPEN &rarr;</em></a>
      </div>
    </div>
  </section>

  ${V.follow()}

  <section class="vsec" id="rules">
    <div class="vin">
      <div class="vhead"><h2>RULES<small>大切なこと</small></h2></div>
      <div class="notes">
        <div><b>説明してから契約します</b><p>サービスの内容・費用・解約と返金・預託金の管理方法を、重要事項説明書で説明してから契約します。</p></div>
        <div><b>預託金は運営資金と分けて管理</b><p>死後事務などの預託金は運営資金と分けて管理し、求めに応じて出入りを報告します。</p></div>
        <div><b>寄付・遺贈を条件にしません</b><p>契約の条件として、寄付や遺贈をお願いすることはありません。</p></div>
        <div class="warn"><b>緊急の相談窓口ではありません</b><p>急な病気やけが、事件・事故は 119番・110番へ。医療行為・法律上の代理は、医師・弁護士などの専門職が行います。</p></div>
      </div>
    </div>
  </section>

  <section class="vsec band" id="contact">
    <div class="vin">
      <div class="vhead"><h2>CONTACT<small>お問い合わせ</small></h2><p>本人・ご家族、病院・施設・家主・会社の方、提携をご検討の方も。返信は受付時間内に順番に行います。</p></div>
      <div class="conds" style="grid-template-columns:repeat(3,minmax(0,1fr))">
        <a href="${V.LINE.url}" target="_blank" rel="noopener" style="text-decoration:none;background:#fff;border:2px solid var(--ink);padding:24px 20px;box-shadow:8px 8px 0 var(--ink);display:block"><small style="display:block;font-family:var(--en);font-weight:900;font-size:12px;letter-spacing:.18em;opacity:.6">LINE</small><b style="display:block;font-weight:900;font-size:22px;margin-top:8px">${V.LINE.id}</b><span style="display:block;font-size:13px;color:var(--muted);margin-top:8px">友だち追加して、トークで送るだけ</span></a>
        <a href="mailto:info@115en.com?subject=${encodeURIComponent('GOTOLIFE お問い合わせ')}" style="text-decoration:none;background:#fff;border:2px solid var(--ink);padding:24px 20px;box-shadow:8px 8px 0 var(--ink);display:block"><small style="display:block;font-family:var(--en);font-weight:900;font-size:12px;letter-spacing:.18em;opacity:.6">MAIL</small><b style="display:block;font-weight:900;font-size:22px;margin-top:8px">info@115en.com</b><span style="display:block;font-size:13px;color:var(--muted);margin-top:8px">件名に「GOTOLIFE」とお書きください</span></a>
        <div><small>VISIT</small><b>来訪窓口なし</b><span>面談はご自宅・病院・施設へのご訪問か、オンラインで。</span></div>
      </div>
      <p class="fnote" style="color:var(--ink)">急な病気やけが、事件・事故は 119番・110番へ。</p>
    </div>
  </section>

  ${V.operator()}
  ${V.foot()}
  </div>`;
}

const LINE_ERR = {
  cancel: 'LINEでのログインを中止しました。もう一度お試しいただくか、メールアドレスで登録・ログインしてください。',
  expired: 'ログインの有効期限が切れました。もう一度LINEでログインしてください。',
  failed: 'LINEでのログインを確認できませんでした。時間をおいて、もう一度お試しください。',
  conflict: 'このLINEアカウントは、別の会員と連携済みです。',
  disabled: 'LINEでのログインは一時停止中です。メールアドレスでログインしてください。',
};
function lineStartUrl() {
  const q = new URLSearchParams(location.hash.split('?')[1] || '');
  const nx = q.get('next');
  return API + '/auth/line/start?' + new URLSearchParams({ r: nx && /^[a-z]+$/.test(nx) ? nx : 'home', lang: window.GL ? GL.lang : 'ja' });
}
async function renderLineRegister(q) {
  let pend = null;
  try { pend = await api('/api/auth/line/pending', { noLogout: true }); } catch {}
  const V = window.VX;
  if (!pend || !pend.pending) { history.replaceState(null, '', '#/join?le=expired'); return renderAuth(); }
  view.innerHTML = `<div class="vx">${V.head('life')}
  <section class="vsec band" style="padding-block:clamp(40px,6vw,80px)"><div class="vin joinwrap">
    <div>
      <p class="eye">LINE — REGISTER</p>
      <div class="vhead" style="margin-bottom:24px"><h2>JOIN<small>LINEで登録</small></h2></div>
      <p class="vlead" style="font-size:clamp(20px,2.6vw,28px)">LINE確認済み。<br><em>あと少し</em>で登録完了。</p>
      <ul style="margin:20px 0 0;padding-left:1.2em;font-weight:700">
        <li>パスワードは不要です。次からは「LINEでログイン」だけで入れます</li>
        <li>LINEでのログインは、本人確認ではありません。本人確認は登録後に行います</li>
        <li>すでにメールアドレスで登録している方は、メールでログインしてから「アカウント」でLINEと連携してください</li>
      </ul>
    </div>
    <div class="vcard">
      <form id="lf" class="stack">
        <label class="f">氏名<input type="text" name="name" required value="${esc(pend.display_name || '')}"></label>
        <fieldset class="f natf"><legend>国籍</legend><div class="natopts"><label class="ck"><input type="radio" name="nationality" value="JP" required> 日本</label><label class="ck"><input type="radio" name="nationality" value="OTHER" required> 日本以外</label></div><small class="muted natnote">ふりがなは、氏名に漢字がある場合に必要。ローマ字はパスポートと同じ表記で</small></fieldset>
        <label class="f">ふりがな<span class="optmk">（任意）</span><input type="text" name="name_kana" required pattern="[ぁ-んァ-ヶー・　 ]+" title="ひらがな・カタカナで入力"></label>
        <label class="f">氏名（ローマ字・姓 名の順）<input type="text" name="name_roman" required placeholder="YAMADA TARO" autocapitalize="characters" autocomplete="off" pattern="[A-Za-z][A-Za-z '\-.]*" title="ローマ字で入力（例：YAMADA TARO）"></label>
        <div class="grid2"><label class="f">生年月日<input type="date" name="birthdate"></label><label class="f">電話番号<input type="tel" name="phone"></label></div>
        <label class="f">メールアドレス（任意）<input type="email" name="email" autocomplete="email"></label>
        <label class="ck"><input type="checkbox" id="agree" name="agree" disabled required> <span id="agreelbl"><button type="button" class="linkish" id="readterms">利用規約・プライバシーポリシーを読む</button>（読むと同意できます）</span></label>
        <button class="btn cta" type="submit">LINEで登録する <span>→</span></button>
      </form>
    </div>
  </div></section>${V.foot()}</div>`;
  $('#readterms').onclick = openTerms;
  bindSubmit($('#lf'), async (o) => {
    if (!o.agree) throw new Error('利用規約・プライバシーポリシーへの同意が必要です');
    o.consent = CONSENT;
    o.lang = window.GL ? GL.lang : 'ja';
    const r = await api('/api/auth/line/register', { method: 'POST', body: o });
    token = 'cookie'; me = r.member;
    if (r.next === 'admin') { location.href = 'admin/'; return; }
    location.hash = r.next && r.next !== 'home' ? '#/' + r.next : '#/';
    render();
  });
}

function renderAuth(mode) {
  const hq = new URLSearchParams(location.hash.split('?')[1] || '');
  if (hq.get('line') === 'new') return renderLineRegister(hq);
  if (!mode) mode = hq.get('m') || 'register';
  document.body.classList.add('guest');
  const V = window.VX;
  view.innerHTML = `<div class="vx">
  ${V.head('life')}
  <section class="vsec band" style="padding-block:clamp(40px,6vw,80px)">
    <div class="vin joinwrap">
      <div>
        <p class="eye">REGISTER / LOGIN</p>
        <div class="vhead" style="margin-bottom:24px"><h2>JOIN<small>登録・ログイン</small></h2></div>
        <p class="vlead" style="font-size:clamp(20px,2.6vw,30px)">登録と本人確認は無料。<br>身元保証の証明書まで、<em>このアプリ</em>で。</p>
        <ul style="margin:20px 0 0;padding-left:1.2em;font-weight:700">
          <li>登録後、相談・申込・書類の受け取りができます</li>
          <li>マイナンバー（12桁の個人番号）やカード番号は登録しません</li>
          <li>病院・施設・家主・会社の方は <a href="mailto:info@115en.com?subject=${encodeURIComponent('GOTOLIFE 受入側の登録')}">info@115en.com</a> へ</li>
        </ul>
        <p style="margin-top:24px"><a class="login-btn" href="#/">&larr; GOTOLIFE トップ</a></p>
      </div>
      <div class="vcard">
      ${hq.get('le') && LINE_ERR[hq.get('le')] ? `<p role="alert" style="margin:0 0 14px;font-weight:700;color:#b94d38;border:2px solid #b94d38;border-radius:10px;padding:10px 12px;background:#fff">${LINE_ERR[hq.get('le')]}</p>` : ''}
      ${LINE_LOGIN ? `<a class="btn lineb" href="${esc(lineStartUrl())}">LINEでログイン・登録</a><p class="small muted" style="margin:6px 0 16px">LINEのアカウントで入れます。友だち追加は任意です。</p><div class="orline"><span>またはメールアドレスで</span></div>` : ''}
      <div class="segs"><button type="button" data-m="register" class="${mode === 'register' ? 'on' : ''}">無料登録</button><button type="button" data-m="login" class="${mode === 'login' ? 'on' : ''}">ログイン</button></div>
      ${mode === 'register' ? `
      <form id="f" class="stack">
        <label class="f">氏名<input type="text" name="name" required autocomplete="name"></label>
        <fieldset class="f natf"><legend>国籍</legend><div class="natopts"><label class="ck"><input type="radio" name="nationality" value="JP" required> 日本</label><label class="ck"><input type="radio" name="nationality" value="OTHER" required> 日本以外</label></div><small class="muted natnote">ふりがなは、氏名に漢字がある場合に必要。ローマ字はパスポートと同じ表記で</small></fieldset>
        <label class="f">ふりがな<span class="optmk">（任意）</span><input type="text" name="name_kana" required pattern="[ぁ-んァ-ヶー・　 ]+" title="ひらがな・カタカナで入力"></label>
        <label class="f">氏名（ローマ字・姓 名の順）<input type="text" name="name_roman" required placeholder="YAMADA TARO" autocapitalize="characters" autocomplete="off" pattern="[A-Za-z][A-Za-z '\-.]*" title="ローマ字で入力（例：YAMADA TARO）"></label>
        <div class="grid2">
          <label class="f">生年月日（任意）<input type="date" name="birthdate"></label>
          <label class="f">電話番号（任意）<input type="tel" name="phone" autocomplete="tel"></label>
        </div>
        <label class="f">メールアドレス<input type="email" name="email" required autocomplete="email"></label>
        <div class="f pwbox">
          <span>パスワード（英小文字と数字を含む8文字以上）</span>
          <div class="pwrow"><input type="password" name="password" id="pw" required minlength="8" pattern="(?=.*[a-z])(?=.*[0-9]).{8,}" title="英小文字と数字を含む8文字以上" autocomplete="new-password"><button type="button" class="btn sm ghost" id="pwshow">表示</button></div>
          <div class="row" style="gap:8px"><button type="button" class="btn sm ghost" id="pwgen">強力なパスワードを自動作成</button><span class="small muted" id="pwmsg"></span></div>
        </div>
        <div class="terms">
          <button type="button" class="btn sm ghost" id="readterms">利用規約・プライバシーポリシーを読む</button>
          <label class="check"><input type="checkbox" name="agree" id="agree" required disabled><span id="agreelbl">最後までお読みいただくと、同意にチェックできます</span></label>
        </div>
        <p class="small muted" style="margin:0">マイナンバー（12桁の個人番号）やカード番号は登録しません。</p>
        <button class="btn cta" type="submit">無料ではじめる <span>↗</span></button>
      </form>` : `
      <form id="f" class="stack">
        <label class="f">メールアドレス<input type="email" name="email" required autocomplete="email"></label>
        <label class="f">パスワード<input type="password" name="password" required autocomplete="current-password"></label>
        <button class="btn" type="submit">ログイン</button>
      </form>`}
    
      </div>
    </div>
  </section>
  ${V.foot()}
  </div>`;
  view.querySelectorAll('.segs button').forEach((b) => (b.onclick = () => { { const nx = new URLSearchParams(location.hash.split('?')[1] || '').get('next'); history.replaceState(null, '', '#/join?m=' + b.dataset.m + (nx ? '&next=' + nx : '')); } renderAuth(b.dataset.m); }));
  if (mode === 'register') bindRegisterExtras();
  bindSubmit($('#f'), async (o) => {
    const path = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
    if (mode === 'register') { o.consent = CONSENT; o.lang = window.GL ? GL.lang : 'ja'; }
    if (API !== window.GTHL_API) o.token_mode = 'memory';
    const r = await api(path, { method: 'POST', body: o });
    token = r.token || 'cookie';
    me = r.member;
    const nx = new URLSearchParams(location.hash.split('?')[1] || '').get('next');
    if (nx === 'admin') { location.href = 'admin/'; return; }
    location.hash = nx && /^[a-z]+$/.test(nx) ? '#/' + nx : '#/';
    render();
  });
}

// ---------------- ホーム ----------------
async function renderHome() {
  const r = await api('/api/me');
  me = r.member;
  const c = r.counts;
  const verified = me.identity_status === 'verified';
  const cert = store.get('gthl-cert');
  view.innerHTML = `
  <div class="topbrand"><b>GOTO<i>LIFE</i></b><span class="small muted">GotoLink ID ｜ 運営：NPO法人 GO TO HAPPY LIFE</span><span data-gl-slot></span></div>
  <section class="bento">
    <div class="tile t-hello">
      <div class="stack" style="gap:12px">
        <span class="eyebrow">Your life, your way</span>
        <h1>${esc(me.name)}<span style="font-size:.6em"> さん</span></h1>
        <p class="muted" style="margin:0">必要なときに、必要な支援を。</p>
        <div class="row"><a class="btn coral" href="#/support">支援を探す</a><a class="btn ghost" href="#/cert">証明書</a></div>
      </div>
      <div class="minimosaic" aria-hidden="true">${['01','02','03','04','05','07','08','18','24'].map((f, i) => `<span style="--d:${i}">${pict(f, i, 'mo')}</span>`).join('')}</div>
    </div>
    <a class="tile t-card" href="#/cert">
      <span class="seal"></span>
      <span class="k">Member certificate</span>
      <div class="nm">${esc(me.name)}</div>
      <div class="small muted latin">${esc(me.id)}</div>
      <div class="mini">
        <span>本人確認　${verified ? '<span class="pill ok">確認済</span>' : '<span class="pill warn">未確認</span>'}</span>
        <span>証明書　${cert ? '<span class="pill ok">発行済</span>' : '<span class="pill">未発行</span>'}</span>
      </div>
    </a>
    <div class="tile t-stats">
      <div><b>${verified ? '済' : '未'}</b><small>本人確認</small></div>
      <div><b>${c.open_requests}</b><small>対応中の申込</small></div>
      <div><b>${c.contracts}</b><small>登録した契約</small></div>
    </div>
    <a class="tile t-c teal" href="#/support"><span class="k">02 Support</span><h3>生活支援</h3><span class="small muted">21分野・240項目から探す</span><span class="go">${icon('arrow')}</span><span class="badge">${pict('21', 3, 'lg')}</span></a>
    <a class="tile t-c plum" href="#/pets"><span class="k">03 Pets</span><h3>マイペット</h3><span class="small muted">${c.pets}件登録</span><span class="go">${icon('arrow')}</span><span class="badge">${pict('24', 0, 'lg')}</span></a>
    <a class="tile t-c gold" href="#/wishes"><span class="k">04 Wishes</span><h3>生前・死後の希望</h3><span class="small muted">無料で記録</span><span class="go">${icon('arrow')}</span><span class="badge">${pict('16', 2, 'lg')}</span></a>
    <a class="tile t-c teal" href="#/estate"><span class="k">Estate</span><h3>家財の意思登録</h3><span class="small muted">家財の行き先を事前に記録</span><span class="go">${icon('arrow')}</span><span class="badge">${pict('05', 0, 'lg')}</span></a>
    <a class="tile t-c gold" href="#/docs"><span class="k">DOC</span><h3>書類</h3><span class="go">${icon('arrow')}</span><span class="badge">${pict('14', 0, 'lg')}</span></a>
    <a class="tile t-c paper" href="#/contracts"><span class="k">05 Contracts</span><h3>契約の管理</h3><span class="small muted">他社の契約もまとめて</span><span class="go">${icon('arrow')}</span><span class="badge">${pict('14', 1, 'lg')}</span></a>
    <a class="tile t-c rose" href="#/donate"><span class="k">06 Support us</span><h3>活動を支援</h3><span class="small muted">任意の寄付</span><span class="go">${icon('arrow')}</span><span class="badge">${pict('17', 0, 'lg')}</span></a>
    <a class="tile t-c coral" href="#/cert"><span class="k">01 Certificate</span><h3>デジタル証明書</h3><span class="small muted">QRで提示</span><span class="go">${icon('arrow')}</span><span class="badge">${pict('08', 1, 'lg')}</span></a>
  </section>
  <section class="fieldstrip">
    <div class="row" style="justify-content:space-between;align-items:baseline"><h3>21分野から探す</h3><a class="small" href="#/support">すべて見る</a></div>
    <div class="fgrid">${FIELDS.map((f) => `<a href="#/support?f=${encodeURIComponent(f)}">${fieldPict(f, 'md')}<span>${esc(f)}</span></a>`).join('')}</div>
  </section>
  ${verified ? '' : '<div class="note" style="margin-top:18px">本人確認は未完了。マイナンバーカードによるオンライン確認は導入準備中のため、当面は面談・書類で確認します。</div>'}`;
}

// ---------------- 証明書 ----------------
function verifyUrl(t) {
  const base = location.href.split('#')[0].replace(/index\.html$/, '').replace(/[^/]*$/, '');
  return base + 'verify.html#' + t;
}
function qrSvg(text) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
}

// ふりがな → ローマ字（ヘボン式・パスポート表記に近い形。長音は省略）。例：やまだ たろう → YAMADA TARO
function kanaRoman(k) {
  if (!k) return '';
  let s = String(k).replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/ー/g, '');
  const Y = { きゃ: 'kya', きゅ: 'kyu', きょ: 'kyo', しゃ: 'sha', しゅ: 'shu', しょ: 'sho', ちゃ: 'cha', ちゅ: 'chu', ちょ: 'cho', にゃ: 'nya', にゅ: 'nyu', にょ: 'nyo', ひゃ: 'hya', ひゅ: 'hyu', ひょ: 'hyo', みゃ: 'mya', みゅ: 'myu', みょ: 'myo', りゃ: 'rya', りゅ: 'ryu', りょ: 'ryo', ぎゃ: 'gya', ぎゅ: 'gyu', ぎょ: 'gyo', じゃ: 'ja', じゅ: 'ju', じょ: 'jo', びゃ: 'bya', びゅ: 'byu', びょ: 'byo', ぴゃ: 'pya', ぴゅ: 'pyu', ぴょ: 'pyo' };
  const M = 'あa,いi,うu,えe,おo,かka,きki,くku,けke,こko,さsa,しshi,すsu,せse,そso,たta,ちchi,つtsu,てte,とto,なna,にni,ぬnu,ねne,のno,はha,ひhi,ふfu,へhe,ほho,まma,みmi,むmu,めme,もmo,やya,ゆyu,よyo,らra,りri,るru,れre,ろro,わwa,をo,んn,がga,ぎgi,ぐgu,げge,ごgo,ざza,じji,ずzu,ぜze,ぞzo,だda,ぢji,づzu,でde,どdo,ばba,びbi,ぶbu,べbe,ぼbo,ぱpa,ぴpi,ぷpu,ぺpe,ぽpo,ぁa,ぃi,ぅu,ぇe,ぉo,ゃya,ゅyu,ょyo,ゔvu'.split(',').reduce((o, x) => ((o[x[0]] = x.slice(1)), o), {});
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const two = s.slice(i, i + 2);
    if (Y[two]) { out += Y[two]; i++; continue; }
    const c = s[i];
    if (c === 'っ') { const nx = Y[s.slice(i + 1, i + 3)] || M[s[i + 1]] || ''; out += nx.startsWith('ch') ? 't' : nx[0] || ''; continue; }
    if (c === 'ん' && /^[bmp]/.test(M[s[i + 1]] || '')) { out += 'm'; continue; }
    out += M[c] !== undefined ? M[c] : /[\s\u3000]/.test(c) ? ' ' : /[a-zA-Z]/.test(c) ? c : '';
  }
  return out.replace(/oo|ou/g, 'o').replace(/uu/g, 'u').replace(/\s+/g, ' ').trim().toUpperCase();
}
const romanOf = (m) => (m && (m.name_roman || kanaRoman(m.name_kana))) || '';
// 氏名の書き方で、ふりがなの必須・任意とローマ字の候補を決める（国籍には関係させない）
const KANJI_RE = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff々〆]/;
const KANA_ONLY_RE = /^[\u3041-\u3096\u30a1-\u30f6ー・\s\u3000]+$/;
function nameRule(form) {
  const n = form.querySelector('input[name=name]'), k = form.querySelector('input[name=name_kana]'), r = form.querySelector('input[name=name_roman]');
  if (!n || !k) return;
  const v = n.value.trim();
  const need = KANJI_RE.test(v);
  k.required = need;
  k.closest('label').classList.toggle('opt', !need);
  if (!k.dataset.touched && KANA_ONLY_RE.test(v)) k.value = v;
  if (r && !r.dataset.touched) {
    if (/^[A-Za-z][A-Za-z '\-.\s]*$/.test(v)) r.value = v.toUpperCase().replace(/\s+/g, ' ');
    else if (KANJI_RE.test(v) && k.value) r.value = kanaRoman(k.value);
  }
}
// 画面を開いたときにも、入っている氏名でふりがなの必須・任意をそろえる
new MutationObserver(() => document.querySelectorAll('form').forEach((f) => { if (f.querySelector('input[name=name_kana]') && !f.dataset.nr) { f.dataset.nr = '1'; nameRule(f); } })).observe(document.body, { childList: true, subtree: true });
// ふりがなを入れると、ローマ字欄が手で直されていなければ候補を入れる。ローマ字は大文字にそろえる
document.addEventListener('input', (e) => {
  const t = e.target;
  if (!t || !t.form) return;
  if (t.name === 'name') nameRule(t.form);
  if (t.name === 'name_kana') {
    t.dataset.touched = t.value ? '1' : '';
    const r = t.form.querySelector('input[name=name_roman]'), n = t.form.querySelector('input[name=name]');
    // ローマ字の候補は、漢字の氏名（日本語の読み）のときだけ作る。カタカナの外国名は本人の表記で入れてもらう
    if (r && !r.dataset.touched && (!n || KANJI_RE.test(n.value))) r.value = kanaRoman(t.value);
  } else if (t.name === 'name_roman') {
    t.dataset.touched = '1';
    const p = t.selectionStart; t.value = t.value.toUpperCase(); try { t.setSelectionRange(p, p); } catch {}
  }
});

// ---------------- 証明書カード（ID-1カード比率 85.6:54 ≒ 1.586:1） ----------------
// 公的カードに似せない：写真・ICチップ・公的機関名は入れない
function certCard(o) {
  // o: name, id, certNo, verified, expires, status:[label, cls], qr(svg|html), demo
  const st = o.status || ['SAMPLE', 'sample'];
  const valid = st[1] === 'ok';
  const svc = [['08', '身元保証'], ['21', '終身サポート'], ['09', '後見']];
  return `<div class="ccstage"><div class="ccard${o.demo ? ' demo' : ''}" tabindex="0" role="button" aria-label="証明書カード（タップで拡大）">
    <div class="ccface ccfront">
      <i class="ccwave" aria-hidden="true"></i>
      <div class="cctop"><span class="cckind">MEMBER CERTIFICATE</span><span class="cclogo"><small>身元保証・終身サポート</small><span>GOTO<b>LIFE</b></span></span></div>
      <div class="ccmain">
        <div class="ccface-ic" aria-hidden="true"><svg viewBox="0 0 64 64"><circle cx="32" cy="24" r="11" fill="none" stroke="currentColor" stroke-width="3"/><path d="M12 56c2-11 10-17 20-17s18 6 20 17" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></div>
        <div class="ccwho">
          <div class="ccname">${esc(o.name)}</div>
          ${o.roman ? `<div class="ccroman" data-gl-skip>${esc(o.roman)}</div>` : ''}
          <div class="ccid">ID　${esc(o.id)}</div>
          <div class="ccbadges"><span class="${o.verified ? 'on' : 'off'}">${o.verified ? '本人確認済' : '本人確認 未確認'}</span><span class="${valid ? 'on' : 'off'}">証明書 ${valid ? '有効' : esc(st[0])}</span></div>
        </div>
        <div class="ccfqr"><div class="ccqrbox">${o.qr}</div><em>Digital Certificate</em></div>
      </div>
      <div class="ccsvc">${svc.map(([ic, t]) => `<span><img src="img/icons/${ic}.png" alt="">${t}</span>`).join('')}</div>
      ${o.demo ? '<b class="ccdemo">DEMO</b>' : ''}
    </div>
    <div class="ccface ccback">
      <i class="ccwave" aria-hidden="true"></i>
      <div class="ccbmain">
        <div class="ccqrbox">${o.qr}</div>
        <div class="ccbinfo">
          <small>証明書番号</small><b>${esc(o.certNo)}</b>
          <small>有効期限</small><b>${esc(o.expires)}</b>
          <small>発行団体</small><b class="ccorg">特定非営利活動法人<br>GO TO HAPPY LIFE</b>
        </div>
      </div>
      <p class="ccnote"><span aria-hidden="true">i</span>この証明書は、GOTOLIFE が発行する会員の登録と本人確認の状況を示すデジタル証明書です。QRコードで有効性を確認できます。公的証明書ではありません。</p>
    </div>
  </div></div>`;
}
function bindCertCard(root) {
  const card = root.querySelector('.ccard');
  if (!card) return;
  const tabs = root.querySelectorAll('.cctabs button');
  const side = (s) => {
    card.classList.toggle('flip', s === 'back');
    tabs.forEach((b) => { const on = b.dataset.side === s; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  };
  tabs.forEach((b) => (b.onclick = () => side(b.dataset.side)));
  const big = () => {
    const ov = document.createElement('div');
    ov.className = 'ccover';
    ov.innerHTML = `<button type="button" class="ccclose" aria-label="閉じる">×</button><div class="ccbig"></div><div class="ccbtabs"><button type="button" data-side="front">表面</button><button type="button" data-side="back">裏面</button></div>`;
    const c2 = card.cloneNode(true);
    c2.removeAttribute('tabindex');
    ov.querySelector('.ccbig').appendChild(c2);
    const set = (s) => { c2.classList.toggle('flip', s === 'back'); ov.querySelectorAll('.ccbtabs button').forEach((b) => b.classList.toggle('on', b.dataset.side === s)); };
    set(card.classList.contains('flip') ? 'back' : 'front');
    ov.querySelectorAll('.ccbtabs button').forEach((b) => (b.onclick = () => set(b.dataset.side)));
    c2.onclick = () => set(c2.classList.contains('flip') ? 'front' : 'back');
    const close = () => { ov.remove(); document.removeEventListener('keydown', esc1); };
    const esc1 = (e) => { if (e.key === 'Escape') close(); };
    ov.querySelector('.ccclose').onclick = close;
    ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
    document.addEventListener('keydown', esc1);
    document.body.appendChild(ov);
  };
  card.onclick = big;
  card.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); big(); } };
  const bb = root.querySelector('#ccbig');
  if (bb) bb.onclick = big;
}

async function renderCert() {
  const [r, mine] = await Promise.all([api('/api/certificates'), api('/api/me')]);
  me = mine.member;
  const local = store.get('gthl-cert');
  const active = r.certificates.find((c) => !c.revoked_at && Date.parse(c.expires_at) > Date.now());
  const usable = active && local && local.id === active.id;
  const verified = me.identity_status === 'verified';
  const last = r.certificates[0];
  // 状態表示：正式発行済／失効／期限切れ／SAMPLE（未発行のときは見本として表示）／DEMO（デモ画面）
  const st = active ? ['正式発行済', 'ok'] : last && last.revoked_at ? ['失効', 'ng'] : last ? ['期限切れ', 'ng'] : ['SAMPLE', 'sample'];
  const qr = usable ? qrSvg(verifyUrl(local.token)) : `<div class="ccnoqr">${active ? 'この端末に照会QRなし' : '発行後にQRを表示'}</div>`;
  view.innerHTML = `
  ${head('Digital identity', 'デジタル証明書', '本人確認・登録の事実だけを示す無料の証明書。照会用QRは期限付きで、再発行すると前の証明書は失効します。')}
  <div class="ccwrap">
    ${certCard({ name: me.name, roman: romanOf(me), id: me.id, certNo: active ? active.id : '—', verified, expires: active ? d(active.expires_at) : '—', status: st, qr, ref: active ? active.id : '—' })}
    <div class="ccbar">
      <div class="seg cctabs" role="tablist"><button type="button" class="on" data-side="front" role="tab" aria-selected="true">表面</button><button type="button" data-side="back" role="tab" aria-selected="false">裏面</button></div>
      <button type="button" class="btn sm ghost" id="ccbig">拡大表示</button>
    </div>
    <p class="small muted" style="margin:0;text-align:center">カードをタップすると拡大。裏面のQRを提示先に読み取ってもらいます。</p>
  </div>
  <div class="grid2" style="margin-top:22px">
    <div class="card stack">
      <h3>証明書の詳細</h3>
      <dl class="ccdl">
        <dt>本人確認</dt><dd>${verified ? `<span class="pill ok">確認済</span> <span class="small muted">${d(me.identity_at)}</span>` : '<span class="pill warn">未確認</span>'}</dd>
        <dt>登録</dt><dd><span class="pill ok">有効</span></dd>
        <dt>証明書の種別</dt><dd>本人確認・登録証明書</dd>
        <dt>発行日</dt><dd>${active ? d(active.issued_at) : '—'}</dd>
        <dt>有効期限</dt><dd>${active ? d(active.expires_at) : '—'}</dd>
        <dt>債務保証</dt><dd>なし</dd>
        <dt>緊急対応契約</dt><dd>なし</dd>
        <dt>医療同意・代理権</dt><dd>なし</dd>
      </dl>
      <div class="note">この証明書は人格・信用・債務・将来の行動を保証するものではなく、公的証明書でもありません。受け入れるかどうかは提示先の判断になります。</div>
    </div>
    <div class="stack">
      <div class="card stack">
        <h3>${active ? '再発行・失効' : '証明書を発行'}</h3>
        <p class="small muted" style="margin:0">${active && !usable ? '別の端末で発行した証明書が有効。この端末でQRを表示するには再発行（前の証明書は失効）が必要。' : '発行は無料。有効期間は30日。'}</p>
        <div class="row">
          <button class="btn coral" id="issue">${active ? '再発行する' : '発行する'}</button>
          ${active ? '<button class="btn ghost" id="revoke">失効させる</button>' : ''}
          ${usable ? '<button class="btn ghost" id="copy">照会URLをコピー</button>' : ''}
        </div>
      </div>
      <div class="card"><h3 style="margin-bottom:8px">発行履歴</h3>
        ${r.certificates.length ? `<table class="t"><tr><th>証明番号</th><th>発行</th><th>状態</th></tr>${r.certificates.map((c) =>
          `<tr><td class="latin">${esc(c.id)}</td><td>${d(c.issued_at)}</td><td>${c.revoked_at ? '<span class="pill">失効</span>' : Date.parse(c.expires_at) < Date.now() ? '<span class="pill">期限切れ</span>' : '<span class="pill ok">有効</span>'}</td></tr>`).join('')}</table>` : '<div class="empty">発行履歴なし</div>'}
      </div>
    </div>
  </div>`;
  bindCertCard(view);
  $('#issue').onclick = async () => {
    try {
      const c = await api('/api/certificates', { method: 'POST' });
      store.set('gthl-cert', { id: c.id, token: c.token });
      toast('証明書を発行');
      renderCert();
    } catch (e) { toast(e.message); }
  };
  if ($('#revoke')) $('#revoke').onclick = async () => {
    if (!confirm('この証明書を失効させますか。提示先での照会ができなくなります。')) return;
    try { await api(`/api/certificates/${active.id}/revoke`, { method: 'POST' }); store.del('gthl-cert'); renderCert(); } catch (e) { toast(e.message); }
  };
  if ($('#copy')) $('#copy').onclick = () => navigator.clipboard.writeText(verifyUrl(local.token)).then(() => toast('コピー済み'));
}

// ---------------- 生活支援 ----------------
const REQ_LABEL = { received: '受付', quoted: '見積提示', approved: '見積に同意', started: '対応中', done: '完了', cancelled: '取消' };
const REQ_STEP = { received: 1, quoted: 2, approved: 3, started: 4, done: 5, cancelled: 0 };
let supportState = { field: '', q: '' };

async function renderSupport() {
  const qf = new URLSearchParams(location.hash.split('?')[1] || '').get('f');
  if (qf) supportState.field = qf;
  const [cat, r] = await Promise.all([loadCatalog(), api('/api/requests')]);
  const fields = [...new Set(cat.map((c) => c.field))];
  const counts = {}; cat.forEach((c) => (counts[c.field] = (counts[c.field] || 0) + 1));
  const open = r.requests.filter((x) => !['done', 'cancelled'].includes(x.status));
  const past = r.requests.filter((x) => ['done', 'cancelled'].includes(x.status));
  view.innerHTML = `
  ${head('How can we help?', '生活支援', '21分野・240項目から探して申し込み。申込後に担当者が内容を確認し、見積に同意してから対応を始めます。')}
  ${open.length ? `<h3 style="margin-bottom:10px">対応中の申込</h3><div class="reqs" style="margin-bottom:28px">${open.map(reqRow).join('')}</div>` : ''}
  <div class="card stack">
    <input type="text" id="q" placeholder="キーワードで探す（例：入院、通訳、散歩）" value="${esc(supportState.q)}">
    <div class="chips" id="chips">
      <button class="chip ${supportState.field ? '' : 'on'}" data-f="">すべて<em>${cat.length}</em></button>
      ${fields.map((f) => `<button class="chip ${supportState.field === f ? 'on' : ''}" data-f="${esc(f)}">${fieldPict(f, 'sm')}${esc(f)}<em>${counts[f]}</em></button>`).join('')}
    </div>
    <div class="small muted" id="cnt"></div>
    <div class="items" id="items"></div>
  </div>
  ${past.length ? `<details style="margin-top:24px"><summary class="muted">完了・取消の履歴（${past.length}件）</summary><div class="reqs" style="margin-top:10px">${past.map(reqRow).join('')}</div></details>` : ''}
  <p class="small muted" style="margin-top:18px">緊急時は119番・110番を優先。医療判断・代理同意・法律判断は行いません。資格や許可が必要な業務は提携先が担当します。</p>`;

  const draw = () => {
    const q = supportState.q.toLowerCase();
    if (!supportState.field && !q) { $('#cnt').textContent = ''; $('#items').innerHTML = `<div class="fgrid" style="width:100%">${fields.map((f) => `<button type="button" data-pick="${esc(f)}">${fieldPict(f, 'md')}<span>${esc(f)}</span></button>`).join('')}</div>`; return; }
    const list = cat.filter((c) => (!supportState.field || c.field === supportState.field) && (!q || (c.field + c.name + c.how).toLowerCase().includes(q)));
    const shown = list.slice(0, 60);
    $('#cnt').textContent = `${list.length}件${list.length > 60 ? '（上位60件を表示。キーワードで絞り込み）' : ''}`;
    $('#items').innerHTML = shown.map((c) => `<button class="item" data-id="${c.id}">${supportState.field ? '' : fieldPict(c.field, 'sm')}<b>${esc(c.name)}</b></button>`).join('') || '<div class="empty">該当なし</div>';
  };
  draw();
  $('#q').oninput = (e) => { supportState.q = e.target.value; draw(); };
  $('#chips').onclick = (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    supportState.field = b.dataset.f;
    view.querySelectorAll('.chip').forEach((x) => x.classList.toggle('on', x === b));
    draw();
  };
  $('#items').onclick = (e) => {
    const pk = e.target.closest('[data-pick]');
    if (pk) { supportState.field = pk.dataset.pick; view.querySelectorAll('.chip').forEach((x) => x.classList.toggle('on', x.dataset.f === supportState.field)); draw(); return; }
    const b = e.target.closest('.item'); if (b) openItem(cat.find((c) => c.id === Number(b.dataset.id)));
  };
  view.querySelectorAll('[data-approve]').forEach((b) => (b.onclick = async () => {
    try { await api(`/api/requests/${b.dataset.approve}/approve`, { method: 'POST' }); toast('見積に同意'); renderSupport(); } catch (e) { toast(e.message); }
  }));
  view.querySelectorAll('[data-cancel]').forEach((b) => (b.onclick = async () => {
    if (!confirm('この申込を取り消しますか。')) return;
    try { await api(`/api/requests/${b.dataset.cancel}/cancel`, { method: 'POST' }); renderSupport(); } catch (e) { toast(e.message); }
  }));
}

function reqRow(x) {
  const step = REQ_STEP[x.status];
  return `<div class="req">
    <div><b>${esc(x.catalog_name)}</b>
      <div class="meta">受付 ${dt(x.received_at)}${x.preferred_at ? '／希望 ' + esc(x.preferred_at) : ''}${x.started_at ? '／着手 ' + dt(x.started_at) : ''}${x.done_at ? '／完了 ' + dt(x.done_at) : ''}</div>
      ${x.status === 'quoted' ? `<div class="note" style="margin-top:8px">見積 ${yen(x.quote_amount)}（実費別）${x.quote_note ? '：' + esc(x.quote_note) : ''}</div>` : ''}
      ${x.status !== 'cancelled' ? `<div class="steps">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div>` : ''}
    </div>
    <div class="row" style="justify-content:flex-end">
      <span class="pill ${x.status === 'done' ? 'ok' : x.status === 'quoted' ? 'warn' : x.status === 'cancelled' ? '' : ''}">${REQ_LABEL[x.status]}</span>
      ${x.status === 'quoted' ? `<button class="btn sm coral" data-approve="${x.id}">見積に同意</button>` : ''}
      ${['received', 'quoted', 'approved'].includes(x.status) ? `<button class="btn sm ghost" data-cancel="${x.id}">取消</button>` : ''}
    </div></div>`;
}

function openItem(c) {
  modal(`
    <div class="row" style="gap:14px">${fieldPict(c.field, 'lg')}<span class="eyebrow">${esc(c.field)} / No.${String(c.id).padStart(3, '0')}</span></div>
    <h2 style="margin:8px 0 14px">${esc(c.name)}</h2>
    <div class="kv"><span>対応</span><span>${esc(c.how)}</span><span>費用の負担</span><span>${esc(c.payer)}</span><span>備考</span><span>${esc(c.note)}</span></div>
    <form id="rf" class="stack" style="margin-top:18px">
      <label class="f">ご相談内容（任意）<textarea name="note" maxlength="2000" placeholder="状況や希望をご記入ください。病名など詳しい情報は面談時で構いません。"></textarea></label>
      <label class="f">希望日時（任意）<input type="text" name="preferred_at" placeholder="例：12月3日 午前"></label>
      <p class="small muted" style="margin:0">申込の時点では料金は発生しません。担当者が見積を提示し、同意をいただいてから対応します。</p>
      <div class="row"><button class="btn coral" type="submit">申し込む</button><button class="btn ghost" type="button" data-close>閉じる</button></div>
    </form>`, (m) => {
    bindSubmit($('#rf', m), async (o) => {
      await api('/api/requests', { method: 'POST', body: { ...o, catalog_id: c.id } });
      m.remove(); toast('申込を受付'); renderSupport();
    });
  });
}

// ---------------- ペット ----------------
async function renderPets() {
  const r = await api('/api/pets');
  view.innerHTML = `
  ${head('My companions', 'マイペット', '飼い主の入院・死亡時の引取先や、以前のペットの遺骨・供養の希望まで登録できます。')}
  <div class="row" style="margin-bottom:18px;gap:10px"><button class="btn coral" id="add">ペットを登録</button><a class="btn ghost" href="pet.html">余生・火葬・メモリアルグッズについて ↗</a></div>
  <div class="grid2">${r.pets.map((p) => `
    <div class="card pet ${p.alive ? '' : 'past'}">
      <div class="mono">${esc((p.name || '?').slice(0, 1))}</div>
      <div>
        <div class="row" style="justify-content:space-between"><h3>${esc(p.name)}</h3>${p.alive ? '' : '<span class="pill">以前のペット</span>'}</div>
        <div class="small muted">${esc(p.species || '')}${p.birth_year ? '・' + p.birth_year + '年生まれ' : ''}</div>
        <div class="kv">
          <span>かかりつけ</span><span>${esc(p.vet || '未登録')}</span>
          <span>緊急引取先</span><span>${p.caretaker ? esc(p.caretaker) + (p.caretaker_consent ? ' <span class="pill ok">同意済</span>' : ' <span class="pill warn">同意未確認</span>') : '未登録'}</span>
          <span>${p.alive ? '飼い主死亡時' : '遺骨・供養'}</span><span>${esc(p.after_wish || '未設定')}</span>
        </div>
        <div class="row" style="margin-top:12px"><button class="btn sm ghost" data-edit="${p.id}">編集</button></div>
      </div>
    </div>`).join('') || '<div class="empty">まだ登録がありません</div>'}</div>
  <p class="small muted" style="margin-top:18px">緊急時の入室は、事前に登録した鍵・入室権限と引取先の同意が前提。無断での入室は行いません。</p>`;
  $('#add').onclick = () => petForm(null);
  view.querySelectorAll('[data-edit]').forEach((b) => (b.onclick = () => petForm(r.pets.find((p) => p.id === b.dataset.edit))));
}

function petForm(p) {
  const v = p || { alive: 1 };
  modal(`
    <h2 style="margin-bottom:14px">${p ? 'ペット情報を編集' : 'ペットを登録'}</h2>
    <form id="pf" class="stack">
      <div class="grid2"><label class="f">名前<input type="text" name="name" required value="${esc(v.name)}"></label>
      <label class="f">種類<input type="text" name="species" placeholder="犬、猫など" value="${esc(v.species)}"></label></div>
      <div class="grid2"><label class="f">生まれ年<input type="number" name="birth_year" min="1980" max="2100" value="${esc(v.birth_year)}"></label>
      <label class="f">状態<select name="alive"><option value="1" ${v.alive ? 'selected' : ''}>一緒に暮らしている</option><option value="0" ${v.alive ? '' : 'selected'}>以前のペット（遺骨・供養）</option></select></label></div>
      <label class="f">かかりつけ動物病院<input type="text" name="vet" value="${esc(v.vet)}"></label>
      <label class="f">食事・投薬の指示<textarea name="care">${esc(v.care)}</textarea></label>
      <label class="f">緊急時の引取先<input type="text" name="caretaker" placeholder="氏名・連絡先" value="${esc(v.caretaker)}"></label>
      <label class="check"><input type="checkbox" name="caretaker_consent" ${v.caretaker_consent ? 'checked' : ''}>引取先から引き受けの同意を得ている</label>
      <label class="f">飼い主死亡時の希望／遺骨・供養の希望<textarea name="after_wish">${esc(v.after_wish)}</textarea></label>
      <div class="row"><button class="btn coral" type="submit">保存</button><button class="btn ghost" type="button" data-close>閉じる</button>
      ${p ? '<button class="btn ghost" type="button" id="del" style="margin-left:auto">削除</button>' : ''}</div>
    </form>`, (m) => {
    bindSubmit($('#pf', m), async (o) => {
      o.alive = o.alive === '1';
      await api(p ? `/api/pets/${p.id}` : '/api/pets', { method: p ? 'PUT' : 'POST', body: o });
      m.remove(); toast('保存済み'); renderPets();
    });
    const del = $('#del', m);
    if (del) del.onclick = async () => { if (!confirm('削除しますか。')) return; await api(`/api/pets/${p.id}`, { method: 'DELETE' }); m.remove(); renderPets(); };
  });
}

// ---------------- 希望 ----------------
async function renderWishes() {
  const r = await api('/api/wishes');
  const w = r.wishes || {};
  view.innerHTML = `
  ${head('My wishes', '生前・死後の希望', '希望の登録は無料。登録内容は法的な契約や代理権ではなく、実行には別途の契約・権限・資金の確保が必要です。')}
  <form id="wf" class="grid2">
    <div class="card stack">
      <h3>医療・連絡</h3>
      <label class="f">医療・延命治療についての希望<textarea name="medical" placeholder="ご本人の意思の記録（代理同意ではありません）">${esc(w.medical)}</textarea></label>
      <label class="f">もしものときに連絡してほしい人<textarea name="contact">${esc(w.contact)}</textarea></label>
    </div>
    <div class="card stack">
      <h3>葬儀・住まい</h3>
      <label class="f">葬儀・納骨の希望<textarea name="funeral">${esc(w.funeral)}</textarea></label>
      <label class="f">遺品・住まいの希望<textarea name="belongings">${esc(w.belongings)}</textarea></label>
    </div>
    <div class="card stack" style="grid-column:1/-1">
      <label class="f">伝えたいこと（任意）<textarea name="message">${esc(w.message)}</textarea></label>
      <div class="row" style="justify-content:space-between"><span class="small muted">${w.updated_at ? '最終更新 ' + dt(w.updated_at) : '未登録'}</span><button class="btn coral" type="submit">保存</button></div>
    </div>
  </form>
  <div class="card row" style="margin-top:18px;justify-content:space-between">
    <div><b>死後事務委任契約</b><div class="small muted">葬儀・届出・住まいの整理などの実行には個別の契約が必要</div></div>
    <a class="btn ghost" href="#/support">相談する</a>
  </div>
  <div class="card row" style="margin-top:12px;justify-content:space-between">
    <div><b>家財・残置物の事前意思登録</b><div class="small muted">転居・施設入居・もしものときの家財の行き先を、事前に記録</div></div>
    <a class="btn ghost" href="#/estate">登録する</a>
  </div>`;
  bindSubmit($('#wf'), async (o) => { await api('/api/wishes', { method: 'PUT', body: o }); toast('保存済み'); renderWishes(); });
}


// ---------------- 家財・残置物の事前意思登録（UNKNOWN. 連携の前段） ----------------
const ESTATE_TXT = {
  tenure: [['own', '持ち家'], ['rent', '賃貸'], ['other', 'その他（施設・同居など）']],
  triggers: [['self', '本人が依頼したとき'], ['move', '転居するとき'], ['facility', '施設に入居するとき'], ['death', '亡くなったとき']],
  methods: [['sell_each', '個別に売却'], ['sell_all', 'まとめて売却'], ['family', '親族に引き渡す'], ['donate', '寄贈する'], ['dispose', '適法に処分する'], ['undecided', '未定']],
  exclude: [['keepsake', '形見'], ['photo', '写真'], ['cash', '現金'], ['bankbook', '通帳・カード'], ['seal', '印鑑'], ['docs', '重要書類'], ['will', '遺言書'], ['personal', '個人情報が分かる物'], ['third', '他人の持ち物']],
};
async function renderEstate() {
  const r = await api('/api/estate');
  const e = r.estate, x = (e && e.data) || {};
  const live = e && e.status === 'RECORDED';
  const ck = (name, list, cur) => list.map(([v, t]) => `<label class="ck"><input type="checkbox" name="${name}" value="${v}" ${(cur || []).includes(v) ? 'checked' : ''}> ${t}</label>`).join('');
  const rd = (name, list, cur) => list.map(([v, t]) => `<label class="ck"><input type="radio" name="${name}" value="${v}" required ${cur === v ? 'checked' : ''}> ${t}</label>`).join('');
  view.innerHTML = `
  ${head('Estate', '家財の意思登録', '転居・施設入居・もしものときに、家財をどうしてほしいかを前もって記録します。登録は無料。')}
  <div class="note" style="margin-bottom:18px">この登録は本人の意思の記録で、契約や処分の権限ではありません。実際の売却・処分には、そのときの本人確認と権限の確認、必要な契約が要ります。登録の有無で身元保証・生活支援の条件は変わりません。いつでも変更・撤回できます。</div>
  <div class="row" style="justify-content:space-between;margin-bottom:14px"><span class="small muted">${e ? `第${e.version}版　${dt(e.created_at)}　<span class="pill ${live ? 'ok' : ''}">${live ? '登録中' : '撤回済み'}</span>` : '未登録'}</span>${live ? '<button class="btn sm ghost" id="erevoke" type="button">登録を撤回する</button>' : ''}</div>
  <form id="ef" class="grid2">
    <div class="card stack">
      <h3>住まい</h3>
      <div class="f">住まいの種類<div class="chkrow">${rd('tenure', ESTATE_TXT.tenure, x.tenure)}</div></div>
      <label class="f">同居している人（任意）<input type="text" name="cohabit" value="${esc(x.cohabit)}" placeholder="例：なし／妹（同居）"></label>
      <label class="f">管理会社・家主（任意）<input type="text" name="manager" value="${esc(x.manager)}"></label>
      <label class="f">鍵を預けている人（任意）<input type="text" name="key_holder" value="${esc(x.key_holder)}"></label>
      <label class="f">家の中にある他人の持ち物（任意）<textarea name="third_party" placeholder="例：レンタル品、預かり物、会社の備品">${esc(x.third_party)}</textarea></label>
      <p class="small muted" style="margin:0">住所は「アカウント」の住所を使います。</p>
    </div>
    <div class="card stack">
      <h3>いつ・どうするか</h3>
      <div class="f">整理を始めたいとき（複数可）<div class="chkrow">${ck('triggers', ESTATE_TXT.triggers, x.triggers)}</div><small class="muted">その時が来ても自動では処分しません。本人または権限のある人の確認を経て始めます。</small></div>
      <div class="f">家財の扱い方（複数可）<div class="chkrow">${ck('methods', ESTATE_TXT.methods, x.methods)}</div></div>
      <label class="ck"><input type="checkbox" name="auction_ok" ${x.auction_ok ? 'checked' : ''}> 中身を公開しない一括売却（UNKNOWN.・準備中）も選択肢に入れてよい</label>
      <small class="muted">一括売却の場は準備中。法務・許認可の確認が済むまで受付しません。</small>
    </div>
    <div class="card stack">
      <h3>売らずに残す物</h3>
      <div class="f">必ず別にしてほしい物（複数可）<div class="chkrow">${ck('exclude', ESTATE_TXT.exclude, x.exclude)}</div></div>
      <label class="f">残してほしい物・渡したい相手（任意）<textarea name="keep_items" placeholder="例：祖父の時計 → 長男へ">${esc(x.keep_items)}</textarea></label>
      <label class="f">そのほか除外してほしい物（任意）<textarea name="exclude_note">${esc(x.exclude_note)}</textarea></label>
    </div>
    <div class="card stack">
      <h3>お金と相談</h3>
      <label class="f">売れたお金の受け取り先（任意）<textarea name="settle_to" placeholder="例：本人の口座／相続人へ（口座番号は書かない）">${esc(x.settle_to)}</textarea></label>
      <label class="f">一緒に説明を聞いてほしい人（任意）<input type="text" name="supporter" value="${esc(x.supporter)}" placeholder="例：長女・ケアマネジャー"></label>
      <label class="ck"><input type="checkbox" name="consult" ${x.consult ? 'checked' : ''}> 専門家（弁護士・司法書士）への相談を希望する</label>
      <label class="f">伝えたいこと（任意）<textarea name="note">${esc(x.note)}</textarea></label>
    </div>
    <div class="card row" style="grid-column:1/-1;justify-content:space-between">
      <span class="small muted">保存するたびに新しい版として記録します。口座番号・暗証番号は書かないでください。</span>
      <div class="row"><a class="btn ghost" href="#/docs/estate">登録書を印刷</a><button class="btn coral" type="submit">${live ? '変更を保存' : '登録する'}</button></div>
    </div>
  </form>
  ${r.history && r.history.length ? `<div class="card" style="margin-top:18px"><h3 style="margin-bottom:8px">登録の履歴</h3><table class="t"><tr><th>版</th><th>日時</th><th>状態</th></tr>${r.history.map((h) => `<tr><td class="latin">第${h.version}版</td><td>${dt(h.created_at)}</td><td>${h.status === 'REVOKED' ? '<span class="pill">撤回</span>' : '<span class="pill ok">登録</span>'}</td></tr>`).join('')}</table></div>` : ''}`;
  const f = $('#ef');
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const fd = new FormData(f), o = {};
    ['tenure', 'cohabit', 'manager', 'key_holder', 'third_party', 'exclude_note', 'keep_items', 'settle_to', 'supporter', 'note'].forEach((k) => (o[k] = fd.get(k) || ''));
    ['triggers', 'methods', 'exclude'].forEach((k) => (o[k] = fd.getAll(k)));
    o.auction_ok = !!fd.get('auction_ok'); o.consult = !!fd.get('consult');
    try { await api('/api/estate', { method: 'PUT', body: o }); toast('保存済み'); renderEstate(); } catch (err) { toast(err.message); }
  });
  const rv = $('#erevoke');
  if (rv) rv.onclick = async () => {
    if (!confirm('家財の意思登録を撤回しますか。記録は履歴に残ります。')) return;
    try { await api('/api/estate/revoke', { method: 'POST' }); toast('撤回済み'); renderEstate(); } catch (err) { toast(err.message); }
  };
}

// ---------------- 契約の管理 ----------------
async function renderContracts() {
  const r = await api('/api/contracts');
  view.innerHTML = `
  ${head('Contract desk', '契約の管理', '当法人・他社を問わず、結んでいる契約を一か所に。同じ業務区分の契約が重なっていないかを確認できます。')}
  ${r.overlaps.length ? `<div class="note" style="margin-bottom:16px">業務区分が重なっている契約：${r.overlaps.map((o) => `${esc(o.category)}（${o.count}件）`).join('、')}。二重の支払いや手続きの重複がないか、担当者・専門家と確認を。</div>` : ''}
  <div class="grid2">
    <div class="card stack">
      <h3>契約を登録</h3>
      <form id="kf" class="stack">
        <label class="f">契約先<input type="text" name="provider" required placeholder="事業者名・専門家名"></label>
        <label class="f">業務区分<select name="category">${r.categories.map((c) => `<option>${c}</option>`).join('')}</select></label>
        <div class="grid2"><label class="f">締結日<input type="date" name="signed_on"></label><label class="f">終了日<input type="date" name="ends_on"></label></div>
        <label class="f">メモ<input type="text" name="note"></label>
        <button class="btn coral" type="submit">登録</button>
      </form>
    </div>
    <div class="card"><h3 style="margin-bottom:8px">登録済みの契約</h3>
      ${r.contracts.length ? `<table class="t"><tr><th>区分</th><th>契約先</th><th>期間</th><th></th></tr>${r.contracts.map((k) =>
        `<tr><td><span class="pill ${r.overlaps.some((o) => o.category === k.category) ? 'warn' : ''}">${esc(k.category)}</span></td><td>${esc(k.provider)}${k.note ? `<div class="small muted">${esc(k.note)}</div>` : ''}</td><td class="small">${esc(k.signed_on || '—')}〜${esc(k.ends_on || '')}</td><td><button class="btn sm ghost" data-del="${k.id}">削除</button></td></tr>`).join('')}</table>` : '<div class="empty">登録なし</div>'}
    </div>
  </div>
  <p class="small muted" style="margin-top:18px">他社の契約を自動で照会することはありません。他社サービスの併用や遺言の変更は本人の自由です。</p>`;
  bindSubmit($('#kf'), async (o) => { await api('/api/contracts', { method: 'POST', body: o }); toast('登録済み'); renderContracts(); });
  view.querySelectorAll('[data-del]').forEach((b) => (b.onclick = async () => { if (!confirm('削除しますか。')) return; await api(`/api/contracts/${b.dataset.del}`, { method: 'DELETE' }); renderContracts(); }));
}

// ---------------- 書類（自動作成） ----------------
async function renderDocs() {
  const G = window.GDOCS, k = location.hash.replace(/^#\/?/, '').split(/[?]/)[0].split('/')[1];
  const doc = G.DOCS.find((x) => x.k === k);
  if (!doc) {
    view.innerHTML = `${head('Documents', '書類', '登録している情報を差し込んで、契約書・証明書などを作成します。下線の空欄は画面で書き込めます。印刷・PDF保存して使ってください。')}
    <div class="doclist">${G.DOCS.map((x, i) => `<a href="#/docs/${x.k}"><span class="n">${String(i + 1).padStart(2, '0')}</span><b>${esc(x.t)}</b><small>${esc(x.who)}</small><span class="d">${esc(x.note)}</span></a>`).join('')}</div>
    <p class="small muted" style="margin-top:18px">書式は案です。弁護士・司法書士の確認を経て正式版にします。住所・緊急連絡先は「アカウント」で登録すると差し込まれます。</p>`;
    return;
  }
  const [mine, w, p, c] = await Promise.all([
    api('/api/me'), api('/api/wishes').catch(() => ({})), api('/api/pets').catch(() => ({})), api('/api/certificates').catch(() => ({ certificates: [] })),
  ]);
  const es = doc.k === 'estate' ? await api('/api/estate').catch(() => ({})) : {};
  me = mine.member;
  const cert = (c.certificates || []).find((x) => !x.revoked_at && Date.parse(x.expires_at) > Date.now());
  let cardHtml = '';
  if (doc.k === 'cert') {
    const local = store.get('gthl-cert');
    const usable = cert && local && local.id === cert.id;
    const last = (c.certificates || [])[0];
    const st = cert ? ['正式発行済', 'ok'] : last && last.revoked_at ? ['失効', 'ng'] : last ? ['期限切れ', 'ng'] : ['未発行', 'sample'];
    cardHtml = `<section class="ccwrap ccondoc noprint">
      ${certCard({ name: me.name, roman: romanOf(me), id: me.id, certNo: cert ? cert.id : '—', verified: me.identity_status === 'verified', expires: cert ? d(cert.expires_at) : '—', status: st, qr: usable ? qrSvg(verifyUrl(local.token)) : `<div class="ccnoqr">${cert ? 'この端末に照会QRなし' : '発行後にQRを表示'}</div>` })}
      <div class="ccbar"><div class="cctabs" role="tablist"><button type="button" class="on" data-side="front" role="tab" aria-selected="true">表面</button><button type="button" data-side="back" role="tab" aria-selected="false">裏面</button></div><button type="button" class="btn sm ghost" id="ccbig">拡大表示</button>${cert ? '' : '<a class="btn sm coral" href="#/cert">証明書を発行</a>'}</div>
      <p class="small muted" style="margin:0;text-align:center">スマホではこのカードを提示。カードをタップすると拡大。下は印刷用（A4）。</p>
    </section>`;
  }
  view.innerHTML = `<div class="doctool"><a class="btn ghost" href="#/docs">← 書類の一覧</a><span class="small muted">下線の空欄は書き込めます（保存はされません）</span><button class="btn coral" id="print">印刷・PDF保存</button></div>
  ${cardHtml}
  <article class="paper" data-gl-skip>${doc.html(me, { wishes: w.wishes, pets: p.pets, cert, estate: es.estate, ESTATE_TXT })}${G.draftNote}</article>`;
  $('#print').onclick = () => window.print();
  if (cardHtml) bindCertCard(view);
}

// ---------------- 寄付 ----------------
async function renderDonate() {
  const done = location.hash.includes('done=1');
  let amount = 300, freq = 'once';
  view.innerHTML = `
  ${head('Keep it free', '活動を支援', 'この仕組みを、これからも無料で。寄付は任意で、寄付の有無によって基本機能に差はありません。')}
  ${done ? '<div class="note" style="margin-bottom:16px">ご支援ありがとうございます。</div>' : ''}
  <div class="grid2">
    <div class="card stack">
      <label class="f">頻度</label>
      <div class="segs" id="freq"><button type="button" data-v="once" class="on">今回のみ</button><button type="button" data-v="monthly">毎月</button></div>
      <label class="f">金額</label>
      <div class="amounts" id="amt">${[100, 300, 500, 1000].map((a) => `<button type="button" data-v="${a}" class="${a === amount ? 'on' : ''}">${a.toLocaleString()}</button>`).join('')}</div>
      <label class="f">その他の金額（円）<input type="number" id="other" min="100" step="100" placeholder="100円から"></label>
      <button class="btn coral" id="go">決済画面へ進む</button>
      <p class="small muted" style="margin:0" id="fnote">決済はSquareの画面で行います。カード番号は当法人には保存されません。</p>
    </div>
    <div class="card stack">
      <h3>寄付の使い道</h3>
      <table class="t"><tr><th>財源</th><th>使途</th></tr>
        <tr><td>一般寄付</td><td>無料の基盤（登録・証明書・システム）の維持</td></tr>
        <tr><td>指定寄付・遺贈</td><td>指定された目的に従う</td></tr>
        <tr><td>有料サービス</td><td>実際の支援の原価・人件費</td></tr>
      </table>
      <p class="small muted" style="margin:0">収支・寄付の使途は定期的に公開します。寄付控除は認定NPO等の要件を満たす場合に限ります。</p>
    </div>
  </div>`;
  $('#freq').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; freq = b.dataset.v; $('#freq').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); $('#fnote').textContent = freq === 'monthly' ? '毎月の寄付は初回の決済後、継続の設定をご案内します。停止はいつでも可能です。' : '決済はSquareの画面で行います。カード番号は当法人には保存されません。'; };
  $('#amt').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; amount = Number(b.dataset.v); $('#other').value = ''; $('#amt').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); };
  $('#other').oninput = (e) => { if (e.target.value) { amount = Number(e.target.value); $('#amt').querySelectorAll('button').forEach((x) => x.classList.remove('on')); } };
  $('#go').onclick = async () => {
    try {
      const r = await api('/api/donations', { method: 'POST', body: { amount, frequency: freq } });
      if (r.ready) location.href = r.url; else toast(r.message);
    } catch (e) { toast(e.message); }
  };
}

// ---------------- アカウント ----------------
async function renderAccount() {
  const r = await api('/api/me');
  const m = r.member;
  view.innerHTML = `
  ${head('Account', 'アカウント')}
  <div class="grid2">
    <form id="af" class="card stack">
      <h3>登録情報</h3>
      <div class="small muted">会員ID ${esc(m.id)}／${esc(m.email)}</div>
      <label class="f">氏名<input type="text" name="name" value="${esc(m.name)}" required></label>
      <fieldset class="f natf"><legend>国籍</legend><div class="natopts"><label class="ck"><input type="radio" name="nationality" value="JP" required ${m.nationality === 'JP' ? 'checked' : ''}> 日本</label><label class="ck"><input type="radio" name="nationality" value="OTHER" required ${m.nationality === 'OTHER' ? 'checked' : ''}> 日本以外</label></div><small class="muted natnote">ふりがなは、氏名に漢字がある場合に必要。ローマ字はパスポートと同じ表記で</small></fieldset>
        <label class="f">ふりがな<span class="optmk">（任意）</span><input type="text" name="name_kana" required pattern="[ぁ-んァ-ヶー・　 ]+" title="ひらがな・カタカナで入力" value="${esc(m.name_kana)}"></label>
      <label class="f">氏名（ローマ字・姓 名の順）<input type="text" name="name_roman" required value="${esc(m.name_roman || kanaRoman(m.name_kana))}" placeholder="YAMADA TARO" autocapitalize="characters" autocomplete="off" pattern="[A-Za-z][A-Za-z '\-.]*" title="ローマ字で入力（例：YAMADA TARO）"></label>
      <div class="grid2"><label class="f">生年月日<input type="date" name="birthdate" value="${esc(m.birthdate)}"></label><label class="f">電話番号<input type="tel" name="phone" value="${esc(m.phone)}"></label></div>
      <label class="f">住所<input type="text" name="address" value="${esc(m.address)}"></label>
      <label class="f">緊急連絡先<input type="text" name="emergency" value="${esc(m.emergency)}" placeholder="氏名・続柄・電話番号"></label>
      <label class="f">表示言語<select name="lang">${(window.GL ? GL.LANGS : [['ja', '日本語']]).map(([c, n]) => `<option value="${c}" ${c === (window.GL ? GL.lang : 'ja') ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <button class="btn coral" type="submit">保存</button>
    </form>
    <div class="stack">
      ${LINE_LOGIN || m.line_linked ? `<div class="card stack" id="linecard"><h3>LINE連携</h3>
        ${m.line_linked
          ? `<p class="small" style="margin:0">連携済み${m.line_linked_at ? '（' + esc(String(m.line_linked_at).slice(0, 10)) + '）' : ''}。LINEでログインできます。</p>${m.has_password ? '<button class="btn ghost" id="lunlink">連携を解除する</button>' : '<p class="small muted" style="margin:0">LINEだけでログインしているため、解除はできません。</p>'}`
          : `<p class="small muted" style="margin:0">連携すると、次からLINEでログインできます。LINEでのログインは本人確認ではありません。</p>
             ${m.has_password ? '<label class="f">確認のためパスワード<input type="password" id="lpw" autocomplete="current-password"></label>' : ''}
             <label class="ck"><input type="checkbox" id="lagree"> LINEアカウントとこの会員を連携することに同意する</label>
             <button class="btn coral" id="llink">LINEと連携する</button>`}
      </div>` : ''}
      <div class="card stack"><h3>ログアウト</h3><button class="btn ghost" id="out">ログアウト</button></div>
      <div class="card stack"><h3>退会</h3><p class="small muted" style="margin:0">退会すると証明書は失効します。有料の契約がある場合は、契約ごとの解約・精算の手続きが別途必要です。</p><button class="btn ghost" id="wd">退会する</button></div>
    </div>
  </div>`;
  bindSubmit($('#af'), async (o) => { await api('/api/me', { method: 'PUT', body: o }); toast('保存済み'); if (window.GL && o.lang && o.lang !== GL.lang) GL.set(o.lang); });
  $('#out').onclick = () => signOut();
  if (/[?&]line=linked/.test(location.hash)) toast('LINEと連携しました');
  if ($('#llink')) $('#llink').onclick = async () => {
    try {
      const r = await api('/api/auth/line/link-start', { method: 'POST', body: { agree: $('#lagree').checked, password: $('#lpw') ? $('#lpw').value : '', lang: m.lang || 'ja' } });
      location.href = r.url;
    } catch (e) { toast(e.message); }
  };
  if ($('#lunlink')) $('#lunlink').onclick = async () => {
    if (!confirm('LINEとの連携を解除しますか。解除後はメールアドレスとパスワードでログインします。')) return;
    try { await api('/api/me/line', { method: 'DELETE' }); toast('連携を解除しました'); renderAccount(); } catch (e) { toast(e.message); }
  };
  $('#wd').onclick = async () => {
    if (!confirm('退会しますか。証明書は失効し、ログインできなくなります。')) return;
    try { await api('/api/me/withdraw', { method: 'POST' }); signOut(true); toast('退会の手続き完了'); } catch (e) { toast(e.message); }
  };
}

function renderMenu() {
  view.innerHTML = `${head('Menu', 'その他')}
  <div class="bento">
    <a class="tile t-c paper" href="#/id"><span class="k">ID</span><h3>マイID</h3><span class="go">${icon('arrow')}</span><span class="badge">${pict('08', 0, 'lg')}</span></a>
    <a class="tile t-c gold" href="#/demo"><span class="k">DEMO</span><h3>デモ</h3><span class="go">${icon('arrow')}</span><span class="badge">${pict('06', 0, 'lg')}</span></a>
    <a class="tile t-c plum" href="#/pets"><span class="k">03</span><h3>マイペット</h3><span class="go">${icon('arrow')}</span><span class="badge">${pict('24', 0, 'lg')}</span></a>
    <a class="tile t-c gold" href="#/docs"><span class="k">DOC</span><h3>書類</h3><span class="go">${icon('arrow')}</span><span class="badge">${pict('14', 0, 'lg')}</span></a>
    <a class="tile t-c gold" href="#/estate"><span class="k">ESTATE</span><h3>家財の意思登録</h3><span class="go">${icon('arrow')}</span><span class="badge">${pict('05', 0, 'lg')}</span></a>
    <a class="tile t-c paper" href="#/contracts"><span class="k">05</span><h3>契約の管理</h3><span class="go">${icon('arrow')}</span><span class="badge">${pict('14', 1, 'lg')}</span></a>
    <a class="tile t-c rose" href="#/donate"><span class="k">06</span><h3>活動を支援</h3><span class="go">${icon('arrow')}</span><span class="badge">${pict('17', 0, 'lg')}</span></a>
    <a class="tile t-c gold" href="#/account"><span class="k">07</span><h3>アカウント</h3><span class="go">${icon('arrow')}</span><span class="badge">${pict('12', 3, 'lg')}</span></a>
  </div>`;
}


// ---------------- UNIVERSAL ID：公開ページ・ジャンプ ----------------
function bindJumps() {
  view.querySelectorAll('[data-jump]').forEach((b) => (b.onclick = (e) => {
    e.preventDefault();
    const target = b.dataset.jump, m = b.dataset.mode;
    if (token && target === 'join') { location.hash = '#/'; return; }
    if ((location.hash || '#/') === '#/' || location.hash === '') {
      if (m === 'login') { location.hash = '#/join?m=login'; return; }
      const el = document.getElementById(target); if (el) el.scrollIntoView({ behavior: 'smooth' });
    } else { store.set('gthl-jump', JSON.stringify([target, m || ''])); location.hash = '#/'; }
  }));
}
function afterJump() {
  const j = store.get('gthl-jump'); if (!j) return;
  store.del('gthl-jump');
  try { const [t, m] = JSON.parse(j); if (m === 'login') renderAuth('login'); setTimeout(() => { const el = document.getElementById(t); if (el) el.scrollIntoView(); }, 30); } catch (e) { /* noop */ }
}
const PUBLIC = { features: 1, pricing: 1, partners: 1, demo: 1, security: 1 };
function renderPublic(key) {
  const U = window.UIDX, parts = location.hash.replace(/^#\/?/, '').split('?')[0].split('/');
  const html = key === 'features' ? U.pageFeatures(parts[1]) : key === 'pricing' ? U.pagePricing() : key === 'partners' ? U.pagePartners() : key === 'security' ? U.pageSecurity() : U.pageDemo();
  view.innerHTML = html;
  if (token) { const h = view.querySelector('.uidhead'); if (h) h.remove(); }
  bindJumps();
  if (key === 'demo') {
    const re = () => { const t = new URLSearchParams(location.hash.split('?')[1] || '').get('t') || 'card'; renderPublic('demo'); window.scrollTo(0, window.__dy || 0); return t; };
    const main = view.querySelector('.demo');
    U.bindDemo(main, () => { window.__dy = window.scrollY; re(); });
  }
  const lf = view.querySelector('#leadf');
  if (lf) lf.onsubmit = (e) => {
    e.preventDefault();
    const o = Object.fromEntries(new FormData(lf));
    const label = { org: '法人名', person: 'ご担当者', contact: '連絡先', industry: '業種', users: '利用人数', doors: '施設数・扉数', vendor: '既存の端末', feature: '関心のある機能', memo: '課題・導入希望時期' };
    const body = Object.keys(label).map((k) => `${label[k]}：${o[k] || ''}`).join('\n');
    location.href = 'mailto:info@115en.com?subject=' + encodeURIComponent('UNIVERSAL ID 導入・提携の相談') + '&body=' + encodeURIComponent(body);
  };
}
async function renderMyId() {
  const d = store.get('uid-design') || 'navy';
  view.innerHTML = `${head('My ID', 'マイID')}${window.UIDX.pageMyId(me, d)}`;
  view.querySelector('#mysw').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-k]'); if (!b) return;
    store.set('uid-design', b.dataset.k); renderMyId();
  });
}

// ---------------- ルーター ----------------
const ROUTES = { docs: renderDocs, id: renderMyId, home: renderHome, cert: renderCert, support: renderSupport, pets: renderPets, wishes: renderWishes, estate: renderEstate, contracts: renderContracts, donate: renderDonate, account: renderAccount, menu: renderMenu };

// 規約・プライバシーの版が改定されたら、ログイン中の会員に再同意を求める（同意の版・言語・日時を記録）
let consentChecked = false;
async function consentGate() {
  if (consentChecked) return true;
  let r;
  try { r = await api('/api/me'); } catch { return true; }
  if (!r.member || r.member.consent_ok !== false) { consentChecked = true; return true; }
  view.innerHTML = `<div class="card stack" style="max-width:640px;margin:8vh auto">
    <h2>利用規約・プライバシーポリシーの改定</h2>
    <p style="margin:0">続けて使うには、改定後の利用規約・プライバシーポリシーへの同意が必要です。</p>
    <div class="terms"><button type="button" class="btn sm ghost" id="readterms">利用規約・プライバシーポリシーを読む</button>
    <label class="check"><input type="checkbox" name="agree" id="agree" required disabled><span id="agreelbl">最後までお読みいただくと、同意にチェックできます</span></label></div>
    <div class="row"><button class="btn cta" id="reagree">同意して続ける</button><button class="btn ghost" id="relogout">ログアウト</button></div></div>`;
  $('#readterms').onclick = openTerms;
  $('#relogout').onclick = () => signOut();
  $('#reagree').onclick = async () => {
    if (!$('#agree').checked) { toast('利用規約・プライバシーポリシーへの同意が必要です'); return; }
    try { await api('/api/me/consent', { method: 'POST', body: { consent: CONSENT, lang: window.GL ? GL.lang : 'ja' } }); consentChecked = true; render(); } catch (e) { toast(e.message); }
  };
  return false;
}

async function render() {
  const key = (location.hash.replace(/^#\/?/, '').split(/[?/]/)[0]) || 'home';
  currentKey = key;
  const nav = [$('#rail'), $('#tabbar')];
  const SECT = { services: 'services', contact: 'contact' };
  if (!token || SECT[key]) {
    nav.forEach((n) => n.classList.add('hidden'));
    $('.app').style.display = 'block';
    if (!token && PUBLIC[key]) { document.body.classList.add('guest'); renderPublic(key); window.scrollTo(0, 0); return; }
    if (!token && key === 'join') { renderAuth(); window.scrollTo(0, 0); return; }
    if (!token && ROUTES[key] && key !== 'home') { location.replace('#/join?m=login&next=' + key); return; }
    renderLanding();
    if (SECT[key]) { const el = document.getElementById(SECT[key]); if (el) setTimeout(() => el.scrollIntoView(), 30); return; }
    afterJump(); return;
  }
  document.body.classList.remove('guest');
  $('.app').style.display = '';
  nav.forEach((n) => n.classList.remove('hidden'));
  document.querySelectorAll('[data-r]').forEach((a) => a.classList.toggle('active', a.dataset.r === key));
  try {
    if (PUBLIC[key]) { renderPublic(key); window.scrollTo(0, 0); return; }
    if (!(await consentGate())) return;
    await (ROUTES[key] || renderHome)();
    window.scrollTo(0, 0);
  } catch (e) {
    if (token) view.innerHTML = `<div class="empty">${esc(e.message)}</div>`;
  }
}

window.addEventListener('hashchange', render);
// 言語の切替：画面を描き直し、ログイン中なら会員の表示言語として保存（次回ログイン時に復元）
document.addEventListener('gl:lang', (e) => {
  if (token) api('/api/me/lang', { method: 'PATCH', body: { lang: e.detail }, noLogout: true }).catch(() => {});
  render();
});
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
(async () => {
  try { const st = await api('/api/status', { noLogout: true }); LINE_LOGIN = !!st.line_login && API === window.GTHL_API; } catch {}
  // 以前の版で端末に保存したトークンは、Cookie のセッションに切り替えてから端末から消す
  if (LEGACY_TOKEN && typeof LEGACY_TOKEN === 'string') {
    store.del('gthl-token');
    if (API === window.GTHL_API) {
      token = LEGACY_TOKEN;
      try { await api('/api/auth/session-cookie', { method: 'POST', noLogout: true }); } catch {}
      token = null;
    }
  }
  if (!token && API === window.GTHL_API) {
    try { const r = await api('/api/me', { noLogout: true }); if (r && r.member) { token = 'cookie'; me = r.member; } } catch {}
  }
  // この端末で言語を選んでいなければ、会員の表示言語を使う
  if (me && window.GL && !GL.chosen && GL.CODES.includes(me.lang) && me.lang !== GL.lang) GL.set(me.lang, { silent: true });
  render();
})();
})();
