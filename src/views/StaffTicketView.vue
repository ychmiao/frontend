<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { identity } from '../data/identity'
import { api, normalizeError } from '../api/mockApi'
import { formatDate } from '../data/format'
import PageHeading from '../components/PageHeading.vue'
import StatePanel from '../components/StatePanel.vue'
import StatusTag from '../components/StatusTag.vue'
import TimelineList from '../components/TimelineList.vue'

const route = useRoute()
const ticket = ref(null)
const loading = ref(false)
const saving = ref(false)
const error = ref(null)
const saveError = ref('')
const targetStatus = ref('')
const note = ref('')
const successText = ref('')
const options = computed(() => ticket.value?.allowedNextStatuses || [])

// 详情刷新后从接口获取工单和 allowedNextStatuses，页面只展示可选操作。
async function load() {
  loading.value = true; error.value = null; ticket.value = null
  try {
    ticket.value = (await api.getStaffTicket(route.params.ticketId)).data
    targetStatus.value = options.value[0]?.value || ''
  }
  catch (err) { error.value = normalizeError(err) }
  finally { loading.value = false }
}
async function updateStatus() {
  saveError.value = ''; successText.value = ''
  if (!targetStatus.value) { saveError.value = '请选择目标状态。'; return }
  if (note.value.length > 300) { saveError.value = '处理备注不能超过 300 个字。'; return }
  if (saving.value) return
  // saving 同时用于按钮禁用和重复提交保护；状态合法性仍由 API 校验。
  saving.value = true
  try {
    ticket.value = (
      await api.updateTicketStatus(
        ticket.value.ticketId,
        targetStatus.value,
        note.value.trim(),
      )
    ).data
    successText.value = `工单状态已更新为“${ticket.value.statusLabel}”。`
    targetStatus.value = options.value[0]?.value || ''
    note.value = ''
  }
  catch (err) { saveError.value = normalizeError(err).message }
  finally { saving.value = false }
}
watch(() => route.params.ticketId, load)
watch(() => identity.role, load)
onMounted(load)
</script>

