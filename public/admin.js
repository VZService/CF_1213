(function () {
  const KEY = 'admin1213_token';
  const PAGE = 100;
  let token = sessionStorage.getItem(KEY) || '';
  let total = 0;

  const loginView = document.getElementById('loginView');
  const adminView = document.getElementById('adminView');
  const loginForm = document.getElementById('loginForm');
  const pwdInput = document.getElementById('pwdInput');
  const loginStatus = document.getElementById('loginStatus');
  const logoutBtn = document.getElementById('logoutBtn');
  const allowSwitch = document.getElementById('allowSwitch');
  const settingStatus = document.getElementById('settingStatus');
  const recordBody = document.getElementById('recordBody');
  const recordTotal = document.getElementById('recordTotal');
  const emptyTip = document.getElementById('emptyTip');
  const refreshBtn = document.getElementById('refreshBtn');
  const loadMoreBtn = document.getElementById('loadMoreBtn');

  function api(path, options) {
    options = options || {};
    options.headers = options.headers || {};
    if (token) options.headers['Authorization'] = 'Bearer ' + token;
    if (options.body && typeof options.body !== 'string') {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(options.body);
    }
    return fetch(path, options).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        return { status: r.status, data: d };
      });
    });
  }

  function showLogin(msg) {
    loginView.hidden = false;
    adminView.hidden = true;
    if (msg) loginStatus.textContent = msg;
  }

  function showAdmin() {
    loginView.hidden = true;
    adminView.hidden = false;
    loadSetting();
    loadMessages(true);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function formatTime(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso || '';
    const p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' +
      p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }

  function loadSetting() {
    allowSwitch.disabled = true;
    api('/api/admin/setting').then(function (res) {
      allowSwitch.disabled = false;
      if (res.status === 401) { showLogin('登录已过期，请重新进入。'); return; }
      if (res.data.ok) allowSwitch.checked = !!res.data.allow_submit;
      else settingStatus.textContent = res.data.error || '读取失败';
    }).catch(function () {
      allowSwitch.disabled = false;
      settingStatus.textContent = '网络异常';
    });
  }

  function renderRows(list) {
    const html = list.map(function (m) {
      return '<tr>' +
        '<td class="col-id">' + m.id + '</td>' +
        '<td class="col-ip">' + escapeHtml(m.ip) + '</td>' +
        '<td class="col-content">' + escapeHtml(m.content) + '</td>' +
        '<td class="col-time">' + escapeHtml(formatTime(m.created_at)) + '</td>' +
        '</tr>';
    }).join('');
    recordBody.insertAdjacentHTML('beforeend', html);
  }

  function loadMessages(reset) {
    if (reset) recordBody.innerHTML = '';
    const offset = reset ? 0 : recordBody.children.length;
    refreshBtn.disabled = true;
    loadMoreBtn.disabled = true;
    api('/api/admin/messages?limit=' + PAGE + '&offset=' + offset).then(function (res) {
      refreshBtn.disabled = false;
      loadMoreBtn.disabled = false;
      if (res.status === 401) { showLogin('登录已过期，请重新进入。'); return; }
      if (!res.data.ok) { emptyTip.textContent = res.data.error || '读取失败'; return; }
      total = res.data.total || 0;
      recordTotal.textContent = String(total);
      const list = res.data.messages || [];
      renderRows(list);
      emptyTip.hidden = total > 0;
      loadMoreBtn.hidden = recordBody.children.length >= total;
    }).catch(function () {
      refreshBtn.disabled = false;
      loadMoreBtn.disabled = false;
      emptyTip.textContent = '网络异常';
    });
  }

  loginForm.addEventListener('submit', function (e) {
    e.preventDefault();
    const pwd = pwdInput.value;
    if (!pwd) return;
    const submitBtn = loginForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    loginStatus.textContent = '';
    fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: pwd })
    })
      .then(function (r) { return r.json().then(function (d) { return { status: r.status, data: d }; }); })
      .then(function (res) {
        if (res.data.ok && res.data.token) {
          token = res.data.token;
          sessionStorage.setItem(KEY, token);
          showAdmin();
        } else {
          loginStatus.textContent = res.data.error || '登录失败';
        }
      })
      .catch(function () { loginStatus.textContent = '网络异常'; })
      .finally(function () { submitBtn.disabled = false; });
  });

  logoutBtn.addEventListener('click', function () {
    token = '';
    sessionStorage.removeItem(KEY);
    pwdInput.value = '';
    showLogin('');
  });

  allowSwitch.addEventListener('change', function () {
    const val = allowSwitch.checked;
    allowSwitch.disabled = true;
    settingStatus.textContent = '';
    api('/api/admin/setting', { method: 'POST', body: { allow_submit: val } }).then(function (res) {
      allowSwitch.disabled = false;
      if (res.status === 401) { showLogin('登录已过期，请重新进入。'); return; }
      if (res.data.ok) {
        settingStatus.style.color = 'var(--accent)';
        settingStatus.textContent = '已保存';
        setTimeout(function () { settingStatus.textContent = ''; }, 2000);
      } else {
        allowSwitch.checked = !val;
        settingStatus.textContent = res.data.error || '保存失败';
      }
    }).catch(function () {
      allowSwitch.disabled = false;
      allowSwitch.checked = !val;
      settingStatus.textContent = '网络异常';
    });
  });

  refreshBtn.addEventListener('click', function () { loadMessages(true); });
  loadMoreBtn.addEventListener('click', function () { loadMessages(false); });

  if (token) {
    api('/api/admin/setting').then(function (res) {
      if (res.status === 200) showAdmin();
      else showLogin('');
    }).catch(function () { showLogin(''); });
  } else {
    showLogin('');
  }
})();
