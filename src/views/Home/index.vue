<script setup lang="ts">
import { computed, ref, type Component } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowRight,
  ArrowUpRight,
  BookCheck,
  BookMarked,
  BookOpenCheck,
  BookOpenText,
  ClipboardList,
  Clock,
  LayoutDashboard,
  LibraryBig,
  LogIn,
  Menu,
  RefreshCw,
  Search,
  TriangleAlert,
  UserPlus,
  X,
} from '@lucide/vue'
import BookCover from '@/components/common/BookCover.vue'
import { useUserStore } from '@/stores/user'

interface Feature {
  icon: Component
  title: string
  desc: string
}

interface Rule {
  value: string
  unit: string
  label: string
  note: string
}

interface Entry {
  icon: Component
  title: string
  desc: string
  to: string
  label: string
  featured?: boolean
}

const router = useRouter()
const userStore = useUserStore()
const mobileOpen = ref(false)

const displayName = computed(() => {
  const user = userStore.user
  if (!user) return '读者'
  return user.realName?.trim() || user.username
})

const greeting = computed(() => {
  const hour = new Date().getHours()
  const prefix = hour < 6 ? '夜深了' : hour < 12 ? '早上好' : hour < 18 ? '下午好' : '晚上好'
  return `${prefix}，${displayName.value}`
})

const secondaryCta = computed(() => {
  if (!userStore.isLoggedIn) return { label: '登录 / 我的借阅', to: '/login' }
  if (userStore.isLibrarian) return { label: '进入管理后台', to: '/admin/dashboard' }
  return { label: '查看我的借阅', to: '/my/borrows' }
})

const stats = [
  { value: '80', unit: '本', label: '馆藏图书' },
  { value: '20', unit: '本', label: '电子书' },
  { value: '5', unit: '本', label: '可同时借阅' },
  { value: '30', unit: '天', label: '单次借期' },
]

const features: Feature[] = [
  {
    icon: Search,
    title: '馆藏检索',
    desc: '按书名、作者或 ISBN 搜索，配合分类筛选，几秒内找到想读的那一本。',
  },
  {
    icon: BookOpenCheck,
    title: '在线借阅',
    desc: '库存实时校验，点击即借；每位读者最多可同时借阅 5 本图书。',
  },
  {
    icon: RefreshCw,
    title: '续借与归还',
    desc: '每本图书可续借一次，借期延长 14 天；归还后库存即时恢复。',
  },
  {
    icon: ClipboardList,
    title: '借阅记录',
    desc: '在借、逾期与已归还一目了然，借出与应还日期清晰可查。',
  },
  {
    icon: TriangleAlert,
    title: '逾期提醒',
    desc: '系统自动计算逾期天数与罚金，按 0.5 元 / 天计，不足一天按一天计。',
  },
  {
    icon: LayoutDashboard,
    title: '馆员后台',
    desc: '数据看板与图书、分类、借阅、读者管理，让馆藏运营井然有序。',
  },
]

const rules: Rule[] = [
  { value: '5', unit: '本', label: '同时最多借阅', note: '留一点余地，也给他人阅读的机会' },
  { value: '30', unit: '天', label: '单次借期', note: '自借出当日起计算，从容读完一本书' },
  { value: '1', unit: '次', label: '可续借 · +14 天', note: '每本图书仅可续借一次' },
  { value: '0.5', unit: '元/天', label: '逾期罚金', note: '不足一天按一天计，归还时结算' },
]

const steps = [
  { no: '01', title: '注册并登录', desc: '创建读者账号，或使用已有账号登录，开启你的借阅档案。' },
  { no: '02', title: '检索并找到想读的书', desc: '在馆藏中按书名、作者或分类浏览，查看库存与馆藏位置。' },
  { no: '03', title: '一键借阅，按时归还', desc: '借期 30 天，可续借一次；到期前归还，让好书继续流转。' },
]

