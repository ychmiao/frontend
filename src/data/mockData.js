// 模拟记录集中放在这里，页面通过 mockApi 获取，不直接引用这些样例。
// 对象字段尽量贴近前端接口契约，便于以后替换为真实 HTTP 响应。
export const demoIdentity = {
  customer: { label: '演示客户', name: '课程学员 · 演示账号', initials: '学' },
  staff: { label: '演示客服', name: '客服专员 · 演示账号', initials: '客' },
}

// 对话空状态使用的快捷入口；每个 prompt 都会走同一个 sendMessage 模拟接口。
export const scenarios = [
  { id: 'knowledge', label: '课程规则咨询', prompt: '课程回放可以看多久？', group: '知识问答' },
  { id: 'no_source', label: '无可信来源', prompt: '你们明年的全新课程安排是什么？', group: '知识问答' },
  { id: 'order', label: '查询本人订单', prompt: '帮我查一下订单 ORD-240518。', group: '订单查询' },
  { id: 'order_missing', label: '订单不存在', prompt: '帮我查订单 ORD-000000。', group: '订单查询' },
  { id: 'order_forbidden', label: '订单无权限', prompt: '查询订单 ORD-OTHER-88。', group: '订单查询' },
  { id: 'draft', label: '创建工单草稿', prompt: '课程无法播放，请帮我提交工单。', group: '工单与人工' },
  { id: 'handoff', label: '请求人工处理', prompt: '我希望转人工处理这个问题。', group: '工单与人工' },
  { id: 'handoff_accepted', label: '人工请求已受理', prompt: '演示已受理人工处理请求。', group: '工单与人工' },
  { id: 'handoff_unavailable', label: '人工服务不可用', prompt: '演示人工服务暂不可用。', group: '异常恢复' },
  { id: 'mixed', label: '混合问题', prompt: '课程回放可以看多久？另外我的订单 ORD-240518 状态如何？', group: '组合请求' },
  { id: 'retry_error', label: '可重试失败', prompt: '演示一次服务超时，可以重试。', group: '异常恢复' },
  { id: 'fatal_error', label: '不可重试失败', prompt: '演示输入校验失败，需要修改信息。', group: '异常恢复' },
]

// 初始会话和消息用于打开页面时展示已有服务记录。
export const initialConversations = [
  { conversationId: 'conv-demo-001', title: '课程回放规则咨询', status: 'succeeded', createdAt: '2026-12-18T09:30:00+08:00', updatedAt: '2026-12-18T09:34:00+08:00' },
  { conversationId: 'conv-demo-002', title: '订单与售后咨询', status: 'waiting_approval', createdAt: '2026-12-17T15:12:00+08:00', updatedAt: '2026-12-17T15:16:00+08:00' },
]

export const initialMessages = {
  'conv-demo-001': [
    { messageId: 'msg-demo-001', role: 'user', content: '课程回放可以看多久？', createdAt: '2026-12-18T09:30:00+08:00', status: 'succeeded' },
    { messageId: 'msg-demo-002', role: 'assistant', content: '当前课程的回放有效期为开课后 180 天。你可以在课程详情页查看剩余可观看时间。', createdAt: '2026-12-18T09:30:08+08:00', status: 'succeeded', sources: [{ sourceId: 'src-001', documentTitle: '学员服务手册', sectionTitle: '课程回放与有效期', excerpt: '课程回放自课程开课之日起 180 天内可观看。有效期内可重复播放，过期后将无法继续访问。' }], stages: [{ displayLabel: '识别咨询类型', status: 'succeeded', durationMs: 110 }, { displayLabel: '检索服务知识', status: 'succeeded', durationMs: 420 }, { displayLabel: '整理答复与来源', status: 'succeeded', durationMs: 235 }] },
  ],
  'conv-demo-002': [
    { messageId: 'msg-demo-003', role: 'user', content: '课程视频无法播放，想申请协助。', createdAt: '2026-12-17T15:12:00+08:00', status: 'succeeded' },
    { messageId: 'msg-demo-004', role: 'assistant', content: '我整理了一份售后工单草稿，请核对内容后确认提交。', createdAt: '2026-12-17T15:16:00+08:00', status: 'waiting_approval', draft: { draftId: 'draft-demo-01', title: '课程视频无法播放', category: '课程服务', priority: 'normal', summary: '学员反馈课程视频无法播放，希望客服协助排查。', orderRef: 'ORD-240518', expiresAt: '2026-12-20T15:16:00+08:00', status: 'pending_confirmation' }, stages: [{ displayLabel: '整理问题摘要', status: 'succeeded', durationMs: 185 }, { displayLabel: '生成工单草稿', status: 'succeeded', durationMs: 302 }, { displayLabel: '等待用户确认', status: 'waiting_approval', durationMs: 0 }] },
  ],
}

