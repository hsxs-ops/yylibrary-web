import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useUserStore } from '@/stores/user'

/** 路由表（骨架期仅首页占位） */
export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'Home',
    component: () => import('@/views/Home/index.vue'),
    meta: { title: '首页', public: true },
  },
  {
    // 捕获所有未匹配路径：骨架期复用首页占位（本阶段不提供 404 页面）
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/Home/index.vue'),
    meta: { title: '页面不存在', public: true },
  },
]

/**
 * 防开放重定向：只允许站内相对路径。
 * 必须以 `/` 开头且不以 `//` 开头，不含 `://` 与反斜杠/控制字符；否则回退 `/`。
 */
export function sanitizeRedirect(raw: unknown): string {
  if (typeof raw !== 'string') return '/'
  const value = raw.trim()
  if (!value.startsWith('/') || value.startsWith('//')) return '/'
  if (value.includes('://') || value.includes('\\')) return '/'
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(value)) return '/'
  return value
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach((to) => {
  const userStore = useUserStore()
  const hasToken = Boolean(userStore.token)

  // 登录页尚未实现（无对应路由），此处仅预留守卫逻辑并避免死循环
  if (to.path === '/login') {
    if (hasToken) {
      return sanitizeRedirect(to.query.redirect)
    }
    return true
  }

  // 公开页面直接放行
  if (to.meta.public === true) return true

  // 已登录放行
  if (hasToken) return true

  // 未登录跳转登录页，并携带站内回跳地址（由 vue-router 负责 URL 编码）
  return { path: '/login', query: { redirect: to.fullPath } }
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} - final exam homework` : 'final exam homework'
})

export default router
