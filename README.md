# ABXFJYH_manage_system
安保消防集约化管理平台

## 文档
- `docs/安消集约化管理平台功能设计方案.md`：功能设计方案 V1.0 评审稿（V3 原型依据）
- `docs/安消集约化管理平台_系统功能设计.md`：平台系统功能设计（六大中心 + 公共能力、统一事件主编号、状态机、三大业务流程、八个场景看板、角色权限）

## 原型（单文件 HTML，演示数据）
- `prototype/安消集约化管理平台_V3_深色.html` / `prototype/安消集约化管理平台_V3_浅色.html`：平台原型 V3（依据 `docs/安消集约化管理平台功能设计方案.md`：九场景 + 按中心查看、统一主事件 E、监控席、事件详情与关单判定、移动端、应急席、62 项功能编码），源码 `prototype/platform-v3-src/`（`sh build.sh && python3 theme.py` 生成 dist/dark.html 与 dist/light.html）
- `prototype/安保消防集约化管理平台_V2.html`：平台原型 V2（按功能设计文档重构：值班坐席台、设备管控双人复核、人机协同联动、统一事件档案、场景看板等）
- `prototype/安消综合驾驶舱_V6.html`：安消综合驾驶舱（平台顶部“驾驶舱”按钮跳转）
- `prototype/安保消防集约化管理平台.html`：平台原型 V1（保留）
- 源码：`prototype/platform-v2-src/`（`sh build.sh` 构建，需 esbuild）
