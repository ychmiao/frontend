<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { api, emptyNextResponse, failNextRequest, normalizeError } from '../api/mockApi'
import { formatDate, relativeTime } from '../data/format'
import PageHeading from '../components/PageHeading.vue'
import StatePanel from '../components/StatePanel.vue'
import StatusTag from '../components/StatusTag.vue'

// ref 创建响应式数据：脚本中通过 .value 读写，模板中会自动解包。
const conversations = ref([])
const messages = ref([])
const scenarios = ref([])
const selectedId = ref('')
const loadingConversations = ref(false)
const loadingMessages = ref(false)
const conversationError = ref(null)
const messageError = ref(null)
const sending = ref(false)
const actionBusy = ref('')
const draft = ref('')
const validation = ref('')
const expandedSources = ref({})
const duplicateNotices = ref({})
const chatScroll = ref(null)
// computed 根据选中的会话 ID 派生当前会话，不需要另存一份重复状态。
const selectedConversation = computed(() =>
  conversations.value.find(
    (item) => item.conversationId === selectedId.value,
  ),
)

// 加载会话列表；接口返回的数据进入 ref 后，Vue 会自动刷新对应模板。
async function loadConversations(selectFirst = true) {
  loadingConversations.value = true; conversationError.value = null
  try {
    const response = await api.listConversations()
    conversations.value = response.data
    if (
      selectFirst &&
      (!selectedId.value ||
        !conversations.value.some(
          (item) => item.conversationId === selectedId.value,
        ))
    ) {
      selectedId.value = conversations.value[0]?.conversationId || ''
    }
    if (!conversations.value.length) { selectedId.value = ''; messages.value = [] }
  } catch (error) { conversationError.value = normalizeError(error) }
  finally { loadingConversations.value = false }
}

async function loadMessages(conversationId = selectedId.value) {
  if (!conversationId) { messages.value = []; return }
  loadingMessages.value = true; messageError.value = null
  try { messages.value = (await api.getMessages(conversationId)).data; await scrollToBottom() }
  catch (error) { messageError.value = normalizeError(error) }
  finally { loadingMessages.value = false }
}

async function selectConversation(conversationId) {
  selectedId.value = conversationId
  await loadMessages(conversationId)
}

async function newConversation() {
  const result = await api.createConversation()
  conversationError.value = null
  conversations.value.unshift(result.data)
  selectedId.value = result.data.conversationId
  messages.value = []
  await nextTick()
}

async function chooseScenario(scenario) {
  draft.value = scenario.prompt
  await sendMessage()
}

async function sendMessage() {
  const text = draft.value.trim()
  validation.value = ''
  if (!text) { validation.value = '请输入问题，或从下方选择一个演示场景。'; return }
  if (text.length > 500) { validation.value = '问题不能超过 500 个字。'; return }
  if (sending.value || !selectedId.value) return
  sending.value = true
  const pendingText = text
  draft.value = ''
  try {
    const result = await api.sendMessage(selectedId.value, pendingText)
    messages.value = [...messages.value, result.data.userMessage, result.data.assistantMessage]
    await loadConversations(false)
    await scrollToBottom()
  } catch (error) {
    draft.value = pendingText
    validation.value = normalizeError(error).message
  } finally { sending.value = false }
}

async function handleDraft(message, action) {
  // 确认和取消都会改变业务状态，因此用 actionBusy 锁住按钮防止连点。
  if (actionBusy.value) return
  actionBusy.value = message.draft.draftId
  try {
    if (action === 'confirm') await api.confirmDraft(message.draft.draftId)
    else await api.cancelDraft(message.draft.draftId)
    await loadMessages()
    await loadConversations(false)
  } catch (error) { validation.value = normalizeError(error).message }
  finally { actionBusy.value = '' }
}

async function repeatConfirmDraft(message) {
  const draftId = message.draft.draftId
  if (actionBusy.value) return
  actionBusy.value = draftId
  try {
    const response = await api.confirmDraft(draftId)
    duplicateNotices.value[draftId] = response.data.duplicate
      ? `重复确认已幂等处理，返回原工单 ${response.data.displayTicketNo}。`
      : '确认成功。'
  } catch (error) { validation.value = normalizeError(error).message }
  finally { actionBusy.value = '' }
}

async function requestHuman() {
  // 人工请求只展示接口返回的排队/受理状态，不代表接通了实时坐席。
  if (actionBusy.value || sending.value || !selectedId.value) return
  actionBusy.value = 'handoff'; validation.value = ''
  try {
    const response = await api.requestHandoff(selectedId.value, '用户请求人工处理', messages.value.at(-1)?.content || '')
    messages.value = [...messages.value, response.data.userMessage, response.data.assistantMessage]
    await loadConversations(false); await scrollToBottom()
  } catch (error) { validation.value = normalizeError(error).message }
  finally { actionBusy.value = '' }
}

