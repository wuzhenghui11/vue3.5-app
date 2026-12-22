<template>
  <div class="demo">
    <a-typography-title :level="2">Demo 1 · 基础表单输入绑定（v-model）</a-typography-title>

    <a-alert type="info" show-icon class="lead">
      <template #message>
        <code>v-model</code> 是双向绑定的语法糖：文本框本质是
        <code>:value</code> + <code>@input</code>，单选 / 复选 / 下拉本质是
        <code>:checked</code> / <code>:selected</code> + <code>@change</code>。
        数据变 → 视图更新；用户操作 → 数据更新。
      </template>
    </a-alert>

    <a-card title="① 文本输入框 / 多行文本" size="small" class="block">
      <a-form layout="vertical">
        <a-form-item label="姓名：">
          <a-input v-model:value="form.name" placeholder="请输入姓名" />
        </a-form-item>
        <a-form-item label="简介：">
          <a-textarea v-model:value="form.bio" :rows="3" placeholder="多行文本" />
        </a-form-item>
      </a-form>
      <!-- 核心：v-model 直接读写 form.name / form.bio -->
    </a-card>

    <a-card title="② 单选框" size="small" class="block">
      <a-typography-paragraph type="secondary">
        一组 radio 共用同一个 v-model，靠各自的 value 区分选中项。
      </a-typography-paragraph>
      <a-form layout="vertical">
        <a-form-item label="性别：">
          <a-radio-group v-model:value="form.gender">
            <a-radio value="male">男</a-radio>
            <a-radio value="female">女</a-radio>
            <a-radio value="secret">保密</a-radio>
          </a-radio-group>
        </a-form-item>
      </a-form>
    </a-card>

    <a-card title="③ 复选框" size="small" class="block">
      <a-form layout="vertical">
        <a-form-item>
          <a-checkbox v-model:checked="form.agree">
            单个复选框 → 绑定布尔值（当前：{{ form.agree }}）
          </a-checkbox>
        </a-form-item>
        <a-form-item label="兴趣爱好：">
          <a-typography-paragraph type="secondary">
            多个复选框 → 绑定数组：勾选后自动收集各选项的 <code>value</code>，取消则移除。
          </a-typography-paragraph>
          <a-checkbox-group v-model:value="form.hobbies" :options="hobbyOptions" />
        </a-form-item>
      </a-form>
    </a-card>

    <a-card title="④ 下拉选择" size="small" class="block">
      <a-form layout="vertical">
        <a-form-item label="城市（单选）：">
          <a-select
            v-model:value="form.city"
            placeholder="请选择城市"
            allow-clear
            class="field-control"
          >
            <a-select-option v-for="city in cityOptions" :key="city" :value="city">
              {{ city }}
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="语言（多选）：">
          <a-select
            v-model:value="form.langs"
            mode="multiple"
            placeholder="可多选"
            class="field-control"
          >
            <a-select-option v-for="lang in langOptions" :key="lang" :value="lang">
              {{ lang }}
            </a-select-option>
          </a-select>
        </a-form-item>
      </a-form>
    </a-card>

    <a-card title="⑤ 常用修饰符" size="small" class="block">
      <a-form layout="vertical">
        <a-form-item>
          <template #label><code>v-model.trim</code>：</template>
          <a-space>
            <a-input
              :value="form.trimmed"
              placeholder="首尾空格会被去掉"
              class="field-control"
              @update:value="(val) => (form.trimmed = val.trim())"
            />
            <a-typography-text>
              → 实际值：<code>{{ JSON.stringify(form.trimmed) }}</code>
            </a-typography-text>
          </a-space>
        </a-form-item>
        <a-form-item>
          <template #label><code>v-model.number</code>：</template>
          <a-space>
            <a-input-number v-model:value="form.age" />
            <a-typography-text>→ 类型：<code>{{ typeof form.age }}</code></a-typography-text>
          </a-space>
        </a-form-item>
        <a-form-item>
          <template #label><code>v-model.lazy</code>：</template>
          <a-space>
            <a-input
              :value="form.lazyText"
              placeholder="失焦或回车后才同步"
              class="field-control"
              @blur="(e) => (form.lazyText = e.target.value)"
              @press-enter="(e) => (form.lazyText = e.target.value)"
            />
            <a-typography-text>→ 已同步值：<code>{{ form.lazyText }}</code></a-typography-text>
          </a-space>
        </a-form-item>
      </a-form>
    </a-card>

    <a-card title="实时状态（验证双向绑定）" size="small" class="block">
      <pre class="code">{{ stateJson }}</pre>
    </a-card>
  </div>
</template>

<script setup>
import { reactive, computed } from 'vue'

// 数据源：选项既可以直接写死，也可以来自接口；这里用常量模拟
const hobbyOptions = ['阅读', '运动', '音乐']
const cityOptions = ['北京', '上海', '深圳']
const langOptions = ['JavaScript', 'TypeScript', 'Go', 'Rust']

// 表单状态：一个 reactive 对象承载全部字段
const form = reactive({
  name: '',
  bio: '',
  gender: 'secret', // 单选：绑定选中的 value
  agree: false, // 单个复选：布尔
  hobbies: [], // 多个复选：数组
  city: '',
  langs: [],
  trimmed: '',
  age: 18,
  lazyText: '',
})

// 把表单状态实时序列化，直观验证「视图 ↔ 数据」是双向同步的
const stateJson = computed(() => JSON.stringify(form, null, 2))
</script>

<style lang="less" scoped>
.demo {
  max-width: 840px;
  margin: 0 auto;
}

.lead {
  margin-bottom: 16px;
}

.block {
  margin-bottom: 16px;
}

.field-control {
  width: 240px;
}

.code {
  margin: 0;
  padding: 12px;
  border-radius: @radius-md;
  background: @color-bg-muted;
  font-size: 13px;
  overflow-x: auto;
}
</style>
