<script setup lang="ts">
import { computed, ref, onUnmounted } from 'vue'
import { useImageStore } from '@/stores/imageStore'
import { formatSize } from '@/utils/imageCompress'

import ToolIcon from '@/components/common/ToolIcon.vue'

const settingsVisible = ref(true)
const store = useImageStore()

const SIZE_PRESETS = [
  { value: '0x0', label: '保持原始尺寸', width: 0, height: 0 },
  { value: '3840x2160', label: '4K · 3840 × 2160', width: 3840, height: 2160 },
  { value: '2560x1440', label: '2K · 2560 × 1440', width: 2560, height: 1440 },
  { value: '2560x1080', label: '宽屏 · 2560 × 1080', width: 2560, height: 1080 },
  { value: '1920x1080', label: 'Full HD · 1920 × 1080', width: 1920, height: 1080 },
  { value: '1280x720', label: 'HD · 1280 × 720', width: 1280, height: 720 },
  { value: '1080x1080', label: '方形 · 1080 × 1080', width: 1080, height: 1080 },
] as const

const selectedPreset = computed(() => {
  const match = SIZE_PRESETS.find(
    (preset) => preset.width === store.maxWidth && preset.height === store.maxHeight,
  )
  return match?.value ?? 'custom'
})

// --- 拖拽状态 ---
const isDragging = ref(false)
const fileInput = ref<HTMLInputElement>()

function onDragOver(e: DragEvent) {
  e.preventDefault()
  isDragging.value = true
}

function onDragLeave() {
  isDragging.value = false
}

function onDrop(e: DragEvent) {
  e.preventDefault()
  isDragging.value = false
  const files = e.dataTransfer?.files
  if (files?.length) store.addFiles(files)
}

function onFileChange(e: Event) {
  const target = e.target as HTMLInputElement
  const files = target.files
  if (files?.length) store.addFiles(files)
  // 重置 input 以允许重复选同一文件
  target.value = ''
}

function triggerUpload() {
  fileInput.value?.click()
}

// --- 质量滑块防抖 ---
let debounceTimer: ReturnType<typeof setTimeout>
function onQualityChange() {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    store.runCompress()
  }, 200)
}

function onFormatChange() {
  store.runCompress()
}

function onSizeChange() {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    store.runCompress()
  }, 300)
}

function applySizePreset(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  const preset = SIZE_PRESETS.find((item) => item.value === value)
  if (!preset) return
  store.maxWidth = preset.width
  store.maxHeight = preset.height
  onSizeChange()
}

function updateDimension(key: 'maxWidth' | 'maxHeight', event: Event) {
  const input = event.target as HTMLInputElement
  const digits = input.value.replace(/\D/g, '')
  if (input.value !== digits) input.value = digits
  store[key] = digits ? Number(digits) : 0
  onSizeChange()
}

// --- 预览模式 ---
type PreviewMode = 'split' | 'original' | 'compressed'
const previewMode = ref<PreviewMode>('split')
onUnmounted(() => clearTimeout(debounceTimer))
</script>

