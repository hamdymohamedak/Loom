import DefaultTheme from 'vitepress/theme';
import type {Theme} from 'vitepress';
import LoomDiagram from './components/LoomDiagram.vue';
import FrameTimeline from './components/FrameTimeline.vue';
import LoomHome from './components/LoomHome.vue';
import {h} from 'vue';
import VersionSwitcher from './components/VersionSwitcher.vue';
import PlatformTabs from './components/PlatformTabs.vue';
import './custom.css';

export default {
  extends: DefaultTheme,
  Layout: () => h(DefaultTheme.Layout, null, {'nav-bar-content-after': () => h(VersionSwitcher)}),
  enhanceApp({app}) {
    app.component('LoomDiagram', LoomDiagram);
    app.component('FrameTimeline', FrameTimeline);
    app.component('LoomHome', LoomHome);
    app.component('PlatformTabs', PlatformTabs);
  },
} satisfies Theme;
