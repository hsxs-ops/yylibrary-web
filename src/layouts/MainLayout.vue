<script setup lang="ts">
import { computed, onMounted, ref, watch, type Component } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  BookCheck,
  BookMarked,
  BookOpen,
  BookOpenText,
  ClipboardList,
  House,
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

interface MenuGroup {
  label: string
  items: MenuItem[]
}

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const drawerOpen = ref(false)

const guestGroups: MenuGroup[] = [
  {
    label: '探索',
    items: [
      { to: '/', label: '首页', icon: House },
      { to: '/books', label: '图书浏览', icon: BookOpen },
      { to: '/ebooks', label: '电子书', icon: BookOpenText },
    ],
  },
]

const readerGroups: MenuGroup[] = [
  {
    label: '探索',
    items: [
      { to: '/', label: '首页', icon: House },
      { to: '/books', label: '图书浏览', icon: BookOpen },
      { to: '/ebooks', label: '电子书', icon: BookOpenText },
    ],
  },
  {
    label: '我的',
    items: [
      { to: '/my/borrows', label: '我的借阅', icon: BookCheck },
      { to: '/profile', label: '个人中心', icon: UserRound },
    ],
  },
]

const librarianGroups: MenuGroup[] = [
  {
    label: '探索',
    items: [
      { to: '/', label: '首页', icon: House },
      { to: '/books', label: '图书浏览', icon: BookOpen },
      { to: '/ebooks', label: '电子书', icon: BookOpenText },
    ],
  },
  {
    label: '我的',
    items: [{ to: '/profile', label: '个人中心', icon: UserRound }],
  },
  {
    label: '馆员工作台',
    items: [
      { to: '/admin/dashboard', label: '数据看板', icon: LayoutDashboard },
      { to: '/admin/books', label: '图书管理', icon: Library },
      { to: '/admin/categories', label: '分类管理', icon: Tags },
      { to: '/admin/borrows', label: '借阅管理', icon: ClipboardList },
      { to: '/admin/users', label: '读者管理', icon: Users },
    ],
  },
]

