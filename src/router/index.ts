import { createRouter, createWebHashHistory } from 'vue-router'

const TITLES: Record<string, string> = {
  '/': 'Tool',
  '/json-viewer': 'JSON 查看器',
  '/sql-formatter': 'SQL 格式化',
  '/timestamp': '时间戳转换',
  '/password': '密码生成器',
  '/color': '颜色转换',
  '/image-compress': '图片压缩',
}

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/HomeView.vue'),
    },
    {
      path: '/json-viewer',
      name: 'json-viewer',
      component: () => import('@/views/JsonViewer.vue'),
    },
    {
      path: '/sql-formatter',
      name: 'sql-formatter',
      component: () => import('@/views/SqlFormatter.vue'),
    },
    {
      path: '/timestamp',
      name: 'timestamp',
      component: () => import('@/views/TimestampTool.vue'),
    },
    {
      path: '/password',
      name: 'password',
      component: () => import('@/views/PasswordTool.vue'),
    },
    {
      path: '/color',
      name: 'color',
      component: () => import('@/views/ColorTool.vue'),
    },
    {
      path: '/image-compress',
      name: 'image-compress',
      component: () => import('@/views/ImageTool.vue'),
    },
  ],
})

router.afterEach((to) => {
  const title = TITLES[to.path]
  document.title = title ? `${title} - Tool` : 'Tool'
})

export default router
