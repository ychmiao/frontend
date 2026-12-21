<script setup>
import { onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api, normalizeError } from '../api/mockApi'
import { formatDate } from '../data/format'
import PageHeading from '../components/PageHeading.vue'
import StatePanel from '../components/StatePanel.vue'
import StatusTag from '../components/StatusTag.vue'
import TimelineList from '../components/TimelineList.vue'

const route = useRoute()
const ticket = ref(null)
const loading = ref(false)
const error = ref(null)
async function load() {
  loading.value = true; error.value = null; ticket.value = null
  try { ticket.value = (await api.getTicket(route.params.ticketId)).data }
  catch (err) { error.value = normalizeError(err) }
  finally { loading.value = false }
}
// 客户详情使用客户接口；接口响应不包含员工内部处理记录。
watch(() => route.params.ticketId, load)
onMounted(load)
</script>

<template>
  <PageHeading eyebrow="SERVICE RECORD" title="工单详情" description="查看工单状态和面向你的处理记录。">
    <RouterLink class="button button-secondary" to="/service/tickets">← 返回工单列表
    </RouterLink>
  </PageHeading>
  <StatePanel v-if="loading" loading title="正在加载工单详情" description="请稍候" />
  <StatePanel
    v-else-if="error"
    icon="!"
    title="暂时无法查看工单"
    :description="error.message"
    action-label="重新加载"
    @action="load"
  />
  <template v-else-if="ticket">
    <section class="ticket-overview content-card">
      <div class="ticket-overview-main">
        <div class="ticket-number">
          {{ ticket.displayTicketNo }}
          <span class="divider-dot">·</span>
          创建于 {{ formatDate(ticket.createdAt) }}
        </div>
        <h2>{{ ticket.title }}
        </h2>
        <p>{{ ticket.summary }}
        </p>
        <div class="overview-badges">
          <StatusTag :status="ticket.status" :label="ticket.statusLabel" />
          <span class="meta-chip">{{ ticket.category }}</span>
          <span class="priority-label" :class="`priority-${ticket.priority}`">
            <i></i>{{ ticket.priorityLabel }}优先级</span>
        </div>
      </div>
      <div class="ticket-progress-box">
        <span>当前进度</span>
        <StatusTag :status="ticket.status" :label="ticket.statusLabel" />
        <small>最近更新 {{ formatDate(ticket.updatedAt) }}</small>
      </div>
    </section>
    <div class="detail-grid">
      <section class="content-card detail-section">
        <div class="section-title">
          <div>
            <span class="section-icon customer-icon">✓</span>
            <div>
              <h3>处理记录
              </h3>
              <p>这些内容对你可见
              </p>
            </div>
          </div>
        </div>
        <TimelineList :items="ticket.customerVisibleRecords" />
      </section>
      <aside class="content-card detail-aside">
        <div class="aside-heading">
          <span class="section-icon">▧</span>
          <h3>工单信息
          </h3>
        </div>
        <dl class="definition-list">
        <div>
            <dt>工单编号</dt>
            <dd>{{ ticket.displayTicketNo }}</dd>
        </div>
        <div>
            <dt>服务分类</dt>
            <dd>{{ ticket.category }}</dd>
        </div>
        <div>
            <dt>优先级</dt>
            <dd>{{ ticket.priorityLabel }}</dd>
        </div>
        <div>
            <dt>创建时间</dt>
            <dd>{{ formatDate(ticket.createdAt) }}</dd>
        </div>
        <div v-if="ticket.orderRef">
            <dt>关联订单</dt>
            <dd>{{ ticket.orderRef }}</dd>
        </div>
        </dl>
        <div class="privacy-note">
          <span>盾</span>
          <p>此处只展示客户可见记录。内部处理信息仅向授权的演示客服视图提供。
          </p>
        </div>
        <RouterLink v-if="ticket.conversationId" class="related-link" to="/service/chat">查看相关服务会话 <span>↗</span>
        </RouterLink>
      </aside>
    </div>
  </template>
</template>