<template>
  <div class="image-tool">
    <!-- 顶部标题栏 -->

    <div class="viewer-body">
      <div class="img-main">
        <input
          ref="fileInput"
          type="file"
          accept="image/*"
          multiple
          class="img-file-input"
          @change="onFileChange"
        />

        <!-- ====== 上传区 ====== -->
        <div
          v-if="!store.hasImage"
          role="button" tabindex="0"
          @keydown.enter.prevent="triggerUpload"
          @keydown.space.prevent="triggerUpload"
          :class="['img-dropzone', { dragging: isDragging }]"
          @dragover="onDragOver"
          @dragleave="onDragLeave"
          @drop="onDrop"
          @click="triggerUpload"
        >
          <ToolIcon class="drop-icon" name="/image-compress" :size="40" />
          <div class="drop-title">拖拽多张图片到此处，或点击选择</div>
          <div class="drop-hint">支持批量选择 JPG / PNG / WebP / GIF / SVG / BMP</div>
        </div>

        <!-- ====== 主内容区 ====== -->
        <template v-else>
          <Teleport to="#tool-controls">
            <button class="settings-toggle" :aria-pressed="settingsVisible" @click="settingsVisible = !settingsVisible">
              <ToolIcon name="panel" /> 输出设置
            </button>
          </Teleport>
          <div class="img-content-scroll" :class="{ expanded: settingsVisible }">
          <!-- 设置面板 -->
          <div v-show="settingsVisible" class="img-settings">
            <div class="setting-group">
              <label class="setting-label">输出格式</label>
              <div class="format-tabs">
                <button
                  v-for="f in ([
                    { v: 'image/jpeg', label: 'JPEG' },
                    { v: 'image/webp', label: 'WebP' },
                    { v: 'image/png', label: 'PNG' },
                  ] as const)"
                  :key="f.v"
                  :class="['format-tab', { active: store.format === f.v }]"
                  @click="store.format = f.v; onFormatChange()"
                >
                  {{ f.label }}
                </button>
              </div>
            </div>

            <div class="setting-group">
              <label class="setting-label">
                压缩质量
                <span class="setting-val">{{ Math.round(store.quality * 100) }}%</span>
              </label>
              <input
                type="range"
                class="quality-slider"
                min="0.1"
                max="1"
                step="0.01"
                :value="store.quality"
                :disabled="store.format === 'image/png'"
                @input="store.quality = +($event.target as HTMLInputElement).value; onQualityChange()"
              />
              <div class="slider-labels" v-if="store.format !== 'image/png'">
                <span>最小体积</span>
                <span>最佳质量</span>
              </div>
              <div class="slider-labels" v-else>
                <span>PNG 为无损格式，质量参数无效</span>
              </div>
            </div>

            <div class="setting-group size-setting-group">
              <label class="setting-label">输出尺寸</label>
              <div class="preset-select-wrap">
                <select
                  class="preset-select"
                  :value="selectedPreset"
                  aria-label="选择常用输出尺寸"
                  @change="applySizePreset"
                >
                  <option
                    v-for="preset in SIZE_PRESETS"
                    :key="preset.value"
                    :value="preset.value"
                  >
                    {{ preset.label }}
                  </option>
                  <option value="custom">自定义尺寸</option>
                </select>
                <span class="select-chevron" aria-hidden="true"></span>
              </div>
              <div class="size-inputs">
                <div class="size-field">
                  <span class="size-hint">最大宽度</span>
                  <div class="size-input-wrap">
                    <input
                      type="text"
                      inputmode="numeric"
                      class="size-input"
                      :value="store.maxWidth || ''"
                      placeholder="不限"
                      aria-label="最大宽度"
                      @input="updateDimension('maxWidth', $event)"
                    />
                    <span class="size-unit">px</span>
                  </div>
                </div>
                <span class="size-sep">×</span>
                <div class="size-field">
                  <span class="size-hint">最大高度</span>
                  <div class="size-input-wrap">
                    <input
                      type="text"
                      inputmode="numeric"
                      class="size-input"
                      :value="store.maxHeight || ''"
                      placeholder="不限"
                      aria-label="最大高度"
                      @input="updateDimension('maxHeight', $event)"
                    />
                    <span class="size-unit">px</span>
                  </div>
                </div>
              </div>
              <div class="size-info" v-if="store.selectedItem?.originalWidth">
                原图尺寸：{{ store.selectedItem?.originalWidth }} × {{ store.selectedItem?.originalHeight }}
              </div>
              <div
                class="size-info"
                v-if="store.selectedItem?.compressedBlob"
              >
                输出尺寸：{{ store.selectedItem.compressedWidth }} × {{ store.selectedItem.compressedHeight }}
              </div>
            </div>
          </div>

          <!-- 图片队列 -->
          <div class="batch-panel">
            <div class="batch-header">
              <span>图片队列（{{ store.items.length }}）</span>
              <button class="batch-add" @click="triggerUpload">＋ 添加图片</button>
            </div>
            <div class="batch-list">
              <button
                v-for="item in store.items"
                :key="item.id"
                :class="['batch-item', { active: store.selectedItem?.id === item.id }]"
                @click="store.selectItem(item.id)"
              >
                <img :src="item.originalUrl" class="batch-thumb" alt="" loading="lazy" decoding="async" />
                <span class="batch-meta">
                  <span class="batch-name" :title="item.file.name">{{ item.file.name }}</span>
                  <span class="batch-size">
                    {{ formatSize(item.file.size) }}
                    <template v-if="item.compressedBlob"> → {{ formatSize(item.compressedBlob.size) }}</template>
                    <template v-else-if="item.status === 'processing'"> · 处理中</template>
                    <template v-else-if="item.status === 'error'"> · 失败</template>
                  </span>
                </span>
                <span
                  class="batch-remove"
                  title="移除"
                  @click.stop="store.removeItem(item.id)"
                >×</span>
              </button>
            </div>
          </div>

          <!-- 预览区 -->
          <div class="img-preview-area" v-if="store.selectedItem">
            <div class="preview-tabs">
              <button :class="['preview-tab', { active: previewMode === 'split' }]" @click="previewMode = 'split'">对比</button>
              <button :class="['preview-tab', { active: previewMode === 'original' }]" @click="previewMode = 'original'">原图</button>
              <button :class="['preview-tab', { active: previewMode === 'compressed' }]" @click="previewMode = 'compressed'" :disabled="!store.selectedItem.compressedBlob">压缩后</button>
            </div>

            <!-- 对比模式 -->
            <div v-if="previewMode === 'split'" class="split-view">
              <div class="split-pane">
                <div class="pane-label">原图</div>
                <div class="pane-info">{{ formatSize(store.selectedItem.file.size) }}</div>
                <div class="pane-img-wrap">
                  <img :src="store.selectedItem.originalUrl" class="pane-img" alt="原图" />
                </div>
              </div>
              <div class="split-pane" v-if="store.selectedItem.compressedBlob">
                <div class="pane-label">压缩后</div>
                <div class="pane-info">
                  {{ formatSize(store.selectedItem.compressedBlob.size) }}
                  <span class="size-saved">
                    （省 {{ ((1 - store.selectedItem.compressedBlob.size / store.selectedItem.file.size) * 100).toFixed(1) }}%）
                  </span>
                </div>
                <div class="pane-img-wrap">
                  <img :src="store.selectedItem.compressedUrl" class="pane-img" alt="压缩后" />
                </div>
              </div>
              <div class="split-pane" v-else>
                <div class="pane-label">压缩后</div>
                <div class="pane-loading" v-if="store.selectedItem.status === 'processing' || store.isProcessing">
                  <span class="spinner"></span>
                  处理中...
                </div>
                <div class="pane-empty" v-else>
                  调整参数后自动预览
                </div>
              </div>
            </div>

            <!-- 单图模式 -->
            <div v-else class="single-view">
              <div class="pane-img-wrap single">
                <img
                  :src="previewMode === 'original' ? store.selectedItem.originalUrl : store.selectedItem.compressedUrl"
                  class="pane-img"
                  :alt="previewMode === 'original' ? '原图' : '压缩后'"
                />
              </div>
            </div>
          </div>

          <!-- 操作栏 -->
          <div class="img-actions">
            <button class="btn btn-outline" @click="triggerUpload">
              添加图片
            </button>
            <button class="btn btn-outline" @click="store.clear()">
              清空
            </button>
            <button
              class="btn btn-primary"
              :disabled="!store.canDownloadSelected || store.isProcessing"
              @click="store.download()"
            >
              下载当前图片
            </button>
            <button
              v-if="store.items.length > 1"
              class="btn btn-primary"
              :disabled="!store.allDone || store.isProcessing || store.isCreatingZip"
              @click="store.downloadAll()"
            >
              <span v-if="store.isCreatingZip" class="spinner-small"></span>
              {{ store.isCreatingZip ? '正在打包' : 'ZIP 下载全部' }}
            </button>
          </div>
          </div>
        </template>
      </div>
    </div>

    <!-- 状态栏 -->
    <div :class="['status-bar', { 'status-error': store.error }]">
      <template v-if="!store.hasImage">
        <span class="status-dot idle"></span>
        <span>就绪 — 可一次选择多张图片，所有处理在本地完成</span>
      </template>
      <template v-else-if="store.isProcessing">
        <span class="status-dot ok"></span>
        <span>正在压缩 {{ Math.min(store.processedCount + 1, store.items.length) }} / {{ store.items.length }}...</span>
      </template>
      <template v-else-if="store.allDone && !store.error">
        <span class="status-dot ok"></span>
        <span>{{ store.items.length }} 张图片</span>
        <span class="status-sep">│</span>
        <span class="status-chunk">{{ store.totalOriginalSizeText }}</span>
        <span class="status-sep">→</span>
        <span class="status-chunk">{{ store.totalCompressedSizeText }}</span>
        <span class="status-sep">│</span>
        <span>节省 {{ store.totalSavedText }}</span>
        <span class="status-sep">│</span>
        <span>格式 {{ store.format.split('/')[1].toUpperCase() }}</span>
      </template>
      <template v-else-if="store.error">
        <span class="status-dot err"></span>
        <span>{{ store.error }}</span>
      </template>
    </div>
  </div>
