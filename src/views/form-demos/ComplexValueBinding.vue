<template>
  <div class="demo">
    <a-typography-title :level="2">
      Demo 3 · 复杂场景值绑定（嵌套对象 + 联动 + 实时校验 + 回显）
    </a-typography-title>

    <a-alert type="info" show-icon class="lead">
      <template #message>
        用一个订单表单把多种绑定模式组合起来：<b>嵌套对象</b>直接用
        <code>v-model="form.customer.name"</code> 这种路径绑定；<b>联动</b>通过
        computed / watch 完成；<b>校验</b>用 computed 汇总错误；<b>回显</b>则把数据
        归一化后展示。
      </template>
    </a-alert>

    <a-card title="① 收货人（嵌套对象绑定 + 失焦校验）" size="small" class="block">
      <a-form layout="vertical">
        <a-form-item
          label="姓名："
          :validate-status="errorOf('name') ? 'error' : undefined"
          :help="errorOf('name') || undefined"
        >
          <a-input
            v-model:value="form.customer.name"
            placeholder="请输入姓名"
            @blur="touched.name = true"
          />
        </a-form-item>

        <a-form-item
          label="手机号："
          :validate-status="errorOf('phone') ? 'error' : undefined"
          :help="errorOf('phone') || undefined"
        >
          <a-input
            v-model:value="form.customer.phone"
            placeholder="11 位手机号"
            @blur="touched.phone = true"
          />
        </a-form-item>

        <a-form-item
          label="邮箱（选填）："
          :validate-status="errorOf('email') ? 'error' : undefined"
          :help="errorOf('email') || undefined"
        >
          <a-input
            v-model:value="form.customer.email"
            placeholder="name@example.com"
            @blur="touched.email = true"
          />
        </a-form-item>
      </a-form>
    </a-card>

    <a-card title="② 收货地址（省市级联）" size="small" class="block">
      <a-form layout="vertical">
        <a-form-item label="省份：">
          <a-select v-model:value="form.address.province" class="field-control">
            <a-select-option v-for="p in provinceNames" :key="p" :value="p">
              {{ p }}
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item
          label="城市："
          :validate-status="errorOf('city') ? 'error' : undefined"
          :help="errorOf('city') || undefined"
        >
          <a-select
            v-model:value="form.address.city"
            class="field-control"
            @blur="touched.city = true"
          >
            <a-select-option v-for="c in cityOptions" :key="c" :value="c">
              {{ c }}
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item
          label="详细地址："
          :validate-status="errorOf('detail') ? 'error' : undefined"
          :help="errorOf('detail') || undefined"
        >
          <a-input
            v-model:value="form.address.detail"
            placeholder="街道 / 门牌号"
            @blur="touched.detail = true"
          />
        </a-form-item>
      </a-form>
    </a-card>

    <a-card title="③ 商品数量（v-model.number 联动小计）" size="small" class="block">
      <a-form layout="vertical">
        <a-form-item
          label="商品："
          :validate-status="errorOf('qty') ? 'error' : undefined"
          :help="errorOf('qty') || undefined"
        >
          <a-list :data-source="form.items" size="small" bordered class="items">
            <template #renderItem="{ item }">
              <a-list-item>
                <a-space :size="12" wrap>
                  <a-typography-text strong class="item-name">{{ item.name }}</a-typography-text>
                  <a-typography-text type="secondary">¥{{ item.price }}</a-typography-text>
                  <a-input-number v-model:value="item.qty" :min="1" size="small" class="qty" />
                  <a-typography-text>
                    小计 ¥{{ item.price * (Number(item.qty) || 0) }}
                  </a-typography-text>
                </a-space>
              </a-list-item>
            </template>
          </a-list>
        </a-form-item>
      </a-form>
    </a-card>

    <a-card title="④ 优惠券（布尔 → 控制输入框禁用，实时计算折扣）" size="small" class="block">
      <a-form layout="vertical">
        <a-form-item>
          <a-checkbox v-model:checked="form.coupon.enabled">使用优惠码</a-checkbox>
        </a-form-item>
        <a-form-item
          label="优惠码："
          :validate-status="errorOf('coupon') ? 'error' : undefined"
          :help="errorOf('coupon') || undefined"
        >
          <a-input
            :value="form.coupon.code"
            :disabled="!form.coupon.enabled"
            placeholder="SAVE10 / SAVE20"
            class="field-control"
            @update:value="(val) => (form.coupon.code = val.trim())"
            @blur="touched.coupon = true"
          />
        </a-form-item>
      </a-form>
      <a-typography-paragraph type="secondary">
        当前折扣率：<b>{{ discountRate === 1 ? '无折扣' : `¥${discountRate} / 1` }}</b>
      </a-typography-paragraph>
    </a-card>

    <a-card title="⑤ 金额汇总" size="small" class="block">
      <a-descriptions :column="1" size="small" bordered class="summary">
        <a-descriptions-item label="商品小计">¥{{ subtotal.toFixed(2) }}</a-descriptions-item>
        <a-descriptions-item label="折扣率">{{ discountRate }}</a-descriptions-item>
      </a-descriptions>
      <a-statistic title="应付金额" :value="payable" :precision="2" prefix="¥" class="payable" />
      <a-space direction="vertical" size="small">
        <a-button type="primary" class="submit" @click="submit">提交订单</a-button>
        <a-typography-text v-if="submitted" type="success">
          提交成功，已按下方回显数据下单。
        </a-typography-text>
      </a-space>
    </a-card>

    <a-card title="回显（归一化后的最终数据）" size="small" class="block">
      <pre class="code">{{ echoJson }}</pre>
    </a-card>
  </div>
