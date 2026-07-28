<script setup lang="ts">
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import { useThemeStore } from '@/stores/themeStore'
import type { NavItem } from '@/types'

const route = useRoute()
const theme = useThemeStore()
const mobileOpen = ref(false)

const navItems: NavItem[] = [
  { path: '/', label: '首页', icon: '', available: true },
  { path: '/json-viewer', label: 'JSON 查看器', icon: '', available: true },
  { path: '/sql-formatter', label: 'SQL 格式化', icon: '', available: true },
  { path: '/timestamp', label: '时间戳转换', icon: '', available: true },
  { path: '/password', label: '密码生成器', icon: '', available: true },
  { path: '/color', label: '颜色转换', icon: '', available: true },
  { path: '/image-compress', label: '图片压缩', icon: '', available: true },
]

function isActive(path: string): boolean {
  if (path === '/') return route.path === '/'
  return route.path === path || route.path.startsWith(path + '/')
}

function closeMobile() {
  mobileOpen.value = false
}
</script>

<template>
  <div class="app-layout">
    <!-- ── Top navigation bar ── -->
    <header class="topnav">
      <div class="topnav-inner">
        <!-- Brand -->
        <router-link to="/" class="topnav-brand" @click="closeMobile">
          <span class="brand-icon">&gt;_</span>
          <span class="brand-text">Tool</span>
        </router-link>

        <!-- Desktop nav links — centered -->
        <nav class="topnav-links">
          <router-link
            v-for="item in navItems"
            :key="item.path"
            :to="item.path"
            :class="['topnav-link', { active: isActive(item.path) }]"
          >
            {{ item.label }}
          </router-link>
        </nav>

        <!-- Right side actions -->
        <div class="topnav-actions">
          <!-- Theme toggle -->
          <button
            class="topnav-icon-btn"
            @click="theme.toggle"
            :title="`切换主题：${theme.resolved === 'dark' ? '浅色' : '深色'}`"
          >
            <!-- sun icon (light mode) -->
            <svg v-if="theme.resolved === 'dark'" class="icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
            <!-- moon icon (dark mode) -->
            <svg v-else class="icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            </svg>
          </button>

          <!-- Mobile menu button -->
          <button
            class="topnav-icon-btn mobile-menu-btn"
            @click="mobileOpen = !mobileOpen"
            aria-label="菜单"
          >
            <svg v-if="!mobileOpen" class="icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
            <svg v-else class="icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      <!-- Mobile dropdown -->
      <nav v-if="mobileOpen" class="topnav-mobile-menu">
        <router-link
          v-for="item in navItems"
          :key="item.path"
          :to="item.path"
          :class="['topnav-mobile-link', { active: isActive(item.path) }]"
          @click="closeMobile"
        >
          {{ item.label }}
        </router-link>
        <button class="topnav-mobile-link theme-mobile-btn" @click="theme.toggle">
          {{ theme.resolved === 'dark' ? '浅色模式' : '深色模式' }}
        </button>
      </nav>
    </header>

    <!-- ── Main content ── -->
    <main class="main-content">
      <router-view />
    </main>
  </div>
</template>

<style scoped>
.app-layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: var(--bg-page);
}

/* ===== Top navigation bar ===== */
.topnav {
  position: sticky;
  top: 0;
  z-index: 50;
  background: var(--bg-page);
  border-bottom: 1px solid var(--border);
}

.topnav-inner {
  display: flex;
  align-items: center;
  height: 56px;
  padding: 0 20px;
  gap: 16px;
}

/* Brand */
.topnav-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  text-decoration: none;
  flex-shrink: 0;
}

.brand-icon {
  font-size: 20px;
  font-weight: 700;
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  color: var(--accent);
  line-height: 1;
}

.brand-text {
  font-size: 17px;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: -0.2px;
}

/* Desktop nav links */
.topnav-links {
  display: none;
  align-items: center;
  gap: 4px;
  flex: 1;
  justify-content: center;
}

@media (min-width: 768px) {
  .topnav-links {
    display: flex;
  }
}

.topnav-link {
  padding: 6px 14px;
  font-size: 14px;
  font-weight: 500;
  color: var(--text-muted);
  text-decoration: none;
  border-radius: 8px;
  transition: background 0.15s, color 0.15s;
  white-space: nowrap;
}

.topnav-link:hover {
  color: var(--text-primary);
  background: var(--tag-bg);
}

.topnav-link.active {
  color: var(--text-primary);
  background: var(--accent-light);
}

/* Right actions */
.topnav-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.topnav-icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  background: transparent;
  border: none;
  border-radius: 8px;
  color: var(--text-muted);
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.topnav-icon-btn:hover {
  color: var(--text-primary);
  background: var(--tag-bg);
}

.icon-sm {
  width: 18px;
  height: 18px;
}

/* Mobile menu button — only visible on small screens */
.mobile-menu-btn {
  display: flex;
}

@media (min-width: 768px) {
  .mobile-menu-btn {
    display: none;
  }
}

/* Mobile dropdown */
.topnav-mobile-menu {
  border-top: 1px solid var(--border);
  padding: 8px 12px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

@media (min-width: 768px) {
  .topnav-mobile-menu {
    display: none;
  }
}

.topnav-mobile-link {
  display: block;
  padding: 10px 14px;
  font-size: 15px;
  font-weight: 500;
  color: var(--text-muted);
  text-decoration: none;
  border-radius: 8px;
  transition: background 0.15s, color 0.15s;
}

.topnav-mobile-link:hover {
  color: var(--text-primary);
  background: var(--tag-bg);
}

.topnav-mobile-link.active {
  color: var(--text-primary);
  background: var(--accent-light);
}

.theme-mobile-btn {
  background: transparent;
  border: none;
  width: 100%;
  text-align: left;
  cursor: pointer;
  font-family: inherit;
}

/* ===== Main content ===== */
.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
}
</style>
