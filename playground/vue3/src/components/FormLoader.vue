<script setup lang="ts">
  import { onMounted, ref } from 'vue';
  import FormChild from './FormChild.vue';

  const { onResult } = defineProps<{ onResult: (value: string) => void }>();

  // Like a modal that renders the form, then shows a loading state while it fetches data.
  // This unmounts the form right after its first render.
  const isLoading = ref(false);

  onMounted(async () => {
    isLoading.value = true;
    await new Promise((resolve) => setTimeout(resolve, 1000));
    isLoading.value = false;
  });
</script>

<template>
  <p v-if="isLoading">Loading...</p>
  <FormChild v-else :on-result="onResult" />
</template>