</template>

<style scoped>
.image-tool {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--bg-page);
}

/* ====== 上传区 ====== */
.img-main {
  flex: 1;
  overflow: hidden;
  padding: 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  width: 100%;
}

.img-content-scroll {
  display: flex;
  flex-direction: column;
  gap: 14px;
  overflow: auto;
  flex: 1;
}

.img-dropzone {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 1px dashed var(--border-strong);
  border-radius: 5px;
  padding: 16px;
  text-align: center;
  cursor: pointer;
  transition: border-color 0.12s, background 0.12s;
  position: relative;
}

.img-dropzone:hover,
.img-dropzone.dragging {
  border-color: var(--accent);
  background: var(--accent-light);
}

.img-file-input {
  display: none;
}

.drop-icon {
  color: var(--accent);
  margin-bottom: 16px;
}

.drop-title {
  font-size: 17px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 8px;
}

.drop-hint {
  font-size: 14px;
  color: var(--text-muted);
}

/* ====== 设置面板 ====== */
.img-settings {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 5px;
  padding: 22px 24px;
  display: flex;
  flex-wrap: wrap;
  gap: 28px;
  box-shadow: var(--shadow-sm);
}

.setting-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 180px;
}

.size-setting-group {
  flex: 1;
  min-width: 0;
}

