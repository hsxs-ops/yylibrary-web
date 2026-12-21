import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useUserStore } from '@/stores/user'

/** 路由表：登录 / 注册为独立页面，其余业务页面挂在 MainLayout 下 */
export const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login/index.vue'),
    meta: { title: '登录', public: true, guestOnly: true },
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('@/views/Register/index.vue'),
    meta: { title: '注册', public: true, guestOnly: true },
  },
  {
    // 在线阅读器：独立沉浸式页面，不挂载 MainLayout（与 /ebooks 列表互不冲突）
    path: '/ebooks/:bookId',
    name: 'EbookReader',
    component: () => import('@/views/EbookReader/index.vue'),
    meta: { title: '在线阅读', public: true },
  },
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    children: [
      {
        path: '',
        name: 'Home',
        component: () => import('@/views/Home/index.vue'),
        meta: { title: '首页', public: true, landing: true },
      },
      {
        path: 'books',
        name: 'Books',
        component: () => import('@/views/Books/index.vue'),
        meta: { title: '图书浏览', public: true },
      },
      {
        path: 'books/:id',
        name: 'BookDetail',
        component: () => import('@/views/BookDetail/index.vue'),
        meta: { title: '图书详情', public: true },
      },
      {
        path: 'ebooks',
        name: 'Ebooks',
        component: () => import('@/views/Ebooks/index.vue'),
        meta: { title: '电子书', public: true },
      },
      {
        path: 'my/borrows',
        name: 'MyBorrows',
        component: () => import('@/views/MyBorrows/index.vue'),
        meta: { title: '我的借阅', requiresAuth: true },
      },
      {
        path: 'profile',
        name: 'Profile',
        component: () => import('@/views/Profile/index.vue'),
        meta: { title: '个人中心', requiresAuth: true },
      },
      {
        path: 'admin/dashboard',
        name: 'AdminDashboard',
        component: () => import('@/views/admin/Dashboard/index.vue'),
        meta: { title: '数据看板', requiresAuth: true, roles: ['LIBRARIAN'] },
      },
      {
        path: 'admin/books',
        name: 'AdminBookManage',
        component: () => import('@/views/admin/BookManage/index.vue'),
        meta: { title: '图书管理', requiresAuth: true, roles: ['LIBRARIAN'] },
      },
      {
        path: 'admin/categories',
        name: 'AdminCategoryManage',
        component: () => import('@/views/admin/CategoryManage/index.vue'),
        meta: { title: '分类管理', requiresAuth: true, roles: ['LIBRARIAN'] },
      },
      {
        path: 'admin/borrows',
        name: 'AdminBorrowManage',
        component: () => import('@/views/admin/BorrowManage/index.vue'),
        meta: { title: '借阅管理', requiresAuth: true, roles: ['LIBRARIAN'] },
      },
      {
        path: 'admin/users',
        name: 'AdminUserManage',
        component: () => import('@/views/admin/UserManage/index.vue'),
        meta: { title: '读者管理', requiresAuth: true, roles: ['LIBRARIAN'] },
      },
    ],
  },
  {
    path: '/403',
    name: 'Forbidden',
    component: () => import('@/views/Forbidden/index.vue'),
    meta: { title: '无权限访问', public: true },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/NotFound/index.vue'),
    meta: { title: '页面不存在', public: true },
  },
]

/**
 * 防开放重定向：只允许站内相对路径。
 * 必须以 `/` 开头且不以 `//` 开头，不含 `://` 与反斜杠/控制字符；否则回退 `/books`。
 */
export function sanitizeRedirect(raw: unknown): string {
  if (typeof raw !== 'string') return '/books'
  const value = raw.trim()
  if (!value.startsWith('/') || value.startsWith('//')) return '/books'
  if (value.includes('://') || value.includes('\\')) return '/books'
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(value)) return '/books'
  return value
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach(async (to) => {
  const userStore = useUserStore()
  const hasToken = Boolean(userStore.token)

  // ① guestOnly 且已登录：回跳 redirect（默认 /books）
  if (to.meta.guestOnly && hasToken) {
    return sanitizeRedirect(to.query.redirect)
  }

  // ② 需要登录但无 token：跳登录页并携带回跳地址
  if (to.meta.requiresAuth && !hasToken) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }

  // ③ 有 token 且路由限定了角色：确保用户信息已加载并校验角色
  const allowedRoles = to.meta.roles
  if (hasToken && allowedRoles && allowedRoles.length > 0) {
    if (!userStore.user) {
      const me = await userStore.loadMe()
      if (!me) {
        return { path: '/login', query: { redirect: to.fullPath } }
      }
    }
    const currentRole = userStore.role
    if (!currentRole || !allowedRoles.includes(currentRole)) {
      return '/403'
    }
  }

  // ④ 其余放行
  return true
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} - 图书借阅平台` : '图书借阅平台'
})

export default router
