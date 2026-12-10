/* GOTOLIFE 管理画面（運営責任者のみ・認証アプリの確認コード必須） */
(function () {
  'use strict';
  var API = window.GTHL_API;
  var A = document.getElementById('app');
  // ログイン状態は HttpOnly の Cookie（画面側に認証トークンを保存しない）
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function dt(s) { return s ? new Date(s).toLocaleString('ja-JP', { year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'; }
  function mins(a, b) { return a && b ? Math.round((Date.parse(b) - Date.parse(a)) / 6e4) + '分' : '—'; }

  function api(path, o) {
    o = o || {};
    var h = { 'Content-Type': 'application/json' };
    return fetch(API + path, { method: o.method || 'GET', headers: h, credentials: 'include', body: o.body ? JSON.stringify(o.body) : undefined })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (d) {
          if (!res.ok) { var e = new Error(d.error || '通信に失敗しました'); e.status = res.status; e.code = d.code || ''; throw e; }
          return d;
        });
      });
  }
  function msg(t, err) { var m = $('#amsg'); if (m) { m.className = 'msg' + (err ? ' err' : ''); m.textContent = t || ''; } }
  function fail(e) {
    if (e.code === 'mfa_required') return gate();
    if (e.status === 401) return gate();
    msg(e.message, true);
  }

  /* ---- 入口：ログイン → 認証アプリ登録（初回のみ）→ 確認コード ---- */
  function gate() {
    A.innerHTML = '<p>読み込み中…</p>';
    api('/api/admin/state').then(function (s) {
      var op = s.is_admin || s.is_staff;
      if (s.mfa) return shell(s);
      if (op && s.enrolled) return mfa(s, 'ログイン確認', '認証アプリに表示された6桁のコードを入力してください（8時間有効）。');
      if (op || !s.claimed) return claim(s);
      A.innerHTML = '<div class="box"><h2>権限がありません</h2><p>この画面は運営者・職員のみ使えます。ログイン中：' + esc(s.name) + '（' + esc(s.id) + '）</p><div class="acts"><button class="pill ghost" id="out">ログアウト</button></div></div>';
      $('#out').onclick = logout;
    }).catch(function (e) {
      if (e.status === 401) return login();
      A.innerHTML = '<p class="msg err">' + esc(e.message) + '</p>';
    });
  }
  function login() {
    A.innerHTML = '<div class="box"><h2>管理者・職員ログイン</h2><p>LINE、または登録メールアドレスでログインしてください。ログイン後、認証アプリの確認コードを入力します。</p>' +
      '<a class="lineb" href="' + API + '/auth/line/start?r=admin&lang=ja">LINEでログイン</a>' +
      '<p class="orline">または メールアドレス</p>' +
      '<form id="lf"><label class="f"><span>メールアドレス</span><input type="email" name="email" autocomplete="username" required></label>' +
      '<label class="f"><span>パスワード</span><input type="password" name="password" autocomplete="current-password" required></label>' +
      '<div class="acts"><button class="pill" type="submit">ログイン</button></div><p class="msg" id="amsg" role="status"></p></form></div>';
    $('#lf').onsubmit = function (ev) {
      ev.preventDefault();
      api('/api/auth/login', { method: 'POST', body: { email: this.email.value, password: this.password.value } })
        .then(function () { gate(); })
        .catch(function (e) { msg(e.message, true); });
    };
  }
  function claim(s) {
    var first = !(s.is_admin || s.is_staff);
    A.innerHTML = '<div class="box"><h2>' + (first ? '管理者の初回登録' : '認証アプリの登録') + '</h2>' +
      '<p>' + (first ? 'サーバーに登録したセットアップトークン（ADMIN_SETUP_TOKEN）を入力してください。この操作は最初の1回だけです。' : (s.is_admin ? '管理者' : '職員') + 'に指定されています。認証アプリを登録してください。') + '</p>' +
      '<p class="note" style="margin-top:0">ログイン中：' + esc(s.name) + '（' + esc(s.id) + '）</p>' +
      '<form id="cl">' + (first ? '<label class="f"><span>セットアップトークン</span><input type="password" name="t" autocomplete="off" required></label>' : '') +
      '<div class="acts"><button class="pill" type="submit">次へ</button></div><p class="msg" id="amsg" role="status"></p></form></div>';
    $('#cl').onsubmit = function (ev) {
      ev.preventDefault();
      api('/api/admin/claim', { method: 'POST', body: { setup_token: this.t ? this.t.value : '' } }).then(function (r) {
        var q = qrcode(0, 'M'); q.addData(r.otpauth); q.make();
        var n = q.getModuleCount(), c = 6, sz = (n + 8) * c, p = '';
        for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (q.isDark(y, x)) p += 'M' + ((x + 4) * c) + ' ' + ((y + 4) * c) + 'h' + c + 'v' + c + 'h-' + c + 'z';
        mfa(s, '認証アプリの登録', 'Google Authenticator などの認証アプリでQRコードを読み取り、表示された6桁を入力してください。QRとキーは他人に見せないでください。',
          '<div class="qr"><svg width="' + sz + '" height="' + sz + '" viewBox="0 0 ' + sz + ' ' + sz + '" role="img" aria-label="認証アプリ登録用QRコード"><rect width="100%" height="100%" fill="#fff"/><path d="' + p + '" fill="#0A4369"/></svg></div><p class="note" style="word-break:break-all;margin:0 0 14px">キー：' + esc(r.secret) + '</p>');
      }).catch(fail);
    };
  }
  function mfa(s, title, lead, extra) {
    A.innerHTML = '<div class="box"><h2>' + title + '</h2><p>' + lead + '</p>' + (extra || '') +
      '<form id="mf"><label class="f"><span>確認コード（6桁）</span><input class="code" type="text" name="c" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required></label>' +
      '<div class="acts"><button class="pill" type="submit">確認</button><button class="pill ghost" type="button" id="out">ログアウト</button></div><p class="msg" id="amsg" role="status"></p></form></div>';
    $('#out').onclick = logout;
    $('#mf').onsubmit = function (ev) {
      ev.preventDefault();
      api('/api/admin/mfa', { method: 'POST', body: { code: this.c.value.trim() } }).then(gate).catch(function (e) { msg(e.message, true); });
    };
    $('#mf').c.focus();
  }
  function logout() {
    api('/api/auth/logout', { method: 'POST' }).catch(function () {}).then(function () { gate(); });
  }

  /* ---- 本体 ---- */
  var TABS = [['dash', '概要'], ['requests', '申込'], ['members', '会員'], ['roles', '権限'], ['audit', '監査ログ']];
  var LABEL = { received: '受付', quoted: '見積提示', approved: '本人同意', started: '対応中', done: '完了', cancelled: '取消' };
  var cur = 'dash';
  function shell(s) {
    var tabs = s.is_admin ? TABS : TABS.filter(function (t) { return ['dash', 'requests', 'members'].indexOf(t[0]) >= 0; });
    if (!tabs.some(function (t) { return t[0] === cur; })) cur = 'dash';
    A.innerHTML = '<div class="top"><span class="who">' + esc(s.name) + '（' + esc(s.id) + '）' + (s.is_admin ? '管理者' : '職員') + '</span><div class="acts" style="margin:0"><button class="pill sm ghost" id="lock">確認コードを解除</button><button class="pill sm ghost" id="out">ログアウト</button></div></div>' +
      '<nav class="atabs">' + tabs.map(function (t) { return '<button type="button" data-k="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</nav>' +
      '<p class="msg" id="amsg" role="status"></p><div id="pane"></div>' +
      '<p class="note">閲覧・操作はすべて監査ログに記録。必要な範囲の情報だけを閲覧してください。</p>';
    $('#out').onclick = logout;
    $('#lock').onclick = function () { api('/api/admin/lock', { method: 'POST' }).then(gate).catch(fail); };
    A.querySelectorAll('.atabs button').forEach(function (b) { b.onclick = function () { go(b.getAttribute('data-k')); }; });
    go(cur);
  }
  function go(k) {
    cur = k;
    A.querySelectorAll('.atabs button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-k') === k); });
    msg('');
    $('#pane').innerHTML = '<p>読み込み中…</p>';
    ({ dash: dash, requests: requests, members: members, roles: roles, audit: audit })[k]();
  }

  function dash() {
    api('/api/staff/summary').then(function (x) {
      var c = [['登録会員（利用者）', x.members], ['本人確認済', x.verified], ['職員・管理者', x.operators], ['新規の申込', x.new_requests], ['対応中の申込', x.open_requests], ['有効な証明書', x.active_certs], ['寄付（入金済・円）', x.donations_paid]];
      $('#pane').innerHTML = '<div class="kpis">' + c.map(function (i) { return '<div><b>' + Number(i[1] || 0).toLocaleString() + '</b><span>' + i[0] + '</span></div>'; }).join('') + '</div>' +
        '<p class="note" style="margin-top:0">登録会員は利用者のみの人数。職員・管理者は会員番号を持つが、会員数には含めない。</p>';
    }).catch(fail);
  }

  function requests(status) {
    status = status || '';
    api('/api/staff/requests' + (status ? '?status=' + status : '')).then(function (r) {
      $('#pane').innerHTML = '<div class="filters"><select id="st"><option value="">未完了すべて</option>' + Object.keys(LABEL).map(function (k) { return '<option value="' + k + '"' + (k === status ? ' selected' : '') + '>' + LABEL[k] + '</option>'; }).join('') + '</select></div>' +
        '<table class="at"><thead><tr><th>受付</th><th>会員</th><th>項目・内容</th><th>状態</th><th>受付→着手</th><th>担当</th><th>操作</th></tr></thead><tbody>' +
        (r.requests.map(function (x) {
          var cls = x.status === 'received' ? 'ng' : x.status === 'approved' ? 'warn' : x.status === 'done' ? 'ok' : '';
          return '<tr><td class="s">' + dt(x.received_at) + '</td>' +
            '<td>' + esc(x.member_name) + '<div class="s">' + esc(x.member_id) + '<br>' + esc(x.member_phone || '') + '</div></td>' +
            '<td><b>' + esc(x.catalog_name) + '</b>' + (x.note ? '<div class="s" style="white-space:pre-wrap">' + esc(x.note) + '</div>' : '') + (x.preferred_at ? '<div class="s">希望 ' + esc(x.preferred_at) + '</div>' : '') + (x.quote_amount != null ? '<div class="s">見積 ' + Number(x.quote_amount).toLocaleString() + '円 ' + esc(x.quote_note || '') + '</div>' : '') + '</td>' +
            '<td><span class="tag ' + cls + '">' + LABEL[x.status] + '</span></td><td class="s">' + mins(x.received_at, x.started_at) + '</td>' +
            '<td><input type="text" value="' + esc(x.assignee || '') + '" data-as="' + esc(x.id) + '" style="min-width:90px;padding:6px 8px"></td><td><div class="acts" style="margin:0">' +
            (['received', 'quoted'].indexOf(x.status) >= 0 ? '<button class="pill sm ghost" data-q="' + esc(x.id) + '">見積</button>' : '') +
            (x.status === 'approved' || (x.status === 'quoted' && Number(x.quote_amount) === 0) ? '<button class="pill sm" data-s="started" data-id="' + esc(x.id) + '">着手</button>' : '') +
            (x.status === 'started' ? '<button class="pill sm" data-s="done" data-id="' + esc(x.id) + '">完了</button>' : '') +
            (['done', 'cancelled'].indexOf(x.status) < 0 ? '<button class="pill sm red" data-s="cancelled" data-id="' + esc(x.id) + '">取消</button>' : '') +
            '</div></td></tr>';
        }).join('') || '<tr><td colspan="7">該当なし</td></tr>') + '</tbody></table>';
      $('#st').onchange = function () { requests(this.value); };
      var P = $('#pane'), reload = function () { requests(status); };
      P.querySelectorAll('[data-q]').forEach(function (b) {
        b.onclick = function () {
          var amt = prompt('見積額（円・税込、実費別）', '0'); if (amt == null) return;
          var note = prompt('見積の内訳・条件（本人に表示されます）', '') || '';
          api('/api/staff/requests/' + b.getAttribute('data-q'), { method: 'PATCH', body: { quote_amount: Number(amt), quote_note: note } }).then(reload).catch(fail);
        };
      });
      P.querySelectorAll('[data-s]').forEach(function (b) {
        b.onclick = function () {
          if (b.getAttribute('data-s') === 'cancelled' && !confirm('この申込を取り消しますか。')) return;
          api('/api/staff/requests/' + b.getAttribute('data-id'), { method: 'PATCH', body: { status: b.getAttribute('data-s') } }).then(reload).catch(fail);
        };
      });
      P.querySelectorAll('[data-as]').forEach(function (i) {
        i.onchange = function () { api('/api/staff/requests/' + i.getAttribute('data-as'), { method: 'PATCH', body: { assignee: i.value } }).then(function () { msg('担当を更新'); }).catch(fail); };
      });
    }).catch(fail);
  }

  function members(q) {
    q = q || '';
    api('/api/staff/members?q=' + encodeURIComponent(q)).then(function (r) {
      $('#pane').innerHTML = '<div class="filters"><input type="text" id="mq" placeholder="会員ID・氏名・メールで検索" value="' + esc(q) + '"><button class="pill sm" id="ms">検索</button></div>' +
        '<table class="at"><thead><tr><th>会員ID</th><th>氏名</th><th>連絡先</th><th>LINE</th><th>本人確認</th><th>登録</th><th></th></tr></thead><tbody>' +
        (r.members.map(function (m) {
          return '<tr><td class="en">' + esc(m.id) + '</td><td>' + esc(m.name) + '<div class="s">' + esc(m.name_kana || '') + '</div></td>' +
            '<td class="s">' + esc(m.email || '') + '<br>' + esc(m.phone || '') + '</td>' +
            '<td>' + (m.line_linked ? '<span class="tag ok">連携</span>' : '<span class="tag">—</span>') + '</td>' +
            '<td>' + (m.identity_status === 'verified' ? '<span class="tag ok">確認済</span><div class="s">' + dt(m.identity_at) + '</div>' : '<span class="tag warn">未確認</span>') + '</td>' +
            '<td class="s">' + dt(m.created_at) + (m.status !== 'active' ? '<br><span class="tag">退会</span>' : '') + '</td>' +
            '<td>' + (m.identity_status === 'verified' ? '<button class="pill sm ghost" data-v="0" data-id="' + esc(m.id) + '">確認を取消</button>' : '<button class="pill sm" data-v="1" data-id="' + esc(m.id) + '">本人確認済にする</button>') + '</td></tr>';
        }).join('') || '<tr><td colspan="7">該当なし</td></tr>') + '</tbody></table>' +
        '<p class="note">本人確認は、面談・本人確認書類での確認結果を記録（JPKI導入まで）。確認書類の写しはこの画面に保存しない。LINEログインは本人確認ではない。</p>';
      $('#ms').onclick = function () { members($('#mq').value); };
      $('#mq').onkeydown = function (e) { if (e.key === 'Enter') members(this.value); };
      $('#pane').querySelectorAll('[data-v]').forEach(function (b) {
        b.onclick = function () {
          var yes = b.getAttribute('data-v') === '1';
          var memo = yes ? prompt('確認方法のメモ（例：面談・運転免許証）') : '';
          if (yes && memo == null) return;
          api('/api/staff/members/' + b.getAttribute('data-id') + '/identity', { method: 'POST', body: { verified: yes, memo: memo } }).then(function () { members(q); }).catch(fail);
        };
      });
    }).catch(fail);
  }

  function roles() {
    api('/api/admin/staff').then(function (r) {
      var RL = { admin: '管理者', staff: '職員' };
      $('#pane').innerHTML = '<table class="at"><thead><tr><th>会員ID</th><th>氏名</th><th>権限</th><th>LINE</th><th>認証アプリ</th><th></th></tr></thead><tbody>' +
        r.staff.map(function (m) {
          return '<tr><td class="en">' + esc(m.id) + '</td><td>' + esc(m.name) + '</td><td><span class="tag">' + RL[m.role] + '</span></td>' +
            '<td>' + (m.line_linked ? '<span class="tag ok">連携</span>' : '—') + '</td>' +
            '<td>' + (m.role === 'admin' ? (m.mfa_enrolled_at ? '<span class="tag ok">登録済</span>' : '<span class="tag warn">未登録</span>') : '—') + '</td>' +
            '<td>' + (m.id === r.me ? '<span class="s">自分</span>' : '<button class="pill sm red" data-r="member" data-id="' + esc(m.id) + '">権限を外す</button>') + '</td></tr>';
        }).join('') + '</tbody></table>' +
        '<div class="box" style="margin-top:20px"><h2>権限を付与</h2><p>付与する人の会員ID（GTHL-で始まる番号）を入力。職員・管理者とも、本人が次回この画面に入るときに認証アプリを登録します。</p>' +
        '<form id="rf"><label class="f"><span>会員ID</span><input type="text" name="id" placeholder="GTHL-000002" required pattern="GTHL-[0-9]{6}"></label>' +
        '<label class="f"><span>権限</span><select name="role" style="width:100%;font:15px var(--jp);padding:11px 12px;border:1.5px solid var(--line);border-radius:8px"><option value="staff">職員（申込・会員の対応）</option><option value="admin">管理者（全機能・権限の付与）</option></select></label>' +
        '<div class="acts"><button class="pill" type="submit">付与</button></div></form></div>';
      $('#pane').querySelectorAll('[data-r]').forEach(function (b) {
        b.onclick = function () {
          if (!confirm(b.getAttribute('data-id') + ' の職員・管理者の権限を外しますか。')) return;
          api('/api/staff/role', { method: 'POST', body: { member_id: b.getAttribute('data-id'), role: 'member' } }).then(function () { roles(); msg('権限を外しました'); }).catch(fail);
        };
      });
      $('#rf').onsubmit = function (ev) {
        ev.preventDefault();
        var id = this.id.value.trim().toUpperCase(), role = this.role.value;
        if (!confirm(id + ' に「' + RL[role] + '」の権限を付与しますか。')) return;
        api('/api/staff/role', { method: 'POST', body: { member_id: id, role: role } }).then(function () { roles(); msg('権限を付与'); }).catch(fail);
      };
    }).catch(fail);
  }

  function audit() {
    api('/api/staff/audit').then(function (r) {
      $('#pane').innerHTML = '<table class="at"><thead><tr><th>日時</th><th>実行者</th><th>操作</th><th>対象</th><th>詳細</th></tr></thead><tbody>' +
        r.audit.map(function (a) { return '<tr><td class="s">' + dt(a.at) + '</td><td class="en s">' + esc(a.actor) + '</td><td class="s">' + esc(a.action) + '</td><td class="en s">' + esc(a.target || '') + '</td><td class="s">' + esc(a.detail || '') + '</td></tr>'; }).join('') +
        '</tbody></table>';
    }).catch(fail);
  }

  gate();
})();