async function scrollToBottom() {
  await nextTick()
  if (chatScroll.value) chatScroll.value.scrollTop = chatScroll.value.scrollHeight
}

function toggleSources(messageId) { expandedSources.value[messageId] = !expandedSources.value[messageId] }
function retryableMessage(message) { return message.status === 'failed' && message.retryable }
async function retryMessage(message) {
  const index = messages.value.findIndex((item) => item.messageId === message.messageId)
  draft.value = messages.value[index - 1]?.content || '请重试刚才的请求。'
  await sendMessage()
}

function completedStageCount(message) {
  return message.stages.filter((stage) => stage.status === 'succeeded').length
}

function orderResultStatus(result) {
  if (result === 'found') return 'succeeded'
  if (result === 'forbidden') return 'forbidden'
  return 'muted'
}

function orderResultLabel(result) {
  if (result === 'found') return '查询成功'
  if (result === 'forbidden') return '权限不足'
  return '无结果'
}

onMounted(async () => {
  // 页面进入后并行加载演示场景和会话列表，再读取当前会话消息。
  const [scenarioResult] = await Promise.all([api.listScenarios(), loadConversations()])
  scenarios.value = scenarioResult.data
  if (selectedId.value) await loadMessages()
})
</script>

<template>
  <PageHeading eyebrow="CUSTOMER SERVICE" title="智能客服" description="一个入口，处理课程咨询、订单查询和售后请求。" />
  <section class="chat-workspace">
    <aside class="conversation-panel">
      <div class="conversation-head">
        <div>
          <strong>最近会话</strong>
          <span class="count-badge">{{ conversations.length }}</span>
        </div>
        <button class="icon-button" title="新建会话" aria-label="新建会话" @click="newConversation">＋
        </button>
      </div>
      <div class="conversation-tools">
        <span>会话列表</span>
        <div class="conversation-demo-actions">
          <button class="text-button" @click="emptyNextResponse('conversations'); loadConversations()">空列表
          </button>
          <button class="text-button" @click="failNextRequest('conversations'); loadConversations()">加载失败
          </button>
        </div>
      </div>
      <StatePanel
        v-if="conversationError"
        icon="!"
        title="会话列表暂不可用"
        :description="conversationError.message"
        action-label="重新加载"
        @action="loadConversations"
      />
      <StatePanel v-else-if="loadingConversations" loading title="正在加载会话" description="请稍候" />
      <StatePanel v-else-if="!conversations.length" icon="▤" title="还没有会话" description="发起一次咨询后，会话将显示在这里。" />
      <div v-else class="conversation-list">
        <button
          v-for="conversation in conversations"
          :key="conversation.conversationId"
          class="conversation-item"
          :class="{ selected: selectedId === conversation.conversationId }"
          @click="selectConversation(conversation.conversationId)"
        >
          <span class="conversation-icon">✳</span>
          <span class="conversation-copy">
            <strong>{{ conversation.title }}</strong>
            <small>{{ relativeTime(conversation.updatedAt) }}</small>
          </span>
          <StatusTag :status="conversation.status" />
        </button>
      </div>
      <div class="conversation-foot">
        <span class="soft-dot"></span>数据由模拟接口提供
      </div>
    </aside>

    <section class="chat-panel">
      <div class="chat-header">
        <div class="chat-header-icon">✳
        </div>
        <div>
          <strong>{{ selectedConversation?.title || '新的服务咨询' }}</strong>
          <small>
            <span class="online-dot"></span> 智能服务 · 全天可用</small>
        </div>
        <button
          class="human-request"
          :disabled="!selectedId || !!actionBusy || sending"
          @click="requestHuman"
        >
          {{ actionBusy === 'handoff' ? '正在登记…' : '♧ 请求人工' }}
        </button>
        <button class="chat-more" aria-label="会话说明" title="课程演示会话">···
        </button>
      </div>
      <div ref="chatScroll" class="message-scroll">
        <StatePanel
          v-if="messageError"
          icon="!"
          title="消息加载失败"
          :description="messageError.message"
          action-label="重新加载"
          @action="loadMessages"
        />
        <StatePanel v-else-if="loadingMessages" loading title="正在载入消息" description="正在从模拟接口读取会话记录" />
        <div v-else-if="messages.length" class="message-list">
          <div class="date-divider">
            <span>本次服务记录</span>
          </div>
          <article
            v-for="message in messages"
            :key="message.messageId"
            class="message-row"
            :class="message.role === 'user' ? 'from-user' : 'from-assistant'"
          >
            <div v-if="message.role !== 'user'" class="message-avatar assistant-avatar">知
            </div>
            <div class="message-content-wrap">
              <div class="message-author">
                {{ message.role === 'user' ? '我' : '知行客服' }}
                <time>{{ formatDate(message.createdAt) }}</time>
              </div>
              <div class="message-bubble" :class="{ 'user-bubble': message.role === 'user' }">
                <p>{{ message.content }}
                </p>
              </div>
              <div v-if="message.stages?.length" class="stage-summary">
                <div class="stage-summary-head">
                  <span class="stage-check">✓</span>
                  <strong>处理进度</strong>
                  <span class="stage-count">
                    {{ completedStageCount(message) }}/{{ message.stages.length }} 阶段
                  </span>
                </div>
                <div class="stage-pills">
                  <span v-for="stage in message.stages" :key="stage.displayLabel" :class="`stage-${stage.status}`">
                    <i></i>{{ stage.displayLabel }}</span>
                </div>
              </div>
              <div v-if="message.sources?.length" class="source-card">
                <div class="source-card-heading">
                  <span class="source-icon">▧</span>
                  <div>
                    <strong>参考知识来源</strong>
                    <small>{{ message.sources.length }} 条可信资料</small>
                  </div>
                  <button
                    class="text-button"
                    @click="toggleSources(message.messageId)"
                  >
                    {{ expandedSources[message.messageId] ? '收起' : '查看来源' }}
                    <span>{{ expandedSources[message.messageId] ? '⌃' : '⌄' }}</span>
                  </button>
                </div>
                <div v-if="expandedSources[message.messageId]" class="source-details">
                  <article v-for="source in message.sources" :key="source.sourceId">
                    <strong>{{ source.documentTitle }}</strong>
                    <span>{{ source.sectionTitle }}</span>
                    <p>“{{ source.excerpt }}”
                    </p>
                  </article>
                </div>
              </div>
              <div v-if="message.orderResult" class="result-card order-result">
                <div class="result-heading">
                  <span class="result-icon">▣</span>
                  <div>
                    <strong>订单查询结果</strong>
                    <small>仅展示当前任务所需摘要</small>
                  </div>
                  <StatusTag
                    :status="orderResultStatus(message.orderResult)"
                    :label="orderResultLabel(message.orderResult)"
                  />
                </div>
                <div v-if="message.order" class="order-details">
                  <div>
                    <span>订单编号</span>
                    <strong>{{ message.order.displayOrderNo }}</strong>
                  </div>
                  <div>
                    <span>商品</span>
                    <strong>{{ message.order.itemName }}</strong>
                  </div>
                  <div>
                    <span>订单状态</span>
                    <strong>{{ message.order.statusLabel }}</strong>
                  </div>
                  <div>
                    <span>下单时间</span>
                    <strong>{{ formatDate(message.order.createdAt) }}</strong>
                  </div>
                </div>
                <div
                  v-else
                  class="inline-notice"
                  :class="message.orderResult === 'forbidden' ? 'notice-danger' : 'notice-muted'"
                >{{ message.orderResult === 'forbidden' ? '当前身份无权查看该订单。' : '请核对订单编号，暂未查到记录。' }}
                </div>
              </div>
              <div v-if="message.draft" class="draft-card">
                <div class="draft-topline">
                  <div class="draft-title-icon">＋
                  </div>
                  <div>
                    <strong>工单草稿</strong>
                    <small>确认后才会创建正式工单</small>
                  </div>
                  <StatusTag :status="message.draft.status" />
                </div>
                <div class="draft-content">
                  <h3>{{ message.draft.title }}
                  </h3>
                  <div class="draft-tags">
                    <span>{{ message.draft.category }}</span>
                    <span>优先级：{{ message.draft.priority === 'high' ? '高' : '普通' }}</span>
                    <span v-if="message.draft.orderRef">订单 {{ message.draft.orderRef }}</span>
                  </div>
                  <p>{{ message.draft.summary }}
                  </p>
                  <small>草稿有效期至 {{ formatDate(message.draft.expiresAt) }}</small>
                </div>
                <div v-if="message.draft.status === 'pending_confirmation'" class="draft-actions">
                  <button
                    class="button button-primary button-small"
                    :disabled="!!actionBusy"
                    @click="handleDraft(message, 'confirm')"
                  >{{ actionBusy === message.draft.draftId ? '正在确认…' : '确认并创建工单' }}
                  </button>
                  <button
                    class="button button-quiet button-small"
                    :disabled="!!actionBusy"
                    @click="handleDraft(message, 'cancel')"
                  >取消草稿
                  </button>
                </div>
                <div v-else-if="message.ticket" class="draft-created">
                  <span>✓</span> 工单 {{ message.ticket.displayTicketNo }} · {{ message.ticket.statusLabel }}
                  <RouterLink :to="`/service/tickets/${message.ticket.ticketId}`">查看详情 →
                  </RouterLink>
                  <button
                    class="text-button duplicate-demo"
                    :disabled="!!actionBusy"
                    @click="repeatConfirmDraft(message)"
                  >
                    演示重复提交
                  </button>
                  <small
                    v-if="duplicateNotices[message.draft.draftId]"
                    class="duplicate-result"
                  >
                    {{ duplicateNotices[message.draft.draftId] }}
                  </small>
                </div>
                <div v-else-if="message.draft.status === 'confirmed'" class="draft-created">工单已确认并创建。
                </div>
                <div v-else class="muted-copy">工单草稿已取消
                </div>
              </div>
              <div v-if="message.handoff" class="handoff-card">
                <div class="handoff-symbol">↗
                </div>
                <div class="handoff-main">
                  <strong>人工处理请求</strong>
                  <StatusTag :status="message.handoff.status" :label="message.handoff.statusLabel" />
                  <p>{{ message.handoff.reason }}
                  </p>
                  <small>{{ message.handoff.summary }}</small>
                  <div
                    v-if="message.handoff.status === 'waiting' || message.handoff.status === 'accepted'"
                    class="handoff-boundary"
                  >演示请求状态 · 未接入实时坐席
                  </div>
                </div>
              </div>
              <div
                v-if="message.status === 'failed'"
                class="inline-notice"
                :class="message.retryable ? 'notice-warning' : 'notice-danger'"
              >
                <div>
                  <strong>{{ message.retryable ? '可以重试' : '需要补充或修改信息' }}</strong>
                  <p>{{ message.retryable ? '此请求未完成，重试不会重复创建工单。' : '当前错误不适合自动重试，请先检查请求内容。' }}
                  </p>
                </div>
                <button
                  v-if="retryableMessage(message)"
                  class="button button-secondary button-small"
                  @click="retryMessage(message)"
                >重试
                </button>
              </div>
            </div>
            <div v-if="message.role === 'user'" class="message-avatar user-avatar">学
            </div>
          </article>
          <div v-if="sending" class="message-row from-assistant">
            <div class="message-avatar assistant-avatar">知
            </div>
            <div class="message-content-wrap">
              <div class="message-author">知行客服 <span class="live-processing">处理中</span>
              </div>
              <div class="processing-bubble">
                <span class="typing-dots">
                  <i></i>
                    <i></i>
                      <i></i>
                </span>
                <span>正在梳理你的问题并查询相关信息…</span>
              </div>
            </div>
          </div>
        </div>
        <div v-else class="welcome-state">
          <div class="welcome-art">
            <div class="art-orbit orbit-one">
            </div>
            <div class="art-orbit orbit-two">
            </div>
            <div class="art-core">✳
            </div>
            <span class="art-spark spark-a">✦</span>
            <span class="art-spark spark-b">·</span>
          </div>
          <span class="welcome-kicker">HELLO, THERE</span>
          <h2>你好，有什么可以帮你？
          </h2>
          <p>你可以咨询课程规则、查询本人订单，或让我们整理一份售后工单草稿。
          </p>
          <div class="suggestion-heading">
            <span>试试这些演示场景</span>
            <span>点击即可发送</span>
          </div>
          <div class="scenario-grid">
            <button
              v-for="scenario in scenarios"
              :key="scenario.id"
              class="scenario-chip"
              :disabled="sending"
              @click="chooseScenario(scenario)"
            >
              <span>{{ scenario.group }}</span>
              <strong>{{ scenario.label }}</strong>
              <i>↗</i>
            </button>
          </div>
        </div>
      </div>
      <div class="composer-area">
        <div v-if="validation" class="composer-validation" role="alert">{{ validation }}
        </div>
        <form class="composer" @submit.prevent="sendMessage">
          <textarea
            v-model="draft"
            :disabled="sending || !!actionBusy || !selectedId"
            rows="1"
            maxlength="500"
            aria-label="输入客服问题"
            placeholder="输入你的问题…"
            @keydown.enter.exact.prevent="sendMessage"
          >
          </textarea>
          <div class="composer-bottom">
            <div class="composer-hints">
              <span class="composer-lock">♧</span>
              <span>请勿输入密码、支付凭证等敏感信息</span>
              <span class="char-count">{{ draft.length }}/500</span>
            </div>
            <button
              class="send-button"
              type="submit"
              :disabled="sending || !!actionBusy || !selectedId || !draft.trim()"
              :aria-label="sending ? '正在发送' : '发送消息'"
            >{{ sending ? '◌' : '↑' }}<span>{{ sending ? '发送中' : '发送' }}</span>
            </button>
          </div>
        </form>
        <div class="composer-disclaimer">智能回复仅用于课程演示，请以实际服务信息为准。
        </div>
      </div>
    </section>
  </section>
</template>

