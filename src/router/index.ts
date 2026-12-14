import { createRouter, createWebHashHistory } from 'vue-router'

import { collections, navItems } from '@/config/tools'

const TITLES = Object.fromEntries(navItems.map(item => [item.path, item.label]))

const router = createRouter({
  history: createWebHashHistory(),
  scrollBehavior(to, from, savedPosition) { return savedPosition ?? (to.path !== from.path ? { top: 0 } : undefined) },
  routes: [
    ...collections.map(collection => ({ path: collection.path, name: `collection-${collection.path.slice(1)}`, component: () => import('@/views/HomeView.vue'), props: { collectionPath: collection.path } })),
    { path: '/reaction-test', name: 'reaction-test', component: () => import('@/views/ReactionTool.vue') },
    { path: '/qr-code', name: 'qr-code', component: () => import('@/views/QrTool.vue') },
    { path: '/decision-wheel', name: 'decision-wheel', component: () => import('@/views/WheelTool.vue') },
    { path: '/wallpaper', redirect: '/' },
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/HomeView.vue'),
    },
    {
      path: '/calculator',
      name: 'calculator',
      component: () => import('@/views/CalculatorTool.vue'),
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
    {
      path: '/text-counter',
      name: 'text-counter',
      component: () => import('@/views/TextCounter.vue'),
    },
  ],
})

router.afterEach((to) => {
  const title = TITLES[to.path]
  document.title = title ? `${title} - 工具空间` : '工具空间'
})

export default router
