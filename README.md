# 知行服务台前端

Vue 3 + JavaScript + Vite 的课程演示前端，对应《基于多智能体协作的企业智能客服与工单处理系统设计与实现》。当前业务数据全部来自 `src/api/mockApi.js`，演示记录集中在 `src/data/mockData.js`；页面组件不直接维护工单、订单或 Agent 业务样例。所有模拟数据均为虚构演示数据，系统没有接入真实登录、模型、数据库、人工坐席或后端服务。

## 启动

```powershell
cd D:\SmartService-Agent-Coursework\frontend
npm install
npm run dev
```

Vite 默认地址为 `http://localhost:5173`。需要联调 HTTP 服务时，可复制 `.env.example` 为 `.env.local` 并填写 `VITE_API_TARGET`；当前页面仍使用模拟 API。`npm run build` 可生成静态发布文件，`npm run preview` 可本地预览构建结果。

## 页面路由

| 路由 | 用途 |
| --- | --- |
| `/service/chat` | 会话、知识问答、订单查询、工单草稿确认和人工升级 |
| `/service/tickets` | 客户工单列表与状态筛选 |
| `/service/tickets/:ticketId` | 客户可见的工单详情与处理记录 |
| `/staff/queue` | 客服待处理队列和状态/优先级筛选 |
| `/staff/tickets/:ticketId` | 问题摘要、关联结果、内外部记录和状态更新 |
| `/staff/runs/:runId` | Supervisor、专业 Agent、工具和工作流业务轨迹 |

顶部的身份切换只改变演示视图和模拟权限响应，不是安全认证。切换到“客服视图”后可以进入员工队列和查看执行轨迹。客服界面中的人工请求会显示模拟接口返回的“等待人工处理”或“已受理”，不会显示“已接通人工”。

## 演示场景

客服对话页的空状态提供场景入口，包含有/无可信知识来源、订单存在/不存在/无权限、工单草稿、人工升级等待/已受理/服务不可用、混合请求、可重试超时和不可重试输入错误。确认草稿后可查看新工单；再次提交由模拟 API 返回已有结果。列表页提供“模拟加载失败”入口以演示恢复和重新加载。

员工端提供待处理/处理中队列、允许的状态迁移，以及正常完成、可重试失败和等待人工处理的运行轨迹。轨迹只显示业务阶段、状态、耗时和脱敏摘要，不展示隐藏推理或工具敏感参数。

## 接入真实 HTTP API

页面通过 `src/api/mockApi.js` 的方法读取和更新数据。后续可以在该适配层将实现替换为 `fetch`/HTTP 请求，并让页面继续使用相同业务字段。建议保持接口草案的版本前缀和统一 JSON 业务模型，例如：

- `GET/POST /api/v1/conversations` 与 `/api/v1/conversations/{conversationId}/messages`
- `GET /api/v1/runs/{runId}`
- `GET /api/v1/tickets`、`GET /api/v1/tickets/{ticketId}`
- `POST /api/v1/ticket-drafts/{draftId}/confirm` 和 `/cancel`
- `POST /api/v1/handoffs`
- `GET /api/v1/staff/tickets`、`PATCH /api/v1/staff/tickets/{ticketId}/status`
- `GET /api/v1/staff/runs/{runId}/events`

响应需使用稳定业务 ID、前端统一状态、`requestId` 和结构化错误（`errorCode`、用户可读 `message`、`retryable`）。消息结果可携带 `sources`、`order`、`draft`、`handoff`、`runId` 等业务摘要；轨迹事件只返回 `eventType`、`displayLabel`、`status`、起止时间、耗时和 `publicSummary`。订单归属和员工权限必须由服务端认证上下文及业务服务校验；工单确认、升级和状态更新应支持幂等键，前端按钮禁用只是补充。前端不依赖 FastAPI、LangChain、LangGraph 的内部对象或数据库结构。当前 Vite `/api` 代理目标配置在 `vite.config.js`，接入后端时可按联调地址调整。
