<script setup lang="ts">
defineProps<{
  collapsed: boolean
}>()
</script>

<template>
  <div class="sidebar-logo">
    <router-link to="/" class="logo-link">
      <span class="logo-icon">&gt;_</span>
      <span v-show="!collapsed" class="logo-text">Tool</span>
    </router-link>
  </div>
</template>

<style scoped>
.sidebar-logo {
  padding: 20px 20px;
  flex: 0 0 auto;
}

.logo-link {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--text-sidebar-active);
  text-decoration: none;
}

.logo-icon {
  font-size: 22px;
  font-weight: 700;
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  color: var(--color-brand);
  line-height: 1;
  flex-shrink: 0;
}

.logo-text {
  font-size: 19px;
  font-weight: 700;
  letter-spacing: -0.2px;
  white-space: nowrap;
}
</style>