<template>
  <PageHeading eyebrow="STAFF CASE" title="工单处理详情" description="结合用户问题、业务摘要和处理记录完成状态更新。">
    <RouterLink class="button button-secondary" to="/staff/queue">← 返回处理队列
    </RouterLink>
  </PageHeading>
  <StatePanel v-if="loading" loading title="正在载入工单" description="正在读取模拟接口数据" />
  <StatePanel
    v-else-if="error?.errorCode === 'FORBIDDEN'"
    icon="⌑"
    title="当前身份无权访问"
    :description="error.message"
  >
    <template #default>
      <p class="permission-hint">请切换到客服演示身份。身份切换仅用于展示，不构成真实权限控制。
      </p>
    </template>
  </StatePanel>
  <StatePanel
    v-else-if="error"
    icon="!"
    title="无法载入工单"
    :description="error.message"
    action-label="重新加载"
    @action="load"
  />
  <template v-else-if="ticket">
    <section class="staff-ticket-banner content-card">
      <div>
        <div class="ticket-number">
          {{ ticket.displayTicketNo }}
          <span class="divider-dot">·</span>
          更新于 {{ formatDate(ticket.updatedAt) }}
        </div>
        <h2>{{ ticket.title }}
        </h2>
        <div class="overview-badges">
          <StatusTag :status="ticket.status" :label="ticket.statusLabel" />
          <span class="meta-chip">{{ ticket.category }}</span>
          <span class="priority-label" :class="`priority-${ticket.priority}`">
            <i></i>{{ ticket.priorityLabel }}优先级</span>
        </div>
      </div>
      <RouterLink v-if="ticket.run" class="button button-secondary" :to="`/staff/runs/${ticket.run.runId}`">查看工作流轨迹 ↗
      </RouterLink>
    </section>
    <div class="staff-detail-grid">
      <div class="staff-detail-main">
        <section class="content-card detail-section">
          <div class="section-title">
            <div>
              <span class="section-icon customer-icon">?</span>
              <div>
                <h3>用户问题
                </h3>
                <p>原始服务请求摘要
                </p>
              </div>
            </div>
          </div>
          <div class="question-quote">{{ ticket.userQuestion }}
          </div>
          <div class="ai-summary">
            <div class="ai-summary-label">
              <span>✳</span>
              <strong>AI 生成的处理摘要</strong>
              <em>模拟内容</em>
            </div>
            <p>{{ ticket.aiSummary }}
            </p>
          </div>
        </section>
        <div class="linked-results-grid">
          <section class="content-card mini-result-card">
            <div class="section-title">
              <div>
                <span class="section-icon">▧</span>
                <div>
                  <h3>关联知识
                  </h3>
                  <p>可核对的业务依据
                  </p>
                </div>
              </div>
            </div>
            <div v-if="ticket.linkedKnowledge" class="knowledge-link-result">
              <strong>{{ ticket.linkedKnowledge.documentTitle }}</strong>
              <span>{{ ticket.linkedKnowledge.sectionTitle }}</span>
              <p>{{ ticket.linkedKnowledge.excerpt }}
              </p>
            </div>
            <div v-else class="muted-copy">暂无关联知识来源
            </div>
          </section>
          <section class="content-card mini-result-card">
            <div class="section-title">
              <div>
                <span class="section-icon">▣</span>
                <div>
                  <h3>关联订单
                  </h3>
                  <p>仅展示必要摘要
                  </p>
                </div>
              </div>
            </div>
            <div v-if="ticket.linkedOrder" class="linked-order">
              <div>
                <span>订单编号</span>
                <strong>{{ ticket.linkedOrder.displayOrderNo }}</strong>
              </div>
              <div>
                <span>商品</span>
                <strong>{{ ticket.linkedOrder.itemName }}</strong>
              </div>
              <div>
                <span>状态</span>
                <StatusTag :status="ticket.linkedOrder.status" :label="ticket.linkedOrder.statusLabel" />
              </div>
            </div>
            <div v-else class="muted-copy">此工单没有关联订单
            </div>
          </section>
        </div>
        <section class="content-card detail-section">
          <div class="section-title">
            <div>
              <span class="section-icon customer-icon">✓</span>
              <div>
                <h3>客户可见记录
                </h3>
                <p>用户可在工单详情中查看
                </p>
              </div>
            </div>
          </div>
          <TimelineList :items="ticket.customerVisibleRecords" />
        </section>
        <section class="content-card detail-section internal-section">
          <div class="section-title">
            <div>
              <span class="section-icon internal-icon">⌑</span>
              <div>
                <h3>内部处理记录
                </h3>
                <p>仅客服演示视图可见
                </p>
              </div>
            </div>
            <span class="internal-label">内部</span>
          </div>
          <TimelineList :items="ticket.internalRecords" internal />
        </section>
      </div>
      <aside class="staff-detail-side">
        <section class="content-card status-update-card">
          <div class="side-card-heading">
            <span class="section-icon">↻</span>
            <div>
              <h3>更新工单状态
              </h3>
              <p>模拟合法状态迁移
              </p>
            </div>
          </div>
          <div class="current-status">
            <span>当前状态</span>
            <StatusTag :status="ticket.status" :label="ticket.statusLabel" />
          </div>
          <div v-if="options.length" class="status-form">
            <label class="form-field">
              <span>目标状态 <b>*</b>
              </span>
              <select v-model="targetStatus">
                <option value="" disabled>请选择状态</option>
                <option
                  v-for="option in options"
                  :key="option.value"
                  :value="option.value"
                >{{ option.label }}</option>
              </select>
            </label>
            <label class="form-field">
              <span>处理备注 <small>选填 · 最多 300 字</small>
              </span>
            <textarea v-model="note" rows="3" maxlength="300" placeholder="记录本次处理情况">
            </textarea>
            </label>
            <p v-if="saveError" class="field-error">{{ saveError }}
            </p>
            <p v-if="successText" class="field-success">✓ {{ successText }}
            </p>
            <button
              class="button button-primary button-wide"
              :disabled="saving || !targetStatus"
              @click="updateStatus"
            >
              {{ saving ? '正在提交…' : '确认更新状态' }}
            </button>
          </div>
          <div v-else class="muted-copy status-terminal">当前工单已进入终态，没有可用的后续状态操作。
          </div>
          <div class="status-boundary">
            <span>!</span> 更新结果来自模拟 API；真实系统需由后端校验角色和状态迁移。
          </div>
        </section>
        <section class="content-card side-info-card">
          <h3>记录信息
          </h3>
          <dl class="definition-list">
          <div>
              <dt>创建时间</dt>
              <dd>{{ formatDate(ticket.createdAt) }}</dd>
          </div>
          <div>
              <dt>最近更新</dt>
              <dd>{{ formatDate(ticket.updatedAt) }}</dd>
          </div>
          <div>
              <dt>会话编号</dt>
              <dd>{{ ticket.conversationId || '—' }}</dd>
          </div>
          </dl>
        </section>
      </aside>
    </div>
  </template>
</template>

