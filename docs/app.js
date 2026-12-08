(() => {
'use strict';
const API = window.GTHL_API;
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
let token = store.get('gthl-token');
let me = null;
let catalog = null;

function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}

async function api(path, opt = {}) {
  const res = await fetch(API + path, {
    method: opt.method || 'GET',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: opt.body ? JSON.stringify(opt.body) : undefined,
  });
  let data = {};
  try { data = await res.json(); } catch {}
  if (res.status === 401 && token && !opt.noLogout) { signOut(true); throw new Error(data.error || 'ログインしてください'); }
  if (!res.ok) throw new Error(data.error || '通信に失敗しました');
  return data;
}

function signOut(silent) {
  if (token && !silent) api('/api/auth/logout', { method: 'POST', noLogout: true }).catch(() => {});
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
const PAGE_PICT = { cert: ['08', 0], support: ['21', 0], pets: ['24', 0], wishes: ['16', 0], contracts: ['14', 0], donate: ['17', 0], account: ['12', 0], menu: ['06', 0] };
const PAGE = { cert: ['01', 'cert', 'var(--coral-soft)'], support: ['02', 'support', 'var(--teal-soft)'], pets: ['03', 'pets', 'var(--plum-soft)'],
  wishes: ['04', 'wishes', 'var(--gold-soft)'], contracts: ['05', 'contracts', 'var(--teal-soft)'], donate: ['06', 'donate', 'var(--rose-soft)'],
  account: ['07', '', ''], menu: ['', '', ''] };
let currentKey = 'home';
const head = (eyebrow, title, lead = '') => {
  const [no, img, blk] = PAGE[currentKey] || ['', '', ''];
  return `<div class="topbrand"><b>GOTO<i>LIFE</i></b><span class="small muted">GotoLink ID ｜ 運営：NPO法人 GO TO HAPPY LIFE</span></div>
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
    <div class="termsbox" id="tb"><h3>利用規約</h3>${terms}<h3 style="margin-top:28px">プライバシーポリシー</h3>${privacy}<p class="small muted" style="margin-top:24px">以上</p></div>
    <p class="small muted" id="tbmsg" style="margin:12px 0 0">最後までスクロールすると、同意できるようになります。</p>
    <div class="row" style="margin-top:12px"><button class="btn cta" id="tbok" disabled>同意する <span>↗</span></button></div>`, (m) => {
    const tb = $('#tb', m), ok = $('#tbok', m);
    const check = () => { if (tb.scrollTop + tb.clientHeight >= tb.scrollHeight - 8) { ok.disabled = false; $('#tbmsg', m).textContent = '最後までお読みいただきました。'; } };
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

function renderAuth(mode = 'register') {
  document.body.classList.add('guest');
  const U = window.UIDX, UB = U.landingBlocks();
  view.innerHTML = `
  ${U.pubHead('')}
  <section class="impact gl-impact">
    <div class="inner">
      <div class="top">
        <h1>GOTOLIFE.</h1>
        <ul class="icons" aria-label="事業領域">
          <li><img src="img/guarantee.svg" alt="" width="640" height="540"><b>GUARANTEE</b></li>
          <li><img src="img/lifelong.svg" alt="" width="640" height="540"><b>LIFE SUPPORT</b></li>
          <li><img src="img/guardian.svg" alt="" width="640" height="540"><b>GUARDIANSHIP</b></li>
        </ul>
      </div>
      <svg class="line" viewBox="0 0 1200 120" aria-hidden="true"><path d="M0 70H566M634 70H1200M600 104L570 72C553 55 563 30 585 31C594 32 600 40 600 47C600 40 606 32 615 31C637 30 647 55 630 72Z" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>
      <p class="tag"><span>あなたの存在に、</span><span class="big">保証人は必要ですか。</span></p>
      <div class="acts"><button type="button" class="btn cta" data-go="join">無料で登録する <span>↓</span></button></div>
      <div class="base"><span>NERIMA</span><small>身元保証 · 終身サポート · 後見</small></div>
    </div>
  </section>
  <section class="hero uidhero" id="join">
    <div class="stack gl-intro" style="gap:0">
      <div class="eyebrow">GOTOLIFE ｜ 身元保証・終身サポート・後見</div>
      <h1 style="margin-top:18px">保証人を求められたら、<br>まず、<span class="lplogo inl">GOTO<i>LIFE</i></span>へ。</h1>
      <div class="zeroband"><b>¥0</b><span>本人の費用はかかりません。<br>費用は、受け入れる側が負担する仕組み。</span></div>
      <p>病院・施設・家主・企業が求める「身元保証」を、本人確認・緊急連絡・生活支援・後見の相談・死後事務に分けて引き受けます。年齢、国籍、家族構成、これまでの人生を問わず登録できます。</p>
      <div class="scenebox" id="heroScene">
        <div class="k">どの場面で求められましたか？</div>
        ${pick(SCENES, 0, sceneD)}
      </div>
      <div class="metrics speed">
        <div><small class="k">REGISTER</small><b>¥0</b><small>本人の登録・本人確認・基本証明書</small></div>
        <div><small class="k">CERTIFICATE</small><b>5<span>min</span></b><small>保証証明書の最短発行目標</small></div>
        <div><small class="k">RESPONSE</small><b>30<span>min</span></b><small>支援業務の着手目標</small></div>
      </div>
      <p class="micro">時間は設計目標であり、到着・完了を約束するものではありません。金銭の保証は提携する保険会社の商品で行います。</p>
    </div>
    <div class="formwrap"><div class="card">
      <div class="segs"><button type="button" data-m="register" class="${mode === 'register' ? 'on' : ''}">無料登録</button><button type="button" data-m="login" class="${mode === 'login' ? 'on' : ''}">ログイン</button></div>
      ${mode === 'register' ? `
      <form id="f" class="stack">
        <label class="f">氏名<input type="text" name="name" required autocomplete="name"></label>
        <label class="f">ふりがな（任意）<input type="text" name="name_kana"></label>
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
    </div></div>
  </section>

  <section class="lp" id="lp-life">
    <div class="eyebrow">WHAT'S IN GOTOLIFE.</div>
    <h1>GOTOLIFE の中身。</h1>
    <p>GOTOLIFE は、NPO法人 GO TO HAPPY LIFE が運営する身元保証・終身サポート・後見の事業。本人を確かめ、つなぐ仕組みが GotoLink（UNIVERSAL ID）、ペットを引き受けるのが GotoLink Animal。</p>
    <div class="lifemap">
      <div class="lm-top"><span class="lplogo">GOTO<i>LIFE</i></span><small>身元保証・終身サポート・後見｜運営 NPO法人 GO TO HAPPY LIFE</small></div>
      <div class="lm-cols">
        <a class="lm-svc" href="#/" data-jump="lp-how">${pict('14', 0, 'md')}<b>身元保証</b><span>入院・入所・賃貸・就職で求められる保証を、確認・連絡・支援と保険に分けて引き受ける</span></a>
        <a class="lm-svc" href="#/" data-jump="lp-fields">${pict('21', 0, 'md')}<b>終身サポート</b><span>入退院の手続き、見守り、生活支援、生前・死後の希望の記録、死後事務まで</span></a>
        <a class="lm-svc" href="#/" data-jump="lp-net">${pict('10', 0, 'md')}<b>後見</b><span>任意後見・見守り契約・財産管理の相談。受任や手続きは弁護士・司法書士と連携</span></a>
      </div>
      <div class="lm-on"><span>GOTOLIFE の中で使う仕組みと分野</span></div>
      <div class="lm-sub">
        <a class="lm-brand" href="#/" data-jump="lp-link">${U.uic('identity', 'xl')}<div><b>Goto<i>Link</i></b><small>UNIVERSAL ID ｜ カードとシステム</small><span>本人確認・証明書・緊急連絡・権限・記録を、一人に一つのIDでつなぐ</span></div></a>
        <a class="lm-brand" href="pet.html">${pict('24', 0, 'lg')}<div><b>Goto<i>Link</i> Animal</b><small>ペットの余生・アフターケア</small><span>飼い主に何かあったときの預かり・新しい家族・看取り・火葬・メモリアルグッズ</span></div></a>
      </div>
    </div>
  </section>

  <section class="lp band" id="lp-how">
    <div class="eyebrow">HOW IT WORKS.</div>
    <h1>本人は無料。<br>費用は、受け入れる側が。</h1>
    <p>保証人を必要としているのは、受け入れる側。だから費用も、受け入れる側が負担する。お金の保証は保険会社へ、人の手が要る部分はGOTOLIFEが引き受けます。</p>
    <div class="how">
      <div class="hnode"><small>PERSON</small><strong>本人</strong><span>無料で登録<br>本人確認・連絡先・意思</span><em>¥0</em></div>
      <div class="harrow">→<small>QRで照会</small></div>
      <div class="hnode core"><small>GOTOLIFE</small><strong>確認・連絡・支援</strong><span>本人確認／24時間の緊急連絡<br>入退院・手続き／死後事務</span></div>
      <div class="harrow">←<small>利用料</small></div>
      <div class="hnode"><small>ACCEPTOR</small><strong>受け入れる側</strong><span>病院・施設・家主<br>企業・学校</span><em>費用負担</em></div>
      <div class="hins"><small>INSURER</small><strong>保険会社</strong><span>未払い・原状回復・損害の補填（金銭の保証）</span></div>
    </div>
    <ol class="steps">
      <li><b>01</b>受け入れる側が契約し、書類に登録用QRを入れる</li>
      <li><b>02</b>本人がQRから無料登録（約5分）</li>
      <li><b>03</b>受け入れる側が証明書を照会し、受け入れが決まる</li>
      <li><b>04</b>入院・退去・死亡などのときにGOTOLIFEが動く</li>
    </ol>
  </section>

  <section class="lp band" id="lp-people">
    <div class="eyebrow">PEOPLE, NOT LABELS.</div>
    <h1>保証人がいない理由は、<br>年齢ではない。</h1>
    <p>頼れる人がいない、または頼れない事情がある。既存の制度は対象者ごとに縦割りで、期間も短い。GOTOLIFEは制度を置き換えず、制度の前後と隙間をつなぎます。</p>
    <div class="scenebox wide onband" id="peopleBox">${pick(PEOPLE, 0, personD)}</div>
    <aside>現役の暴力団員・反社会的勢力に該当する方は対象外です。暴力団を離脱した方は、警察・暴力追放運動推進センターが離脱を確認した場合に限り受け付けます。犯罪歴は、それだけを理由にお断りしません。</aside>
  </section>

${UB.link}

  <section class="lp petband">
    <a href="pet.html" class="petlink">
      <span class="pl-ic">${pict('24', 0, 'lg')}</span>
      <span class="pl-t"><small>PET LIFE &amp; AFTERCARE</small><b>飼い主に何かあっても、この子の暮らしは続く。</b><span>預かり・新しい家族・看取り・火葬・メモリアルグッズまで</span></span>
      <span class="pl-go">ペットのページへ ↗</span>
    </a>
  </section>

  <section class="lp" id="lp-biz">
    <div class="eyebrow">FOR ORGANIZATIONS.</div>
    <div class="lp2">
      <div>
        <h1>受け入れる側の、<br>不安を引き受ける。</h1>
        <p>保証人がいないことだけを理由に入院・入所を拒むことは、医師法19条等に抵触します（厚生労働省通知）。断る代わりに、GOTOLIFEを契約に組み込んでください。</p>
        <div class="row" style="gap:8px;margin-top:18px"><a class="btn cta" href="mailto:info@115en.com?subject=${encodeURIComponent('法人・施設向けサービスについて')}">お問い合わせ <span>↗</span></a></div>
        <p class="small muted" style="margin-top:12px">料金は登録者あたりの月額、または受け入れ1件あたり。実証で実数を取ってから個別にお見積りします。</p>
      </div>
      <div class="packs">${PACKS.map((p) => `<div class="pack">${pict(p.ic, 0, 'sm')}<h3>${esc(p.k)}</h3><small>${esc(p.to)}</small><p>${esc(p.what)}</p><p class="gain">${esc(p.gain)}</p></div>`).join('')}</div>
    </div>
    <div class="welfare">
      <div><small class="k">EMPLOYEE BENEFIT</small><h2>この会社にいれば、<br>生前も死後も心配いらない。</h2></div>
      <p>入社時の健診と本人確認を同じ日に。在職中の入院、ペットの預け先と余生、死後事務まで。給与だけでなく「ここで働き続ける理由」になる福利厚生です。健診結果の共有は本人の同意が前提です。</p>
    </div>
  </section>

${UB.biz}

  <section class="lp" id="lp-fields">
    <div class="eyebrow">240 SUPPORTS.</div>
    <h1>人生のあらゆる場面に。</h1>
    <p>入院・介護から、住まい、手続き、言葉、ペットまで。21分野・240項目の生活支援から、必要なものを選んで申し込めます。</p>
    <div class="fgrid">${FIELDS.map((f) => `<button type="button" data-field="${esc(f)}">${fieldPict(f, 'md')}<span>${esc(f)}</span></button>`).join('')}</div>
  </section>

  <section class="lp" id="lp-found">
    <div class="eyebrow">OUR FOUNDATION.</div>
    <h1>生命と生活を支える。<br>それが、私たちの原点です。</h1>
    <div class="three">
      <div class="tile">${pict('01', 0, 'lg')}<h3>医療</h3><small>MEDICAL</small></div>
      <div class="tile">${pict('02', 0, 'lg')}<h3>救急</h3><small>EMERGENCY</small></div>
      <div class="tile">${pict('03', 0, 'lg')}<h3>介護</h3><small>CARE</small></div>
    </div>
    <div class="lp2">
      <div><h2>安否を確認するだけで、<br>本当に十分でしょうか。</h2><p>大切なのは、異変が起きたときに何ができるか。</p></div>
      <div>
        <div class="route"><div>医療が必要なら<span>医療へ。</span></div><div>介護が必要なら<span>介護へ。</span></div><div>緊急性があれば<span>適切な救急対応へ。</span></div></div>
        <p style="margin-top:14px">私たちは、確認するだけで終わらない支援体制を目指します。</p>
      </div>
    </div>
    <aside>緊急時は119番へ。医療行為・救急搬送・介護は、資格・許可を有する機関や専門職がそれぞれの役割に応じて対応します。</aside>
  </section>

  <section class="lp band" id="lp-net">
    <div class="eyebrow">PROFESSIONAL NETWORK.</div>
    <div class="lp2">
      <div>
        <h1>一つの窓口。<br>それぞれの専門性。</h1>
        <p>すべてを一つの組織で行うのではなく、必要な業務を適切な専門職へつなぎます。</p>
        <div class="hub"><strong>GOTO<i>LIFE</i></strong><small>生活支援・総合連携窓口</small></div>
        <div class="connector">↓</div>
        <div class="network">医療　／　救急　／　看護　／　介護</div>
      </div>
      <div>
        <div class="two">
          <div class="tile specialist">${pict('09', 0, 'md')}<small>LAW</small><h3>弁護士</h3><p>法律相談・契約・権利擁護</p></div>
          <div class="tile specialist">${pict('10', 0, 'md')}<small>LEGAL AFFAIRS</small><h3>司法書士</h3><p>相続・登記・成年後見</p></div>
          <div class="tile specialist">${pict('11', 0, 'md')}<small>TAX &amp; ACCOUNTING</small><h3>税理士</h3><p>税務・財産・相続税</p></div>
          <div class="tile specialist">${pict('12', 0, 'md')}<small>LABOR &amp; SOCIAL SECURITY</small><h3>社会保険労務士</h3><p>労務・年金・社会保険</p></div>
        </div>
        <h3>生前から死後まで。<br>必要なときに、必要な専門家へ。</h3>
      </div>
    </div>
    <aside>連携先による個別対応。専門業務の受任・費用・提供条件は個別に確認します。</aside>
  </section>

  <section class="lp" id="lp-cert">
    <div class="eyebrow">VERIFIED, NOT LABELLED.</div>
    <div class="lp2">
      <div>
        <h1>証明するのは、<br>人の価値ではなく、事実。</h1>
        <p>本人確認と、実際に引き受けた契約上の責任を明確に分けます。</p>
        <div class="two">
          <div class="tile"><h3>基本証明書 / ¥0</h3><p>本人確認と登録の事実。契約上の保証責任は付与しない。</p></div>
          <div class="tile"><h3>保証証明書 / 最短5分目標</h3><p>契約成立後、保証先・期間・上限・業務範囲を明示。必要な保証金は入金確認後に発行。</p></div>
        </div>
      </div>
      <div class="certificate">
        <div class="certhead"><strong class="lplogo">Goto<i>Link</i></strong><small>SAMPLE / 民間発行</small></div>
        <small class="k">VERIFIED MEMBERSHIP CERTIFICATE</small>
        <h3>本人確認・登録証明書</h3>
        <div class="certstatus">✓ 本人確認済み（見本）</div>
        <dl><dt>氏名</dt><dd>山田 太郎（架空）</dd><dt>会員番号</dt><dd>SAMPLE-000001</dd><dt>本人確認方法</dt><dd>JPKI（想定）</dd><dt>会員登録</dt><dd>有効（見本）</dd><dt>債務保証・緊急対応</dt><dd>未契約</dd><dt>発行者</dt><dd>NPO法人 GO TO HAPPY LIFE</dd></dl>
        <div class="certhead"><div class="qrplaceholder">QR<br>見本</div><small>QRを読み取ると、発行元・有効期限・失効状況を照会できます</small></div>
      </div>
    </div>
    <aside>基本証明書は公的証明書ではなく、医療同意権や支払保証を付与しません。第三者への情報開示は本人同意等の適法な根拠と必要最小限の範囲に限定します。</aside>
  </section>

  <section class="lp band" id="lp-phil">
    <div class="eyebrow">OUR PHILOSOPHY.</div>
    <div class="lp2">
      <div>
        <h1>あなたの存在に、<br>保証人は必要ですか。</h1>
        <p class="lines">家族がいない。<br>日本語が話せない。<br>身体に障害がある。<br>過去にさまざまな事情がある。</p>
      </div>
      <div class="rule" style="margin-top:0">
        <p>それらは、必要な医療や介護を受けることができない理由になるのでしょうか。</p>
        <p>人に問題があるのではなく、社会の仕組みが障壁を生み出していることもあります。</p>
        <div class="statement">PEOPLE,<br>NOT LABELS.</div>
        <p>人を保証するのではなく、必要な対応を保証する。</p>
      </div>
    </div>
  </section>

  <section class="lp" id="lp-std">
    <div class="eyebrow">BUILDING A NEW STANDARD.</div>
    <h1>国の認定を待つのではなく、<br>社会で使える仕組みへ。</h1>
    <p>病院・介護施設・企業で共通して使える国認定の身元保証証明書は、これまでの調査では確認できていません。公的個人認証と民間の保証契約は別のものです。</p>
    <div class="flow">
      <div class="hub"><strong>JPKI</strong><small>公的個人認証・デジタル庁API（導入予定）</small></div><div class="connector">→</div>
      <div class="hub"><strong>Goto<i>Link</i></strong><small>本人確認・契約管理・民間証明書発行</small></div><div class="connector">→</div>
      <div class="hub"><strong>病院・介護施設・企業</strong><small>QRで照会</small></div>
    </div>
    <h3 style="margin-top:28px">社会実装ロードマップ</h3>
    <ol class="roadmap">
      <li><span>01</span>公的個人認証APIの接続・検証</li><li><span>02</span>弁護士・司法書士による証明書と契約の監修</li><li><span>03</span>連携病院・介護施設との受入合意</li>
      <li><span>04</span>QR照会・失効管理・アクセス制御</li><li><span>05</span>自治体との連携・実証事業</li><li><span>06</span>全国の医療・介護・企業への普及</li><li><span>07</span>証明書仕様公開・標準化の提案</li>
    </ol>
    <aside>本ページの内容は構想を含み、国の認定・受入合意・API接続を取得済みと示すものではありません。</aside>
  </section>

  <section class="lp keywords">
    <div><b>QUESTION.</b><p>当たり前を問い直す。</p></div>
    <div><b>REDEFINE.</b><p>身元保証を再定義する。</p></div>
    <div><b>CONNECT.</b><p>医療・介護・専門性をつなぐ。</p></div>
    <div><b>FAIR.</b><p>すべての人に、公平な選択肢を。</p></div>
    <div><b>LIFE WITHOUT BARRIERS.</b><p>生きることに、障壁をつくらない。</p></div>
  </section>

  <section class="lp netwrap" id="lp-network">
    <div class="eyebrow">NETWORK.</div>
    <h1>練馬区のネットワーク</h1>
    <p>病院・救急、在宅診療・訪問看護、介護、経営支援。練馬区の中で必要な専門家へつなぐネットワークが、GOTOLIFE の土台です。</p>
    <div class="netgrid"><div class=""><small>HOSPITAL & EMERGENCY</small><b>病院・救急</b><span>地域の病院・救急と、入退院・搬送の情報でつながる</span></div><div class=""><small>HOME MEDICAL CARE</small><b>在宅診療・訪問看護</b><span>医療法人社団コンパス（みなし訪問看護）</span></div><div class=""><small>CARE</small><b>介護・施設</b><span>グループホーム・介護事業所の運営支援（さかえケアサービス）</span></div><div class="me"><small>GOTOLIFE</small><b>身元保証・終身サポート</b><span>NPO法人 GO TO HAPPY LIFE</span></div><div class="core"><strong>NERIMA</strong><em>練馬区のネットワーク</em></div><div class=""><small>MANAGEMENT & DX</small><b>経営支援・DX</b><span>株式会社GMS／ｍやるゼ！</span></div><div class=""><small>PROFESSIONALS</small><b>士業・後見</b><span>弁護士・司法書士・税理士・社会保険労務士</span></div><div class=""><small>LIFE & TOWN</small><b>生活・地域</b><span>住まい・ペット・雇用・地域の企業</span></div><div class=""><small>PUBLIC</small><b>行政・地域包括</b><span>制度の情報と、相談窓口との連携</span></div></div>
  </section>

  <section class="lp lpend">
    <h1>あなたの人生に、<br>新しい選択肢を。</h1>
    <button class="btn cta" data-go="join" style="max-width:340px;width:100%">無料ではじめる <span>↗</span></button>
    <p class="small muted" style="margin-top:22px">NPO法人 GO TO HAPPY LIFE（現登記名 特定非営利活動法人 日本在宅看護普及会）／お問い合わせ info@115en.com／<a href="terms.html">利用規約</a>・<a href="privacy.html">プライバシーポリシー</a></p>
  </section>`;
  U.bindCardSwatch($('#heroSw'), $('#heroCard'));
  bindJumps(mode);
  bindPick($('#heroScene'), SCENES, sceneD);
  bindPick($('#peopleBox'), PEOPLE, personD);
  view.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => document.getElementById(b.dataset.go).scrollIntoView({ behavior: 'smooth' })));
  view.querySelectorAll('[data-field]').forEach((b) => (b.onclick = () => (b.dataset.field === 'ペット' ? (location.href = 'pet.html') : openField(b.dataset.field))));
  view.querySelectorAll('.segs button').forEach((b) => (b.onclick = () => renderAuth(b.dataset.m)));
  if (mode === 'register') bindRegisterExtras();
  bindSubmit($('#f'), async (o) => {
    const path = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
    if (mode === 'register') o.consent = CONSENT;
    const r = await api(path, { method: 'POST', body: o });
    token = r.token; store.set('gthl-token', token);
    me = r.member;
    location.hash = '#/';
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
  <div class="topbrand"><b>GOTO<i>LIFE</i></b><span class="small muted">GotoLink ID ｜ 運営：NPO法人 GO TO HAPPY LIFE</span></div>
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

async function renderCert() {
  const [r, mine] = await Promise.all([api('/api/certificates'), api('/api/me')]);
  me = mine.member;
  const local = store.get('gthl-cert');
  const active = r.certificates.find((c) => !c.revoked_at && Date.parse(c.expires_at) > Date.now());
  const usable = active && local && local.id === active.id;
  const verified = me.identity_status === 'verified';
  view.innerHTML = `
  ${head('Digital identity', 'デジタル証明書', '本人確認・登録の事実だけを示す無料の証明書。照会用QRは期限付きで、再発行すると前の証明書は失効します。')}
  <div class="grid2">
    <div class="cert">
      <div class="head"><div><div class="eyebrow">GotoLink / Member certificate</div><div class="no">本人確認・登録証明書</div></div><span class="no">${active ? esc(active.id) : '未発行'}</span></div>
      <div class="nm">${esc(me.name)}</div>
      <div class="no">${esc(me.id)}</div>
      <dl>
        <dt>本人確認</dt><dd>${verified ? `<span class="pill ok">確認済</span> <span class="small muted">${d(me.identity_at)}</span>` : '<span class="pill warn">未確認</span>'}</dd>
        <dt>登録</dt><dd><span class="pill ok">有効</span></dd>
        <dt>債務保証</dt><dd>なし</dd>
        <dt>緊急対応契約</dt><dd>なし</dd>
        <dt>医療同意・代理権</dt><dd>なし</dd>
        <dt>有効期限</dt><dd>${active ? d(active.expires_at) : '—'}</dd>
      </dl>
      <div class="qr">${usable ? qrSvg(verifyUrl(local.token)) : '<div class="empty" style="width:120px;height:120px;padding:8px;font-size:11px;display:flex;align-items:center">この端末に照会QRなし</div>'}
        <div class="small muted">提示先がQRを読み取ると、証明書の有効性を確認できます。住所や連絡先は表示されません。</div>
      </div>
      ${active ? '' : '<div class="void">未発行</div>'}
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
      <div class="note">この証明書は人格・信用・債務・将来の行動を保証するものではなく、公的証明書でもありません。受け入れるかどうかは提示先の判断になります。</div>
      <div class="card"><h3 style="margin-bottom:8px">発行履歴</h3>
        ${r.certificates.length ? `<table class="t"><tr><th>証明番号</th><th>発行</th><th>状態</th></tr>${r.certificates.map((c) =>
          `<tr><td class="latin">${esc(c.id)}</td><td>${d(c.issued_at)}</td><td>${c.revoked_at ? '<span class="pill">失効</span>' : Date.parse(c.expires_at) < Date.now() ? '<span class="pill">期限切れ</span>' : '<span class="pill ok">有効</span>'}</td></tr>`).join('')}</table>` : '<div class="empty">発行履歴なし</div>'}
      </div>
    </div>
  </div>`;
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
  </div>`;
  bindSubmit($('#wf'), async (o) => { await api('/api/wishes', { method: 'PUT', body: o }); toast('保存済み'); renderWishes(); });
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
      <label class="f">ふりがな<input type="text" name="name_kana" value="${esc(m.name_kana)}"></label>
      <div class="grid2"><label class="f">生年月日<input type="date" name="birthdate" value="${esc(m.birthdate)}"></label><label class="f">電話番号<input type="tel" name="phone" value="${esc(m.phone)}"></label></div>
      <label class="f">住所<input type="text" name="address" value="${esc(m.address)}"></label>
      <label class="f">緊急連絡先<input type="text" name="emergency" value="${esc(m.emergency)}" placeholder="氏名・続柄・電話番号"></label>
      <label class="f">表示言語<select name="lang"><option value="ja">日本語</option></select></label>
      <button class="btn coral" type="submit">保存</button>
    </form>
    <div class="stack">
      <div class="card stack"><h3>ログアウト</h3><button class="btn ghost" id="out">ログアウト</button></div>
      <div class="card stack"><h3>退会</h3><p class="small muted" style="margin:0">退会すると証明書は失効します。有料の契約がある場合は、契約ごとの解約・精算の手続きが別途必要です。</p><button class="btn ghost" id="wd">退会する</button></div>
    </div>
  </div>`;
  bindSubmit($('#af'), async (o) => { await api('/api/me', { method: 'PUT', body: o }); toast('保存済み'); });
  $('#out').onclick = () => signOut();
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
      if (m === 'login') renderAuth('login');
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
const ROUTES = { id: renderMyId, home: renderHome, cert: renderCert, support: renderSupport, pets: renderPets, wishes: renderWishes, contracts: renderContracts, donate: renderDonate, account: renderAccount, menu: renderMenu };

async function render() {
  const key = (location.hash.replace(/^#\/?/, '').split(/[?/]/)[0]) || 'home';
  currentKey = key;
  const nav = [$('#rail'), $('#tabbar')];
  if (!token) {
    nav.forEach((n) => n.classList.add('hidden'));
    $('.app').style.display = 'block';
    if (PUBLIC[key]) { document.body.classList.add('guest'); renderPublic(key); window.scrollTo(0, 0); return; }
    renderAuth(); afterJump(); return;
  }
  document.body.classList.remove('guest');
  $('.app').style.display = '';
  nav.forEach((n) => n.classList.remove('hidden'));
  document.querySelectorAll('[data-r]').forEach((a) => a.classList.toggle('active', a.dataset.r === key));
  try {
    if (PUBLIC[key]) { renderPublic(key); window.scrollTo(0, 0); return; }
    await (ROUTES[key] || renderHome)();
    window.scrollTo(0, 0);
  } catch (e) {
    if (token) view.innerHTML = `<div class="empty">${esc(e.message)}</div>`;
  }
}

window.addEventListener('hashchange', render);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
render();
})();
