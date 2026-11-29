<script setup lang="ts">
import mediumZoom from "medium-zoom";
import { useData, useRoute } from "vitepress";
import DefaultTheme from "vitepress/theme";
import {
  computed,
  defineAsyncComponent,
  nextTick,
  onMounted,
  onBeforeUnmount,
  shallowRef,
  useTemplateRef,
  watch,
} from "vue";

import { getPageKind } from "../shared/page";
import { SHORT_SITE_ORIGIN } from "../shared/site";
import CCArticleContributors from "./components/CCArticleContributors.vue";
import Breadcrumb from "./components/CCBreadCrumb.vue";
import CCEditorContributors from "./components/CCEditorContributors.vue";
import CCFooter from "./components/CCFooter.vue";
import CCPdfDownloadLink from "./components/CCPdfDownloadLink.vue";
import { CCPageviews, CCWaline } from "./components/waline";
import { useEditorContributors } from "./composables/useEditorContributors";
import { bootstrapSiteSettings, useSiteSettings } from "./composables/useSiteSettings";

declare global {
  interface Window {
    setChemistryEditor?: (enabled: boolean) => void;
  }
}

const { Layout } = DefaultTheme;
const CCInlineEditor = defineAsyncComponent(() => import("./components/CCInlineEditor.vue"));
const route = useRoute();
const { page } = useData();
const { settings } = useSiteSettings();
const editorAside = useTemplateRef<HTMLDivElement>("editorAside");
const editorEnabled = shallowRef(false);
const editorSessionKey = "cc-editor-preview";
const editorContributors = useEditorContributors(
  computed(() => {
    const path = page.value.filePath || page.value.relativePath;
    return settings.contributorsDisplay !== "hidden" && getPageKind(path) === "article"
      ? path
      : undefined;
  }),
);
const contentImageSelector = ".vp-doc img:not([data-no-zoom])";
let imageZoom: ReturnType<typeof mediumZoom> | undefined;

const normalizePath = (p: string) => p.replace(/\/$/, "");
const runOnClientFrame = (cb: FrameRequestCallback) => {
  if (typeof window === "undefined") return;
  window.requestAnimationFrame(cb);
};

const expandCurrentSidebarGroup = () => {
  if (typeof window === "undefined") return;
  const currentPath = normalizePath(window.location.pathname);
  const groups = document.querySelectorAll(".VPSidebarItem.level-0.collapsible.is-link");

  groups.forEach((group) => {
    const link = group.querySelector(":scope > .item > a.VPLink");
    const caret = group.querySelector(":scope > .item > .caret");
    if (!(link instanceof HTMLAnchorElement) || !(caret instanceof HTMLElement)) return;

    const linkPath = normalizePath(new URL(link.href, window.location.origin).pathname);
    if (linkPath === currentPath && group.classList.contains("collapsed")) {
      caret.click();
    }
  });
};

const setupImageZoom = () => {
  if (!imageZoom) return;
  imageZoom.detach();
  document.querySelectorAll(`${contentImageSelector}[data-esa-optimized]`).forEach((image) => {
    if (!(image instanceof HTMLImageElement)) return;
    const originalUrl = new URL(image.currentSrc || image.src, window.location.href);
    originalUrl.searchParams.delete("image_process");
    image.dataset.zoomSrc = originalUrl.href;
  });
  imageZoom.attach(contentImageSelector);
};

const refreshPageEnhancements = () => {
  expandCurrentSidebarGroup();
  setupImageZoom();
};

const onSectionTitleClick = (event: MouseEvent) => {
  const target = event.target;
  if (!(target instanceof Element)) return;

  const titleLink = target.closest(".VPSidebarItem.level-0.collapsible.is-link > .item > a.VPLink");
  if (!(titleLink instanceof HTMLAnchorElement)) return;

  const group = titleLink.closest(".VPSidebarItem.level-0.collapsible.is-link");
  const caret = group?.querySelector(":scope > .item > .caret");
  if (group?.classList.contains("collapsed") && caret instanceof HTMLElement) {
    caret.click();
  }
};

