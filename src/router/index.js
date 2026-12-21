import { createRouter, createWebHistory } from 'vue-router'
import ChatView from '../views/ChatView.vue'
import TicketListView from '../views/TicketListView.vue'
import TicketDetailView from '../views/TicketDetailView.vue'
import StaffQueueView from '../views/StaffQueueView.vue'
import StaffTicketView from '../views/StaffTicketView.vue'
import RunDetailView from '../views/RunDetailView.vue'

// 路由只负责选择页面；页面数据由各自调用的 API 适配层提供。
export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/service/chat' },
    { path: '/service/chat', name: 'chat', component: ChatView, meta: { title: '智能客服' } },
    { path: '/service/tickets', name: 'tickets', component: TicketListView, meta: { title: '我的工单' } },
    // 冒号开头的是动态路由参数，页面可通过 useRoute() 读取 ticketId/runId。
    { path: '/service/tickets/:ticketId', name: 'ticket-detail', component: TicketDetailView, meta: { title: '工单详情' } },
    { path: '/staff/queue', name: 'staff-queue', component: StaffQueueView, meta: { title: '处理队列' } },
    { path: '/staff/tickets/:ticketId', name: 'staff-ticket', component: StaffTicketView, meta: { title: '处理详情' } },
    { path: '/staff/runs/:runId', name: 'run-detail', component: RunDetailView, meta: { title: '工作流轨迹' } },
    { path: '/:pathMatch(.*)*', redirect: '/service/chat' },
  ],
  scrollBehavior: () => ({ top: 0 }),
})
