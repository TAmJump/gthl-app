/* VOICE型ページの共通部品（ヘッダー・LINE・フッター）。GOTOLIFE／GotoLink ID／GotoLink Animal で共用 */
(function () {
  // GOTOLIFE 公式LINE（作成後にURLとIDを入れる。空のあいだは「準備中」表示）
  var LINE = { url: 'https://lin.ee/68XXlmZ', id: '@012kyvvs', qr: (location.pathname.indexOf('/docs/') >= 0 ? '' : '/') + 'img/line-qr.png' };
  var BASE = location.pathname.indexOf('/docs/') >= 0 ? location.pathname.replace(/\/docs\/.*$/, '/docs/') : '/';
  var BRANDS = {
    life: 'GOTO<b>LIFE.</b><small>身元保証・終身サポート・後見</small>',
    id: 'Goto<b>Link</b> ID<small>一人に一つのID</small>',
    pet: 'Goto<b>Link</b> ANIMAL<small>ペットの余生</small>'
  };
  function lineBtn(cls) {
    return LINE.url
      ? '<a class="' + (cls || 'line-btn') + '" href="' + LINE.url + '" target="_blank" rel="noopener">LINEで友だち追加</a>'
      : '<a class="' + (cls || 'line-btn') + '" aria-disabled="true">LINE 準備中</a>';
  }
  function head(active) {
    var home = BASE;
    return '<header class="vh"><div class="vin">' +
      '<a class="vbrand" href="' + (active === 'life' ? '#top' : home) + '">' + BRANDS[active] + '</a>' +
      '<nav class="hnav" aria-label="メニュー">' +
      '<a class="t' + (active === 'life' ? ' on' : '') + '" href="' + home + '">LIFE</a>' +
      '<a class="t' + (active === 'id' ? ' on' : '') + '" href="' + home + 'id.html">ID</a>' +
      '<a class="t' + (active === 'pet' ? ' on' : '') + '" href="' + home + 'pet.html">ANIMAL</a>' +
      lineBtn() + '</nav></div></header>';
  }
  function follow() {
    var qr = LINE.qr ? '<figure style="margin:0"><img src="' + LINE.qr + '" alt="GOTOLIFE 公式LINEの友だち追加用QRコード" width="540" height="540"></figure>'
      : '<div class="qrph">LINE QR<span>公式LINEを準備中</span></div>';
    return '<section class="vsec" id="follow"><div class="vin">' +
      '<div class="vhead"><h2>FOLLOW<small>LINEで友だち追加</small></h2><p>相談・申込・書類の受け取り・連絡を、LINEのメニューからまとめて。受付開始の案内もLINEで届く。</p></div>' +
      '<div class="fbox">' + qr + '<div>' +
      '<p class="fid"><small>LINE ID</small><b>' + (LINE.id || '準備中') + '</b></p>' + lineBtn('login-btn') +
      '<ol class="fhow"><li><b>01</b>友だち追加<span>QR・ボタン・ID検索</span></li><li><b>02</b>無料で登録<span>本人確認まで5分ほど</span></li><li><b>03</b>メニューから相談<span>場面を選んで送るだけ</span></li></ol>' +
      '</div></div></div></section>';
  }
  function foot() {
    return '<footer class="vf"><div class="vin"><nav aria-label="フッター">' +
      '<a href="' + BASE + 'terms.html">利用規約</a><a href="' + BASE + 'privacy.html">プライバシーポリシー</a>' +
      '<a href="https://npo.115en.com/">NPO法人 GO TO HAPPY LIFE</a><a href="https://115en.com/">115en TOP</a><a href="' + BASE + 'staff.html">スタッフログイン</a><a href="' + BASE + 'admin/">管理者ログイン</a>' +
      '</nav><small>&copy; 2026 GOTOLIFE by GO TO HAPPY LIFE</small></div></footer>';
  }
  function operator(extra) {
    return '<section class="vsec" id="operator" style="padding-top:0"><div class="vin">' +
      '<div class="vhead"><h2>OPERATOR<small>運営</small></h2></div><div class="op">' +
      '<div><small>OPERATOR</small><b>特定非営利活動法人 GO TO HAPPY LIFE</b></div>' +
      '<div><small>AREA</small><b>練馬区から開始・順次全国</b></div>' +
      '<div><small>CONTACT</small><b>' + (extra || 'info@115en.com（来訪窓口なし）') + '</b></div>' +
      '</div></div></section>';
  }
  var pulse = '<svg class="pulse" viewBox="0 0 1200 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 36H566M634 36H1200M600 58L582 40C572 30 578 15 591 16C596 17 600 21 600 25C600 21 604 17 609 16C622 15 628 30 618 40Z" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>';
  window.VX = { LINE: LINE, head: head, follow: follow, foot: foot, operator: operator, lineBtn: lineBtn, pulse: pulse, BASE: BASE };
  // 静的ページ用：data-vx 属性の場所に差し込む
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-vx]').forEach(function (el) {
      var k = el.getAttribute('data-vx'), a = el.getAttribute('data-arg');
      if (window.VX[k]) el.outerHTML = typeof window.VX[k] === 'function' ? window.VX[k](a) : window.VX[k];
    });
  });
})();
