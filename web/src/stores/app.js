import { defineStore } from 'pinia';
import { get, post } from '../api.js';
import { getRef } from '../utils.js';

export const useApp = defineStore('app', {
  state: () => ({ user: null, config: null, ready: false }),
  getters: {
    isAdmin: (s) => s.user?.role === 'admin',
    ref: (s) => s.user?.ref_code || null,
  },
  actions: {
    async init() {
      const [cfg, me] = await Promise.all([get('/config'), get('/me')]);
      this.config = cfg; this.user = me.user; this.ready = true;
    },
    async refresh() { this.user = (await get('/me')).user; },
    async login(phone, password) { this.user = (await post('/auth/login', { phone, password })).user; },
    async register(f) { this.user = (await post('/auth/register', { ...f, ref: getRef() })).user; },
    async logout() { await post('/auth/logout'); this.user = null; },
    async joinAffiliate() { this.user = (await post('/affiliate/join')).user; },
  },
});