onMounted(() => {
  if (window.location.origin !== SHORT_SITE_ORIGIN) {
    try {
      editorEnabled.value = sessionStorage.getItem(editorSessionKey) === "1";
    } catch {
      // Storage is optional for the console switch.
    }
    window.setChemistryEditor = (enabled) => {
      editorEnabled.value = enabled === true;
      try {
        if (editorEnabled.value) sessionStorage.setItem(editorSessionKey, "1");
        else sessionStorage.removeItem(editorSessionKey);
      } catch {
        // The switch still applies to the current page.
      }
    };
  }
  imageZoom = mediumZoom({ background: "transparent" });
  bootstrapSiteSettings();
  document.addEventListener("click", onSectionTitleClick, true);
  runOnClientFrame(refreshPageEnhancements);
});

onBeforeUnmount(() => {
  delete window.setChemistryEditor;
  imageZoom?.detach();
  imageZoom = undefined;
  document.removeEventListener("click", onSectionTitleClick, true);
});

watch(
  () => route.path,
  async () => {
    await nextTick();
    runOnClientFrame(refreshPageEnhancements);
  },
  { immediate: true },
);
</script>

<template>
  <Layout>
    <template #home-hero-actions-before-actions>
      <div v-if="route.path === '/'" class="home-pdf-action">
        <CCPdfDownloadLink id="pdf-download" source="home" hero>下载完整 PDF</CCPdfDownloadLink>
      </div>
    </template>

    <!-- 面包屑 -->
    <template #doc-before>
      <Breadcrumb />
      <ClientOnly>
        <CCInlineEditor
          v-if="editorEnabled && 'inlineEditor' in page"
          class="cc-article-editor"
          :trigger-target="editorAside"
        />
      </ClientOnly>
    </template>

    <template #aside-outline-after>
      <div ref="editorAside" class="cc-editor-aside" />
    </template>

    <template #doc-footer-before>
      <CCEditorContributors
        class="cc-editor-credits-mobile"
        :items="editorContributors"
        :detailed="settings.contributorsDisplay === 'detailed'"
      />
    </template>

    <!-- 评论区 -->
    <template #doc-after>
      <div class="cc-comments-region">
        <ClientOnly>
          <CCWaline />
        </ClientOnly>
      </div>
    </template>

    <!-- 浏览量 -->
    <template #aside-bottom>
      <ClientOnly>
        <CCPageviews />
      </ClientOnly>
      <div class="cc-contributors-region">
        <ClientOnly>
          <CCArticleContributors />
          <CCEditorContributors
            :items="editorContributors"
            :detailed="settings.contributorsDisplay === 'detailed'"
          />
        </ClientOnly>
      </div>
    </template>

    <!-- 页脚信息 -->
    <template #doc-bottom>
      <CCFooter />
    </template>
  </Layout>
</template>

<style scoped>
.cc-editor-aside :deep(.vpie-trigger) {
  margin: 12px 0 0;
}
.cc-article-editor :deep(.vpie-trigger) {
  position: fixed;
  z-index: calc(var(--vp-z-index-local-nav) - 1);
  inset-inline-end: max(12px, env(safe-area-inset-right));
  bottom: max(16px, env(safe-area-inset-bottom));
  min-height: 44px;
  padding-inline: 14px;
  margin: 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: 22px;
  background: var(--vp-c-bg-elv);
  box-shadow: var(--vp-shadow-2);
}
@media print {
  :deep(.vpie-trigger) {
    display: none;
  }
}
.cc-editor-credits-mobile {
  text-align: end;
}
.cc-editor-credits-mobile :deep(ul) {
  justify-content: flex-end;
}
@media (min-width: 80rem) {
  .cc-editor-credits-mobile {
    display: none;
  }
}
.home-pdf-action {
  flex-shrink: 0;
  padding: 0.375rem;
}
</style>
