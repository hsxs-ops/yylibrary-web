import 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    /** 页面标题，用于 document.title */
    title?: string
    /** 是否为公开页面（无需登录即可访问） */
    public?: boolean
  }
}

export {}
