<script setup>
import { computed } from 'vue'

const props = defineProps({ status: { type: String, default: '' }, label: { type: String, default: '' } })

// 状态文字始终保留；颜色只作辅助，避免用户必须靠颜色判断状态。
const styleName = computed(() => ({
  succeeded: 'success', resolved: 'success', confirmed: 'success', accepted: 'success',
  waiting: 'warning', waiting_approval: 'warning', queued: 'warning', needs_input: 'warning',
  in_progress: 'info', running: 'info', sending: 'info', retry_wait: 'info',
  failed: 'danger', unavailable: 'danger', rejected: 'danger', forbidden: 'danger',
  cancelled: 'muted', closed: 'muted', skipped: 'muted',
  waiting_human: 'purple', pending_confirmation: 'warning',
}[props.status] || 'muted'))
const statusLabels = {
  succeeded: '已完成',
  failed: '失败',
  waiting: '待处理',
  waiting_approval: '待确认',
  waiting_human: '等待人工处理',
  in_progress: '处理中',
  resolved: '已解决',
  closed: '已关闭',
  cancelled: '已取消',
  accepted: '已受理',
  unavailable: '服务不可用',
  needs_input: '需补充信息',
  running: '处理中',
  queued: '排队中',
}
const display = computed(() => props.label || statusLabels[props.status] || props.status || '未知')
</script>

<template>
  <span class="status-tag" :class="`status-${styleName}`">
    <i aria-hidden="true"></i>{{ display }}</span>
</template>

