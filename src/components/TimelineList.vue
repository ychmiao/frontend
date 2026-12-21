<script setup>
import { formatDate } from '../data/format'
import StatusTag from './StatusTag.vue'

defineProps({ items: { type: Array, default: () => [] }, internal: { type: Boolean, default: false } })
</script>

<template>
  <!-- 客户与员工详情复用同一时间线，通过接口传入不同的可见记录。 -->
  <ol v-if="items.length" class="record-timeline">
    <li v-for="item in items" :key="item.eventId || item.at" class="record-item">
      <span class="timeline-dot" :class="{ internal }"></span>
      <div class="record-body">
        <div class="record-top">
            <strong>{{ item.displayLabel || item.label }}</strong>
            <time>{{ formatDate(item.finishedAt || item.at) }}</time>
        </div>
        <p>{{ item.publicSummary || item.content }}
        </p>
        <div v-if="item.status" class="record-meta">
            <StatusTag :status="item.status" />
            <span v-if="item.durationMs">耗时 {{ item.durationMs }} ms</span>
        </div>
      </div>
    </li>
  </ol>
  <div v-else class="muted-copy">暂无{{ internal ? '内部处理' : '客户可见' }}记录
  </div>
</template>

