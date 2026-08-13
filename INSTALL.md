# 安装说明 — ctf.show 做题追踪（油猴脚本）

## 安装（一次，之后自动生效）

1. 浏览器装 **Tampermonkey**（Chrome / Edge / Firefox 均支持）：
   - Edge/Chrome 应用商店搜索 "Tampermonkey"，点安装。
2. 安装脚本二选一：
   - **在线安装**：打开 <https://github.com/ZZY2357/ctfshow-tracker/raw/main/ctfshow-tracker.user.js>，Tampermonkey 会自动弹出安装确认（已配置自动升级，后续拉新版本无需手动）。
   - **手动导入**：Tampermonkey 面板 → 管理面板 → 工具 → Import from file 选 `ctfshow-tracker.user.js`；或新建脚本把文件内容粘贴保存。
3. 打开 <https://ctf.show/challenges>，页面右上角出现"我的打卡"面板即成功。

## 使用

| 操作 | 位置 | 效果 |
|------|------|------|
| 打卡/取消 | 题目卡片右下角小圆钮 | 灰圈○=未做；绿色✓=我做过了。点一下切换，不会误触卡片打开题目 |
| 弹窗标记 | 题目弹窗内"提交"按钮旁边 | 打开任意题目，可在此标记/取消，与卡片状态同步 |
| 过滤 | 右上角面板 全部 / 我未做 / 我做了 | 只显示对应题目 |
| 查看进度 | 面板"当前分类已做 X / 共 Y" | 当前分类的进度 |
| 重置 | 面板"重置记录" | 清空本机全部打卡记录（有确认） |

## 说明

- 数据**只存本机浏览器**（localStorage），与 ctf.show 账号的"已解"状态完全无关——账号解过的不算你做过，你打勾的也不会同步给任何人。
- 换电脑 / 换浏览器数据不迁移（设计如此）。
- 更新脚本：替换 `@version` 后重新导入即可，旧记录保留。

## 验证

`test/mock.html` 是结构与线上一致（来自实测记录）的离线测试页，行为全部经 Playwright 验证通过，截图见 `test/screenshot.png`。
