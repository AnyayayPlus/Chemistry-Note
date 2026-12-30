<script setup lang="ts">
import { InlineEditor } from "vitepress-inline-editor/vue";

import { communityAccount } from "../communityAccount";

defineProps<{ triggerTarget: HTMLElement | null }>();
</script>

<template>
  <InlineEditor :account="communityAccount" :trigger-target="triggerTarget" />
</template>
