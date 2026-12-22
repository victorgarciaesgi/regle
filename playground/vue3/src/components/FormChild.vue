<script setup lang="ts">
  import { onMounted } from 'vue';
  import { useRegle } from '@regle/core';
  import { required } from '@regle/rules';

  const { onResult } = defineProps<{ onResult: (value: string) => void }>();

  const { r$ } = useRegle({ name: '' }, { name: { required } });

  onMounted(async () => {
    // The parent unmounts this component before `$validate()` resumes after its internal `await nextTick()`
    try {
      const { valid } = await r$.$validate();
      onResult(`Resolved with valid: ${valid}`);
    } catch (error) {
      onResult(`Rejected: ${error}`);
    }
  });
</script>

<template>
  <div class="py-2">
    <label class="form-label" for="name">Name</label>
    <input id="name" v-model="r$.$value.name" class="form-control" />
  </div>
</template>
