<script setup>
// Props 接收父页面传入的状态文案；emit 用于把“重新加载”动作通知给父页面。
defineProps({
  icon: { type: String, default: '⌁' },
  title: { type: String, default: '' },
  description: { type: String, default: '' },
  actionLabel: { type: String, default: '' },
  loading: { type: Boolean, default: false },
})
defineEmits(['action'])
</script>

<template>
  <!-- 统一承载加载、空数据、权限不足和错误等页面状态。 -->
  <div class="state-panel" :class="{ 'is-loading': loading }" role="status">
    <div class="state-icon">{{ loading ? '◌' : icon }}
    </div>
    <strong>{{ title }}</strong>
    <p>{{ description }}
    </p>
    <div class="state-extra">
      <slot />
    </div>
    <button
      v-if="actionLabel"
      class="button button-secondary button-small"
      :disabled="loading"
      @click="$emit('action')"
    >{{ actionLabel }}
    </button>
  </div>
</template>