</template>

<script setup>
import { reactive, ref, computed, watch } from 'vue'

// ---------- 数据源 ----------
const cityMap = {
  广东省: ['广州市', '深圳市', '珠海市'],
  浙江省: ['杭州市', '宁波市'],
  四川省: ['成都市', '绵阳市'],
}
const provinceNames = Object.keys(cityMap)

// 折扣码 → 折扣率（即应付 = 小计 × 折扣率）
const COUPONS = { SAVE10: 0.9, SAVE20: 0.8 }

// ---------- 表单：多层嵌套对象 ----------
const form = reactive({
  customer: { name: '', phone: '', email: '' },
  address: { province: '广东省', city: '深圳市', detail: '' },
  items: [
    { id: 1, name: '机械键盘', price: 399, qty: 1 },
    { id: 2, name: '无线鼠标', price: 199, qty: 2 },
  ],
  coupon: { enabled: false, code: '' },
})

// ---------- 联动 1：省份变化 → 校正城市 ----------
const cityOptions = computed(() => cityMap[form.address.province] ?? [])
watch(
  () => form.address.province,
  () => {
    if (!cityOptions.value.includes(form.address.city)) {
      form.address.city = cityOptions.value[0] ?? ''
    }
  },
)

// ---------- 联动 2：数量 / 优惠码 → 金额 ----------
const subtotal = computed(() =>
  form.items.reduce((sum, item) => sum + item.price * (Number(item.qty) || 0), 0),
)

const discountRate = computed(() => {
  if (!form.coupon.enabled) return 1
  return COUPONS[form.coupon.code.trim().toUpperCase()] ?? 1
})

const payable = computed(() => Math.round(subtotal.value * discountRate.value * 100) / 100)

// ---------- 实时校验 ----------
const touched = reactive({
  name: false,
  phone: false,
  email: false,
  city: false,
  detail: false,
  coupon: false,
  qty: false,
})

const errors = computed(() => {
  const result = {}

  if (!form.customer.name.trim()) result.name = '请填写收货人姓名'

  if (!/^1[3-9]\d{9}$/.test(form.customer.phone)) {
    result.phone = '手机号格式不正确（需 1 开头的 11 位数字）'
  }

  if (form.customer.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.customer.email)) {
    result.email = '邮箱格式不正确'
  }

  if (!form.address.city) result.city = '请选择城市'
  if (!form.address.detail.trim()) result.detail = '请填写详细地址'

  if (form.coupon.enabled) {
    const code = form.coupon.code.trim().toUpperCase()
    if (!code) result.coupon = '请输入优惠码'
    else if (!COUPONS[code]) result.coupon = '优惠码无效，可用：SAVE10 / SAVE20'
  }

  if (form.items.some((item) => !(Number(item.qty) > 0))) {
    result.qty = '商品数量必须大于 0'
  }

  return result
})

// 只有「被触碰过」的字段才展示错误，避免一进页面满屏红字
const errorOf = (key) => (touched[key] ? errors.value[key] ?? '' : '')

const isValid = computed(() => Object.keys(errors.value).length === 0)

// ---------- 提交与回显 ----------
const submitted = ref(false)

function submit() {
  submitted.value = false
  if (!isValid.value) {
    // 标记所有字段，让错误一次性显示出来
    Object.keys(touched).forEach((key) => {
      touched[key] = true
    })
    return
  }
  submitted.value = true
}

// 回显：对字符串做 trim，并补充计算后的金额
const echoJson = computed(() =>
  JSON.stringify(
    {
      customer: {
        name: form.customer.name.trim(),
        phone: form.customer.phone.trim(),
        email: form.customer.email.trim(),
      },
      address: { ...form.address, detail: form.address.detail.trim() },
      items: form.items.map((item) => ({
        name: item.name,
        price: item.price,
        qty: Number(item.qty) || 0,
        subtotal: item.price * (Number(item.qty) || 0),
      })),
      coupon: form.coupon.enabled
        ? { code: form.coupon.code.trim().toUpperCase(), rate: discountRate.value }
        : null,
      amounts: { subtotal: subtotal.value, payable: payable.value },
    },
    null,
    2,
  ),
)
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


.items {
.item-name {
  width: 90px;
}
.qty {
  width: 80px;
}
}


.summary {
  margin-bottom: 12px;
}


.payable {
  margin-bottom: 12px;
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
