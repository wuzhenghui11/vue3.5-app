<template>
  <div class="settings-view">
    <a-card title="主题设置">
      <div class="setting-row">
        <div class="setting-text">
          <div class="setting-name">护眼模式</div>
          <a-typography-text type="secondary" class="setting-desc">
            柔和的暖黄纸张底色与低蓝光配色，长时间阅读更舒适。关闭后会恢复到开启前的主题。
          </a-typography-text>
        </div>
        <a-switch
          class="eye-care-switch"
          :checked="themeSettings.eyeCareEnabled.value"
          checked-children="开"
          un-checked-children="关"
          @change="themeSettings.setEyeCare"
        />
      </div>

      <a-divider class="setting-divider" />

      <div class="setting-row">
        <div class="setting-text">
          <div class="setting-name">当前主题</div>
          <a-typography-text type="secondary" class="setting-desc">
            日间 / 夜间通过顶部按钮切换，暖阳等扩展主题与护眼模式均可通过顶部「更多主题色」菜单切换。
          </a-typography-text>
        </div>
        <a-tag class="theme-tag">{{ currentThemeLabel }}</a-tag>
      </div>
    </a-card>
  </div>
</template>

<script setup>
import { computed, inject } from 'vue'
import { THEME_LABELS } from '@/theme/themes'

// 由 App.vue 提供的主题状态：设置页与顶部导航共用同一份数据
const themeSettings = inject('themeSettings')

const currentThemeLabel = computed(() => THEME_LABELS[themeSettings.themeMode.value])
</script>

<style lang="less" scoped>
.settings-view {
  max-width: 720px;
  margin: 0 auto;
}

.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}

.setting-text {
  min-width: 0;
}

.setting-name {
  font-size: 15px;
  font-weight: 600;
}

.setting-desc {
  display: block;
  margin-top: 4px;
  font-size: 13px;
  line-height: 1.6;
}

.setting-divider {
  margin: 16px 0;
}

@media (max-width: 575px) {
  .setting-row {
    align-items: flex-start;
    gap: 12px;
  }
}
</style>
