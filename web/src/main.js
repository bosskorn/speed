import { createApp } from 'vue';
import { createPinia } from 'pinia';
import 'element-plus/theme-chalk/base.css';
import 'element-plus/es/components/message/style/css';
import 'element-plus/es/components/message-box/style/css';
import 'element-plus/es/components/notification/style/css';
import './styles/main.css';
import App from './App.vue';
import { router } from './router.js';
import { captureRef } from './utils.js';
import { post } from './api.js';

const ref = captureRef();
if (ref && !sessionStorage.getItem('jsb_click')) {
  sessionStorage.setItem('jsb_click', '1');
  post('/track/click', { ref }).catch(() => {});
}
createApp(App).use(createPinia()).use(router).mount('#app');