// 订单以 orderRef 为键，模拟“查询本人订单”的摘要结果。
export const initialOrders = {
  'ORD-240518': { orderRef: 'ORD-240518', displayOrderNo: 'ORD-240518', itemName: '企业客服实战训练营', status: 'paid', statusLabel: '已支付', createdAt: '2026-05-18T10:24:00+08:00', updatedAt: '2026-05-18T10:26:00+08:00' },
}

// 人工升级是单独的业务记录，可以关联到处理工单。
export const initialHandoffs = [
  { handoffId: 'handoff-demo-018', status: 'waiting', statusLabel: '等待人工处理', reason: '用户请求人工协助', summary: '咨询订单发票开具所需信息，需要客服核对业务规则。', createdAt: '2026-12-16T11:43:00+08:00', ticketId: 'ticket-demo-1042', conversationId: 'conv-demo-002', runId: 'run-demo-manual' },
]

// 工单同时保存客户可见记录和内部记录；客户 API 会过滤内部字段。
export const initialTickets = [
  { ticketId: 'ticket-demo-1048', displayTicketNo: 'TK-2026-1048', title: '课程视频无法播放', category: '课程服务', priority: 'high', priorityLabel: '高', status: 'in_progress', statusLabel: '处理中', createdAt: '2026-12-17T15:16:00+08:00', updatedAt: '2026-12-18T09:20:00+08:00', summary: '学员反馈课程视频无法播放，希望客服协助排查。', orderRef: 'ORD-240518', conversationId: 'conv-demo-002', runId: 'run-demo-normal', customerVisibleRecords: [{ at: '2026-12-17T15:16:00+08:00', label: '工单已创建', content: '客服已收到你的问题，正在安排处理。' }, { at: '2026-12-18T09:20:00+08:00', label: '处理中', content: '客服正在核查课程播放状态。' }], internalRecords: [{ at: '2026-12-18T09:20:00+08:00', label: '分派至课程服务组', content: '已关联播放异常排查流程。' }] },
  { ticketId: 'ticket-demo-1042', displayTicketNo: 'TK-2026-1042', title: '申请补开发票', category: '订单与支付', priority: 'normal', priorityLabel: '普通', status: 'waiting', statusLabel: '待处理', createdAt: '2026-12-16T11:42:00+08:00', updatedAt: '2026-12-16T11:42:00+08:00', summary: '咨询订单发票开具所需信息。', orderRef: 'ORD-240518', conversationId: 'conv-demo-002', runId: 'run-demo-manual', customerVisibleRecords: [{ at: '2026-12-16T11:42:00+08:00', label: '工单已创建', content: '工单已进入待处理队列。' }], internalRecords: [{ at: '2026-12-16T11:42:30+08:00', label: '等待人工处理', content: '升级请求已记录，等待客服查看。' }] },
  { ticketId: 'ticket-demo-1036', displayTicketNo: 'TK-2026-1036', title: '确认课程有效期', category: '课程咨询', priority: 'low', priorityLabel: '低', status: 'resolved', statusLabel: '已解决', createdAt: '2026-12-10T14:05:00+08:00', updatedAt: '2026-12-10T16:12:00+08:00', summary: '核实购买课程的回放有效期。', orderRef: 'ORD-240518', conversationId: 'conv-demo-001', runId: 'run-demo-normal', customerVisibleRecords: [{ at: '2026-12-10T14:05:00+08:00', label: '工单已创建', content: '已收到你的课程咨询。' }, { at: '2026-12-10T16:12:00+08:00', label: '已解决', content: '已说明课程回放有效期为开课后 180 天。' }], internalRecords: [] },
  { ticketId: 'ticket-demo-1029', displayTicketNo: 'TK-2026-1029', title: '重复提交的咨询记录', category: '其他', priority: 'normal', priorityLabel: '普通', status: 'closed', statusLabel: '已关闭', createdAt: '2026-12-02T10:10:00+08:00', updatedAt: '2026-12-03T08:30:00+08:00', summary: '该咨询与已有工单重复，已合并记录。', conversationId: 'conv-demo-001', runId: 'run-demo-retry', customerVisibleRecords: [{ at: '2026-12-02T10:10:00+08:00', label: '工单已创建', content: '客服已收到咨询。' }, { at: '2026-12-03T08:30:00+08:00', label: '已关闭', content: '重复咨询已合并至已有工单。' }], internalRecords: [] },
]

