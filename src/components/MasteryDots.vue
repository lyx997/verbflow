<script setup lang="ts">
import { LEVEL_LABELS } from '../engine/srs'
defineProps<{ level: number; showLabel?: boolean }>()
</script>

<template>
  <span class="row" style="gap: 6px">
    <span class="dots" :title="LEVEL_LABELS[level]"><i v-for="n in 6" :key="n" :class="{ on: level >= n }" /></span>
    <span v-if="showLabel" class="tiny faint">{{ LEVEL_LABELS[level] }}</span>
  </span>
</template>
