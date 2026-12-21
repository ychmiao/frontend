<script setup>
import { onMounted, ref, watch } from 'vue'
import { api, emptyNextResponse, failNextRequest, normalizeError } from '../api/mockApi'
import { formatDate } from '../data/format'
import PageHeading from '../components/PageHeading.vue'
import StatePanel from '../components/StatePanel.vue'
import StatusTag from '../components/StatusTag.vue'

const items = ref([])
const loading = ref(false)
const error = ref(null)
const filter = ref('all')
const filters = [
  { value: 'all', label: '全部工单' },
  { value: 'waiting', label: '待处理' },
  { value: 'in_progress', label: '处理中' },
  { value: 'resolved', label: '已解决' },
  { value: 'closed', label: '已关闭' },
]

async function load() {
  loading.value = true; error.value = null
  try { items.value = (await api.listTickets({ status: filter.value })).data.items }
  catch (err) { error.value = normalizeError(err) }
  finally { loading.value = false }
}
// 筛选项变化后重新向 API 取列表，页面只负责显示返回结果。
watch(filter, load)
onMounted(load)
</script>

<template>
  <PageHeading eyebrow="MY SERVICE RECORDS" title="我的工单" description="跟进你提交的服务请求与处理进度。">
    <button class="button button-secondary" @click="emptyNextResponse('tickets'); load()">演示空列表
    </button>
    <button class="button button-secondary" @click="failNextRequest('tickets'); load()">模拟加载失败
    </button>
    <RouterLink class="button button-primary" to="/service/chat">＋ 新建服务请求
    </RouterLink>
  </PageHeading>
  <section class="content-card ticket-list-card">
    <div class="card-toolbar">
      <div>
        <strong>工单记录</strong>
        <span class="muted-inline">共 {{ items.length }} 条</span>
      </div>
      <label class="select-label">
        <span>状态筛选</span>
        <select v-model="filter">
          <option v-for="option in filters" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </label>
    </div>
    <StatePanel v-if="loading" loading title="正在加载工单" description="正在从模拟接口读取服务记录" />
    <StatePanel
      v-else-if="error"
      icon="!"
      title="工单列表加载失败"
      :description="error.message"
      action-label="重新加载"
      @action="load"
    />
    <StatePanel v-else-if="!items.length" icon="▤" title="没有符合条件的工单" description="更换状态筛选，或从智能客服提交新的服务请求。">
      <template #default>
        <RouterLink class="button button-secondary button-small" to="/service/chat">前往智能客服
        </RouterLink>
      </template>
    </StatePanel>
    <div v-else class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>工单信息
            </th>
            <th>分类
            </th>
            <th>优先级
            </th>
            <th>状态
            </th>
            <th>创建时间
            </th>
            <th>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in items" :key="item.ticketId">
            <td>
              <RouterLink class="ticket-title-link" :to="`/service/tickets/${item.ticketId}`">
                <strong>{{ item.title }}</strong>
                <small>{{ item.displayTicketNo }}</small>
              </RouterLink>
            </td>
            <td>{{ item.category }}
            </td>
            <td>
              <span class="priority-label" :class="`priority-${item.priority}`">
                <i></i>{{ item.priorityLabel }}</span>
            </td>
            <td>
              <StatusTag :status="item.status" :label="item.statusLabel" />
            </td>
            <td>{{ formatDate(item.createdAt) }}
            </td>
            <td>
              <RouterLink class="table-link" :to="`/service/tickets/${item.ticketId}`">查看详情 <span>→</span>
              </RouterLink>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div v-if="!loading && !error && items.length" class="table-foot">
      <span>演示数据 · 列表由模拟 API 返回</span>
      <span>显示 {{ items.length }} 条记录</span>
    </div>
  </section>
</template>

