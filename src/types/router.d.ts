import 'vue-router'
import type { UserRole } from './common'

declare module 'vue-router' {
  interface RouteMeta {
    /** 页面标题，用于 document.title */
    title?: string
    /** 是否为公开页面（无需登录即可访问） */
    public?: boolean
    /** 是否需要登录 */
    requiresAuth?: boolean
    /** 仅未登录可访问（如登录 / 注册页） */
    guestOnly?: boolean
    /** 允许访问的角色（为空表示不限制角色） */
    roles?: UserRole[]
    /** 独立首页（不渲染 MainLayout 的侧栏与顶栏） */
    landing?: boolean
  }
}

export {}
