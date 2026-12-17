<script setup lang="ts">
import { computed, onMounted } from 'vue'
import sites from '../config/sites.json'
import { CHROME_ICONS } from '../config/icons.mjs'
import { mountChrome } from '../runtime/navigation.mjs'

const props = withDefaults(defineProps<{ currentSite?: string }>(), { currentSite: 'home' })
const icons = CHROME_ICONS
const home = sites.sites.find(site => site.id === 'home') || sites.sites[0]
const current = computed(() => sites.sites.find(site => site.id === props.currentSite) || sites.sites[0])
const groups = computed(() => sites.groups.map(group => ({
  ...group,
  items: group.sites.flatMap(id => sites.sites.filter(site => site.id === id))
})))
let cleanup: (() => void) | undefined
onMounted(() => { cleanup = mountChrome() })
</script>

<template>
  <a class="dc-skip-link" href="#main-content">跳到正文</a>
  <nav class="dc-nav" aria-label="全站导航">
    <div class="dc-nav-in">
      <a class="dc-brand" :href="current.href">
        <span class="dc-seal">{{ current.seal }}</span>
        <span class="dc-brand-tx"><span class="dc-brand-t">{{ current.brandName }}</span><span class="dc-brand-s">{{ current.brandSub }}</span></span>
      </a>
      <div class="dc-nav-links" aria-label="全部站点">
        <a :href="home.href" :class="{ on: currentSite === 'home' }" :aria-current="currentSite === 'home' ? 'page' : undefined">{{ home.label }}</a>
        <div v-for="group in groups" :key="group.id" class="dc-nav-group">
          <button type="button" class="dc-nav-gbtn" :class="{ on: group.sites.includes(currentSite) }" aria-expanded="false" aria-haspopup="true" :aria-controls="`dcNav-${group.id}`">
            {{ group.label }}<svg class="dc-caret" viewBox="0 0 24 24" aria-hidden="true"><path :d="icons.caret" /></svg>
          </button>
          <div :id="`dcNav-${group.id}`" class="dc-nav-panel" hidden>
            <a class="dc-nav-hub" :href="group.hub"><span><b>{{ group.label }}</b> · {{ group.blurb }}</span><i>看全部 →</i></a>
            <a v-for="site in group.items" :key="site.id" class="dc-nav-site" :class="{ on: site.id === currentSite }" :href="site.href" :aria-current="site.id === currentSite ? 'page' : undefined">
              <b>{{ site.label }}</b><span>{{ site.desc }}</span>
            </a>
          </div>
        </div>
      </div>
      <form class="dc-global-search" :action="sites.searchUrl" method="get" role="search">
        <input type="search" name="q" placeholder="全站搜一搜" aria-label="全站搜索" autocomplete="off">
        <button type="submit" aria-label="提交全站搜索" title="全站搜索">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="icons.search" /></svg>
        </button>
      </form>
      <button id="menuBtn" class="dc-menu-btn" type="button" aria-expanded="false" aria-haspopup="true" aria-controls="dcMenu" aria-label="全部站点">
        <svg class="i-bars" viewBox="0 0 24 24" aria-hidden="true"><path :d="icons.bars" /></svg>
        <svg class="i-x" viewBox="0 0 24 24" aria-hidden="true"><path :d="icons.x" /></svg>
      </button>
      <button id="themeBtn" class="dc-theme-btn" type="button" aria-label="切换深色模式" title="切换深色模式">
        <svg class="i-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" /><path :d="icons.sun" /></svg>
        <svg class="i-moon" viewBox="0 0 24 24" aria-hidden="true"><path :d="icons.moon" /></svg>
      </button>
    </div>
    <nav id="dcMenu" class="dc-menu" hidden aria-label="全部站点">
      <div class="dc-menu-in">
        <a class="dc-menu-home" :class="{ on: currentSite === 'home' }" :href="home.href" :aria-current="currentSite === 'home' ? 'page' : undefined">{{ home.label }}</a>
        <section v-for="group in groups" :key="group.id" class="dc-menu-group" :aria-label="`${group.label} · ${group.blurb}`">
          <a class="dc-menu-ghead" :href="group.hub"><b>{{ group.label }}</b><span>{{ group.blurb }}</span></a>
          <div class="dc-menu-links">
            <a v-for="site in group.items" :key="site.id" :href="site.href" :class="{ on: site.id === currentSite }" :aria-current="site.id === currentSite ? 'page' : undefined">{{ site.label }}</a>
          </div>
        </section>
      </div>
    </nav>
  </nav>
</template>