.setting-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  display: flex;
  align-items: center;
  gap: 8px;
}

.setting-val {
  color: var(--accent);
  font-weight: 700;
  font-size: 14px;
}

/* 格式切换 */
.format-tabs {
  display: flex;
  gap: 0;
  border: 1px solid var(--border);
  border-radius: 5px;
  overflow: hidden;
  background: var(--bg-input);
}

.format-tab {
  padding: 7px 16px;
  font-size: 13px;
  font-weight: 600;
  background: transparent;
  color: var(--text-secondary);
  border: none;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
}

.format-tab + .format-tab {
  border-left: 1px solid var(--border);
}

.format-tab:hover {
  background: var(--bg-elevated);
  color: var(--text-primary);
}

.format-tab.active {
  background: var(--accent);
  color: var(--text-on-accent);
}

/* 质量滑块 */
.quality-slider {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 6px;
  border-radius: 3px;
  background: var(--border);
  outline: none;
  cursor: pointer;
}

.quality-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--accent);
  cursor: pointer;
  border: 2px solid var(--bg-card);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
}

.quality-slider:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.slider-labels {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: var(--text-muted);
}

/* 尺寸预设与输入 */
.preset-select-wrap {
  position: relative;
  min-width: 250px;
}

.preset-select {
  width: 100%;
  height: 40px;
  padding: 0 40px 0 12px;
  appearance: none;
  border: 1px solid var(--border);
  border-radius: 5px;
  outline: none;
  background: var(--bg-input);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 13px;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s, box-shadow 0.15s;
}

.preset-select:hover {
  border-color: var(--text-muted);
}

.preset-select:focus {
  border-color: var(--accent);
  background: var(--bg-input-focus);
  box-shadow: 0 0 0 3px var(--accent-light);
}

.select-chevron {
  position: absolute;
  top: 50%;
  right: 14px;
  width: 7px;
  height: 7px;
  border-right: 1.5px solid var(--text-muted);
  border-bottom: 1.5px solid var(--text-muted);
  pointer-events: none;
  transform: translateY(-70%) rotate(45deg);
}

