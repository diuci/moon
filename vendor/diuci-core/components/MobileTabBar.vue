<script setup lang="ts">
import { computed } from 'vue'
import sites from '../config/sites.json'
import { ICON_PATHS } from '../config/icons.mjs'

const props = withDefaults(defineProps<{ currentSite?: string; activeTab?: string }>(), { currentSite: 'home', activeTab: '' })
const home = sites.sites.find(site => site.id === 'home') || sites.sites[0]
const tabs = computed(() => {
  const list = [
    { id: 'home', label: home.shortLabel, href: home.href, icon: home.icon },
    ...sites.groups.map(group => {
      const only = group.sites.length === 1 ? sites.sites.find(site => site.id === group.sites[0]) : null
      return { id: group.id, label: group.label, href: only ? only.href : group.hub, icon: group.icon }
    })
  ]
  return list.map(tab => ({ ...tab, paths: ICON_PATHS[tab.icon] || [] }))
})
const active = computed(() => {
  if (props.activeTab) return props.activeTab
  if (props.currentSite === 'home') return 'home'
  const group = sites.groups.find(item => item.sites.includes(props.currentSite))
  return group ? group.id : 'home'
})
</script>

<template>
  <nav class="dc-tabbar" aria-label="快捷导航">
    <a v-for="tab in tabs" :key="tab.id" class="dc-tab" :class="{ on: tab.id === active }" :href="tab.href" :aria-current="tab.id === active ? 'page' : undefined">
      <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path v-for="(d, index) in tab.paths" :key="index" :d="d" /></svg>
      <span class="tx">{{ tab.label }}</span>
    </a>
  </nav>
</template>