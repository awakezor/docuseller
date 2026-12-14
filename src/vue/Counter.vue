<script setup lang="ts">
import {computed, ref} from 'vue';

const props = withDefaults(
  defineProps<{
    start?: number;
    step?: number;
    label?: string;
  }>(),
  {
    start: 0,
    step: 1,
    label: 'Vue 3 SFC внутри markdown',
  },
);

const count = ref(props.start);
const parity = computed(() => (Math.abs(count.value) % 2 === 0 ? 'чётное' : 'нечётное'));
</script>

<template>
  <div class="vue-demo">
    <div class="vue-demo__title">{{ label }}</div>
    <div class="vue-demo__row">
      <button type="button" class="vue-demo__button" @click="count -= props.step">
        −{{ props.step }}
      </button>
      <output class="vue-demo__value">{{ count }}</output>
      <button type="button" class="vue-demo__button" @click="count += props.step">
        +{{ props.step }}
      </button>
    </div>
    <p class="vue-demo__hint">
      Значение {{ parity }}. Это <code>.vue</code>-файл с
      <code>&lt;script setup lang="ts"&gt;</code>, смонтированный в островок внутри MDX.
    </p>
  </div>
</template>