.size-inputs {
  display: flex;
  align-items: flex-end;
  gap: 10px;
}

.size-field {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 5px;
}

.size-hint {
  font-size: 11px;
  color: var(--text-muted);
}

.size-input-wrap {
  position: relative;
}

.size-input {
  width: 100%;
  height: 40px;
  padding: 0 38px 0 12px;
  border: 1px solid var(--border);
  border-radius: 5px;
  background: var(--bg-input);
  color: var(--text-primary);
  font-size: 14px;
  outline: none;
  transition: border-color 0.15s, background 0.15s, box-shadow 0.15s;
}

.size-input:focus {
  border-color: var(--accent);
  background: var(--bg-input-focus);
  box-shadow: 0 0 0 3px var(--accent-light);
}

.size-input::placeholder {
  color: var(--text-muted);
}

.size-unit {
  position: absolute;
  top: 50%;
  right: 12px;
  color: var(--text-muted);
  font-size: 11px;
  pointer-events: none;
  transform: translateY(-50%);
}

.size-sep {
  color: var(--text-muted);
  font-size: 14px;
  line-height: 40px;
}

.size-info {
  font-size: 12px;
  color: var(--text-muted);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
}

/* ====== 批量队列 ====== */
.batch-panel {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 5px;
  padding: 14px;
  box-shadow: var(--shadow-sm);
}

.batch-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 600;
}

.batch-add {
  padding: 4px 8px;
  border: 0;
  background: transparent;
  color: var(--accent);
  cursor: pointer;
  font: inherit;
}

.batch-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 8px;
  max-height: 176px;
  overflow: auto;
}

.batch-item {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 7px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--bg-page);
  color: var(--text-primary);
  cursor: pointer;
  text-align: left;
}

.batch-item:hover,
.batch-item.active {
  border-color: var(--accent);
}

.batch-item.active {
  background: var(--accent-light);
}

.batch-thumb {
  width: 42px;
  height: 42px;
  flex: 0 0 42px;
  object-fit: cover;
  border-radius: 4px;
  background: var(--bg-elevated);
}

.batch-meta {
  min-width: 0;
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
}

