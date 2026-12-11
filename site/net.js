/* Mossbell • two players per room. Only game messages cross the data channel.
 * PeerJS 1.5.5 (MIT) and license are in vendor/. Its cloud service handles
 * discovery. The local path can run completely offline in two same-origin tabs. */
(() => {
  'use strict';
  const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const PREFIX = 'mossbell-v1-';
  const LIMIT = 12288;
  const LOCAL_ONLY = 'Local room only. Join from another tab in this browser.';
  const UNAVAILABLE = 'Online rooms are unavailable. Check your connection and try again.';
  const NO_ROOM = 'Room not found. Check the code and ask the host to keep the room open.';
  let current, loading;

  function token(length) {
    const bytes = crypto.getRandomValues(new Uint8Array(length));
    return Array.from(bytes, n => ABC[n & 31]).join('');
  }

  // Single-player never loads the WebRTC dependency or contacts the service.
  function loadPeer() {
    if (window.Peer) return Promise.resolve(window.Peer);
    if (!loading) {
      loading = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'vendor/peerjs.min.js';
        script.onload = () => window.Peer ? resolve(window.Peer) : reject();
        script.onerror = reject;
        document.head.appendChild(script);
      }).catch(() => { loading = null; return null; });
    }
    return loading;
  }

  class Room {
    constructor(host, code, resolve, reject) {
      this.host = host;
      this.code = code;
      this.resolve = resolve;
      this.reject = reject;
      this.id = host ? 'host' : token(16);
      this.online = false;
      this.link = null; // A local tab id (string), or the selected DataConnection.
    }

    open() {
      Coop.onstatus?.(this.host ? 'Opening a room…' : 'Looking for your friend…');
      this.deadline = setTimeout(() => {
        if (this.host) this.fallback();
        else this.fail('Connection timed out. Check the code and try again.');
      }, this.host ? 6000 : 16000);
      if (this.host) this.signal();
      else {
        // Try the short path first so offline co-op needs no internet request.
        this.listen();
        this.probe = setTimeout(() => this.signal(), this.bc ? 350 : 0);
        this.bc?.postMessage([this.id, 'host', 'hello']);
      }
    }

    listen() {
      try { this.bc = new BroadcastChannel(PREFIX + this.code); }
      catch { return; }
      this.bc.onmessage = ({data}) => {
        if (current !== this || !Array.isArray(data)) return;
        const [from, to, body] = data;
        if (to !== this.id || typeof from !== 'string' || from === to) return;
        if (this.host && from.length === 16 && (body === 'hello' || body === 'accept')) {
          // A tab may cancel immediately after probing. Only start after it replies.
          if (this.link || body === 'hello') this.bc.postMessage([this.id, from, this.link ? 'full' : 'offer']);
          else this.connect(from);
        } else if (!this.host && !this.link && from === 'host') {
          if (body === 'offer') {
            clearTimeout(this.probe);
            this.bc.postMessage([this.id, from, 'accept']);
          } else this.answer(from, body);
        } else if (from === this.link) this.receive(body);
      };
    }

    ready() {
      if (current !== this || !this.resolve) return;
      clearTimeout(this.deadline);
      if (this.host) this.listen();
      if (!this.bc && !this.online) return this.fail(UNAVAILABLE);
      this.resolve(this.code);
      this.resolve = this.reject = null;
      if (this.host) Coop.onstatus?.(this.online ? 'Waiting for your friend…' : LOCAL_ONLY);
    }

    dropPeer() {
      const peer = this.peer;
      this.peer = null;
      peer?.destroy();
    }

    fallback() {
      if (current !== this || this.link) return;
      this.dropPeer();
      this.online = false;
      if (!this.host) return this.fail(UNAVAILABLE);
      if (this.resolve) this.ready();
      else if (this.bc) Coop.onstatus?.(LOCAL_ONLY);
      else this.end(true);
    }

    async signal(retries = 2) {
      if (navigator.onLine === false || !window.RTCPeerConnection) return this.fallback();
      const Peer = await loadPeer();
      if (current !== this || this.link || !this.resolve) return;
      if (!Peer) return this.fallback();
      let peer;
      try {
        peer = this.peer = new Peer(PREFIX + (this.host ? this.code : this.id), {secure: true});
      } catch { return this.fallback(); }
      const active = () => current === this && peer === this.peer;
      peer.on('open', () => {
        if (!active() || this.link) return;
        this.online = true;
        if (this.host) this.ready();
        else {
          Coop.onstatus?.('Connecting…');
          try {
            this.bind(peer.connect(PREFIX + this.code, {
              label: PREFIX, reliable: true, serialization: 'raw'
            }));
          } catch { this.fail(UNAVAILABLE); }
        }
      });
      peer.on('connection', conn => {
        if (!active() || !this.host || conn.label !== PREFIX || conn.serialization !== 'raw') {
          conn.close();
          return;
        }
        this.bind(conn);
      });
      peer.on('call', call => call.close());
      peer.on('error', err => {
        if (!active() || this.link) return;
        if (err.type === 'unavailable-id' && this.host && this.resolve && retries) {
          this.dropPeer();
          this.code = token(6);
          this.signal(retries - 1);
        } else if (!this.host && err.type === 'peer-unavailable') this.fail(NO_ROOM);
        else if (!(this.host && this.online && !peer.disconnected)) this.fallback();
      });
      // Losing signalling alone does not break an established direct connection.
      peer.on('disconnected', () => { if (active()) this.fallback(); });
      peer.on('close', () => { if (active()) this.link ? this.end(true) : this.fallback(); });
    }

    bind(conn) {
      const timeout = setTimeout(() => { if (conn !== this.link) conn.close(); }, 15000);
      const closed = () => {
        clearTimeout(timeout);
        if (current !== this || (this.link && this.link !== conn)) return;
        if (this.link === conn) this.end(true);
        else if (!this.host) this.fail('The room closed before you could join.');
      };
      conn.on('error', closed);
      conn.on('close', closed);
      conn.on('open', () => {
        clearTimeout(timeout);
        if (current !== this) return conn.close();
        if (!this.host) return;
        if (!this.link) this.connect(conn);
        else {
          conn.send('full');
          setTimeout(() => conn.close(), 300);
        }
      });
      conn.on('data', body => {
        if (current !== this) return;
        if (conn === this.link) this.receive(body);
        else if (!this.host && !this.link) this.answer(conn, body);
      });
    }

    answer(link, message) {
      if (message === 'full') this.fail('That room already has two players.');
      else if (message === 'welcome') this.connect(link);
    }

    connect(link) {
      clearTimeout(this.probe);
      this.link = link;
      this.online = typeof link !== 'string';
      if (!this.online) this.dropPeer();
      if (this.host && !this.write('welcome')) return this.end(true);
      if (!this.host) this.ready();
      this.last = Date.now();
      this.pulse = setInterval(() => {
        if (Date.now() - this.last > 20000 || !this.write('ping')) this.end(true);
      }, 3000);
      Coop.onconnect?.();
    }

    write(body) {
      if (!this.link || current !== this) return false;
      try {
        if (this.online) {
          if (!this.link.open || this.link.dataChannel?.bufferedAmount > 262144) return false;
          this.link.send(body);
        } else this.bc.postMessage([this.id, this.link, body]);
        return true;
      } catch { return false; }
    }

    receive(body) {
      if (typeof body !== 'string' || body.length > LIMIT) return;
      this.last = Date.now();
      if (body === 'ping') return;
      if (body === 'bye') return this.end(true);
      let obj;
      try { obj = JSON.parse(body); } catch { return; }
      if (obj && typeof obj === 'object' && !Array.isArray(obj)) Coop.onmessage?.(obj);
    }

    fail(message) {
      if (current !== this) return;
      this.reject?.(new Error(message));
      this.reject = null;
      this.end(false);
    }

    end(notify) {
      if (current !== this) return;
      if (!notify) this.write('bye');
      current = null;
      clearInterval(this.pulse);
      clearTimeout(this.deadline);
      clearTimeout(this.probe);
      this.reject?.(new DOMException('Room closed.', 'AbortError'));
      this.bc?.close();
      this.dropPeer();
      if (notify) Coop.ondisconnect?.();
    }
  }

  function start(host, code) {
    current?.end(false);
    return new Promise((resolve, reject) => {
      current = new Room(host, code, resolve, reject);
      current.open();
    });
  }

  const Coop = window.Coop = {
    onmessage: null, onconnect: null, ondisconnect: null, onstatus: null,
    get connected() { return !!current?.link; },
    get online() { return !!current?.online; },
    host() { return start(true, token(6)); },
    join(raw) {
      const code = String(raw || '').toUpperCase().replace(/[\s-]/g, '');
      if (code.length !== 6 || [...code].some(c => !ABC.includes(c))) {
        return Promise.reject(new Error('Enter a six-character room code.'));
      }
      return start(false, code);
    },
    close() { current?.end(false); },
    send(obj) {
      if (!current?.link || !obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
      let body;
      try { body = JSON.stringify(obj); } catch { return false; }
      return !!body && body.length <= LIMIT && current.write(body);
    }
  };
  window.addEventListener('pagehide', () => Coop.close());
})();