const menuGroups = computed<MenuGroup[]>(() => {
  if (!userStore.isLoggedIn) return guestGroups
  return userStore.isLibrarian ? librarianGroups : readerGroups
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

const roleLabel = computed(() => (userStore.isLibrarian ? '馆员' : '读者'))

const pageTitle = computed(() => route.meta.title ?? '图书借阅平台')

const PAGE_DESCRIPTIONS: Record<string, string> = {
  '/': '拾起一卷书，遇见下一本好书',
  '/books': '在馆藏中挑一本喜欢的书',
  '/ebooks': '经典电子书，打开浏览器即可在线阅读',
  '/my/borrows': '查看借阅记录，办理续借与归还',
  '/profile': '管理你的个人资料与登录密码',
  '/admin/dashboard': '馆藏、读者与借阅数据一览',
  '/admin/books': '维护馆藏图书与上下架状态',
  '/admin/categories': '维护图书分类与展示排序',
  '/admin/borrows': '查看全部借阅记录并代办归还',
  '/admin/users': '管理读者账号状态与密码',
}

const pageDescription = computed(() => {
  if (PAGE_DESCRIPTIONS[route.path]) return PAGE_DESCRIPTIONS[route.path]!
  if (route.path.startsWith('/books/')) return '查看图书详情与借阅状态'
  return '拾卷 · 图书馆借阅平台'
})

function isActive(path: string): boolean {
  const current = route.path
  if (path === '/') return current === '/'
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
  <!-- 独立首页：不渲染侧栏与顶栏 -->
  <RouterView v-if="route.meta.landing" />

  <!-- 业务页面外壳 -->
  <div v-else class="flex min-h-screen bg-paper text-ink">
    <!-- 桌面端侧栏 -->
    <aside
      class="sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col border-r border-line/80 bg-[#fbf8f0] md:flex"
    >
      <RouterLink to="/" class="flex items-center gap-3 px-6 pb-5 pt-6">
        <span
          class="flex h-10 w-10 items-center justify-center rounded-[13px] bg-brand-800 text-paper shadow-soft"
        >
          <BookMarked :size="20" :stroke-width="1.7" />
        </span>
        <span class="leading-none">
          <span class="block font-display text-[21px] font-semibold tracking-[0.16em] text-ink">
            拾卷
          </span>
          <span class="mt-1.5 block text-[9px] tracking-[0.28em] text-muted">图书馆借阅平台</span>
        </span>
      </RouterLink>

      <div class="mx-6 h-px bg-line/80"></div>

      <nav class="flex-1 overflow-y-auto px-3.5 py-5">
        <div v-for="group in menuGroups" :key="group.label" class="mb-6 last:mb-0">
          <p class="px-3 pb-2 text-[10px] font-semibold tracking-[0.22em] text-muted/60">
            {{ group.label }}
          </p>
          <div class="space-y-0.5">
            <router-link
              v-for="item in group.items"
              :key="item.to"
              :to="item.to"
              class="group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all duration-200"
              :class="
                isActive(item.to)
                  ? 'bg-brand-600 text-white shadow-[0_8px_20px_-12px_rgba(32,73,58,.8)]'
                  : 'text-ink/70 hover:bg-brand-50 hover:text-brand-800'
              "
            >
              <span
                v-if="isActive(item.to)"
                class="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-gold"
              ></span>
              <component :is="item.icon" :size="17" :stroke-width="1.8" />
              <span>{{ item.label }}</span>
            </router-link>
          </div>
        </div>
      </nav>

      <div class="border-t border-line/80 p-4">
        <template v-if="userStore.isLoggedIn">
          <div class="rounded-2xl border border-line/90 bg-card p-3.5 shadow-soft">
            <div class="flex items-center gap-3">
              <span
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-700 font-display text-sm font-semibold text-paper"
              >
                {{ avatarInitial }}
              </span>
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-medium text-ink">{{ displayName }}</p>
                <p class="mt-0.5 truncate text-[11px] text-muted">
                  {{ roleLabel }} · @{{ userStore.user?.username ?? '-' }}
                </p>
              </div>
              <button
                type="button"
                class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-clay-soft hover:text-clay-ink"
                title="退出登录"
                @click="handleLogout"
              >
                <LogOut :size="15" />
              </button>
            </div>
          </div>
        </template>
        <template v-else>
          <p class="mb-3 px-1 text-[11px] leading-relaxed text-muted">
            登录后可借阅图书、查看借阅记录。
          </p>
          <div class="grid grid-cols-2 gap-2">
            <button type="button" class="btn-secondary !px-2 !py-1.5 text-xs" @click="goLogin">
              <LogIn :size="14" />
              登录
            </button>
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
      <header
        class="sticky top-0 z-20 flex h-[72px] items-center gap-3 border-b border-line/70 bg-paper/85 px-4 backdrop-blur-xl md:px-8"
      >
        <button
          type="button"
          class="flex h-9 w-9 items-center justify-center rounded-xl border border-line/80 bg-card text-ink/70 md:hidden"
          aria-label="打开菜单"
          @click="drawerOpen = true"
        >
          <Menu :size="19" />
        </button>
        <div class="min-w-0">
          <h1 class="truncate font-display text-[18px] font-semibold tracking-wide text-ink md:text-[20px]">
            {{ pageTitle }}
          </h1>
          <p class="mt-0.5 hidden truncate text-[11px] text-muted sm:block">{{ pageDescription }}</p>
        </div>

        <div class="ml-auto flex items-center gap-2 md:gap-3">
          <template v-if="userStore.isLoggedIn">
            <span
              class="hidden rounded-full border border-brand-100 bg-brand-50 px-2.5 py-0.5 text-[11px] font-medium text-brand-700 sm:inline-flex"
            >
              {{ roleLabel }}
            </span>
            <router-link
              to="/profile"
              class="hidden items-center gap-2 rounded-full px-2 py-1 text-sm text-ink/80 transition-colors hover:bg-brand-50 sm:flex"
            >
              <span
                class="flex h-7 w-7 items-center justify-center rounded-full bg-brand-700 font-display text-[11px] font-semibold text-paper"
              >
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
            <button type="button" class="btn-secondary whitespace-nowrap !px-3 !py-1.5 text-xs" @click="goLogin">
              <LogIn :size="14" />
              登录
            </button>
            <router-link to="/register" class="btn-primary hidden whitespace-nowrap !px-3 !py-1.5 text-xs sm:inline-flex">
              <UserPlus :size="14" />
              注册
            </router-link>
          </template>
        </div>
      </header>

      <main class="flex-1 px-4 py-6 md:px-8 md:py-8">
        <div class="mx-auto w-full max-w-[1400px]">
          <router-view />
        </div>
      </main>
    </div>

    <!-- 移动端抽屉菜单 -->
    <el-drawer v-model="drawerOpen" direction="ltr" size="270px" :with-header="false">
      <div class="flex h-full flex-col">
        <div class="flex items-center gap-3 px-2 py-3">
          <span class="flex h-10 w-10 items-center justify-center rounded-[13px] bg-brand-800 text-paper">
            <BookMarked :size="19" :stroke-width="1.7" />
          </span>
          <div class="leading-none">
            <p class="font-display text-[19px] font-semibold tracking-[0.16em] text-ink">拾卷</p>
            <p class="mt-1.5 text-[9px] tracking-[0.28em] text-muted">图书馆借阅平台</p>
          </div>
        </div>

        <nav class="mt-2 flex-1 overflow-y-auto py-2">
          <div v-for="group in menuGroups" :key="group.label" class="mb-6 last:mb-0">
            <p class="px-3 pb-2 text-[10px] font-semibold tracking-[0.22em] text-muted/60">
              {{ group.label }}
            </p>
            <div class="space-y-0.5">
              <router-link
                v-for="item in group.items"
                :key="item.to"
                :to="item.to"
                class="relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors"
                :class="
                  isActive(item.to)
                    ? 'bg-brand-600 text-white'
                    : 'text-ink/70 hover:bg-brand-50 hover:text-brand-800'
                "
              >
                <span
                  v-if="isActive(item.to)"
                  class="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-gold"
                ></span>
                <component :is="item.icon" :size="17" :stroke-width="1.8" />
                <span>{{ item.label }}</span>
              </router-link>
            </div>
          </div>
        </nav>

        <div class="border-t border-line/80 pt-4">
          <template v-if="userStore.isLoggedIn">
            <div class="mb-3 flex items-center gap-3">
              <span
                class="flex h-9 w-9 items-center justify-center rounded-full bg-brand-700 font-display text-sm font-semibold text-paper"
              >
                {{ avatarInitial }}
              </span>
              <div class="min-w-0">
                <p class="truncate text-sm font-medium text-ink">{{ displayName }}</p>
                <p class="truncate text-[11px] text-muted">{{ roleLabel }} · @{{ userStore.user?.username ?? '-' }}</p>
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
