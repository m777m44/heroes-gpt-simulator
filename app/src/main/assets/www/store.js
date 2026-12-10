const crypto = require('crypto');

class Store {
  constructor() {
    this.users = new Map();
    this.usersByEmail = new Map(); // فهرس بدل بحث خطي (منع N+1)
    this.refreshTokens = new Map();
    this.items = new Map();
    this.seq = 0;
  }
  createUser(data) {
    const user = { id: crypto.randomUUID(), ...data, createdAt: new Date().toISOString() };
    this.users.set(user.id, user);
    this.usersByEmail.set(user.email, user.id);
    return user;
  }
  findUserByEmail(email) { const id = this.usersByEmail.get(email); return id ? this.users.get(id) : null; }
  findUserById(id) { return this.users.get(id) || null; }

  saveRefreshToken(hash, userId, expiresAt) { this.refreshTokens.set(hash, { userId, expiresAt }); }
  consumeRefreshToken(hash) {
    const rec = this.refreshTokens.get(hash);
    if (!rec) return null;
    this.refreshTokens.delete(hash); // استخدام مرة واحدة = Rotation
    return rec.expiresAt < Date.now() ? null : rec;
  }
  revokeUserRefreshTokens(userId) {
    for (const [h, r] of this.refreshTokens) if (r.userId === userId) this.refreshTokens.delete(h);
  }

  createItem(ownerId, data) {
    const item = { id: crypto.randomUUID(), ownerId, _seq: ++this.seq, ...data,
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    this.items.set(item.id, item);
    return item;
  }
  getItem(id, ownerId) {
    const i = this.items.get(id);
    return i && i.ownerId === ownerId ? i : null; // 404 ولا تسريب وجود
  }
  updateItem(id, ownerId, updates) {
    const i = this.getItem(id, ownerId);
    if (!i) return null;
    Object.assign(i, updates, { updatedAt: new Date().toISOString() });
    return i;
  }
  deleteItem(id, ownerId) {
    if (!this.getItem(id, ownerId)) return false;
    return this.items.delete(id);
  }
  listItems(ownerId, { page, limit }) {
    const all = [...this.items.values()]
      .filter(i => i.ownerId === ownerId)
      .sort((a, b) => b._seq - a._seq);
    const total = all.length;
    return {
      data: all.slice((page - 1) * limit, page * limit),
      meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  }
}
module.exports = new Store();
module.exports.Store = Store;