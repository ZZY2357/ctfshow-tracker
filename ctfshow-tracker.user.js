// ==UserScript==
// @name         ctf.show 做题追踪
// @namespace    local.ctfshow-tracker
// @version      0.2.1
// @description  在本地记录“我”做过哪些 ctf.show 题目：卡片右下角打卡、三态过滤、弹窗内标记、60s 倒计时。数据只存本机 localStorage，与账号已解状态无关。
// @author       ZZY2357
// @match        https://ctf.show/challenges*
// @run-at       document-end
// @grant        none
// @updateURL    https://raw.githubusercontent.com/ZZY2357/ctfshow-tracker/main/ctfshow-tracker.user.js
// @downloadURL  https://raw.githubusercontent.com/ZZY2357/ctfshow-tracker/main/ctfshow-tracker.user.js
// ==/UserScript==

(function () {
  'use strict';

  var LS_KEY = 'ctfshow-tracker.v1';
  var FILTERS = { all: '全部', undone: '我未做', done: '我做了' };
  var filter = 'all';

  // ---------- localStorage 存取（数据模型见 ADR-0002） ----------
  function data() {
    try { return JSON.parse(localStorage.getItem(LS_KEY)) || {}; } catch (e) { return {}; }
  }
  function save(d) { localStorage.setItem(LS_KEY, JSON.stringify(d)); }
  function isDone(id) { var s = data().solved; return !!(s && s[String(id)]); }
  function toggle(id) {
    var d = data();
    d.solved = d.solved || {};
    if (d.solved[id]) delete d.solved[id]; else d.solved[id] = Date.now();
    save(d);
    renderAll();
  }
  function openResetConfirm() {
    var p = document.getElementById('cst-panel');
    p.querySelector('.cst-reset').style.display = 'none';
    var inp = p.querySelector('.cst-reset-input');
    inp.value = '';
    p.querySelector('.cst-reset-ok').disabled = true;
    p.querySelector('.cst-reset-confirm').style.display = 'block';
    inp.focus();
  }
  function closeResetConfirm() {
    var p = document.getElementById('cst-panel');
    p.querySelector('.cst-reset').style.display = '';
    p.querySelector('.cst-reset-confirm').style.display = 'none';
  }
  function doReset() {
    var d = data();
    d.solved = {};
    save(d);
    closeResetConfirm();
    renderAll();
  }

  // ---------- 样式 ----------
  function injectCss() {
    if (document.getElementById('cst-style')) return;
    var s = document.createElement('style');
    s.id = 'cst-style';
    s.textContent = [
      'button.challenge-button[data-cst]{position:relative!important}',
      '[data-cst-chip]{position:absolute;right:6px;bottom:6px;width:22px;height:22px;border-radius:50%;border:2px solid #9aa0a6;background:#fff;z-index:5;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:transform .1s}',
      '[data-cst-chip]:hover{transform:scale(1.2)}',
      '[data-cst-chip].cst-done{background:#2ecc71;border-color:#2ecc71}',
      '[data-cst-chip].cst-done::after{content:"✓";position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;font-size:13px;font-weight:700}',
      '#cst-panel{position:fixed;top:72px;right:16px;z-index:9998;width:190px;background:#fff;border:1px solid #dde0e3;border-radius:10px;box-shadow:0 4px 16px rgba(0,0,0,.15);padding:10px 12px;font:13px/1.5 -apple-system,"Segoe UI","Microsoft YaHei",sans-serif;color:#222;box-sizing:border-box}',
      '#cst-panel h3{margin:0 0 6px;font-size:13px;font-weight:700}',
      '#cst-panel .cst-filters{display:flex;gap:4px;margin-bottom:6px}',
      '#cst-panel .cst-filters button{flex:1;padding:3px 0;border:1px solid #d0d3d6;background:#f7f8fa;border-radius:6px;font-size:12px;cursor:pointer;color:#333}',
      '#cst-panel .cst-filters button.active{background:#2ecc71;border-color:#2ecc71;color:#fff}',
      '#cst-panel .cst-count{margin-bottom:6px;color:#555}',
      '#cst-panel .cst-cooldown{display:none;margin-bottom:6px;color:#e67e22;font-weight:600}',
      '#cst-panel .cst-reset{border:none;background:none;color:#e74c3c;font-size:12px;cursor:pointer;padding:0;text-decoration:underline}',
      '#cst-panel .cst-reset-confirm{display:none;margin-top:6px;padding-top:6px;border-top:1px dashed #d0d3d6}',
      '#cst-panel .cst-reset-hint{margin:0 0 4px;color:#e74c3c;font-size:12px}',
      '#cst-panel .cst-reset-input{width:100%;box-sizing:border-box;padding:4px 6px;border:1px solid #ccc;border-radius:4px;font-size:12px}',
      '#cst-panel .cst-reset-actions{display:flex;gap:6px;margin-top:6px}',
      '#cst-panel .cst-reset-ok{flex:1;padding:4px 0;border:1px solid #e74c3c;background:#e74c3c;color:#fff;border-radius:4px;font-size:12px;cursor:pointer}',
      '#cst-panel .cst-reset-ok:disabled{background:#f0f0f0;border-color:#ccc;color:#999;cursor:not-allowed}',
      '#cst-panel .cst-reset-cancel{flex:1;padding:4px 0;border:1px solid #d0d3d6;background:#f7f8fa;border-radius:4px;font-size:12px;cursor:pointer;color:#333}',
      '#challenge-window .cst-btn{margin-left:8px;padding:6px 12px;border-radius:6px;border:1px solid #d0d3d6;background:#f7f8fa;color:#333;cursor:pointer;font-size:14px}',
      '#challenge-window .cst-btn:hover{background:#eef0f2}',
      '#challenge-window .cst-btn.cst-done{background:#2ecc71;border-color:#2ecc71;color:#fff}'
    ].join('\n');
    document.head.appendChild(s);
  }

  // ---------- 浮动面板（右上角，避开 #pages-board 左栏与右下角联系客服） ----------
  function ensurePanel() {
    var p = document.getElementById('cst-panel');
    if (p) return p;
    p = document.createElement('div');
    p.id = 'cst-panel';
    p.innerHTML =
      '<h3>我的打卡</h3>' +
      '<div class="cst-filters">' +
      Object.keys(FILTERS).map(function (k) { return '<button type="button" data-f="' + k + '">' + FILTERS[k] + '</button>'; }).join('') +
      '</div>' +
      '<div class="cst-count"></div>' +
      '<div class="cst-cooldown"></div>' +
      '<button type="button" class="cst-reset">重置记录</button>' +
      '<div class="cst-reset-confirm">' +
        '<p class="cst-reset-hint">清空全部本地打卡记录，请输入「重置记录」确认：</p>' +
        '<input type="text" class="cst-reset-input" autocomplete="off" placeholder="重置记录">' +
        '<div class="cst-reset-actions">' +
          '<button type="button" class="cst-reset-ok" disabled>确认重置</button>' +
          '<button type="button" class="cst-reset-cancel">取消</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(p);
    p.querySelectorAll('.cst-filters button').forEach(function (b) {
      b.addEventListener('click', function () { filter = b.dataset.f; renderAll(); });
    });
    p.querySelector('.cst-reset').addEventListener('click', openResetConfirm);
    p.querySelector('.cst-reset-ok').addEventListener('click', doReset);
    p.querySelector('.cst-reset-cancel').addEventListener('click', closeResetConfirm);
    p.querySelector('.cst-reset-input').addEventListener('input', function () {
      p.querySelector('.cst-reset-ok').disabled = this.value.trim() !== '重置记录';
    });
    p.querySelector('.cst-reset-input').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !p.querySelector('.cst-reset-ok').disabled) doReset();
      else if (e.key === 'Escape') closeResetConfirm();
    });
    return p;
  }

  // ---------- 卡片右下角打卡钮 ----------
  function ensureChip(btn) {
    btn.setAttribute('data-cst', '');
    var chip = btn.querySelector('[data-cst-chip]');
    if (!chip) {
      chip = document.createElement('span');
      chip.setAttribute('data-cst-chip', '');
      chip.title = '标记为我做过 / 取消标记';
      chip.setAttribute('aria-hidden', 'true');
      btn.appendChild(chip);
      chip.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation(); // 不触发卡片“打开题目”
        toggle(btn.value);
      });
    }
    chip.classList.toggle('cst-done', isDone(btn.value));
  }

  // ---------- 弹窗“标记完成”按钮 ----------
  function ensureModalBtn() {
    var modal = document.getElementById('challenge-window');
    if (!modal) return;
    var input = modal.querySelector('input.challenge-id');
    var row = modal.querySelector('.submit-row')
      || (modal.querySelector('.challenge-submit') || {}).parentElement
      || (modal.querySelector('.challenge-input') || {}).parentElement;
    if (!row) return;
    var btn = modal.querySelector('[data-cst-modal]');
    if (!btn) {
      btn = document.createElement('button');
      btn.setAttribute('data-cst-modal', '');
      btn.type = 'button';
      btn.className = 'cst-btn';
      row.appendChild(btn);
      btn.addEventListener('click', function () {
        var id = input ? input.value : '';
        if (id) toggle(id);
      });
      // challenge-id 可能是弹窗渲染后再赋值的，迟一拍重读一次
      setTimeout(ensureModalBtn, 300);
    }
    var done = !!(input && isDone(input.value));
    btn.textContent = done ? '✓ 已标记完成' : '标记完成';
    btn.className = 'cst-btn' + (done ? ' cst-done' : '');
  }

  // ---------- 距上次打卡满 60s 的倒计时（面板一行，到点自动消失） ----------
  var COOLDOWN_MS = 60 * 1000;
  function lastDoneTs() {
    var s = data().solved, max = 0;
    for (var k in s) { if (s[k] > max) max = s[k]; }
    return max;
  }
  function renderCooldown() {
    var el = document.querySelector('#cst-panel .cst-cooldown');
    if (!el) return;
    var remain = COOLDOWN_MS - (Date.now() - lastDoneTs());
    if (remain <= 0) { el.style.display = 'none'; el.textContent = ''; return; } // 已满 60s 或从未打卡
    el.style.display = 'block';
    el.textContent = '距上次打卡满 60s 还剩 ' + Math.ceil(remain / 1000) + 's';
  }

  // ---------- 全量重刷：chip / 过滤 / 计数 / 弹窗 / 面板态 ----------
  function cards() {
    return Array.prototype.slice.call(document.querySelectorAll('button.challenge-button[value]'));
  }
  function renderAll() {
    ensurePanel();
    var btns = cards();
    btns.forEach(ensureChip);
    btns.forEach(function (btn) {
      var col = btn.closest('.col-sm-6.col-md-4.col-lg-3') || btn.parentElement;
      var show = filter === 'all' || (filter === 'done') === isDone(btn.value);
      if (col) col.style.display = show ? '' : 'none';
    });
    var done = btns.filter(function (b) { return isDone(b.value); }).length;
    var countEl = document.querySelector('#cst-panel .cst-count');
    if (countEl) countEl.textContent = '当前分类已做 ' + done + ' / 共 ' + btns.length;
    ensureModalBtn();
    var p = document.getElementById('cst-panel');
    if (p) p.querySelectorAll('.cst-filters button').forEach(function (b) {
      b.classList.toggle('active', b.dataset.f === filter);
    });
    renderCooldown();
  }

  // ---------- 启动：Vue 切分类会整体重渲染板子，必须 MutationObserver ----------
  function boot() {
    injectCss();
    renderAll();
    var t;
    new MutationObserver(function () {
      clearTimeout(t);
      t = setTimeout(renderAll, 200);
    }).observe(document.body, { childList: true, subtree: true });
    // 弹窗打开时 URL hash 变为 #题名-id
    window.addEventListener('hashchange', function () { setTimeout(renderAll, 100); });
    // 倒计时每秒刷新一次（无需依赖 DOM 变动）
    setInterval(renderCooldown, 250);
  }

  if (document.body) boot();
  else document.addEventListener('DOMContentLoaded', boot);
})();
