<script setup>
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { identity, setIdentity } from './data/identity'
import { demoIdentity } from './data/mockData'

const route = useRoute()
const mobileOpen = ref(false)
const currentIdentity = computed(() => demoIdentity[identity.role])

// 按演示身份切换侧栏入口；这只是导航展示，不是权限边界。
const customerLinks = [
  { to: '/service/chat', label: '智能客服', icon: '✳', hint: '在线服务' },
  { to: '/service/tickets', label: '我的工单', icon: '▤', hint: '服务记录' },
]

const staffLinks = [
  { to: '/staff/queue', label: '处理队列', icon: '▦', hint: '待办任务' },
]

const activeLinks = computed(() =>
  identity.role === 'staff' ? staffLinks : customerLinks,
)
const pageTitle = computed(() => route.meta.title || '智能客服')

function changeRole(event) {
  setIdentity(event.target.value)
  mobileOpen.value = false
}
</script>

<template>
  <div class="app-shell">
    <button
      class="mobile-menu"
      aria-label="打开导航"
      @click="mobileOpen = !mobileOpen"
    >
      ☰
    </button>

    <aside class="sidebar" :class="{ 'sidebar-open': mobileOpen }">
      <div class="brand">
        <div class="brand-mark">
          <span></span>
          <span></span>
          <span></span>
        </div>
        <div>
          <strong>知行服务台</strong>
          <small>SMART SERVICE DESK</small>
        </div>
      </div>

      <div class="workspace-label">
        工作空间
        <span class="demo-pill">演示环境</span>
      </div>

      <nav class="side-nav" aria-label="主导航">
        <div class="nav-caption">
          {{ identity.role === 'staff' ? '客服工作台' : '客户服务' }}
        </div>

        <RouterLink
          v-for="item in activeLinks"
          :key="item.to"
          :to="item.to"
          class="nav-link"
          :class="{ active: route.path.startsWith(item.to) }"
          @click="mobileOpen = false"
        >
          <span class="nav-icon">{{ item.icon }}</span>
          <span>{{ item.label }}</span>
          <small>{{ item.hint }}</small>
        </RouterLink>

        <RouterLink
          v-if="identity.role === 'staff' && route.params.ticketId"
          :to="`/staff/tickets/${route.params.ticketId}`"
          class="nav-link nav-sub"
          :class="{ active: route.path.startsWith('/staff/tickets/') }"
        >
          <span class="nav-icon">↳</span>
          <span>工单处理详情</span>
        </RouterLink>

        <RouterLink
          v-if="identity.role === 'staff' && route.params.runId"
          :to="`/staff/runs/${route.params.runId}`"
          class="nav-link nav-sub"
          :class="{ active: route.path.startsWith('/staff/runs/') }"
        >
          <span class="nav-icon">↳</span>
          <span>工作流轨迹</span>
        </RouterLink>
      </nav>

      <div class="sidebar-spacer"></div>

      <div class="sidebar-note">
        <div class="note-icon">i</div>
        <div>
          <strong>课程演示原型</strong>
          <p>接口数据均为模拟样例，身份切换不代表真实认证。</p>
        </div>
      </div>

      <div class="sidebar-footer">
        <span class="online-dot"></span>
        演示服务运行中
        <span class="version">v0.1</span>
      </div>
    </aside>

    <div
      v-if="mobileOpen"
      class="mobile-backdrop"
      @click="mobileOpen = false"
    ></div>

    <div class="main-column">
      <header class="topbar">
        <div class="breadcrumb">
          <span>工作台</span>
          <b>/</b>
          <strong>{{ pageTitle }}</strong>
        </div>

        <div class="topbar-right">
          <span class="topbar-demo">
            <i></i>
            模拟数据
          </span>

          <label class="identity-picker">
            <span>演示身份</span>
            <select
              :value="identity.role"
              aria-label="切换演示身份"
              @change="changeRole"
            >
              <option value="customer">客户视图</option>
              <option value="staff">客服视图</option>
            </select>
          </label>

          <div class="avatar">{{ currentIdentity.initials }}</div>
          <div class="user-name">
            <strong>{{ currentIdentity.label }}</strong>
            <small>仅用于界面演示</small>
          </div>
        </div>
      </header>

      <main class="page-content">
        <RouterView />
      </main>

      <footer class="page-footer">
        <span>知行服务台 · 企业智能客服与工单处理系统</span>
        <span>课程演示前端 · 后端尚未接入</span>
      </footer>
    </div>
  </div>
</template>
