<script setup lang="ts">
import { useRouter } from 'vue-router'
import type { NavItem } from '@/types'

const router = useRouter()

const tools: NavItem[] = [
  { path: '/json-viewer',    label: 'JSON 查看器',   icon: '{}',   available: true },
  { path: '/sql-formatter',  label: 'SQL 格式化',    icon: 'SQ',   available: true },
  { path: '/timestamp',      label: '时间戳转换',    icon: 'ts',   available: true },
  { path: '/password',       label: '密码生成器',    icon: '**',   available: true },
  { path: '/color',          label: '颜色转换',      icon: '#',    available: true },
  { path: '/image-compress', label: '图片压缩',      icon: 'IMG',  available: true },
  { path: '/base64',         label: 'Base64 编解码', icon: '64',   available: false },
  { path: '/url-encode',     label: 'URL 编解码',    icon: 'URL',  available: false },
  { path: '/regex',          label: '正则测试器',    icon: '.*',   available: false },
]

function goTool(path: string, available: boolean) {
  if (available) {
    router.push(path)
  }
}
</script>

<template>
  <div class="home">
    <div class="home-hero">
      <h1 class="home-title">&gt;_ Tool</h1>
      <p class="home-subtitle">开发者常用小工具集合，所有数据仅在浏览器本地处理</p>
    </div>

    <div class="tool-grid">
      <div
        v-for="tool in tools"
        :key="tool.path"
        :class="['tool-card', { 'tool-disabled': !tool.available }]"
        @click="goTool(tool.path, tool.available)"
      >
        <span class="tool-icon">{{ tool.icon }}</span>
        <span class="tool-name">{{ tool.label }}</span>
        <span v-if="!tool.available" class="tool-coming">即将</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.home {
  max-width: 800px;
  margin: 0 auto;
  padding: 80px 32px 64px;
}

/* Hero */
.home-hero {
  text-align: center;
  margin-bottom: 48px;
}

.home-title {
  font-size: 28px;
  font-weight: 700;
  color: var(--text-primary);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  margin-bottom: 12px;
}

.home-subtitle {
  font-size: 15px;
  color: var(--text-muted);
  line-height: 1.6;
}

/* Tool grid */
.tool-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
}

.tool-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 26px 18px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s;
  text-align: center;
}

.tool-card:hover:not(.tool-disabled) {
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent-light);
  transform: translateY(-2px);
}

.tool-card.tool-disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.tool-icon {
  font-size: 28px;
  line-height: 1;
  font-weight: 700;
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  color: var(--accent);
}

.tool-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
}

.tool-coming {
  font-size: 10px;
  font-weight: 600;
  color: var(--text-muted);
  background: var(--tag-bg);
  padding: 2px 8px;
  border-radius: 4px;
  letter-spacing: 0.5px;
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
}

/* Responsive */
@media (max-width: 767px) {
  .home {
    padding: 40px 18px 48px;
  }

  .home-title {
    font-size: 24px;
  }

  .tool-grid {
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }

  .tool-card {
    padding: 16px 8px;
    gap: 6px;
  }

  .tool-icon {
    font-size: 22px;
  }

  .tool-name {
    font-size: 13px;
  }
}
</style>