// 运行轨迹只保存业务阶段和脱敏摘要，不包含模型隐藏推理内容。
export const runs = {
  'run-demo-normal': { runId: 'run-demo-normal', status: 'succeeded', statusLabel: '已完成', startedAt: '2026-12-18T09:30:00+08:00', finishedAt: '2026-12-18T09:30:01+08:00', ticketId: 'ticket-demo-1048', summary: '完成课程知识检索与服务信息汇总。', events: [{ eventId: 'e-1', displayLabel: 'Supervisor · 请求分类', actor: 'Supervisor', eventType: 'routing', status: 'succeeded', startedAt: '2026-12-18T09:30:00+08:00', finishedAt: '2026-12-18T09:30:00.110+08:00', durationMs: 110, publicSummary: '识别为课程规则咨询，选择知识检索路径。' }, { eventId: 'e-2', displayLabel: 'Knowledge Agent · 检索知识', actor: 'Knowledge Agent', eventType: 'agent', status: 'succeeded', startedAt: '2026-12-18T09:30:00.110+08:00', finishedAt: '2026-12-18T09:30:00.530+08:00', durationMs: 420, publicSummary: '找到 1 条可信来源，主题为课程回放有效期。' }, { eventId: 'e-3', displayLabel: '知识检索工具', actor: 'Knowledge Search Tool', eventType: 'tool', status: 'succeeded', startedAt: '2026-12-18T09:30:00.210+08:00', finishedAt: '2026-12-18T09:30:00.480+08:00', durationMs: 270, publicSummary: '检索完成，未暴露内部参数。' }, { eventId: 'e-4', displayLabel: '汇总答复', actor: 'Supervisor', eventType: 'workflow', status: 'succeeded', startedAt: '2026-12-18T09:30:00.530+08:00', finishedAt: '2026-12-18T09:30:01+08:00', durationMs: 470, publicSummary: '答复已关联知识来源并返回用户。' }] },
  'run-demo-retry': { runId: 'run-demo-retry', status: 'failed', statusLabel: '可重试失败', startedAt: '2026-12-18T10:12:00+08:00', finishedAt: '2026-12-18T10:12:03+08:00', errorCode: 'UPSTREAM_TIMEOUT', summary: '只读知识检索超时，可在服务恢复后重试。', events: [{ eventId: 'e-5', displayLabel: 'Supervisor · 请求分类', actor: 'Supervisor', eventType: 'routing', status: 'succeeded', startedAt: '2026-12-18T10:12:00+08:00', finishedAt: '2026-12-18T10:12:00.150+08:00', durationMs: 150, publicSummary: '识别为知识咨询。' }, { eventId: 'e-6', displayLabel: 'Knowledge Agent · 检索知识', actor: 'Knowledge Agent', eventType: 'agent', status: 'failed', startedAt: '2026-12-18T10:12:00.150+08:00', finishedAt: '2026-12-18T10:12:03+08:00', durationMs: 2850, publicSummary: '检索服务响应超时；该读取操作允许有限重试。' }] },
  'run-demo-manual': { runId: 'run-demo-manual', status: 'waiting_human', statusLabel: '等待人工处理', startedAt: '2026-12-18T11:05:00+08:00', finishedAt: '2026-12-18T11:05:02+08:00', ticketId: 'ticket-demo-1042', summary: '自动处理未获得充分依据，已生成升级记录。', events: [{ eventId: 'e-7', displayLabel: 'Supervisor · 请求分类', actor: 'Supervisor', eventType: 'routing', status: 'succeeded', startedAt: '2026-12-18T11:05:00+08:00', finishedAt: '2026-12-18T11:05:00.120+08:00', durationMs: 120, publicSummary: '识别为需要人工核验的业务咨询。' }, { eventId: 'e-8', displayLabel: '人工升级登记', actor: 'Workflow', eventType: 'workflow', status: 'waiting_human', startedAt: '2026-12-18T11:05:00.120+08:00', finishedAt: '2026-12-18T11:05:02+08:00', durationMs: 1880, publicSummary: '升级请求已登记，当前等待人工处理。' }] },
}
