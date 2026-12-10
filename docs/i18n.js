/* GOTOLIFE 画面の多言語表示（10言語）。
   画面の日本語をそのまま原文とし、i18n-dict.js の対訳に置き換える（対訳のない文言は日本語のまま）。
   日本語以外は翻訳確認中。内容は日本語版が優先。契約書・規約などの法務文書は日本語のみ。 */
(function () {
  'use strict';
  var LANGS = [['ja', '日本語'], ['en', 'English'], ['zh-CN', '简体中文'], ['zh-TW', '繁體中文'], ['ko', '한국어'],
    ['vi', 'Tiếng Việt'], ['id', 'Bahasa Indonesia'], ['th', 'ภาษาไทย'], ['fil', 'Filipino'], ['ne', 'नेपाली']];
  var CODES = LANGS.map(function (x) { return x[0]; });
  var KEY = 'gthl-lang';
  var NOTE = {
    en: 'Translation under review. The Japanese version prevails. Contracts, terms and legal documents are in Japanese only.',
    'zh-CN': '翻译正在审核中，以日文版为准。合同、条款等法律文件仅提供日文版。',
    'zh-TW': '翻譯正在審核中，以日文版為準。合約、條款等法律文件僅提供日文版。',
    ko: '번역 검토 중입니다. 일본어판이 우선합니다. 계약서・약관 등 법률 문서는 일본어로만 제공됩니다.',
    vi: 'Bản dịch đang được kiểm tra. Bản tiếng Nhật có giá trị ưu tiên. Hợp đồng, điều khoản và văn bản pháp lý chỉ có tiếng Nhật.',
    id: 'Terjemahan sedang ditinjau. Versi bahasa Jepang yang berlaku. Kontrak, ketentuan, dan dokumen hukum hanya dalam bahasa Jepang.',
    th: 'คำแปลอยู่ระหว่างการตรวจสอบ ฉบับภาษาญี่ปุ่นมีผลเหนือกว่า สัญญา ข้อกำหนด และเอกสารทางกฎหมายมีเฉพาะภาษาญี่ปุ่น',
    fil: 'Sinusuri pa ang salin. Ang bersyong Japanese ang masusunod. Ang mga kontrata, tuntunin at legal na dokumento ay nasa Japanese lamang.',
    ne: 'अनुवाद जाँच हुँदैछ। जापानी संस्करण मान्य हुनेछ। सम्झौता, सर्त र कानुनी कागजात जापानी भाषामा मात्र छन्।'
  };
  var LABEL = { ja: '言語', en: 'Language', 'zh-CN': '语言', 'zh-TW': '語言', ko: '언어', vi: 'Ngôn ngữ', id: 'Bahasa', th: 'ภาษา', fil: 'Wika', ne: 'भाषा' };

  function fromNavigator() {
    var list = navigator.languages || [navigator.language || 'ja'];
    for (var i = 0; i < list.length; i++) {
      var l = String(list[i] || '').toLowerCase();
      if (l.indexOf('ja') === 0) return 'ja';
      if (/^zh-(tw|hk|mo|hant)/.test(l)) return 'zh-TW';
      if (l.indexOf('zh') === 0) return 'zh-CN';
      if (l.indexOf('ko') === 0) return 'ko';
      if (l.indexOf('vi') === 0) return 'vi';
      if (l.indexOf('id') === 0 || l.indexOf('in') === 0 || l.indexOf('ms') === 0) return 'id';
      if (l.indexOf('th') === 0) return 'th';
      if (l.indexOf('fil') === 0 || l.indexOf('tl') === 0) return 'fil';
      if (l.indexOf('ne') === 0) return 'ne';
      if (l.indexOf('en') === 0) return 'en';
    }
    return 'en'; // 未対応の言語は英語へ
  }
  function stored() { try { var s = localStorage.getItem(KEY); return CODES.indexOf(s) >= 0 ? s : ''; } catch (e) { return ''; } }
  var lang = stored() || fromNavigator();

  var maps = {};
  function map(l) {
    if (maps[l]) return maps[l];
    var keys = window.GL_KEYS || [], arr = (window.GL_TR || {})[l] || [], m = new Map();
    for (var i = 0; i < keys.length; i++) if (arr[i]) m.set(keys[i], arr[i]);
    return (maps[l] = m);
  }
  function t(s) {
    if (lang === 'ja' || s == null) return s;
    var str = String(s), k = str.trim();
    if (!k) return str;
    var v = map(lang).get(k);
    if (!v) return str;
    var lead = str.match(/^\s*/)[0], tail = str.match(/\s*$/)[0];
    return lead + v + tail;
  }

  var orig = new WeakMap();
  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  var JA = /[぀-ヿ一-鿿]/;
  function skip(el) { return !el || el.closest('[data-gl-skip],script,style,noscript,svg,textarea'); }
  function textNode(n) {
    if (skip(n.parentElement)) return;
    var o = orig.has(n) ? orig.get(n) : n.nodeValue;
    if (!orig.has(n)) { if (!JA.test(o)) return; orig.set(n, o); }
    var v = t(o);
    if (n.nodeValue !== v) n.nodeValue = v;
  }
  function elem(el) {
    if (skip(el)) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i], d = 'data-gl-' + a;
      var o = el.hasAttribute(d) ? el.getAttribute(d) : el.getAttribute(a);
      if (!o || !JA.test(o)) continue;
      if (!el.hasAttribute(d)) el.setAttribute(d, o);
      var v = t(o);
      if (el.getAttribute(a) !== v) el.setAttribute(a, v);
    }
    if (el.hasAttribute('data-gl-slot')) slot(el);
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) return textNode(root);
    if (root.nodeType !== 1) return;
    elem(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    var n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) textNode(n); else elem(n); }
  }

  // 言語の切替（ヘッダーなどの data-gl-slot に置く）
  function slot(el) {
    if (el.querySelector('select.glsel')) { el.querySelector('select.glsel').value = lang; return; }
    var s = document.createElement('select');
    s.className = 'glsel';
    s.setAttribute('aria-label', LABEL[lang] || 'Language');
    s.innerHTML = LANGS.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === lang ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('');
    s.onchange = function () { set(this.value); };
    el.appendChild(s);
  }
  function note() {
    var n = document.getElementById('glnote');
    if (lang === 'ja') { if (n) n.remove(); return; }
    if (!n) { n = document.createElement('p'); n.id = 'glnote'; n.setAttribute('role', 'note'); n.setAttribute('data-gl-skip', ''); document.body.insertBefore(n, document.body.firstChild); }
    n.textContent = NOTE[lang] || NOTE.en;
  }
  function set(l, opt) {
    if (CODES.indexOf(l) < 0) return;
    lang = l;
    try { localStorage.setItem(KEY, l); } catch (e) {}
    document.documentElement.lang = l;
    note();
    document.querySelectorAll('select.glsel').forEach(function (s) { s.value = l; s.setAttribute('aria-label', LABEL[l] || 'Language'); });
    walk(document.body);
    if (!(opt && opt.silent)) document.dispatchEvent(new CustomEvent('gl:lang', { detail: l }));
  }

  window.GL = {
    LANGS: LANGS, CODES: CODES, t: t, set: set,
    get lang() { return lang; },
    get chosen() { return !!stored(); },
  };

  function start() {
    var st = document.createElement('style');
    st.textContent = 'select.glsel{font:700 12px/1.2 "Noto Sans JP",sans-serif;color:#0A4369;background:#fff;border:1.5px solid #0A4369;border-radius:999px;padding:5px 22px 5px 10px;min-width:118px;max-width:160px;cursor:pointer}' +
      '#glnote{margin:0;padding:8px max(16px,4vw);background:#FFF6E6;color:#0A4369;border-bottom:1px solid #F6BB60;font:600 12.5px/1.6 "Noto Sans JP",sans-serif}' +
      '[data-gl-slot]{display:inline-flex;align-items:center}';
    document.head.appendChild(st);
    document.documentElement.lang = lang;
    note();
    walk(document.body);
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var a = list[i].addedNodes;
        for (var j = 0; j < a.length; j++) walk(a[j]);
      }
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
