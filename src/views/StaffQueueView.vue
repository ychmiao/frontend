<script setup>
import { onMounted, ref, watch } from 'vue'
import { identity } from '../data/identity'
import { api, failNextRequest, normalizeError } from '../api/mockApi'
import { formatDate, relativeTime } from '../data/format'
import PageHeading from '../components/PageHeading.vue'
import StatePanel from '../components/StatePanel.vue'
import StatusTag from '../components/StatusTag.vue'

const items = ref([])
const loading = ref(false)
const error = ref(null)
const demoRuns = ref([])
const runError = ref(null)
const status = ref('all')
const priority = ref('all')
// 状态和优先级作为筛选参数交给 API，筛选结果仍由数据层返回。
async function load() {
  loading.value = true; error.value = null
  try { items.value = (await api.listStaffQueue({ status: status.value, priority: priority.value })).data }
  catch (err) { error.value = normalizeError(err) }
  finally { loading.value = false }
}
async function loadRunExamples() {
  runError.value = null
  try { demoRuns.value = (await api.listRunExamples()).data }
  catch (err) { runError.value = normalizeError(err) }
}
watch([status, priority], load)
watch(() => identity.role, () => { load(); loadRunExamples() })
onMounted(() => { load(); loadRunExamples() })
</script>

<template>
  <PageHeading eyebrow="STAFF WORKSPACE" title="客服处理队列" description="查看等待人工处理的请求与工单，并按优先级安排跟进。">
    <button class="button button-secondary" @click="failNextRequest('queue'); load()">模拟加载失败
    </button>
    <span class="queue-count">
      <b>{{ items.length }}</b> 项待处理</span>
  </PageHeading>
  <section class="content-card queue-card">
    <div class="queue-toolbar">
      <div class="queue-intro">
        <strong>待处理任务</strong>
        <span>工单状态和优先级来自模拟接口</span>
      </div>
      <div class="filters-row">
        <label class="select-label">
          <span>状态</span>
          <select v-model="status">
            <option value="all">全部状态</option>
            <option value="waiting">待处理</option>
            <option value="in_progress">处理中</option>
          </select>
        </label>
        <label class="select-label">
          <span>优先级</span>
          <select v-model="priority">
            <option value="all">全部级别</option>
            <option value="high">高</option>
            <option value="normal">普通</option>
            <option value="low">低</option>
          </select>
        </label>
      </div>
    </div>
    <StatePanel v-if="loading" loading title="正在载入处理队列" description="请稍候" />
    <StatePanel
      v-else-if="error?.errorCode === 'FORBIDDEN'"
      icon="⌑"
      title="当前身份无权访问"
      :description="error.message"
    >
      <template #default>
        <p class="permission-hint">请在右上角将演示身份切换为“客服视图”。这是界面演示切换，不代表真实安全认证。
        </p>
      </template>
    </StatePanel>
    <StatePanel
      v-else-if="error"
      icon="!"
      title="处理队列暂不可用"
      :description="error.message"
      action-label="重新加载"
      @action="load"
    />
    <StatePanel v-else-if="!items.length" icon="✓" title="当前没有待处理任务" description="你可以调整筛选条件，或稍后重新查看。" />
    <div v-else class="queue-list">
      <article v-for="item in items" :key="item.handoffId || item.ticketId" class="queue-row">
        <div class="queue-priority-mark" :class="`mark-${item.priority}`">
        </div>
        <div class="queue-main">
          <div class="queue-title-row">
            <RouterLink :to="`/staff/tickets/${item.ticketId}`">
              <strong>{{ item.title }}</strong>
            </RouterLink>
            <span v-if="item.queueItemType === 'handoff'" class="queue-kind">人工请求</span>
            <StatusTag :status="item.status" :label="item.statusLabel" />
          </div>
          <p>{{ item.summary }}
          </p>
          <div class="queue-metadata">
            <span>{{ item.displayTicketNo }}</span>
            <span>{{ item.category }}</span>
            <span>优先级：{{ item.priorityLabel }}</span>
            <span>创建于 {{ formatDate(item.createdAt) }}</span>
          </div>
        </div>
        <div class="queue-updated">
          <small>最近更新</small>
          <strong>{{ relativeTime(item.updatedAt) }}</strong>
          <RouterLink :to="`/staff/tickets/${item.ticketId}`" class="button button-secondary button-small">处理工单 →
          </RouterLink>
        </div>
      </article>
    </div>
    <div v-if="!loading && !error && items.length" class="table-foot">
      <span>仅展示待处理与处理中记录</span>
      <span>演示队列 · 非真实客服数据</span>
    </div>
  </section>
  <section v-if="!runError && demoRuns.length" class="run-shortcuts">
    <div>
      <span class="eyebrow">OBSERVABILITY DEMOS</span>
      <strong>工作流轨迹演示</strong>
    </div>
    <RouterLink
      v-for="run in demoRuns"
      :key="run.runId"
      :to="`/staff/runs/${run.runId}`"
      class="run-shortcut-link"
    >
      <span>
        <strong>{{ run.statusLabel }}</strong>
        <small>{{ run.summary }}</small>
      </span>
      <StatusTag :status="run.status" :label="run.statusLabel" />
      <b>→</b>
    </RouterLink>
  </section>
  <section class="queue-footnote">
    <span class="note-icon">i</span>
    <p>
      <strong>人工处理边界</strong> 页面用于演示工单状态流转，不提供坐席分配、实时转接或在线客服连接。
    </p>
  </section>
</template>

