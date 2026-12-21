<script setup>
import { onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { identity } from '../data/identity'
import { api, failNextRequest, normalizeError } from '../api/mockApi'
import { formatDate } from '../data/format'
import PageHeading from '../components/PageHeading.vue'
import StatePanel from '../components/StatePanel.vue'
import StatusTag from '../components/StatusTag.vue'

const route = useRoute()
const run = ref(null)
const loading = ref(false)
const error = ref(null)
// 页面仅渲染 API 返回的业务阶段、耗时与 publicSummary 脱敏摘要。
function eventMarker(status) {
  if (status === 'succeeded') return '✓'
  if (status === 'failed') return '!'
  return '…'
}

function eventKind(type) {
  if (type === 'tool') return '工具调用'
  if (type === 'agent') return '专业 Agent'
  if (type === 'routing') return '路由阶段'
  return '工作流阶段'
}

async function load() {
  loading.value = true; error.value = null; run.value = null
  try { run.value = (await api.getRun(route.params.runId)).data }
  catch (err) { error.value = normalizeError(err) }
  finally { loading.value = false }
}
watch(() => route.params.runId, load)
watch(() => identity.role, load)
onMounted(load)
</script>

<template>
  <PageHeading eyebrow="WORKFLOW OBSERVABILITY" title="Agent / 工作流轨迹" description="查看脱敏后的业务阶段、处理结果和执行耗时。">
    <button class="button button-secondary" @click="failNextRequest('run'); load()">模拟加载失败
    </button>
  </PageHeading>
  <StatePanel v-if="loading" loading title="正在载入执行轨迹" description="请稍候" />
  <StatePanel
    v-else-if="error?.errorCode === 'FORBIDDEN'"
    icon="⌑"
    title="当前身份无权访问"
    :description="error.message"
  >
    <template #default>
      <p class="permission-hint">请切换为客服演示身份后查看授权轨迹。
      </p>
    </template>
  </StatePanel>
  <StatePanel
    v-else-if="error"
    icon="!"
    title="执行轨迹暂不可用"
    :description="error.message"
    action-label="重新加载"
    @action="load"
  />
  <template v-else-if="run">
    <section class="run-overview content-card">
      <div class="run-overview-mark">⌁
      </div>
      <div class="run-overview-copy">
        <span>运行实例</span>
        <h2>{{ run.runId }}
        </h2>
        <p>{{ run.summary }}
        </p>
      </div>
      <StatusTag :status="run.status" :label="run.statusLabel" />
    </section>
    <div class="run-stats-grid">
      <div class="run-stat content-card">
        <span>运行状态</span>
        <StatusTag :status="run.status" :label="run.statusLabel" />
        <small>{{ run.errorCode ? `错误类别：${run.errorCode}` : '业务处理结果已记录' }}</small>
      </div>
      <div class="run-stat content-card">
        <span>开始时间</span>
        <strong>{{ formatDate(run.startedAt) }}</strong>
        <small>时间来自模拟事件记录</small>
      </div>
      <div class="run-stat content-card">
        <span>结束时间</span>
        <strong>{{ formatDate(run.finishedAt) }}</strong>
        <small>包含工作流各阶段</small>
      </div>
      <div class="run-stat content-card">
        <span>处理阶段</span>
        <strong>{{ run.events.length }} <small>个事件</small>
        </strong>
        <small>仅展示业务级轨迹</small>
      </div>
    </div>
    <section class="content-card run-timeline-card">
      <div class="section-title run-section-heading">
        <div>
          <span class="section-icon run-icon">⌁</span>
          <div>
            <h3>处理时间线
            </h3>
            <p>Supervisor、专业 Agent、工具调用与工作流阶段
            </p>
          </div>
        </div>
        <span class="privacy-badge">已脱敏</span>
      </div>
      <ol class="run-event-list">
        <li v-for="(event, index) in run.events" :key="event.eventId" class="run-event">
          <div class="run-event-rail">
            <span class="run-event-marker" :class="`event-${event.status}`">
              {{ eventMarker(event.status) }}
            </span>
            <span v-if="index < run.events.length - 1" class="run-event-line"></span>
          </div>
          <article class="run-event-card">
            <div class="run-event-top">
              <div>
                <span class="event-kind">{{ eventKind(event.eventType) }}</span>
                <h4>{{ event.displayLabel }}
                </h4>
              </div>
              <StatusTag :status="event.status" />
            </div>
            <p>{{ event.publicSummary }}
            </p>
            <div class="run-event-footer">
              <span>{{ event.actor }}</span>
              <time>{{ formatDate(event.startedAt) }}</time>
              <span>耗时 {{ event.durationMs }} ms</span>
            </div>
          </article>
        </li>
      </ol>
      <div class="run-privacy-note">
        <span>盾</span>
        <p>此轨迹只包含业务阶段、状态、耗时和脱敏摘要，不展示模型隐藏推理、密钥或敏感参数。
        </p>
      </div>
    </section>
  </template>
</template>

