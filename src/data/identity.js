import { reactive } from 'vue'

// 这里只保存演示界面当前显示的身份，不代表真实登录或后端授权。
const savedRole = localStorage.getItem('demo-role')
export const identity = reactive({ role: savedRole === 'staff' ? 'staff' : 'customer' })

// reactive 对象被 App 和员工页面共同读取，修改后相关界面会自动更新。
export function setIdentity(role) {
  identity.role = role === 'staff' ? 'staff' : 'customer'
  localStorage.setItem('demo-role', identity.role)
}
