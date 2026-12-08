  // .sites-checkout/dist/backup.mjs
  var BACKUP_KEY = "atelier-cad-recovery-v1";
  var BACKUP_PREF = "atelier-cad-backup-enabled";
  var BackupStore = class {
    constructor(storage) {
      this.storage = storage;
      this.expected = storage.getItem(BACKUP_KEY);
      this.enabled = storage.getItem(BACKUP_PREF) !== "false";
      this.paused = !!this.expected;
      this.lastContent = null;
    }
    read() {
      const raw = this.storage.getItem(BACKUP_KEY);
      if (!raw) return null;
      let data;
      try {
        data = JSON.parse(raw);
      } catch {
        throw Error("\u5FA9\u5143\u30C7\u30FC\u30BF\u3092\u8AAD\u307F\u53D6\u308C\u307E\u305B\u3093\u3002\u5143\u306E\u4FDD\u5B58\u30D5\u30A1\u30A4\u30EB\u3092\u958B\u3044\u3066\u304F\u3060\u3055\u3044\u3002");
      }
      if (data.version !== 1 || !Array.isArray(data.tabs) || !data.tabs.length || data.tabs.length > 100 || !Number.isFinite(data.time)) throw Error("\u5FA9\u5143\u30C7\u30FC\u30BF\u306E\u5F62\u5F0F\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      return data;
    }
    resume() {
      this.expected = this.storage.getItem(BACKUP_KEY);
      this.paused = false;
      this.lastContent = null;
    }
    save(tabs, active) {
      if (!this.enabled || this.paused) return false;
      const content = JSON.stringify({ tabs, active });
      if (content === this.lastContent) return false;
      const actual = this.storage.getItem(BACKUP_KEY);
      if (actual !== this.expected) {
        this.paused = true;
        throw Error("\u5225\u306E\u30A6\u30A3\u30F3\u30C9\u30A6\u304C\u5FA9\u5143\u30C7\u30FC\u30BF\u3092\u66F4\u65B0\u3057\u307E\u3057\u305F\u3002\u8A2D\u5B9A \u2192 \u81EA\u52D5\u5FA9\u5143\u304B\u3089\u4FDD\u5B58\u5148\u3092\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      }
      const raw = JSON.stringify({ version: 1, time: Date.now(), tabs, active });
      this.storage.setItem(BACKUP_KEY, raw);
      this.expected = raw;
      this.lastContent = content;
      return true;
    }
    setEnabled(on) {
      this.storage.setItem(BACKUP_PREF, String(!!on));
      this.enabled = !!on;
    }
    remove() {
      this.storage.removeItem(BACKUP_KEY);
      this.expected = null;
      this.paused = false;
      this.lastContent = null;
    }
  };

