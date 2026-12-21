import { scenarios, initialConversations, initialMessages, initialOrders, initialTickets, initialHandoffs, runs } from '../data/mockData'
import { identity } from '../data/identity'

// 这个模块模拟后端 API：页面只调用下面的方法，不直接读写模拟数据。
// 换接真实服务时，可在此处改成 fetch 请求，并尽量保持返回字段不变。
const state = {
  // structuredClone 让本次浏览器会话可以安全修改演示记录，不污染初始样例。
  conversations: structuredClone(initialConversations),
  messages: structuredClone(initialMessages),
  orders: structuredClone(initialOrders),
  tickets: structuredClone(initialTickets),
  handoffs: structuredClone(initialHandoffs),
  nextFailures: new Set(),
  nextEmpty: new Set(),
  submittedDrafts: new Map(),
}

// 延时模拟网络往返，让页面的加载中/处理中状态可以被观察到。
const wait = (ms = 360) => new Promise((resolve) => window.setTimeout(resolve, ms))
const copy = (value) => structuredClone(value)
const id = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
const ticketTransitions = {
  waiting: [{ value: 'in_progress', label: '标记为处理中' }, { value: 'rejected', label: '拒绝请求' }],
  in_progress: [{ value: 'resolved', label: '标记为已解决' }, { value: 'waiting', label: '退回待处理' }],
  resolved: [{ value: 'closed', label: '关闭工单' }, { value: 'in_progress', label: '重新打开处理中' }],
}

// 模拟接口统一用 data 包业务结果，并附带 requestId，贴近未来 HTTP 响应结构。
function envelope(data) {
  return { data, requestId: id('req-demo') }
}

function apiError(code, message, retryable = false, status = 503) {
  const error = new Error(message)
  error.response = { errorCode: code, message, retryable, requestId: id('req-demo'), status }
  return error
}

function maybeFail(endpoint) {
  if (!state.nextFailures.has(endpoint)) return
  state.nextFailures.delete(endpoint)
  throw apiError('DEMO_SERVICE_UNAVAILABLE', '模拟接口暂时不可用，请稍后重试。', true)
}

// 让界面下一次调用指定接口时展示可重试的失败状态。
export function failNextRequest(endpoint) {
  state.nextFailures.add(endpoint)
}

export function emptyNextResponse(endpoint) {
  state.nextEmpty.add(endpoint)
}

export const normalizeError = (error) => error.response || {
  errorCode: 'UNEXPECTED_ERROR', message: '请求暂时未能完成，请稍后重试。', retryable: true,
}