.batch-name {
  overflow: hidden;
  font-size: 12px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.batch-size {
  color: var(--text-muted);
  font-size: 11px;
  white-space: nowrap;
}

.batch-remove {
  align-self: flex-start;
  padding: 0 3px;
  color: var(--text-muted);
  font-size: 18px;
  line-height: 1;
}

.batch-remove:hover {
  color: var(--color-error);
}

/* ====== 预览区 ====== */
.img-preview-area {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 5px;
  overflow: hidden;
  box-shadow: var(--shadow-sm);
}

.preview-tabs {
  display: flex;
  border-bottom: 1px solid var(--border);
}

.preview-tab {
  padding: 10px 20px;
  font-size: 13px;
  font-weight: 500;
  background: transparent;
  color: var(--text-secondary);
  border: none;
  cursor: pointer;
  transition: color 0.15s;
}

.preview-tab:hover:not(:disabled) {
  color: var(--text-primary);
}

.preview-tab.active {
  color: var(--accent);
  font-weight: 600;
  box-shadow: inset 0 -2px 0 var(--accent);
}

.preview-tab:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* 对比视图 */
.split-view {
  display: grid;
  grid-template-columns: 1fr 1fr;
  min-height: 300px;
}

.split-pane {
  padding: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.split-pane:first-child {
  border-right: 1px solid var(--border);
}

.pane-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
  margin-bottom: 4px;
}

.pane-info {
  font-size: 13px;
  color: var(--text-muted);
  margin-bottom: 8px;
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
}

.size-saved {
  color: var(--color-success);
  font-weight: 600;
}

.pane-img-wrap {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.pane-img-wrap.single {
  min-height: 300px;
}

.pane-img {
  max-width: 100%;
  max-height: 400px;
  object-fit: contain;
  border-radius: 4px;
}

.pane-loading,
.pane-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 60px 20px;
  color: var(--text-muted);
  font-size: 14px;
}

.spinner {
  width: 28px;
  height: 28px;
  border: 3px solid var(--border);
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* 单图模式 */
.single-view {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 300px;
  padding: 12px;
}

/* ====== 操作栏 ====== */
.img-actions {
  display: flex;
  gap: 10px;
  justify-content: center;
}

.btn {
  padding: 10px 22px;
  border-radius: 6px;
  font-size: 14px;
  font-weight: var(--font-weight-btn);
  cursor: pointer;
  transition: all 0.15s;
  font-family: inherit;
  border: none;
  display: flex;
  align-items: center;
  gap: 8px;
  position: relative;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-outline {
  background: transparent;
  border: 1px solid var(--border);
  color: var(--text-secondary);
}

.btn-outline:hover:not(:disabled) {
  border-color: var(--accent);
  color: var(--text-primary);
  background: var(--bg-card);
}

.btn-primary {
  background: var(--accent);
  color: var(--text-on-accent);
}

.btn-primary:hover:not(:disabled) {
  filter: brightness(1.1);
}

.spinner-small {
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255,255,255,0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

/* ====== 状态栏 ====== */

.status-error {
  color: var(--color-error);
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}

.status-dot.idle { background: var(--text-muted); }
.status-dot.ok   { background: var(--color-success); }
.status-dot.err  { background: var(--color-error); }

.status-chunk {
  white-space: nowrap;
}

.status-sep {
  color: var(--border);
  user-select: none;
}

/* ====== 响应式 ====== */
@media (max-width: 768px) {
  .img-main {
    padding: 16px;
    gap: 14px;
  }

  .img-settings {
    flex-direction: column;
    gap: 16px;
    padding: 16px;
  }

  .size-setting-group,
  .preset-select-wrap {
    width: 100%;
    min-width: 0;
  }

  .split-view {
    grid-template-columns: 1fr;
  }

  .split-pane:first-child {
    border-right: none;
    border-bottom: 1px solid var(--border);
  }

  .img-actions {
    flex-wrap: wrap;
  }
}

.settings-toggle { display: flex; gap: 7px; align-items: center; padding: 0 10px; height: 30px; border-radius: 5px; color: var(--text-secondary); background: transparent; }
.settings-toggle svg { transform: scaleX(-1); }
.settings-toggle:hover { background: var(--tag-bg); }
.settings-toggle[aria-pressed=true] { color: var(--accent); background: var(--accent-light); }
.size-field, .setting-group, .split-pane { min-width: 0; }
.format-tab { flex: 1; padding: 7px 8px; }
.img-content-scroll > * { flex-shrink: 0; }
.img-actions { flex-wrap: wrap; }
@media (min-width: 901px) {
  .img-main:has(.img-content-scroll) { padding: 0; }
  .img-preview-area .split-view { grid-template-rows: minmax(0,1fr); }
  .img-content-scroll {
    display: grid;
    grid-template-columns: minmax(0,1fr);
    grid-template-rows: minmax(300px,1fr) auto auto;
    gap: 0;
  }
  .expanded { grid-template-columns: minmax(0,1fr) 300px; }
  .img-settings {
    grid-area: 1 / 2 / 4 / 3;
    padding: 16px;
    flex-flow: column nowrap;
    overflow: auto;
    gap: 22px;
    border: 0;
    border-left: 1px solid var(--border);
    border-radius: 0;
  }
  .setting-group { flex: none; }
  .img-preview-area { grid-area: 1 / 1; display: flex; flex-direction: column; border: none; background: transparent; border-radius: 0; }
  .preview-tab { padding: 8px 16px; }
  .split-view, .single-view, .pane-img-wrap.single { flex: 1; min-height: 0; }
  .single-view { align-items: stretch; }
  .split-pane { min-height: 0; }
  .pane-img-wrap { flex: 1; min-height: 0; position: relative; }
  .pane-img { position: absolute; max-height: 100%; }
  .batch-panel { grid-area: 2 / 1; border: 0; border-top: 1px solid var(--border); border-radius: 0; padding: 8px 12px; }
  .batch-header { margin-bottom: 5px; }
  .batch-list { grid-auto-flow: column; grid-template-columns: none; grid-auto-columns: 222px; }
  .img-actions { grid-area: 3 / 1; justify-content: flex-end; padding: 7px 12px; border-top: 1px solid var(--border); }
}
</style>
