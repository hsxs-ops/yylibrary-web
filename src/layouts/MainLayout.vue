<script setup lang="ts">
import { computed, onMounted, ref, watch, type Component } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  BookCheck,
  BookOpen,
  ClipboardList,
  LayoutDashboard,
  Library,
  LogIn,
  LogOut,
  Menu,
  Tags,
  UserPlus,
  UserRound,
  Users,
} from '@lucide/vue'
import { useUserStore } from '@/stores/user'

interface MenuItem {
  to: string
  label: string
  icon: Component
}

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const drawerOpen = ref(false)

const readerMenus: MenuItem[] = [
  { to: '/books', label: '图书浏览', icon: BookOpen },
  { to: '/my/borrows', label: '我的借阅', icon: BookCheck },
  { to: '/profile', label: '个人中心', icon: UserRound },
]

const librarianMenus: MenuItem[] = [
  { to: '/admin/dashboard', label: '数据看板', icon: LayoutDashboard },
  { to: '/admin/books', label: '图书管理', icon: Library },
  { to: '/admin/categories', label: '分类管理', icon: Tags },
  { to: '/admin/borrows', label: '借阅管理', icon: ClipboardList },
  { to: '/admin/users', label: '读者管理', icon: Users },
  { to: '/books', label: '图书浏览', icon: BookOpen },
  { to: '/profile', label: '个人中心', icon: UserRound },
]

const guestMenus: MenuItem[] = [{ to: '/books', label: '图书浏览', icon: BookOpen }]

const menus = computed<MenuItem[]>(() => {
  if (!userStore.isLoggedIn) return guestMenus
  return userStore.isLibrarian ? librarianMenus : readerMenus
})

const displayName = computed(() => {
  const user = userStore.user
  if (!user) return '读者'
  return user.realName?.trim() || user.username
})

const avatarInitial = computed(() => {
  const name = displayName.value.trim()
  return name ? Array.from(name)[0]!.toUpperCase() : 'U'
})

const pageTitle = computed(() => route.meta.title ?? '图书借阅平台')

function isActive(path: string): boolean {
  const current = route.path
  if (path === '/books') return current === '/books' || current.startsWith('/books/')
  return current === path || current.startsWith(`${path}/`)
}

watch(
  () => route.fullPath,
  () => {
    drawerOpen.value = false
  },
)

onMounted(() => {
  if (userStore.token && !userStore.user) {
    void userStore.loadMe()
  }
})

function goLogin(): void {
  void router.push({ path: '/login', query: route.path === '/books' ? undefined : { redirect: route.fullPath } })
}

async function handleLogout(): Promise<void> {
  try {
    await ElMessageBox.confirm('确定要退出当前账号吗？', '退出登录', {
      type: 'warning',
      confirmButtonText: '退出登录',
      cancelButtonText: '取消',
    })
  } catch {
    return
  }
  await userStore.logout()
  ElMessage.success('已退出登录')
}
</script>

