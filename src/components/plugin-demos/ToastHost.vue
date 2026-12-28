<template>
  <!-- Teleport 避免受到父级 overflow、transform 和层叠上下文影响 -->
  <Teleport to="body">
    <div class="toast-viewport" aria-live="polite" aria-label="全局消息">
      <TransitionGroup name="toast-list">
        <div
          v-for="message in toast.messages"
          :key="message.id"
          class="toast-item"
          :class="`toast-item--${message.type}`"
          :data-toast-id="message.id"
          role="status"
        >
          <span class="toast-text">{{ message.text }}</span>
          <button
            type="button"
            class="toast-close"
            aria-label="关闭消息"
            @click="toast.dismiss(message.id)"
          >
            ×
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<script setup>
import { useToast } from '@/plugins/toastService'

const toast = useToast()
</script>

<style scoped>
.toast-viewport {
  position: fixed;
  z-index: 3000;
  top: 20px;
  right: 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: min(360px, calc(100vw - 32px));
  pointer-events: none;
}

.toast-item {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  justify-content: space-between;
  padding: 12px 14px;
  color: #1f2328;
  pointer-events: auto;
  background: #fff;
  border: 1px solid #d9dee7;
  border-left: 4px solid #2563eb;
  border-radius: 8px;
  box-shadow: 0 8px 24px rgb(15 23 42 / 14%);
}

.toast-item--success {
  border-left-color: #16a34a;
}

.toast-item--error {
  border-left-color: #dc2626;
}

.toast-text {
  font-size: 13px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

.toast-close {
  flex: 0 0 auto;
  padding: 0;
  font-size: 20px;
  line-height: 20px;
  color: #667085;
  cursor: pointer;
  background: transparent;
  border: 0;
}

.toast-list-enter-active,
.toast-list-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.toast-list-enter-from,
.toast-list-leave-to {
  opacity: 0;
  transform: translateX(16px);
}
</style>