const entries = computed<Entry[]>(() => [
  {
    icon: LibraryBig,
    title: '浏览馆藏',
    desc: '从 80 本馆藏中，挑一本合眼缘的书开始阅读。',
    to: '/books',
    label: '进入馆藏',
    featured: true,
  },
  {
    icon: BookOpenText,
    title: '电子书房',
    desc: '20 本中外经典电子书，无需借阅，打开浏览器即可在线阅读。',
    to: '/ebooks',
    label: '在线阅读',
    featured: true,
  },
  {
    icon: BookCheck,
    title: '我的借阅',
    desc: userStore.isLoggedIn
      ? '查看在借、逾期与历史记录，一键办理续借或归还。'
      : '登录后查看在借记录、应还日期与历史借阅。',
    to: '/my/borrows',
    label: '查看借阅',
  },
  {
    icon: LayoutDashboard,
    title: '管理后台',
    desc: userStore.isLibrarian
      ? '数据看板、图书、分类、借阅与读者管理，一处完成。'
      : '面向馆员的运营工作台，需馆员账号登录后使用。',
    to: '/admin/dashboard',
    label: userStore.isLibrarian ? '进入后台' : '馆员入口',
  },
])

async function handleLogout(): Promise<void> {
  closeMobile()
  userStore.clearSession()
  ElMessage.success('已退出登录')
  await router.push('/')
}

function closeMobile(): void {
  mobileOpen.value = false
}

const year = new Date().getFullYear()
</script>