export const api = {
  // 下面这些方法对应页面需要的业务操作；页面不关心数据来自模拟还是 HTTP。
  async listScenarios() { await wait(80); return envelope(copy(scenarios)) },

  async listConversations() {
    await wait(260); maybeFail('conversations')
    if (state.nextEmpty.delete('conversations')) return envelope([])
    return envelope(copy([...state.conversations].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))))
  },

  async getMessages(conversationId) {
    await wait(180); maybeFail('messages')
    return envelope(copy(state.messages[conversationId] || []))
  },

  async requestHandoff(conversationId, reason = '用户请求人工处理', summary = '') {
    await wait(420)
    const conversation = state.conversations.find((item) => item.conversationId === conversationId)
    if (!conversation) throw apiError('CONVERSATION_NOT_FOUND', '会话不存在，请刷新后重试。', false, 404)
    // 同一会话已有未结束的升级请求时复用它，避免重复创建。
    let handoff = state.handoffs.find((item) => item.conversationId === conversationId && ['waiting', 'accepted'].includes(item.status))
    const duplicate = Boolean(handoff)
    if (!handoff) {
      const linkedTicket = state.tickets.find((ticket) => ticket.conversationId === conversationId && ['waiting', 'in_progress'].includes(ticket.status)) || state.tickets.find((ticket) => ['waiting', 'in_progress'].includes(ticket.status)) || state.tickets[0]
      handoff = { handoffId: id('handoff-demo'), status: 'waiting', statusLabel: '等待人工处理', reason, summary: summary || '用户请求人工协助。', createdAt: new Date().toISOString(), ticketId: linkedTicket?.ticketId, conversationId, runId: linkedTicket?.runId }
      state.handoffs.push(handoff)
    }
    const userMessage = { messageId: id('msg-demo'), conversationId, role: 'user', content: '我希望请求人工处理。', createdAt: new Date().toISOString(), status: 'succeeded' }
    const assistantMessage = { messageId: id('msg-demo'), conversationId, role: 'assistant', content: duplicate ? `该会话已有人工处理请求，当前状态为${handoff.statusLabel}。没有创建重复请求。` : '已登记人工处理请求，当前状态为等待人工处理。此演示未接入实时坐席。', createdAt: new Date().toISOString(), status: 'waiting_human', handoff, stages: [{ displayLabel: '记录人工请求', status: 'succeeded', durationMs: 120 }, { displayLabel: handoff.statusLabel, status: 'waiting_human', durationMs: 0 }] }
    state.messages[conversationId] ||= []
    state.messages[conversationId].push(userMessage, assistantMessage)
    conversation.updatedAt = assistantMessage.createdAt; conversation.status = 'waiting_human'
    return envelope(copy({ userMessage, assistantMessage, duplicate }))
  },

  async createConversation() {
    await wait(120)
    const conversation = { conversationId: id('conv-demo'), title: '新建服务咨询', status: 'succeeded', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
    state.conversations.unshift(conversation)
    state.messages[conversation.conversationId] = []
    return envelope(copy(conversation))
  },

  async sendMessage(conversationId, content) {
    await wait(700)
    const conversation = state.conversations.find((item) => item.conversationId === conversationId)
    if (!conversation) throw apiError('CONVERSATION_NOT_FOUND', '会话不存在，请刷新后重试。', false, 404)
    const userMessage = { messageId: id('msg-demo'), conversationId, role: 'user', content, createdAt: new Date().toISOString(), status: 'succeeded' }
    state.messages[conversationId] ||= []
    state.messages[conversationId].push(userMessage)
    const answer = buildAnswer(content, conversationId)
    const assistant = { messageId: id('msg-demo'), conversationId, role: 'assistant', content: answer.reply, createdAt: new Date().toISOString(), status: answer.status, ...answer }
    state.messages[conversationId].push(assistant)
    conversation.title = conversation.title === '新建服务咨询' ? content.slice(0, 18) : conversation.title
    conversation.updatedAt = assistant.createdAt
    conversation.status = answer.status
    return envelope(copy({ userMessage, assistantMessage: assistant }))
  },

  async confirmDraft(draftId) {
    await wait(500)
    // 记录已确认草稿的结果；重复请求返回原工单，不再创建第二张。
    if (state.submittedDrafts.has(draftId)) return envelope(copy({ ...state.submittedDrafts.get(draftId), duplicate: true }))
    const pending = Object.values(state.messages).flat().find((message) => message.draft?.draftId === draftId)
    if (!pending) throw apiError('DRAFT_NOT_FOUND', '工单草稿已失效或不存在。', false, 404)
    const ticket = { ticketId: id('ticket-demo'), displayTicketNo: `TK-DEMO-${String(state.tickets.length + 1200).padStart(4, '0')}`, title: pending.draft.title, category: pending.draft.category, priority: pending.draft.priority, priorityLabel: pending.draft.priority === 'high' ? '高' : '普通', status: 'waiting', statusLabel: '待处理', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), summary: pending.draft.summary, orderRef: pending.draft.orderRef, conversationId: pending.conversationId, runId: 'run-demo-manual', customerVisibleRecords: [{ at: new Date().toISOString(), label: '工单已创建', content: '客服已收到你的问题，工单进入待处理队列。' }], internalRecords: [] }
    state.tickets.unshift(ticket)
    const result = { draftId, status: 'succeeded', statusLabel: '已确认', ticketId: ticket.ticketId, displayTicketNo: ticket.displayTicketNo, ticketStatus: ticket.statusLabel }
    state.submittedDrafts.set(draftId, result)
    pending.draft.status = 'confirmed'
    pending.ticket = copy(ticket)
    pending.status = 'succeeded'
    pending.content = `工单已创建，编号 ${ticket.displayTicketNo}，当前状态：${ticket.statusLabel}。`
    return envelope(copy(result))
  },

  async cancelDraft(draftId) {
    await wait(300)
    const pending = Object.values(state.messages).flat().find((message) => message.draft?.draftId === draftId)
    if (!pending) throw apiError('DRAFT_NOT_FOUND', '工单草稿已失效或不存在。', false, 404)
    pending.draft.status = 'cancelled'; pending.draft = null; pending.status = 'cancelled'; pending.content = '已取消这份工单草稿。'
    return envelope({ draftId, status: 'cancelled', statusLabel: '已取消' })
  },

  async listTickets(filters = {}) {
    await wait(320); maybeFail('tickets')
    if (state.nextEmpty.delete('tickets')) return envelope({ items: [], total: 0, page: 1, size: 20 })
    let items = state.tickets
    if (filters.status && filters.status !== 'all') items = items.filter((item) => item.status === filters.status)
    // 客户接口只返回客户可见字段，不把内部记录带到客户页面。
    const customerItems = items.map(({ internalRecords, runId, ...ticket }) => ticket)
    return envelope(copy({ items: customerItems, total: customerItems.length, page: 1, size: 20 }))
  },

  async getTicket(ticketId) {
    await wait(220); maybeFail('ticket')
    const ticket = state.tickets.find((item) => item.ticketId === ticketId)
    if (!ticket) throw apiError('TICKET_NOT_FOUND', '没有找到这条工单记录。', false, 404)
    const { internalRecords, runId, ...customerTicket } = ticket
    return envelope(copy(customerTicket))
  },

  async listStaffQueue(filters = {}) {
    await wait(320); maybeFail('queue')
    if (identity.role !== 'staff') throw apiError('FORBIDDEN', '当前演示身份无权查看客服处理队列。', false, 403)
    let items = state.tickets.filter((item) => ['waiting', 'in_progress'].includes(item.status)).map((item) => ({ ...item, queueItemType: 'ticket' }))
    const handoffItems = state.handoffs.filter((item) => ['waiting', 'accepted'].includes(item.status)).map((item) => ({ ticketId: item.ticketId, handoffId: item.handoffId, queueItemType: 'handoff', displayTicketNo: item.handoffId, title: '人工处理请求', category: '人工升级', priority: 'high', priorityLabel: '高', status: item.status === 'waiting' ? 'waiting' : 'in_progress', statusLabel: item.statusLabel, createdAt: item.createdAt, updatedAt: item.acceptedAt || item.createdAt, summary: item.summary, runId: item.runId, conversationId: item.conversationId }))
    items = [...items, ...handoffItems]
    if (filters.status && filters.status !== 'all') items = items.filter((item) => item.status === filters.status)
    if (filters.priority && filters.priority !== 'all') items = items.filter((item) => item.priority === filters.priority)
    return envelope(copy(items))
  },

  async getStaffTicket(ticketId) {
    await wait(220); maybeFail('staff-ticket')
    if (identity.role !== 'staff') throw apiError('FORBIDDEN', '当前演示身份无权查看客服处理详情。', false, 403)
    const ticket = state.tickets.find((item) => item.ticketId === ticketId)
    if (!ticket) throw apiError('TICKET_NOT_FOUND', '没有找到这条工单记录。', false, 404)
    return envelope(copy({ ...staffTicketView(ticket), userQuestion: ticket.summary, aiSummary: '已汇总用户问题、订单摘要和可用知识线索，建议先核对业务记录后回复。', linkedOrder: state.orders[ticket.orderRef] || null, linkedKnowledge: ticket.category === '课程服务' || ticket.category === '课程咨询' ? { documentTitle: '学员服务手册', sectionTitle: '课程服务与回放排查', excerpt: '遇到课程播放问题时，先核对课程状态与有效期，并记录设备和错误提示。' } : null, run: runs[ticket.runId] || runs['run-demo-normal'] }))
  },

  async updateTicketStatus(ticketId, status, note) {
    await wait(450)
    if (identity.role !== 'staff') throw apiError('FORBIDDEN', '当前演示身份无权更新工单状态。', false, 403)
    const ticket = state.tickets.find((item) => item.ticketId === ticketId)
    const labels = { waiting: '待处理', in_progress: '处理中', resolved: '已解决', closed: '已关闭', rejected: '已拒绝' }
    if (!ticket) throw apiError('TICKET_NOT_FOUND', '没有找到这条工单记录。', false, 404)
    // 前端会展示可选迁移；这里仍由模拟 API 再校验一次目标状态是否合法。
    if (!ticketTransitions[ticket.status]?.some((transition) => transition.value === status)) throw apiError('INVALID_STATUS_TRANSITION', '当前状态不支持此变更，请刷新后确认。', false, 409)
    ticket.status = status; ticket.statusLabel = labels[status]; ticket.updatedAt = new Date().toISOString()
    ticket.internalRecords.unshift({ at: ticket.updatedAt, label: `状态更新为${labels[status]}`, content: note || '演示客服更新了处理状态。' })
    ticket.customerVisibleRecords.unshift({ at: ticket.updatedAt, label: labels[status], content: status === 'resolved' ? '问题已处理完成，如仍需协助可继续联系我们。' : `工单状态已更新为${labels[status]}。` })
    for (const handoff of state.handoffs.filter((item) => item.ticketId === ticketId)) {
      if (status === 'in_progress' && handoff.status === 'waiting') { handoff.status = 'accepted'; handoff.statusLabel = '已受理'; handoff.acceptedAt = ticket.updatedAt }
      if (['resolved', 'closed', 'rejected'].includes(status)) { handoff.status = 'resolved'; handoff.statusLabel = '已处理' }
    }
    return envelope(copy(staffTicketView(ticket)))
  },

  async getRun(runId) {
    await wait(220); maybeFail('run')
    if (identity.role !== 'staff') throw apiError('FORBIDDEN', '当前演示身份无权查看工作流轨迹。', false, 403)
    const run = runs[runId]
    if (!run) throw apiError('RUN_NOT_FOUND', '没有找到这条工作流记录。', false, 404)
    return envelope(copy(run))
  },

  async listRunExamples() {
    await wait(140)
    if (identity.role !== 'staff') throw apiError('FORBIDDEN', '当前演示身份无权查看工作流轨迹。', false, 403)
    return envelope(copy(Object.values(runs).map(({ runId, status, statusLabel, summary }) => ({ runId, status, statusLabel, summary }))))
  },
}

