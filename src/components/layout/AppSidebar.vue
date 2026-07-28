<script setup lang="ts">
import SidebarLogo from './SidebarLogo.vue'
import SidebarNav from './SidebarNav.vue'
import ThemeToggle from './ThemeToggle.vue'

defineProps<{
  collapsed: boolean
  mobileOpen: boolean
}>()

const emit = defineEmits<{
  toggle: []
  close: []
}>()
</script>

<template>
  <!-- 移动端 overlay 遮罩 -->
  <div
    class="sidebar-overlay"
    :class="{ visible: mobileOpen }"
    @click="emit('close')"
  />

  <aside class="sidebar" :class="{ collapsed, 'mobile-open': mobileOpen }">
    <div class="sidebar-header">
      <SidebarLogo :collapsed="collapsed" />
      <button
        class="collapse-btn"
        @click="emit('toggle')"
        :title="collapsed ? '展开侧边栏' : '收起侧边栏'"
      >
        <span class="collapse-arrow">{{ collapsed ? '&lt;' : '&gt;' }}</span>
      </button>
    </div>

    <SidebarNav :collapsed="collapsed" @navigate="emit('close')" />

    <ThemeToggle :collapsed="collapsed" />

    <!-- 移动端关闭按钮 -->
    <button class="mobile-close-btn" @click="emit('close')" aria-label="关闭菜单">
      X
    </button>
  </aside>
</template>

<style scoped>
.sidebar {
  width: 240px;
  min-height: 100vh;
  background: var(--bg-sidebar);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  transition: width 0.2s ease, transform 0.25s ease;
  overflow: hidden;
  z-index: 100;
}

.sidebar.collapsed {
  width: 56px;
}

/* ---- 头部：Logo + 折叠按钮 ---- */
.sidebar-header {
  display: flex;
  align-items: center;
  border-bottom: 1px solid var(--border-color);
}

.collapse-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  margin-right: 8px;
  margin-left: auto;
  flex-shrink: 0;
  background: transparent;
  border: none;
  border-radius: 4px;
  color: var(--text-muted);
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  font-size: 11px;
}

.collapse-btn:hover {
  background: var(--bg-sidebar-hover);
  color: var(--text-sidebar-active);
}

.collapse-arrow {
  line-height: 1;
}

/* 折叠时按钮居中 */
.sidebar.collapsed .sidebar-header {
  justify-content: center;
  padding: 0;
}

.sidebar.collapsed .collapse-btn {
  margin: 0 auto;
}

/* ---- overlay 遮罩 ---- */
.sidebar-overlay {
  display: none;
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.35);
  z-index: 99;
  transition: opacity 0.25s ease;
  opacity: 0;
}

/* ---- 移动端关闭按钮（仅小屏可见） ---- */
.mobile-close-btn {
  display: none;
  position: absolute;
  top: 12px;
  right: 12px;
  width: 32px;
  height: 32px;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  border-radius: 4px;
  color: var(--text-sidebar);
  font-size: 18px;
  cursor: pointer;
  z-index: 10;
}

.mobile-close-btn:hover {
  background: var(--bg-sidebar-hover);
}

/* ================================
   移动端 / 平板 (< 1024px)
   ================================ */
@media (max-width: 1023px) {
  .sidebar {
    position: fixed;
    left: 0;
    top: 0;
    transform: translateX(-100%);
    box-shadow: var(--shadow-lg);
  }

  .sidebar.mobile-open {
    transform: translateX(0);
  }

  .sidebar.collapsed {
    width: 240px; /* 移动端不折叠，保持完整宽度 */
  }

  .collapse-btn {
    display: none; /* 移动端隐藏折叠按钮 */
  }

  .mobile-close-btn {
    display: flex;
  }

  .sidebar-overlay {
    display: block;
    pointer-events: none;
  }

  .sidebar-overlay.visible {
    opacity: 1;
    pointer-events: auto;
  }
}
</style>