<template>
  <div id="top" class="min-h-screen bg-paper text-ink">
    <!-- ================= 顶部导航 ================= -->
    <header class="sticky top-0 z-50 border-b border-line/80 bg-paper/85 backdrop-blur-xl">
      <div class="mx-auto flex h-[72px] max-w-[1200px] items-center justify-between px-5 lg:px-8">
        <RouterLink to="/" class="flex items-center gap-3" @click="closeMobile">
          <span
            class="flex h-10 w-10 items-center justify-center rounded-[13px] bg-brand-800 text-paper shadow-soft"
          >
            <BookMarked :size="20" :stroke-width="1.7" />
          </span>
          <span class="leading-none">
            <span class="block font-display text-[22px] font-semibold tracking-[0.18em] text-ink">
              拾卷
            </span>
            <span class="mt-1.5 block text-[9px] tracking-[0.3em] text-muted">图书馆借阅平台</span>
          </span>
        </RouterLink>

        <nav class="hidden items-center gap-9 text-[13.5px] text-muted lg:flex">
          <a href="#top" class="transition-colors hover:text-brand-700">首页</a>
          <RouterLink to="/books" class="transition-colors hover:text-brand-700">馆藏图书</RouterLink>
          <RouterLink to="/ebooks" class="transition-colors hover:text-brand-700">电子书房</RouterLink>
          <a href="#rules" class="transition-colors hover:text-brand-700">借阅规则</a>
          <a href="#about" class="transition-colors hover:text-brand-700">关于</a>
        </nav>

        <div class="hidden items-center gap-2.5 lg:flex">
          <template v-if="userStore.isLoggedIn">
            <span class="mr-1 text-[13px] text-muted">{{ greeting }}</span>
            <RouterLink v-if="userStore.isLibrarian" to="/admin/dashboard" class="btn-ghost !px-4">
              管理后台
            </RouterLink>
            <RouterLink to="/my/borrows" class="btn-secondary !px-4">我的借阅</RouterLink>
            <button type="button" class="btn-ghost !px-3" @click="handleLogout">退出</button>
          </template>
          <template v-else>
            <RouterLink to="/login" class="btn-ghost !px-4">
              <LogIn :size="15" />
              登录
            </RouterLink>
            <RouterLink to="/register" class="btn-primary !px-5">
              <UserPlus :size="15" />
              注册
            </RouterLink>
          </template>
        </div>

        <button
          type="button"
          class="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-card text-ink/70 lg:hidden"
          :aria-label="mobileOpen ? '关闭菜单' : '打开菜单'"
          :aria-expanded="mobileOpen"
          aria-controls="mobile-nav-panel"
          @click="mobileOpen = !mobileOpen"
        >
          <X v-if="mobileOpen" :size="20" />
          <Menu v-else :size="20" />
        </button>
      </div>

      <!-- 移动端菜单 -->
      <div
        v-show="mobileOpen"
        id="mobile-nav-panel"
        class="border-t border-line/80 bg-paper/95 px-5 py-5 backdrop-blur-xl lg:hidden"
      >
        <nav class="flex flex-col gap-1 text-sm">
          <a href="#top" class="rounded-xl px-3 py-2.5 text-ink hover:bg-brand-50" @click="closeMobile">首页</a>
          <RouterLink to="/books" class="rounded-xl px-3 py-2.5 text-ink hover:bg-brand-50" @click="closeMobile">馆藏图书</RouterLink>
          <RouterLink to="/ebooks" class="rounded-xl px-3 py-2.5 text-ink hover:bg-brand-50" @click="closeMobile">电子书房</RouterLink>
          <a href="#rules" class="rounded-xl px-3 py-2.5 text-ink hover:bg-brand-50" @click="closeMobile">借阅规则</a>
          <a href="#about" class="rounded-xl px-3 py-2.5 text-ink hover:bg-brand-50" @click="closeMobile">关于</a>
        </nav>
        <div class="mt-4 border-t border-line/70 pt-4">
          <template v-if="userStore.isLoggedIn">
            <p class="px-3 text-sm text-muted">{{ greeting }}</p>
            <div class="mt-3 grid grid-cols-2 gap-2">
              <RouterLink to="/my/borrows" class="btn-secondary" @click="closeMobile">我的借阅</RouterLink>
              <RouterLink
                v-if="userStore.isLibrarian"
                to="/admin/dashboard"
                class="btn-secondary"
                @click="closeMobile"
              >
                管理后台
              </RouterLink>
              <button type="button" class="btn-ghost" @click="handleLogout">退出登录</button>
            </div>
          </template>
          <template v-else>
            <div class="grid grid-cols-2 gap-2">
              <RouterLink to="/login" class="btn-secondary" @click="closeMobile">
                <LogIn :size="15" />
                登录
              </RouterLink>
              <RouterLink to="/register" class="btn-primary" @click="closeMobile">
                <UserPlus :size="15" />
                注册
              </RouterLink>
            </div>
          </template>
        </div>
      </div>
    </header>

    <!-- ================= Hero ================= -->
    <section class="paper-texture relative overflow-hidden">
      <div
        class="pointer-events-none absolute -left-40 top-24 h-[420px] w-[420px] rounded-full bg-brand-100/50 blur-3xl"
      ></div>
      <div
        class="pointer-events-none absolute -right-32 bottom-0 h-[380px] w-[380px] rounded-full bg-gold-soft/60 blur-3xl"
      ></div>

      <div
        class="relative mx-auto grid max-w-[1200px] gap-14 px-5 pb-20 pt-14 lg:grid-cols-[1.04fr_0.96fr] lg:items-center lg:gap-10 lg:px-8 lg:pb-28 lg:pt-24"
      >
        <div>
          <div class="flex items-center gap-3">
            <span class="h-px w-10 bg-brand-500/60"></span>
            <span class="eyebrow">Library · 图书馆借阅平台</span>
          </div>

          <h1
            class="mt-6 font-display text-[40px] font-semibold leading-[1.24] tracking-[0.01em] text-ink sm:text-5xl xl:text-[60px]"
          >
            在书页之间，<br />
            <span class="relative inline-block text-brand-700">
              遇见下一本好书。
              <svg
                class="absolute -bottom-2 left-0 w-full text-gold/70"
                viewBox="0 0 320 12"
                fill="none"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path d="M2 9C80 3 220 2 318 7" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" />
              </svg>
            </span>
          </h1>

          <p class="mt-7 max-w-xl text-[15px] leading-8 text-muted">
            检索馆藏、在线借阅、续借与电子书在线阅读，自动记录逾期与罚金——让读一本书，像翻过一页纸一样简单。
          </p>

          <div class="mt-9 flex flex-wrap items-center gap-3.5">
            <RouterLink to="/books" class="btn-primary !px-6 !py-3 text-[15px]">
              浏览馆藏
              <ArrowRight :size="17" />
            </RouterLink>
            <RouterLink :to="secondaryCta.to" class="btn-secondary !px-6 !py-3 text-[15px]">
              {{ secondaryCta.label }}
              <ArrowUpRight :size="16" />
            </RouterLink>
          </div>

          <div class="mt-12 grid max-w-xl grid-cols-2 gap-y-6 sm:grid-cols-4">
            <div
              v-for="(stat, index) in stats"
              :key="stat.label"
              class="border-line sm:border-l sm:pl-5"
              :class="index === 0 ? 'sm:border-l-0 sm:pl-0' : ''"
            >
              <p class="font-display text-[26px] font-semibold leading-none text-ink">
                {{ stat.value }}<span class="ml-1 text-sm font-normal text-muted">{{ stat.unit }}</span>
              </p>
              <p class="mt-2 text-xs text-muted">{{ stat.label }}</p>
            </div>
          </div>
        </div>

        <!-- 主视觉：书封堆叠 -->
        <div class="relative mx-auto w-full max-w-[470px]">
          <div
            class="absolute left-1/2 top-1/2 h-[420px] w-[330px] -translate-x-1/2 -translate-y-1/2 rounded-t-[165px] rounded-b-[32px] border border-brand-200/80 bg-gradient-to-b from-brand-100/70 via-paper-2/40 to-transparent sm:h-[470px] sm:w-[370px]"
          ></div>
          <div class="relative h-[470px] sm:h-[540px]">
            <!-- 后层书 -->
            <div
              class="absolute left-[2%] top-[15%] h-[290px] w-[196px] -rotate-[9deg] overflow-hidden rounded-[10px] shadow-lift sm:h-[320px] sm:w-[212px]"
            >
              <BookCover title="人间草木" size="md" />
            </div>
            <!-- 中层书 -->
            <div
              class="absolute right-[1%] top-[8%] h-[300px] w-[202px] rotate-[7deg] overflow-hidden rounded-[10px] shadow-lift sm:h-[336px] sm:w-[220px]"
            >
              <BookCover title="月亮与六便士" size="md" />
            </div>
            <!-- 前层书 + 书签丝带 -->
            <div
              class="absolute bottom-[5%] left-1/2 h-[310px] w-[214px] -translate-x-1/2 -rotate-[2deg] overflow-hidden rounded-[10px] shadow-lift sm:h-[352px] sm:w-[234px]"
            >
              <BookCover title="朝花夕拾" size="md" />
              <span
                class="absolute right-6 top-0 h-[74px] w-[9px] bg-clay shadow-sm"
                style="clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 84%, 0 100%)"
              ></span>
            </div>

            <!-- 浮动卡片：应还提醒 -->
            <div
              class="float-slow absolute -left-2 top-[9%] z-20 flex items-center gap-3 rounded-2xl border border-line bg-card/95 px-4 py-3 shadow-soft backdrop-blur sm:left-0"
            >
              <span class="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                <BookCheck :size="17" />
              </span>
              <span class="leading-tight">
                <span class="block text-[10px] tracking-[0.14em] text-muted">已借出</span>
                <span class="mt-0.5 block text-[13px] font-medium text-ink">应还 1 月 19 日</span>
              </span>
            </div>

            <!-- 浮动卡片：续借成功 -->
            <div
              class="float-slower absolute -right-1 bottom-[16%] z-20 flex items-center gap-3 rounded-2xl border border-line bg-card/95 px-4 py-3 shadow-soft backdrop-blur sm:right-0"
            >
              <span class="flex h-9 w-9 items-center justify-center rounded-full bg-gold-soft text-[#8a6b24]">
                <RefreshCw :size="16" />
              </span>
              <span class="leading-tight">
                <span class="block text-[10px] tracking-[0.14em] text-muted">续借成功</span>
                <span class="mt-0.5 block text-[13px] font-medium text-brand-700">+14 天 · 应还日期已更新</span>
              </span>
            </div>

            <!-- 印章细节 -->
            <div
              class="absolute bottom-[2%] left-[3%] flex h-16 w-16 rotate-[-8deg] items-center justify-center rounded-[10px] border border-clay/45 text-clay/80"
            >
              <span class="font-display text-xl leading-none tracking-[0.1em]">阅</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ================= 功能板块 ================= -->
    <section id="features" class="scroll-mt-24 border-t border-line/70 bg-card/40">
      <div class="mx-auto max-w-[1200px] px-5 py-20 lg:px-8 lg:py-24">
        <div class="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p class="eyebrow">Services · 服务</p>
            <h2 class="mt-3 font-display text-3xl font-semibold tracking-wide text-ink md:text-[40px]">
              在这里，你可以
            </h2>
          </div>
          <p class="max-w-md text-sm leading-7 text-muted">
            从检索一本书到按时归还，借阅流程的每一步都被认真设计，简单、清晰、值得信赖。
          </p>
        </div>

        <div class="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <article
            v-for="(feature, index) in features"
            :key="feature.title"
            class="group rounded-[20px] border border-line bg-card p-6 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-lift"
          >
            <div class="flex items-start justify-between">
              <span
                class="flex h-11 w-11 items-center justify-center rounded-[14px] bg-brand-50 text-brand-700 transition-colors duration-300 group-hover:bg-brand-600 group-hover:text-white"
              >
                <component :is="feature.icon" :size="20" :stroke-width="1.7" />
              </span>
              <span class="font-display text-xs tracking-[0.2em] text-muted">
                0{{ index + 1 }}
              </span>
            </div>
            <h3 class="mt-5 font-display text-lg font-semibold tracking-wide text-ink">
              {{ feature.title }}
            </h3>
            <p class="mt-2 text-[13px] leading-7 text-muted">{{ feature.desc }}</p>
          </article>
        </div>
      </div>
    </section>

    <!-- ================= 借阅规则 ================= -->
    <section id="rules" class="relative scroll-mt-16 overflow-hidden bg-brand-900 text-paper">
      <div
        class="pointer-events-none absolute inset-0 opacity-60"
        style="background-image: radial-gradient(ellipse 50% 60% at 10% 0%, rgba(199,162,74,.14), transparent 60%), radial-gradient(ellipse 40% 50% at 92% 100%, rgba(60,118,96,.35), transparent 65%)"
      ></div>
      <div class="relative mx-auto max-w-[1200px] px-5 py-16 lg:px-8 lg:py-20">
        <div class="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div class="max-w-lg">
            <p class="eyebrow !text-brand-300">Borrowing Rules</p>
            <h2 class="mt-3 font-display text-3xl font-semibold tracking-wide text-paper md:text-[38px]">
              借阅规则，简单清楚
            </h2>
            <p class="mt-4 text-sm leading-7 text-brand-100/75">
              按时归还，是对下一本书的尊重。所有规则由系统自动生效，无需人工登记。
            </p>
          </div>
          <div class="flex items-center gap-2.5 text-xs text-brand-200/90">
            <Clock :size="15" />
            借阅期限与罚金由系统自动计算
          </div>
        </div>

        <div class="mt-12 grid gap-px overflow-hidden rounded-[20px] border border-white/15 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
          <div v-for="rule in rules" :key="rule.label" class="bg-brand-900/70 px-7 py-8 backdrop-blur-sm">
            <p class="font-display text-[38px] font-semibold leading-none">
              <span class="text-gold">{{ rule.value }}</span>
              <span class="ml-1.5 text-sm font-normal text-brand-100/85">{{ rule.unit }}</span>
            </p>
            <p class="mt-4 text-sm font-medium text-paper">{{ rule.label }}</p>
            <p class="mt-1.5 text-xs leading-6 text-brand-200/70">{{ rule.note }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- ================= 三步借书 ================= -->
    <section class="bg-paper">
      <div class="mx-auto max-w-[1200px] px-5 py-20 lg:px-8 lg:py-24">
        <div class="text-center">
          <p class="eyebrow">How It Works</p>
          <h2 class="mt-3 font-display text-3xl font-semibold tracking-wide text-ink md:text-[40px]">
            三步借到一本书
          </h2>
          <p class="mx-auto mt-4 max-w-lg text-sm leading-7 text-muted">
            不需要排队，也不需要纸笔登记。登录、找书、借阅，剩下的交给系统。
          </p>
        </div>

        <div class="relative mt-14 grid gap-12 md:grid-cols-3 md:gap-8">
          <div
            class="pointer-events-none absolute left-[18%] right-[18%] top-8 hidden border-t border-dashed border-line md:block"
          ></div>
          <div v-for="step in steps" :key="step.no" class="relative text-center">
            <div
              class="relative mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-line bg-card shadow-soft"
            >
              <span class="font-display text-xl font-semibold tracking-wider text-brand-700">{{ step.no }}</span>
            </div>
            <h3 class="mt-6 font-display text-lg font-semibold tracking-wide text-ink">{{ step.title }}</h3>
            <p class="mx-auto mt-2.5 max-w-xs text-[13px] leading-7 text-muted">{{ step.desc }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- ================= 入口区 ================= -->
    <section class="border-y border-line/70 bg-paper-2/55">
      <div class="mx-auto max-w-[1200px] px-5 py-20 lg:px-8 lg:py-24">
        <div class="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p class="eyebrow">Start Here</p>
            <h2 class="mt-3 font-display text-3xl font-semibold tracking-wide text-ink md:text-[40px]">
              现在，从这里开始
            </h2>
          </div>
          <p class="max-w-sm text-sm leading-7 text-muted">
            选择你要进入的页面，开始一段安静的阅读时光。
          </p>
        </div>

        <div class="mt-12 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <RouterLink
            v-for="entry in entries"
            :key="entry.title"
            :to="entry.to"
            class="group relative flex flex-col justify-between overflow-hidden rounded-[22px] border p-7 transition-all duration-300 hover:-translate-y-1 hover:shadow-lift"
            :class="
              entry.featured
                ? 'border-brand-800 bg-brand-800 text-paper'
                : 'border-line bg-card text-ink shadow-soft hover:border-brand-200'
            "
          >
            <div
              v-if="entry.featured"
              class="pointer-events-none absolute inset-0 opacity-50"
              style="background-image: radial-gradient(ellipse 80% 50% at 90% 0%, rgba(199,162,74,.22), transparent 60%)"
            ></div>
            <div class="relative">
              <span
                class="flex h-11 w-11 items-center justify-center rounded-[14px]"
                :class="entry.featured ? 'bg-white/10 text-gold' : 'bg-brand-50 text-brand-700'"
              >
                <component :is="entry.icon" :size="20" :stroke-width="1.7" />
              </span>
              <h3 class="mt-6 font-display text-xl font-semibold tracking-wide">{{ entry.title }}</h3>
              <p
                class="mt-2.5 text-[13px] leading-7"
                :class="entry.featured ? 'text-brand-100/80' : 'text-muted'"
              >
                {{ entry.desc }}
              </p>
            </div>
            <div class="relative mt-8 flex items-center gap-2 text-sm font-medium">
              <span :class="entry.featured ? 'text-gold' : 'text-brand-700'">{{ entry.label }}</span>
              <span
                class="flex h-7 w-7 items-center justify-center rounded-full border transition-all duration-300 group-hover:translate-x-1"
                :class="
                  entry.featured
                    ? 'border-white/25 text-paper group-hover:bg-white/10'
                    : 'border-line text-brand-700 group-hover:border-brand-300 group-hover:bg-brand-50'
                "
              >
                <ArrowRight :size="14" />
              </span>
            </div>
          </RouterLink>
        </div>
      </div>
    </section>

    <!-- ================= 关于 ================= -->
    <section id="about" class="scroll-mt-24 bg-paper">
      <div class="mx-auto grid max-w-[1200px] gap-12 px-5 py-20 lg:grid-cols-[0.9fr_1.1fr] lg:px-8 lg:py-24">
        <div>
          <p class="eyebrow">About</p>
          <h2 class="mt-3 font-display text-3xl font-semibold tracking-wide text-ink md:text-[38px]">
            关于「拾卷」
          </h2>
          <div class="mt-6 flex items-start gap-3 text-brand-600">
            <span class="mt-1 h-px w-8 shrink-0 bg-brand-500/60"></span>
            <p class="font-display text-lg leading-8 text-ink/80">
              拾起一卷书，<br />也拾起一段安静的时光。
            </p>
          </div>
        </div>
        <div class="space-y-5 text-sm leading-8 text-muted">
          <p>
            「拾卷」是一个面向读者与馆员的图书馆借阅平台。在这里，你可以检索馆藏、在线借阅、续借与归还，系统会替你记录每一次借阅与到期提醒。
          </p>
          <p>
            我们相信，好的借阅体验应该像翻开一本书一样自然——没有复杂的流程，只有清晰的信息与恰到好处的提醒。
          </p>
          <div class="grid gap-3 pt-2 sm:grid-cols-3">
            <div class="rounded-2xl border border-line bg-card px-4 py-3">
              <p class="font-display text-sm font-semibold text-ink">纸页与墨绿</p>
              <p class="mt-1 text-xs text-muted">安静、克制的界面气质</p>
            </div>
            <div class="rounded-2xl border border-line bg-card px-4 py-3">
              <p class="font-display text-sm font-semibold text-ink">80 馆藏 · 20 电子书</p>
              <p class="mt-1 text-xs text-muted">覆盖 10 个图书分类</p>
            </div>
            <div class="rounded-2xl border border-line bg-card px-4 py-3">
              <p class="font-display text-sm font-semibold text-ink">课程大作业</p>
              <p class="mt-1 text-xs text-muted">图书馆借阅平台</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ================= 页脚 ================= -->
    <footer class="border-t border-line bg-[#f1ebdf]">
      <div class="mx-auto max-w-[1200px] px-5 py-12 lg:px-8">
        <div class="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
          <div class="max-w-sm">
            <div class="flex items-center gap-3">
              <span class="flex h-10 w-10 items-center justify-center rounded-[13px] bg-brand-800 text-paper">
                <BookMarked :size="19" :stroke-width="1.7" />
              </span>
              <span class="leading-none">
                <span class="block font-display text-xl font-semibold tracking-[0.18em] text-ink">拾卷</span>
                <span class="mt-1.5 block text-[9px] tracking-[0.3em] text-muted">图书馆借阅平台</span>
              </span>
            </div>
            <p class="mt-5 text-sm leading-7 text-muted">
              拾起一卷书，让阅读回到简单而专注的样子。
            </p>
          </div>
          <div class="flex gap-14 text-sm">
            <div>
              <p class="font-display text-sm font-semibold text-ink">探索</p>
              <div class="mt-4 flex flex-col gap-2.5 text-muted">
                <RouterLink to="/books" class="transition-colors hover:text-brand-700">馆藏图书</RouterLink>
                <RouterLink to="/ebooks" class="transition-colors hover:text-brand-700">电子书房</RouterLink>
                <a href="#rules" class="transition-colors hover:text-brand-700">借阅规则</a>
                <a href="#features" class="transition-colors hover:text-brand-700">服务介绍</a>
              </div>
            </div>
            <div>
              <p class="font-display text-sm font-semibold text-ink">账号</p>
              <div class="mt-4 flex flex-col gap-2.5 text-muted">
                <RouterLink to="/login" class="transition-colors hover:text-brand-700">登录</RouterLink>
                <RouterLink to="/register" class="transition-colors hover:text-brand-700">注册</RouterLink>
                <RouterLink to="/my/borrows" class="transition-colors hover:text-brand-700">我的借阅</RouterLink>
              </div>
            </div>
          </div>
        </div>
        <div
          class="mt-10 flex flex-col gap-2 border-t border-line pt-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between"
        >
          <p>© {{ year }} 拾卷 · 图书馆借阅平台</p>
          <p>课程大作业 · 图书馆借阅平台</p>
        </div>
      </div>
    </footer>
  </div>
</template>

<style scoped>
@keyframes float-y {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-8px);
  }
}

.float-slow {
  animation: float-y 7s ease-in-out infinite;
}

.float-slower {
  animation: float-y 9s ease-in-out infinite 0.8s;
}

@media (prefers-reduced-motion: reduce) {
  .float-slow,
  .float-slower {
    animation: none;
  }
}
</style>
