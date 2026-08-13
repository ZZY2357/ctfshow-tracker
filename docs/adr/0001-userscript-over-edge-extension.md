# ADR 0001 — 交付形态：油猴脚本而非 Edge 扩展

- 状态：已接受
- 日期：2026-08-13

## Context

一个 ctf.show 共用账号由多人使用，各自电脑上登录同一账号。工具需要分发到每个队友手里。备选：Edge MV3 扩展 vs Tampermonkey 油猴脚本。

## 决策

做成**单个 `.user.js` 文件**的油猴脚本，`@match https://ctf.show/challenges*`。UI 全部以页面内浮动面板/卡片角标形式实现（没有扩展弹窗）。

## 备选

- **Edge 扩展（MV3）**：原生 popup UI、`chrome.storage.sync` 可跨设备同步同一 Edge 配置档；但安装要走 `edge://extensions` 开发者模式或打包 crx，分发、升级对非技术队友不友好。

## 后果

- 优点：单文件分发，点一下安装；Tampermonkey `@version` + 更新地址可自动升级；Chrome/Edge/Firefox 通吃。
- 代价：没有扩展弹窗，人机交互全部做进页面；数据用 localStorage 而非 chrome.storage。
