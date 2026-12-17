<script setup lang="ts">
import sites from '../config/sites.json'
</script>

<template>
  <footer class="dc-foot">
    <div class="dc-foot-in">
      <div class="dc-foot-l" v-html="sites.footerText" />
      <nav aria-label="全部站点">
        <a v-for="site in sites.sites" :key="site.id" :href="site.href">{{ site.label }}</a>
        <a :href="sites.legalUrl">{{ sites.legalLabel }}</a>
      </nav>
    </div>
  </footer>
</template>
