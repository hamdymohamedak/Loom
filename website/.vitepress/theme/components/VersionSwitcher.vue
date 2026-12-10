<script setup lang="ts">
import {computed} from 'vue';
import {useData} from 'vitepress';

const {theme, page} = useData();
const info = computed(() => theme.value.loomVersions as null | {current: string; versions: {name: string; label: string; base: string}[]});
const rel = computed(() => page.value.relativePath.replace(/\.md$/, '').replace(/(^|\/)index$/, '$1'));

// The same page of the chosen version, or that version's front page when it has no such page.
async function go(e: Event) {
  const v = info.value!.versions.find(x => x.name === (e.target as HTMLSelectElement).value)!;
  const target = v.base + rel.value;
  let ok = false;
  try {
    ok = (await fetch(target, {method: 'HEAD'})).ok;
  } catch {}
  window.location.href = ok ? target : v.base;
}
</script>

<template>
  <label v-if="info" class="version-switcher">
    <span class="sr-only">Version</span>
    <select :value="info.current" @change="go">
      <option v-for="v in info.versions" :key="v.name" :value="v.name">{{ v.label }}</option>
    </select>
  </label>
</template>

<style scoped>
.version-switcher select {
  margin-left: 12px;
  padding: 3px 8px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  font-size: 13px;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
</style>
