<script setup lang="ts">
withDefaults(defineProps<{ name: string; size?: number }>(), { size: 16 })

const paths: Record<string, string[]> = {
  star: ['m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z'],
  reaction: ['m13 2-8 12h6l-1 8 9-13h-6l0-7Z'],
  '/reaction-test': ['m13 2-8 12h6l-1 8 9-13h-6l0-7Z'],
  everyday: ['M3 5h18v16H3z M7 3v4 M17 3v4 M3 10h18 M7 14h3 M7 17h6'],
  development: ['m8 6-6 6 6 6 M16 6l6 6-6 6 M14 3l-4 18'],
  design: ['M4 3h16v18H4z M4 16l5-5 4 4 3-3 4 4 M15 7h.01'],
  fun: ['M9 9V5a3 3 0 0 1 6 0v4 M6 9h12l3 9a2 2 0 0 1-3 2l-3-3H9l-3 3a2 2 0 0 1-3-2l3-9Z M7 12v4 M5 14h4 M16 12h.01 M18 15h.01'],
  '/qr-code': ['M3 3h6v6H3z M15 3h6v6h-6z M3 15h6v6H3z M15 15h2v2h-2z M20 14v3 M14 20h3 M20 20h1v1h-1z M12 4v3 M4 12h3 M12 11v2h2'],
  '/decision-wheel': ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z M12 3v6 M12 15v6 M3 12h6 M15 12h6 M5.6 5.6l4.3 4.3 M14.1 14.1l4.3 4.3 M5.6 18.4l4.3-4.3 M14.1 9.9l4.3-4.3', 'M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'],
  '/': ['M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'],
  '/calculator': ['M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z', 'M8 7h8 M8 12h1 M15 12h1 M8 16h1 M15 16h1'],
  '/text-counter': ['M4 5h16 M12 5v15 M8 20h8 M4 9V5 M20 9V5'],
  '/json-viewer': ['M8 3H6a2 2 0 0 0-2 2v4a3 3 0 0 1-2 3 3 3 0 0 1 2 3v4a2 2 0 0 0 2 2h2 M16 3h2a2 2 0 0 1 2 2v4a3 3 0 0 0 2 3 3 3 0 0 0-2 3v4a2 2 0 0 1-2 2h-2 M10 12h.01 M14 12h.01'],
  '/sql-formatter': ['M20 6c0 2.2-3.6 4-8 4S4 8.2 4 6s3.6-4 8-4 8 1.8 8 4Z M4 6v12c0 2.2 3.6 4 8 4s8-1.8 8-4V6 M4 12c0 2.2 3.6 4 8 4s8-1.8 8-4'],
  '/timestamp': ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z M12 7v5l3 2'],
  '/password': ['M6 10h12a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3'],
  '/color': ['M12 3C9 7 5 10 5 14a7 7 0 0 0 14 0c0-4-4-7-7-11Z M9 16a3 3 0 0 0 3 2'],
  '/image-compress': ['M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z M3 16l5-5 5 5 3-3 5 5 M16 7h.01'],
  sun: ['M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.5 1.5 M17.5 17.5 19 19 M5 19l1.5-1.5 M17.5 6.5 19 5'],
  moon: ['M20.8 13A9 9 0 0 1 11 3.2 9 9 0 1 0 20.8 13Z'],
  monitor: ['M4 3h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z M8 21h8 M12 17v4'],
  search: ['M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15Z M16 16l5 5'],
  arrow: ['M5 12h14 M13 6l6 6-6 6'],
  menu: ['M4 6h16 M4 12h16 M4 18h16'],
  close: ['M6 6l12 12 M6 18 18 6'],
  panel: ['M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z M9 3v18'],
  chevron: ['m9 5 7 7-7 7'],
  shield: ['m12 2 8 3v6c0 5-8 11-8 11S4 16 4 11V5l8-3Z m-4 10 3 3 5-6'],
}
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
    <path v-for="(path, index) in paths[name] ?? paths['/']" :key="index" :d="path" />
  </svg>
</template>