<template>
  <div class="flex min-h-screen bg-slate-50 text-slate-800">
    <!-- 桌面端侧栏 -->
    <aside class="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
      <router-link to="/books" class="flex items-center gap-3 px-5 py-5">
        <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-500 text-white shadow-sm">
          <Library :size="20" />
        </span>
        <span class="leading-tight">
          <span class="block text-base font-semibold text-slate-900">图书借阅平台</span>
          <span class="block text-xs text-slate-400">Library Platform</span>
        </span>
      </router-link>

      <nav class="mt-2 flex-1 space-y-1 overflow-y-auto px-3">
        <router-link
          v-for="item in menus"
          :key="item.to"
          :to="item.to"
          class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors"
          :class="
            isActive(item.to)
              ? 'bg-blue-50 text-blue-700'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          "
        >
          <component :is="item.icon" :size="18" />
          <span>{{ item.label }}</span>
        </router-link>
      </nav>

      <div class="border-t border-slate-100 p-4">
        <template v-if="userStore.isLoggedIn">
          <div class="flex items-center gap-3">
            <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">
              {{ avatarInitial }}
            </span>
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-medium text-slate-800">{{ displayName }}</p>
              <p class="truncate text-xs text-slate-400">@{{ userStore.user?.username ?? '-' }}</p>
            </div>
          </div>
        </template>
        <template v-else>
          <p class="mb-3 text-xs leading-relaxed text-slate-500">登录后可借阅图书、查看借阅记录。</p>
          <div class="grid grid-cols-2 gap-2">
            <router-link :to="{ path: '/login', query: route.path === '/books' ? undefined : { redirect: route.fullPath } }" class="btn-secondary !px-2 !py-1.5 text-xs">
              <LogIn :size="14" />
              登录
            </router-link>
            <router-link to="/register" class="btn-primary !px-2 !py-1.5 text-xs">
              <UserPlus :size="14" />
              注册
            </router-link>
          </div>
        </template>
      </div>
    </aside>

    <!-- 主区域 -->
    <div class="flex min-w-0 flex-1 flex-col">
      <header class="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur md:px-6">
        <button
          type="button"
          class="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 md:hidden"
          aria-label="打开菜单"
          @click="drawerOpen = true"
        >
          <Menu :size="20" />
        </button>
        <h1 class="truncate text-base font-semibold text-slate-900 md:text-lg">{{ pageTitle }}</h1>

        <div class="ml-auto flex items-center gap-2 md:gap-3">
          <template v-if="userStore.isLoggedIn">
            <el-tag :type="userStore.isLibrarian ? 'warning' : 'info'" effect="light" round size="small">
              {{ userStore.isLibrarian ? '管理员' : '读者' }}
            </el-tag>
            <router-link
              to="/profile"
              class="hidden items-center gap-2 rounded-lg px-2 py-1 text-sm text-slate-700 transition-colors hover:bg-slate-100 sm:flex"
            >
              <span class="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
                {{ avatarInitial }}
              </span>
              <span class="max-w-32 truncate">{{ displayName }}</span>
            </router-link>
            <button type="button" class="btn-secondary !px-3 !py-1.5 text-xs" @click="handleLogout">
              <LogOut :size="14" />
              <span class="hidden sm:inline">退出</span>
            </button>
          </template>
          <template v-else>
            <button type="button" class="btn-secondary !px-3 !py-1.5 text-xs" @click="goLogin">
              <LogIn :size="14" />
              登录
            </button>
            <router-link to="/register" class="btn-primary !px-3 !py-1.5 text-xs">
              <UserPlus :size="14" />
              注册
            </router-link>
          </template>
        </div>
      </header>

      <main class="flex-1 p-4 md:p-6">
        <router-view />
      </main>
    </div>

    <!-- 移动端抽屉菜单 -->
    <el-drawer v-model="drawerOpen" direction="ltr" size="260px" :with-header="false">
      <div class="flex h-full flex-col">
        <div class="flex items-center gap-3 px-2 py-3">
          <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-500 text-white">
            <Library :size="20" />
          </span>
          <div class="leading-tight">
            <p class="text-base font-semibold text-slate-900">图书借阅平台</p>
            <p class="text-xs text-slate-400">Library Platform</p>
          </div>
        </div>
        <nav class="mt-2 flex-1 space-y-1">
          <router-link
            v-for="item in menus"
            :key="item.to"
            :to="item.to"
            class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors"
            :class="
              isActive(item.to)
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            "
          >
            <component :is="item.icon" :size="18" />
            <span>{{ item.label }}</span>
          </router-link>
        </nav>
        <div class="border-t border-slate-100 pt-4">
          <template v-if="userStore.isLoggedIn">
            <div class="mb-3 flex items-center gap-3">
              <span class="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">
                {{ avatarInitial }}
              </span>
              <div class="min-w-0">
                <p class="truncate text-sm font-medium text-slate-800">{{ displayName }}</p>
                <p class="truncate text-xs text-slate-400">@{{ userStore.user?.username ?? '-' }}</p>
              </div>
            </div>
            <button type="button" class="btn-secondary w-full" @click="handleLogout">
              <LogOut :size="15" />
              退出登录
            </button>
          </template>
          <template v-else>
            <div class="grid grid-cols-2 gap-2">
              <button type="button" class="btn-secondary" @click="goLogin">
                <LogIn :size="14" />
                登录
              </button>
              <router-link to="/register" class="btn-primary">
                <UserPlus :size="14" />
                注册
              </router-link>
            </div>
          </template>
        </div>
      </div>
    </el-drawer>
  </div>
</template>