function staffTicketView(ticket) {
  // 把当前状态对应的可选下一步随员工详情返回，页面不自行猜测迁移规则。
  return { ...ticket, allowedNextStatuses: copy(ticketTransitions[ticket.status] || []) }
}

// 用固定演示规则构造回答和业务卡片；真实项目中这部分由服务端处理。
function buildAnswer(raw, conversationId) {
  const text = raw.toLowerCase()
  const has = (...terms) => terms.some((term) => text.includes(term.toLowerCase()))
  const baseStages = [
    { displayLabel: '识别请求类型', status: 'succeeded', durationMs: 115 },
    { displayLabel: '调用业务能力', status: 'succeeded', durationMs: 360 },
    { displayLabel: '整理处理结果', status: 'succeeded', durationMs: 210 },
  ]
  if (has('不可重试', '输入校验失败', 'fatal_error')) return { status: 'failed', retryable: false, errorCode: 'VALIDATION_ERROR', content: '这次请求缺少必要信息，暂时无法继续。请补充订单编号或调整描述后再试。', reply: '这次请求缺少必要信息，暂时无法继续。请补充订单编号或调整描述后再试。', stages: baseStages.map((s, i) => ({ ...s, status: i === 1 ? 'failed' : 'succeeded' })) }
  if (has('超时', '可重试', 'retry_error')) return { status: 'failed', retryable: true, errorCode: 'UPSTREAM_TIMEOUT', runId: 'run-demo-retry', reply: '服务响应超时，尚未完成查询。你可以稍后重试；当前没有生成业务变更。', stages: baseStages.map((s, i) => ({ ...s, status: i === 1 ? 'failed' : 'succeeded' })) }
  if (has('人工服务暂不可用', 'handoff_unavailable')) return { status: 'failed', retryable: true, errorCode: 'HANDOFF_UNAVAILABLE', reply: '人工处理服务暂时不可用，本次没有创建升级记录。请稍后重试，或先补充问题信息。', handoff: { handoffId: null, status: 'unavailable', statusLabel: '服务不可用', reason: '升级服务暂时不可用', summary: raw, createdAt: new Date().toISOString() }, stages: baseStages }
  if (has('已受理人工', 'handoff_accepted')) {
    const existing = state.handoffs.find((handoff) => handoff.conversationId === conversationId && ['waiting', 'accepted'].includes(handoff.status))
    if (existing) return { status: 'waiting_human', runId: existing.runId || 'run-demo-manual', reply: `该会话已有人工处理请求，当前状态为${existing.statusLabel}。`, handoff: existing, stages: baseStages }
    const handoff = { handoffId: id('handoff-demo'), status: 'accepted', statusLabel: '已受理', reason: '用户请求人工处理', summary: raw, createdAt: new Date().toISOString(), acceptedAt: new Date().toISOString() }
    const linkedTicket = state.tickets.find((ticket) => ticket.conversationId === conversationId && ['waiting', 'in_progress'].includes(ticket.status)) || state.tickets.find((ticket) => ['waiting', 'in_progress'].includes(ticket.status)) || state.tickets[0]
    Object.assign(handoff, { ticketId: linkedTicket?.ticketId, conversationId: linkedTicket?.conversationId, runId: linkedTicket?.runId })
    state.handoffs.push(handoff)
    return { status: 'waiting_human', runId: 'run-demo-manual', reply: '人工处理请求已受理。当前仅为课程演示状态，不代表已接通实时坐席。', handoff, stages: baseStages }
  }
  if (has('人工', 'handoff')) {
    const existing = state.handoffs.find((handoff) => handoff.conversationId === conversationId && ['waiting', 'accepted'].includes(handoff.status))
    if (existing) return { status: 'waiting_human', runId: existing.runId || 'run-demo-manual', reply: `该会话已有人工处理请求，当前状态为${existing.statusLabel}。`, handoff: existing, stages: baseStages }
    const handoff = { handoffId: id('handoff-demo'), status: 'waiting', statusLabel: '等待人工处理', reason: '用户请求人工处理', summary: raw, createdAt: new Date().toISOString() }
    const linkedTicket = state.tickets.find((ticket) => ticket.conversationId === conversationId && ['waiting', 'in_progress'].includes(ticket.status)) || state.tickets.find((ticket) => ['waiting', 'in_progress'].includes(ticket.status)) || state.tickets[0]
    Object.assign(handoff, { ticketId: linkedTicket?.ticketId, conversationId: linkedTicket?.conversationId, runId: linkedTicket?.runId })
    state.handoffs.push(handoff)
    return { status: 'waiting_human', runId: 'run-demo-manual', reply: '已登记人工处理请求，当前状态为等待人工处理。此演示未接入实时坐席。', handoff, stages: [...baseStages.slice(0, 2), { displayLabel: '等待人工处理', status: 'waiting_human', durationMs: 0 }] }
  }
  if (has('工单', '无法播放', '售后', 'draft')) {
    const draft = { draftId: id('draft-demo'), title: has('发票') ? '订单发票开具咨询' : '课程服务问题协助', category: has('订单') || has('发票') ? '订单与支付' : '课程服务', priority: 'normal', summary: raw, orderRef: has('ORD-240518') ? 'ORD-240518' : null, expiresAt: new Date(Date.now() + 48 * 3600_000).toISOString(), status: 'pending_confirmation' }
    return { status: 'waiting_approval', reply: '我已整理工单草稿，请核对标题和问题摘要。只有确认后才会创建正式工单。', draft, stages: [...baseStages.slice(0, 2), { displayLabel: '等待用户确认', status: 'waiting_approval', durationMs: 0 }] }
  }
  const orderRef = raw.match(/ORD-[A-Z0-9-]+/i)?.[0]?.toUpperCase()
  const wantsOrder = Boolean(orderRef) || has('订单', 'order')
  const wantsKnowledge = has('课程', '回放', '规则', '有效期', '知识')
  const order = wantsOrder ? resolveOrder(orderRef || 'ORD-240518') : null
  let reply = '我还没有足够的信息判断你的问题。可以补充课程名称、订单编号或希望客服协助的内容。'
  let sources = []
  let status = 'needs_input'
  if (wantsKnowledge && has('明年', '全新', '未来', '无来源', 'no_source')) {
    reply = '暂未找到可支持该答复的可信资料。我不会推测未发布的课程安排，你可以补充问题或请求人工处理。'
    status = 'succeeded'
  } else if (wantsKnowledge) {
    reply = '课程回放自开课之日起 180 天内可观看，有效期内可以重复播放。你可以在课程详情页查看剩余时间。'
    sources = [{ sourceId: 'src-demo-1', documentTitle: '学员服务手册', sectionTitle: '课程回放与有效期', excerpt: '课程回放自课程开课之日起 180 天内可观看。有效期内可重复播放，过期后将无法继续访问。' }]
    status = 'succeeded'
  }
  if (order) {
    const orderReply = order.result === 'found' ? `订单 ${order.order.displayOrderNo} 当前状态为${order.order.statusLabel}，商品为「${order.order.itemName}」。` : order.result === 'forbidden' ? '该订单当前不可在此演示身份下查看，请使用本人订单编号查询。' : '没有找到该订单记录，请核对订单编号后重试。'
    reply = wantsKnowledge ? `${reply}\n\n${orderReply}` : orderReply
    status = order.result === 'forbidden' ? 'failed' : 'succeeded'
  }
  if (wantsKnowledge || order) return { status, reply, sources, order: order?.order || null, orderResult: order?.result, errorCode: order?.result === 'forbidden' ? 'FORBIDDEN' : undefined, retryable: false, stages: baseStages }
  return { status, reply, stages: baseStages }
}

function resolveOrder(orderRef) {
  if (orderRef === 'ORD-OTHER-88') return { result: 'forbidden', order: null }
  if (orderRef === 'ORD-000000') return { result: 'not_found', order: null }
  const order = state.orders[orderRef]
  return order ? { result: 'found', order: copy(order) } : { result: 'not_found', order: null }
}
