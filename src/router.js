import { createRouter, createWebHistory } from 'vue-router'

export default createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: () => import('@/views/HomeView.vue') },
    { path: '/products', name: 'products', component: () => import('@/views/ProductsView.vue') },
    { path: '/product/:id', name: 'product', component: () => import('@/views/ProductView.vue'), props: true },
    { path: '/cart', name: 'cart', component: () => import('@/views/CartView.vue') },
    { path: '/checkout', name: 'checkout', component: () => import('@/views/CheckoutView.vue') },
    { path: '/order/:no', name: 'order', component: () => import('@/views/OrderView.vue'), props: true },
    { path: '/account', name: 'account', component: () => import('@/views/AccountView.vue') },
    { path: '/live', name: 'live', component: () => import('@/views/LiveView.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior: (to, from, saved) =>
    saved || (to.hash ? { el: to.hash, top: 130, behavior: 'smooth' } : to.path === from.path ? false : { top: 0 }),
})
