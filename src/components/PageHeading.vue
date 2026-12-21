<script setup>
defineProps({ eyebrow: String, title: String, description: String })
</script>

<template>
  <div class="page-heading">
    <div>
      <div v-if="eyebrow" class="eyebrow">{{ eyebrow }}
      </div>
      <h1>{{ title }}
      </h1>
      <p v-if="description">{{ description }}
      </p>
    </div>
    <div class="heading-actions">
      <slot />
    </div>
  </div>
</template>

