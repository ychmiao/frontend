import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './styles/main.css'
import './styles/chat.css'

// 将根组件、路由和全局样式挂载到 index.html 中的 #app 容器。
createApp(App).use(router).mount('#app')
