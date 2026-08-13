# HANDOFF — 给实现会话的交接笔记

> 设计已 grill 收敛（见 `CONTEXT.md` + `docs/adr/`）。本文件是**已验证的页面事实**与**下一步**。

## 已验证的页面事实（2026-08-13 在线实测，登录态）

- 平台：ctf.show，CTFd 定制主题（`themes/core-beta`），Vue SPA。
- 题目板在 `/challenges`，**切分类时 Vue 重渲染整块板子**（必须 MutationObserver）。
- 题目卡片：`button.challenge-button[value]` —— **challenge id 在 `value` 属性**（如 4562）。
- 卡片内部结构：`button > div > (p 题名, span/文本 分值)`。
- 账号已解：卡片带 class `challenge-solved`（由 Vue `:class` 加，忽略即可）。
- 卡片父级链：`button.challenge-button` → `div.col-sm-6.col-md-4.col-lg-3` → `div.challenges-row.row` → `div.category-challenges` → `div.pt-5`（每章一个 h3 标题分组）。
- 题目弹窗：`#challenge-window.modal`，内含隐藏输入 `input.challenge-id`（value=id）、flag 输入 `.challenge-input`、提交按钮 `.challenge-submit`、提交反馈区 `.notification-row`（已解时显示 "You already solved this"）。
- 弹窗 URL hash：`#<题名>-<id>`。
- 页面固定元素：左栏分类导航 `#pages-board`（sticky，高 1080 超出视口）。浮动面板别放左下角（会被导航盖住），建议右上角或右下角避开"联系客服"。

## 已定决策（勿再展开）

1. **油猴脚本**，单文件 `.user.js`，`@match https://ctf.show/challenges*`，`@run-at document-end`（ADR-0001）。
2. **localStorage 单人标记**：`{ solved: { "<id>": <ts> } }`，忽略 `challenge-solved`，无认领/无同步/无导出导入（ADR-0002）。
3. **打卡按钮**：卡片右下角小圆钮（未做=灰圈○，做过=绿色✓），点击切换，`stopPropagation` 防止触发卡片"打开题目"。
4. **弹窗也加"标记完成"按钮**（用户确认要）：放进 `.submit-row` 附近，按弹窗当前 `.challenge-id` 切换。
5. **过滤**：浮动面板三态 全部/我未做/我做了 + 计数（当前分类已做 X / 共 Y）+ 重置记录（confirm 确认）。
6. **不做**：成员管理、认领、同步、提交自动检测、导出导入。

## 实现要点

- `@grant none`（无跨域需求）；localStorage 直接用。
- MutationObserver 看 `document.body`，仅处理无 `data-cst` 标记的新卡片（防无限循环）；`renderAll()` 重刷全部卡片 chip、过滤可见性、面板计数、弹窗按钮。
- 面板放**右上角**（避开 `#pages-board` 左栏与右下角"联系客服"）。

## 收尾

- 交付：`.user.js` 文件 + 简短安装说明（Tampermonkey → 新建脚本粘贴 / 或直接导入文件）。
- 上线前在真实页面验证：登录态下打勾/取消、切分类后状态保持、过滤三态、弹窗按钮、刷新后持久。
