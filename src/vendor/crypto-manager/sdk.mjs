/*! Crypto Manager SDK, https://github.com/ManuelB/crypto-manager. Contains nostr-tools (Unlicense) and noble and scure cryptography (MIT, Paul Miller), see LICENSES.txt */
var cs = [
	"wss://nos.lol",
	"wss://relay.primal.net",
	"wss://nostr.mom",
	"wss://offchain.pub"
], sl = [
	"wss://relay.snort.social",
	"wss://nostr.bitcoiner.social",
	"wss://purplerelay.com"
], np = /^[a-z][a-z0-9-]{0,39}$/, e_ = /^[a-z][a-z0-9_]{0,39}$/, i = /^[A-Za-z0-9_-]{8,32}$/, a = /^0x[0-9a-fA-F]{40}$/, o = (e) => typeof e == "string" && np.test(e), s = (e) => typeof e == "string" && a.test(e);
function c(e) {
	return e.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, "").trim().slice(0, 64);
}
function l(e) {
	if (!f(e) || typeof e.n != "string" || !e_.test(e.n) || typeof e.t != "number" || !Number.isFinite(e.t) || e.t < 0) return null;
	let t = {};
	if (f(e.d)) for (let [n, r] of Object.entries(e.d).slice(0, 12)) e_.test(n) && (typeof r == "string" ? t[n] = c(r) : (typeof r == "boolean" || typeof r == "number" && Number.isFinite(r)) && (t[n] = r));
	return {
		n: e.n,
		t: Math.floor(e.t),
		d: t
	};
}
function u(e, t) {
	if (!f(e) || !o(e.app) || !d(e.s) || !Array.isArray(e.ev)) return null;
	let n = e.ev.slice(0, 200).map(l).filter((e) => e !== null);
	if (n.length === 0) return null;
	let r = {
		app: e.app,
		s: e.s,
		p: t,
		ev: n
	};
	return s(e.ref) && (r.ref = e.ref.toLowerCase()), r;
}
var d = (e) => typeof e == "string" && i.test(e), f = (e) => typeof e == "object" && !!e && !Array.isArray(e);
// node_modules/@noble/hashes/utils.js
function p(e) {
	return e instanceof Uint8Array || ArrayBuffer.isView(e) && e.constructor.name === "Uint8Array" && "BYTES_PER_ELEMENT" in e && e.BYTES_PER_ELEMENT === 1;
}
var m = (e) => e ? `"${e}" ` : "";
function h(e, t = "") {
	if (typeof e != "number") throw TypeError(m(t) + "expected number, got " + typeof e);
	if (!Number.isSafeInteger(e) || e < 0) throw RangeError(m(t) + "expected integer >= 0, got " + e);
	return e;
}
function g(e, t, n = "") {
	if (p(e) && (t === void 0 || e.length === t)) return e;
	t !== void 0 && h(t, "length");
	let r = p(e), i = t === void 0 ? "" : ` of length ${t}`, a = r ? `length=${e.length}` : `type=${typeof e}`, o = m(n) + "expected Uint8Array" + i + ", got " + a;
	throw r ? RangeError(o) : TypeError(o);
}
function _(e) {
	if (typeof e != "function" || typeof e.create != "function") throw TypeError("expected hash wrapped by utils.createHasher");
	if (h(e.outputLen), h(e.blockLen), e.outputLen < 1 || e.blockLen < 1) throw Error("hash blockLen / outputLen must be >= 1");
}
var v = (e, t) => {
	if (typeof e != "object" || !e || Array.isArray(e)) throw TypeError((t === "object" ? "" : `"${t}" `) + "expected object, got type=" + typeof e);
}, y = (e, t) => {
	v(e, t);
	let n = Object.getPrototypeOf(e);
	if (n !== Object.prototype && n !== null) throw TypeError(`"${t}" expected plain object`);
	if (Object.hasOwn(e, "__proto__")) throw TypeError(`"${t}.__proto__" is not allowed`);
};
function b(e, t = !0) {
	if (e.destroyed) throw Error("hash was destroyed");
	if (t && e.finished) throw Error("digest() was already called");
}
function x(e, t) {
	g(e, void 0, "output");
	let n = t.outputLen;
	if (!(e.length >= n)) throw RangeError("\"output\" expected length >= " + n);
}
function S(...e) {
	for (let t = 0; t < e.length; t++) e[t].fill(0);
}
function C(e) {
	return new DataView(e.buffer, e.byteOffset, e.byteLength);
}
function w(e, t) {
	return e << 32 - t | e >>> t;
}
var T = typeof Uint8Array.from([]).toHex == "function" && typeof Uint8Array.fromHex == "function", E = /* @__PURE__ */ Array.from({ length: 256 }, (e, t) => t.toString(16).padStart(2, "0"));
function D(e) {
	if (g(e), T) return e.toHex();
	let t = "";
	for (let n = 0; n < e.length; n++) t += E[e[n]];
	return t;
}
function O(e) {
	return e >= 48 && e <= 57 ? e - 48 : e >= 65 && e <= 70 ? e - 55 : e >= 97 && e <= 102 ? e - 87 : void 0;
}
function k(e) {
	if (typeof e != "string") throw TypeError("hex string expected, got " + typeof e);
	if (T) try {
		return Uint8Array.fromHex(e);
	} catch (e) {
		throw e instanceof SyntaxError ? RangeError(e.message) : e;
	}
	let t = e.length, n = t / 2;
	if (t % 2) throw RangeError("hex string expected, got unpadded hex of length " + t);
	let r = new Uint8Array(n);
	for (let t = 0, i = 0; t < n; t++, i += 2) {
		let n = O(e.charCodeAt(i)), a = O(e.charCodeAt(i + 1));
		if (n === void 0 || a === void 0) {
			let t = e[i] + e[i + 1];
			throw RangeError("hex string expected, got non-hex character \"" + t + "\" at index " + i);
		}
		r[t] = n * 16 + a;
	}
	return r;
}
function A(...e) {
	let t = 0;
	for (let n = 0; n < e.length; n++) {
		let r = e[n];
		g(r), t += r.length;
	}
	let n = new Uint8Array(t);
	for (let t = 0, r = 0; t < e.length; t++) {
		let i = e[t];
		n.set(i, r), r += i.length;
	}
	return n;
}
function j(e, t, n = "opts") {
	return y(e, "defaults"), t !== void 0 && y(t, n), Object.assign(Object.create(null), e, t);
}
function M(e = 32) {
	h(e, "bytesLength");
	let t = typeof globalThis == "object" ? globalThis.crypto : null;
	if (typeof t?.getRandomValues != "function") throw Error("crypto.getRandomValues must be defined");
	if (e > 65536) throw RangeError(`"bytesLength" expected <= 65536, got ${e}`);
	return t.getRandomValues(new Uint8Array(e));
}
// \0@oxc-project+runtime@0.164.0/helpers/esm/typeof.js
function N(e) {
	"@babel/helpers - typeof";
	return N = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(e) {
		return typeof e;
	} : function(e) {
		return e && typeof Symbol == "function" && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e;
	}, N(e);
}
// \0@oxc-project+runtime@0.164.0/helpers/esm/defineProperty.js
function P(e, t, n) {
	return (t = (
	// \0@oxc-project+runtime@0.164.0/helpers/esm/toPropertyKey.js
	function(e) {
		var t = (
		// \0@oxc-project+runtime@0.164.0/helpers/esm/toPrimitive.js
		function(e, t) {
			if (N(e) != "object" || !e) return e;
			var n;
			if (typeof Symbol < "u" && (n = e[Symbol.toPrimitive]) !== void 0) {
				var r = n.call(e, t);
				if (N(r) != "object") return r;
				throw TypeError("@@toPrimitive must return a primitive value.");
			}
			return String(e);
		})(e, "string");
		return N(t) == "symbol" ? t : t + "";
	})(t)) in e ? Object.defineProperty(e, t, {
		value: n,
		enumerable: !0,
		configurable: !0,
		writable: !0
	}) : e[t] = n, e;
}
// node_modules/@noble/hashes/_md.js
function F(e, t, n) {
	return e & t ^ ~e & n;
}
function I(e, t, n) {
	return e & t ^ e & n ^ t & n;
}
var L = class {
	constructor(e, t, n, r) {
		P(this, "blockLen", void 0), P(this, "outputLen", void 0), P(this, "canXOF", !1), P(this, "padOffset", void 0), P(this, "isLE", void 0), P(this, "buffer", void 0), P(this, "view", void 0), P(this, "finished", !1), P(this, "length", 0), P(this, "pos", 0), P(this, "destroyed", !1), this.blockLen = e, this.outputLen = t, this.padOffset = n, this.isLE = r, this.buffer = new Uint8Array(e), this.view = C(this.buffer);
	}
	update(e) {
		b(this), g(e);
		let { view: t, buffer: n, blockLen: r } = this, i = e.length, a = !1;
		for (let o = 0; o < i;) {
			let s = Math.min(r - this.pos, i - o);
			if (s === r) {
				let t = C(e);
				for (; r <= i - o; o += r) this.process(t, o);
				a = !0;
			} else n.set(o === 0 && s === i ? e : e.subarray(o, o + s), this.pos), this.pos += s, o += s, this.pos === r && (this.process(t, 0), this.pos = 0, a = !0);
		}
		return this.length += e.length, a && this.roundClean(), this;
	}
	digestInto(e) {
		b(this), x(e, this), this.finished = !0;
		let { buffer: t, view: n, blockLen: r, isLE: i } = this, { pos: a } = this;
		t[a++] = 128, t.fill(0, a), this.padOffset > r - a && (this.process(n, 0), t.fill(0)), function(e, t, n, r) {
			let i = n / 2 ** 32 | 0, a = n >>> 0;
			e.setUint32(t, r ? a : i, r), e.setUint32(t + 4, r ? i : a, r);
		}(n, r - 8, this.length * 8, i), this.process(n, 0), this.roundClean();
		let o = e === t ? n : C(e), s = this.outputLen, c = s / 4, l = this.get();
		if (s % 4 || c > l.length) throw Error("invalid outputLen");
		for (let e = 0; e < c; e++) o.setUint32(4 * e, l[e], i);
	}
	digest() {
		let { buffer: e, outputLen: t } = this;
		this.digestInto(e);
		let n = e.slice(0, t);
		return this.destroy(), n;
	}
	_cloneIntoMeta(e) {
		let { buffer: t, length: n, finished: r, destroyed: i, pos: a } = this;
		return e.destroyed = i, e.finished = r, e.length = n, e.pos = a, a && e.buffer.set(t), e;
	}
	clone() {
		return this._cloneInto();
	}
}, ee = /* @__PURE__ */ Uint32Array.from([
	0x6a09e667,
	0xbb67ae85,
	0x3c6ef372,
	0xa54ff53a,
	0x510e527f,
	0x9b05688c,
	528734635,
	0x5be0cd19
]), 
// node_modules/@noble/hashes/sha2.js
te = /* @__PURE__ */ Uint32Array.from([
	0x428a2f98,
	0x71374491,
	0xb5c0fbcf,
	0xe9b5dba5,
	961987163,
	0x59f111f1,
	0x923f82a4,
	0xab1c5ed5,
	0xd807aa98,
	310598401,
	607225278,
	0x550c7dc3,
	0x72be5d74,
	0x80deb1fe,
	0x9bdc06a7,
	0xc19bf174,
	0xe49b69c1,
	0xefbe4786,
	0xfc19dc6,
	604807628,
	770255983,
	0x4a7484aa,
	0x5cb0a9dc,
	0x76f988da,
	0x983e5152,
	0xa831c66d,
	0xb00327c8,
	0xbf597fc7,
	0xc6e00bf3,
	0xd5a79147,
	0x6ca6351,
	338241895,
	666307205,
	773529912,
	0x4d2c6dfc,
	0x53380d13,
	0x650a7354,
	0x766a0abb,
	0x81c2c92e,
	0x92722c85,
	0xa2bfe8a1,
	0xa81a664b,
	0xc24b8b70,
	0xc76c51a3,
	0xd192e819,
	0xd6990624,
	0xf40e3585,
	275423344,
	430227734,
	506948616,
	659060556,
	883997877,
	958139571,
	0x4ed8aa4a,
	0x5b9cca4f,
	0x682e6ff3,
	0x748f82ee,
	0x78a5636f,
	0x84c87814,
	0x8cc70208,
	0x90befffa,
	0xa4506ceb,
	0xbef9a3f7,
	0xc67178f2
]), R = /* @__PURE__ */ new Uint32Array(64), ne = class extends L {
	constructor(e, t) {
		super(64, e, 8, !1), P(this, "A", 0), P(this, "B", 0), P(this, "C", 0), P(this, "D", 0), P(this, "E", 0), P(this, "F", 0), P(this, "G", 0), P(this, "H", 0), this.A = t[0] | 0, this.B = t[1] | 0, this.C = t[2] | 0, this.D = t[3] | 0, this.E = t[4] | 0, this.F = t[5] | 0, this.G = t[6] | 0, this.H = t[7] | 0;
	}
	get() {
		let { A: e, B: t, C: n, D: r, E: i, F: a, G: o, H: s } = this;
		return [
			e,
			t,
			n,
			r,
			i,
			a,
			o,
			s
		];
	}
	set(e, t, n, r, i, a, o, s) {
		this.A = e | 0, this.B = t | 0, this.C = n | 0, this.D = r | 0, this.E = i | 0, this.F = a | 0, this.G = o | 0, this.H = s | 0;
	}
	_cloneInto(e) {
		return (e || (e = new this.constructor())).set(...this.get()), this._cloneIntoMeta(e);
	}
	process(e, t) {
		for (let n = 0; n < 16; n++, t += 4) R[n] = e.getUint32(t, !1);
		for (let e = 16; e < 64; e++) {
			let t = R[e - 15], n = R[e - 2], r = w(t, 7) ^ w(t, 18) ^ t >>> 3, i = w(n, 17) ^ w(n, 19) ^ n >>> 10;
			R[e] = i + R[e - 7] + r + R[e - 16] | 0;
		}
		let { A: n, B: r, C: i, D: a, E: o, F: s, G: c, H: l } = this;
		for (let e = 0; e < 64; e++) {
			let t = w(o, 6) ^ w(o, 11) ^ w(o, 25), u = l + t + F(o, s, c) + te[e] + R[e] | 0, d = (w(n, 2) ^ w(n, 13) ^ w(n, 22)) + I(n, r, i) | 0;
			l = c, c = s, s = o, o = a + u | 0, a = i, i = r, r = n, n = u + d | 0;
		}
		n = n + this.A | 0, r = r + this.B | 0, i = i + this.C | 0, a = a + this.D | 0, o = o + this.E | 0, s = s + this.F | 0, c = c + this.G | 0, l = l + this.H | 0, this.set(n, r, i, a, o, s, c, l);
	}
	roundClean() {
		S(R);
	}
	destroy() {
		this.destroyed = !0, this.set(0, 0, 0, 0, 0, 0, 0, 0), S(this.buffer);
	}
}, re = class extends ne {
	constructor() {
		super(32, ee);
	}
}, z = /* @__PURE__ */ function(e, t = {}) {
	if (typeof e != "function") throw TypeError("\"hashCons\" expected function, got type=" + typeof e);
	t = j({}, t, "info");
	let n = (t, n) => e(n).update(t).digest(), r = e(void 0);
	return n.outputLen = r.outputLen, n.blockLen = r.blockLen, n.canXOF = r.canXOF, n.create = (t) => e(t), Object.assign(n, t), Object.freeze(n);
}(() => new re(), { oid: Uint8Array.from([
	6,
	9,
	96,
	134,
	72,
	1,
	101,
	3,
	4,
	2,
	1
]) });
// node_modules/@noble/curves/utils.js
function ie(e, t, n = () => {}) {
	if (!Array.isArray(e)) throw TypeError(`"${t}" expected array, got type=${typeof e}`);
	for (let r = 0; r < e.length; r++) n(e[r], `${t}[${r}]`);
	return e;
}
var B = (e, t, n) => g(e, t, n), ae = h;
function oe(e, t = "") {
	if (typeof e != "string") {
		let n = t && `"${t}" `;
		throw TypeError(n + "expected string, got type=" + typeof e);
	}
	return e;
}
function se(e, t = "object") {
	if (typeof e != "object" || !e || Array.isArray(e)) throw TypeError(t === "object" ? "expected valid options object" : `"${t}" expected object, got type=${typeof e}`);
	return e;
}
function ce(e, t) {
	if (typeof e != "function") throw TypeError(`"${t}" is invalid: expected function, got ${typeof e}`);
	return e;
}
var le = D, V = (...e) => A(...e), ue = (e) => k(e), de = p, et = (e) => M(e), tt = /* @__PURE__ */ BigInt(0), nt = /* @__PURE__ */ BigInt(1), rt = (e) => e ? `"${e}" ` : "";
function it(e, t = "") {
	if (typeof e != "boolean") throw TypeError(rt(t) + "expected boolean, got type=" + typeof e);
	return e;
}
function at(e) {
	if (typeof e == "bigint") {
		if (!H(e)) throw RangeError("positive bigint expected, got " + e);
	} else ae(e);
	return e;
}
function ot(e, t = "") {
	if (typeof e != "number") {
		let n = t && `"${t}" `;
		throw TypeError(n + "expected number, got type=" + typeof e);
	}
	if (!Number.isSafeInteger(e)) {
		let n = t && `"${t}" `;
		throw RangeError(n + "expected safe integer, got " + e);
	}
}
function st(e) {
	let t = at(e).toString(16);
	return t.length & 1 ? "0" + t : t;
}
function ct(e) {
	if (typeof e != "string") throw TypeError("hex string expected, got " + typeof e);
	return e === "" ? tt : BigInt("0x" + e);
}
function lt(e) {
	return ct(D(e));
}
function ut(e) {
	return ct(D(tn(g(e)).reverse()));
}
function dt(e, t) {
	if (h(t), t === 0) throw Error("zero output length is invalid");
	e = at(e);
	let n = t * 2, r = e.toString(16);
	if (r.length > n) throw RangeError("number is too large");
	return k(r.padStart(n, "0"));
}
function en(e, t) {
	return dt(e, t).reverse();
}
function tn(e) {
	return Uint8Array.from(B(e));
}
function H(e) {
	return typeof e == "bigint" && tt <= e;
}
function nn(e, t, n) {
	return H(e) && H(t) && H(n) && t <= e && e < n;
}
function rn(e, t, n, r) {
	if (!nn(t, n, r)) throw RangeError("expected valid " + e + ": " + n + " <= n < " + r + ", got " + t);
}
function an(e) {
	if (e < tt) throw Error("expected non-negative bigint, got " + e);
	return e === tt ? 0 : e.toString(2).length;
}
var on = (e) => (ot(e, "n"), (nt << BigInt(e)) - nt);
function sn(e, t = {}, n = {}, r = "object") {
	se(e, r), se(t, "fields"), se(n, "optFields");
	let i = (t, n) => Object.entries(t).forEach(([t, i]) => function(t, n, i) {
		let a = r === "object" ? `param "${String(t)}"` : `"${r}.${String(t)}"`, o = e[t];
		if (!Object.hasOwn(e, t) && (i ? o !== void 0 : n !== "function")) throw TypeError(`${a} is invalid: expected own property`);
		if (i && o === void 0) return;
		let s = typeof o;
		if (s !== n || o === null) throw TypeError(`${a} is invalid: expected ${n}, got ${s}`);
	}(t, i, n));
	i(t, !1), i(n, !0);
}
// node_modules/@noble/curves/abstract/modular.js
var U = /* @__PURE__ */ BigInt(0), W = /* @__PURE__ */ BigInt(1), G = /* @__PURE__ */ BigInt(2), cn = /* @__PURE__ */ BigInt(3), ln = /* @__PURE__ */ BigInt(4), un = /* @__PURE__ */ BigInt(5), dn = /* @__PURE__ */ BigInt(7), er = /* @__PURE__ */ BigInt(8), tr = /* @__PURE__ */ BigInt(9), nr = /* @__PURE__ */ BigInt(15), rr = /* @__PURE__ */ BigInt(16), ir = /* @__PURE__ */ BigInt("0x10000000000000000");
function K(e, t) {
	if (t <= U) throw Error("mod: expected positive modulus, got " + t);
	let n = e % t;
	return n >= U ? n : t + n;
}
function ar(e, t, n) {
	if (n <= W) throw Error("pow: expected modulus > 1, got " + n);
	if (typeof t != "bigint") throw TypeError("invalid exponent: expected bigint, got " + typeof t);
	if (t < U) throw Error("invalid exponent, negatives unsupported");
	if (t === U) return W;
	if (t === W) return e;
	let r = e % n;
	if (r < U && (r += n), t < ir) {
		let e = W;
		for (; t > U;) t & W && (e = e * r % n), r = r * r % n, t >>= W;
		return e;
	}
	let i = [];
	for (; t > U;) i.push(Number(t & nr)), t >>= ln;
	let a = Array(16);
	a[0] = W, a[1] = r;
	for (let e = 2; e < 16; e++) a[e] = a[e - 1] * r % n;
	let o = a[i[i.length - 1]];
	for (let e = i.length - 2; e >= 0; e--) {
		o = o * o % n, o = o * o % n, o = o * o % n, o = o * o % n;
		let t = i[e];
		t !== 0 && (o = o * a[t] % n);
	}
	return o;
}
function q(e, t, n) {
	if (n <= W) throw Error("pow2: expected modulus > 1, got " + n);
	if (t < U) throw Error("pow2: expected non-negative exponent, got " + t);
	let r = e;
	for (; t-- > U;) r *= r, r %= n;
	return r;
}
function or(e, t) {
	if (e === U) throw Error("invert: expected non-zero number");
	if (t <= W) throw Error("invert: expected modulus > 1, got " + t);
	let n = K(e, t), r = t, i = U, a = W;
	for (; n !== U;) {
		let e = r / n, t = r - n * e, o = i - a * e;
		r = n, n = t, i = a, a = o;
	}
	if (r !== W) throw Error("invert: does not exist");
	return K(i, t);
}
function sr(e, t, n) {
	if (!e.eql(e.sqr(t), n)) throw Error("Cannot find square root");
}
function cr(e, t) {
	if ((e & W) === U) throw Error(t + ": expected odd modulus, got " + e);
}
function lr(e, t) {
	let n = (e.ORDER + W) / ln, r = e.pow(t, n);
	return sr(e, r, t), r;
}
function ur(e, t) {
	let n = (e.ORDER - un) / er, r = e.mul(t, G), i = e.pow(r, n), a = e.mul(t, i), o = e.mul(e.mul(a, G), i), s = e.mul(a, e.sub(o, e.ONE));
	return sr(e, s, t), s;
}
function dr(e) {
	if (e < cn) throw Error("sqrt is not defined for small field");
	cr(e, "tonelliShanks");
	let t = e - W, n = 0;
	for (; t % G === U;) t /= G, n++;
	let r = G, i = oi(e);
	for (; ri(i, r) === 1;) if (r++ > 1e3) throw Error("Cannot find square root: probably non-prime P");
	if (n === 1) return lr;
	let a = i.pow(r, t), o = (t + W) / G;
	return function(e, r) {
		if (e.is0(r)) return r;
		if (ri(e, r) !== 1) throw Error("Cannot find square root");
		let i = n, s = e.mul(e.ONE, a), c = e.pow(r, t), l = e.pow(r, o);
		for (; !e.eql(c, e.ONE);) {
			if (e.is0(c)) throw Error("Cannot find square root: probably non-prime P");
			let t = 1, n = e.sqr(c);
			for (; !e.eql(n, e.ONE);) if (t++, n = e.sqr(n), t === i) throw Error("Cannot find square root");
			let r = W << BigInt(i - t - 1), a = e.pow(s, r);
			i = t, s = e.sqr(a), c = e.mul(c, s), l = e.mul(l, a);
		}
		return l;
	};
}
var ei = [
	"create",
	"isValid",
	"is0",
	"neg",
	"inv",
	"sqrt",
	"sqr",
	"eql",
	"add",
	"sub",
	"mul",
	"pow",
	"div",
	"addN",
	"subN",
	"mulN",
	"sqrN"
];
function ti(e) {
	if (se(e, "field"), typeof e.ORDER != "bigint") throw TypeError("param \"ORDER\" is invalid: expected bigint, got " + typeof e.ORDER);
	ot(e.BYTES, "BYTES"), ot(e.BITS, "BITS");
	for (let t of ei) ce(e[t], "field." + t);
	if (e.BYTES < 1 || e.BITS < 1) throw Error("invalid field: expected BYTES/BITS > 0");
	if (e.ORDER <= W) throw Error("invalid field: expected ORDER > 1, got " + e.ORDER);
	return e;
}
function ni(e, t, n = !1) {
	ti(e), ie(t, "nums"), it(n, "passZero");
	let r = e, i = Array(t.length).fill(n ? r.ZERO : void 0), a = t.reduce((e, t, n) => r.is0(t) ? e : (i[n] = e, r.mul(e, t)), r.ONE), o = r.inv(a);
	return t.reduceRight((e, t, n) => r.is0(t) ? e : (i[n] = r.mul(e, i[n]), r.mul(e, t)), o), i;
}
function ri(e, t) {
	ti(e), cr(e.ORDER, "FpLegendre");
	let n = (e.ORDER - W) / G, r = e.pow(t, n), i = e.eql(r, e.ONE), a = e.eql(r, e.ZERO), o = e.eql(r, e.neg(e.ONE));
	if (!i && !a && !o) throw Error("invalid Legendre symbol result");
	return i ? 1 : a ? 0 : -1;
}
var ii = /* @__PURE__ */ new WeakMap(), ai = class {
	constructor(e, t = {}) {
		if (P(this, "ORDER", void 0), P(this, "BITS", void 0), P(this, "BYTES", void 0), P(this, "isLE", void 0), P(this, "ZERO", U), P(this, "ONE", W), P(this, "_lengths", void 0), P(this, "_mod", void 0), e <= W) throw Error("invalid field: expected ORDER > 1, got " + e);
		let n;
		this.isLE = !1, typeof t == "object" && t && (typeof t.BITS == "number" && (n = t.BITS), typeof t.sqrt == "function" && Object.defineProperty(this, "sqrt", {
			value: t.sqrt,
			enumerable: !0
		}), typeof t.isLE == "boolean" && (this.isLE = t.isLE), t.allowedLengths && (this._lengths = Object.freeze(t.allowedLengths.slice())), typeof t.modFromBytes == "boolean" && (this._mod = t.modFromBytes));
		let { nBitLength: r, nByteLength: i } = function(e, t) {
			if (t !== void 0 && ae(t), e <= U) throw Error("invalid n length: expected positive n, got " + e);
			if (t !== void 0 && t < 1) throw Error("invalid n length: expected positive bit length, got " + t);
			let n = an(e);
			if (t !== void 0 && t < n) throw Error(`invalid n length: expected nBitLength (${t}) >= bitLen(n) (${n})`);
			let r = t === void 0 ? n : t;
			return {
				nBitLength: r,
				nByteLength: Math.ceil(r / 8)
			};
		}(e, n);
		if (i > 2048) throw Error("invalid field: expected ORDER of <= 2048 bytes");
		this.ORDER = e, this.BITS = r, this.BYTES = i, Object.freeze(this);
	}
	create(e) {
		return K(e, this.ORDER);
	}
	isValid(e) {
		if (typeof e != "bigint") throw TypeError("invalid field element: expected bigint, got " + typeof e);
		return U <= e && e < this.ORDER;
	}
	is0(e) {
		return e === U;
	}
	isValidNot0(e) {
		return !this.is0(e) && this.isValid(e);
	}
	isOdd(e) {
		return (e & W) === W;
	}
	neg(e) {
		return K(-e, this.ORDER);
	}
	eql(e, t) {
		return e === t;
	}
	sqr(e) {
		return K(e * e, this.ORDER);
	}
	add(e, t) {
		return K(e + t, this.ORDER);
	}
	sub(e, t) {
		return K(e - t, this.ORDER);
	}
	mul(e, t) {
		return K(e * t, this.ORDER);
	}
	pow(e, t) {
		return ar(e, t, this.ORDER);
	}
	div(e, t) {
		return K(e * or(t, this.ORDER), this.ORDER);
	}
	sqrN(e) {
		return e * e;
	}
	addN(e, t) {
		return e + t;
	}
	subN(e, t) {
		return e - t;
	}
	mulN(e, t) {
		return e * t;
	}
	inv(e) {
		return or(e, this.ORDER);
	}
	sqrt(e) {
		var t;
		let n = ii.get(this);
		return n || ii.set(this, n = (t = this.ORDER, cr(t, "Fp.sqrt"), t % ln === cn ? lr : t % er === un ? ur : t % rr === tr ? function(e) {
			let t = oi(e), n = dr(e), r = n(t, t.neg(t.ONE)), i = n(t, r), a = n(t, t.neg(r)), o = (e + dn) / rr;
			return ((e, t) => {
				let n = e.pow(t, o), s = e.mul(n, r), c = e.mul(n, i), l = e.mul(n, a), u = e.eql(e.sqr(s), t), d = e.eql(e.sqr(c), t);
				n = e.cmov(n, s, u), s = e.cmov(l, c, d);
				let f = e.eql(e.sqr(s), t), p = e.cmov(n, s, f);
				return sr(e, p, t), p;
			});
		}(t) : dr(t))), n(this, e);
	}
	toBytes(e) {
		return this.isLE ? en(e, this.BYTES) : dt(e, this.BYTES);
	}
	fromBytes(e, t = !1) {
		B(e);
		let { _lengths: n, BYTES: r, isLE: i, ORDER: a, _mod: o } = this;
		if (n) {
			if (e.length < 1 || !n.includes(e.length) || e.length > r) throw Error("Field.fromBytes: expected " + n + " bytes, got " + e.length);
			let t = new Uint8Array(r);
			t.set(e, i ? 0 : t.length - e.length), e = t;
		}
		if (e.length !== r) throw Error("Field.fromBytes: expected " + r + " bytes, got " + e.length);
		let s = i ? ut(e) : lt(e);
		if (o && (s = K(s, a)), !t && !this.isValid(s)) throw Error("invalid field element: outside of range 0..ORDER");
		return s;
	}
	invertBatch(e) {
		return ni(this, e, !0);
	}
	cmov(e, t, n) {
		return it(n, "condition"), n ? t : e;
	}
};
function oi(e, t = {}) {
	return Object.freeze(ai.prototype), new ai(e, t);
}
function si(e) {
	if (typeof e != "bigint") throw Error("field order must be bigint");
	if (e <= W) throw Error("field order must be greater than 1");
	let t = an(e - W);
	return Math.ceil(t / 8);
}
function ci(e) {
	let t = si(e);
	return t + Math.ceil(t / 2);
}
function li(e, t, n = !1) {
	B(e);
	let r = e.length, i = si(t), a = Math.max(ci(t), 16);
	if (r < a || r > 1024) throw Error("expected " + a + "-1024 bytes of input, got " + r);
	let o = K(n ? ut(e) : lt(e), t - W) + W;
	return n ? en(o, i) : dt(o, i);
}
// node_modules/@noble/curves/abstract/curve.js
var ui = /* @__PURE__ */ BigInt(0), di = /* @__PURE__ */ BigInt(1), ea = /* @__PURE__ */ BigInt(4), ta = 16, na = 128, ra = 5, ia = 2 ** 31;
function aa(e) {
	if (typeof e != "function") throw TypeError("\"Point\" expected constructor, got type=" + typeof e);
	ce(e.fromAffine, "Point.fromAffine"), ce(e.fromBytes, "Point.fromBytes"), ce(e.fromHex, "Point.fromHex"), se(e.BASE, "Point.BASE"), se(e.ZERO, "Point.ZERO"), ti(e.Fp), ti(e.Fn);
}
function oa(e, t, n = 1) {
	if (!Number.isSafeInteger(e) || e < n || e > t) throw Error("invalid window size, expected [" + n + ".." + t + "], got W=" + e);
}
function sa(e, t) {
	if (e !== void 0) {
		ce(e, "randomBytes");
		try {
			let n = e(t);
			if (!de(n) || n.length !== t) return;
		} catch {
			return;
		}
		return e;
	}
}
function ca(e, t) {
	ie(e, "points"), e.forEach((e, n) => {
		if (!(e instanceof t)) throw Error("invalid point at index " + n);
	});
}
var la = /* @__PURE__ */ new WeakMap();
function ua(e) {
	return la.get(e) || 1;
}
var da = class {
	constructor(e, t) {
		P(this, "Point", void 0), P(this, "BASE", void 0), P(this, "ZERO", void 0), P(this, "randomBytes", void 0), P(this, "wnafPrecomputes", /* @__PURE__ */ new WeakMap()), P(this, "baseCanBeBlinded", void 0), P(this, "bits", void 0), aa(e), this.randomBytes = sa(t, ta), this.Point = e, this.BASE = e.BASE, this.ZERO = e.ZERO, this.bits = e.Fn.BITS;
	}
	buildWnafTable(e, t, n) {
		let r = Math.ceil(n / t) + 1, i = 2 ** (t - 1), a = [], o = e;
		for (let e = 0; e < r; e++) {
			let e = o;
			for (let t = 0; t < i; t++) a.push(e), e = e.add(o);
			o = a[a.length - 1].double();
		}
		return {
			W: t,
			bits: n,
			windows: r,
			comp: a
		};
	}
	wnafCachedCT(e, t) {
		let { W: n, windows: r, comp: i } = e, a = 2 ** (n - 1), o = function(e, t, n) {
			let r = 2 ** t, i = r / 2, a = BigInt(r - 1), o = BigInt(t), s = [];
			for (let t = 0; t < n; t++) {
				let t = Number(e & a);
				e >>= o, t > i && (t -= r, e += di), s.push(t);
			}
			if (e !== ui) throw Error("invalid wnaf");
			return s;
		}(t, n, r), s = this.ZERO, c = this.BASE;
		for (let e = 0; e < r; e++) {
			let t = o[e], n = e * a, r = Math.abs(t) - 1, l = i[n];
			for (let e = 1; e < a; e++) l = e === r ? i[n + e] : l;
			let u = l.negate();
			t === 0 ? c = c.add(i[n]) : s = s.add(t < 0 ? u : l);
		}
		return {
			p: s,
			f: c
		};
	}
	getWnafPrecomputes(e, t, n, r) {
		let i = this.wnafPrecomputes.get(t), a = i?.find((t) => t.W === e && t.bits === n);
		return a || (a = this.buildWnafTable(t, e, n), typeof r == "function" && (a = {
			...a,
			comp: r(a.comp)
		}), i || (i = [], this.wnafPrecomputes.set(t, i)), i.push(a)), a;
	}
	assertPoint(e) {
		if (!(e instanceof this.Point)) throw TypeError("\"point\" expected Point instance, got type=" + typeof e);
	}
	validateMulInput(e, t) {
		if (this.assertPoint(e), !nn(t, di, this.Point.Fn.ORDER)) throw Error("invalid scalar");
	}
	runCT(e, t, n, r) {
		let i = ua(e);
		return i === 1 ? this.fixedWindowCT(e, t, n) : this.wnafCachedCT(this.getWnafPrecomputes(i, e, n, r), t);
	}
	mulCT(e, t, n) {
		return this.validateMulInput(e, t), this.runCT(e, t, this.bits, n);
	}
	mulCTBlinded(e, t, n) {
		if (this.validateMulInput(e, t), this.randomBytes === void 0) throw Error("randomBytes is required for scalar blinding");
		let r = this.Point.Fn.BITS + na, i = this.randomBytes(ta);
		if (!de(i) || i.length !== ta) throw Error("randomBytes returned invalid byte array");
		i[0] = i[0] & 63 | 128;
		let a = t + lt(i) * this.Point.Fn.ORDER;
		return this.runCT(e, a, r, n);
	}
	fixedWindowCT(e, t, n) {
		let r = ra, i = on(r), a = Array(32);
		a[0] = this.ZERO;
		for (let t = 1; t < 32; t++) a[t] = a[t - 1].add(e);
		let o = Math.ceil(n / r), s = this.ZERO;
		for (let e = o - 1; e >= 0; e--) {
			if (e !== o - 1) for (let e = 0; e < r; e++) s = s.double();
			let n = Number(t >> BigInt(e * r) & i), c = a[0];
			for (let e = 1; e < 32; e++) c = e === n ? a[e] : c;
			s = s.add(c);
		}
		return {
			p: s,
			f: s
		};
	}
	shouldBlind(e, t) {
		return this.randomBytes === void 0 ? !1 : t === di || e === this.BASE && (this.baseCanBeBlinded === void 0 && (this.baseCanBeBlinded = this.mulUnsafe(this.BASE, this.Point.Fn.ORDER).is0()), this.baseCanBeBlinded);
	}
	mulSecret(e, t, n, r) {
		return this.shouldBlind(e, n) ? this.mulCTBlinded(e, t, r) : this.mulCT(e, t, r);
	}
	mulUnsafe(e, t, n) {
		if (this.assertPoint(e), !H(t)) throw Error("invalid scalar");
		let r = ua(e);
		if (r === 1 || t >= this.Point.Fn.ORDER) return eo(this.Point, [e], [t], !0);
		let i = this.getWnafPrecomputes(r, e, this.bits, n);
		return this.wnafCachedCT(i, t).p;
	}
	setWindowSize(e, t) {
		this.assertPoint(e), oa(t, this.bits), function(e, t) {
			let n = e * (4 * t + 128);
			if (n > ia) throw Error("invalid window size: table would need ~" + Math.ceil(n / 2 ** 20) + " MiB, max " + ia / 2 ** 20 + " MiB");
		}((Math.ceil((this.bits + na) / t) + 1) * 2 ** (t - 1), this.Point.Fp.BYTES), la.set(e, t), this.wnafPrecomputes.delete(e);
	}
	hasWindowSize(e) {
		return ua(e) !== 1;
	}
};
function eo(e, t, n, r = !1) {
	if (aa(e), ca(t, e), it(r, "allowOversized"), function(e, t, n) {
		if (!Array.isArray(e)) throw Error("array of scalars expected");
		e.forEach((e, r) => {
			if (!(n === void 0 ? t.isValid(e) : H(e) && e < n)) throw Error("invalid scalar at index " + r);
		});
	}(n, e.Fn, r ? e.Fn.ORDER ** ea : void 0), t.length !== n.length) throw Error("arrays of points and scalars must have equal length");
	let i = t.map((e) => function(e, t) {
		let n = e.double(), r = [e];
		for (let e = 1; e < t; e++) r.push(r[e - 1].add(n));
		return r;
	}(e, 4)), a = n.map((e) => function(e, t) {
		let n = BigInt(15), r = [];
		for (; e > ui;) {
			let t = 0;
			e & di && ((t = Number(e & n)) >= 8 && (t -= 16), e -= BigInt(t)), r.push(t), e >>= di;
		}
		return r;
	}(e, 4));
	return function(e, t, n) {
		let r = 0;
		for (let e of n) r = Math.max(r, e.length);
		let i = e;
		for (let e = r - 1; e >= 0; e--) {
			e !== r - 1 && (i = i.double());
			for (let r = 0; r < n.length; r++) {
				let a = n[r][e];
				if (a) {
					let e = t[r][Math.abs(a) - 1 >> 1];
					i = i.add(a < 0 ? e.negate() : e);
				}
			}
		}
		return i;
	}(e.ZERO, i, a);
}
function to(e, t, n) {
	if (t) {
		if (t.ORDER !== e) throw Error("Field.ORDER must match order: Fp == p, Fn == n");
		return ti(t), t;
	}
	return oi(e, { isLE: n });
}
function no(e, t, n = {}, r) {
	if (e !== "weierstrass" && e !== "edwards") throw Error("expected curve type \"weierstrass\" or \"edwards\"");
	if (r === void 0 && (r = e === "edwards"), !t || typeof t != "object") throw Error(`expected valid ${e} CURVE object`);
	sn(n);
	for (let e of [
		"p",
		"n",
		"h"
	]) {
		let n = t[e];
		if (!(H(n) && n !== ui)) throw Error(`CURVE.${e} must be positive bigint`);
	}
	let i = to(t.p, n.Fp, r), a = to(t.n, n.Fn, r), o = [
		"Gx",
		"Gy",
		"a",
		e === "weierstrass" ? "b" : "d"
	];
	for (let e of o) if (!i.isValid(t[e])) throw Error(`CURVE.${e} must be valid field element of CURVE.Fp`);
	return t = Object.freeze(Object.assign({}, t)), {
		CURVE: t,
		Fp: i,
		Fn: a
	};
}
function ro(e, t) {
	return function(n) {
		let r = e(n);
		return {
			secretKey: r,
			publicKey: t(r)
		};
	};
}
// node_modules/@noble/hashes/hmac.js
var io = class {
	constructor(e, t) {
		if (P(this, "oHash", void 0), P(this, "iHash", void 0), P(this, "blockLen", void 0), P(this, "outputLen", void 0), P(this, "canXOF", !1), P(this, "finished", !1), P(this, "destroyed", !1), _(e), g(t, void 0, "key"), this.iHash = e.create(), typeof this.iHash.update != "function") throw Error("expected Hash instance");
		this.blockLen = this.iHash.blockLen, this.outputLen = this.iHash.outputLen;
		let n = this.blockLen, r = new Uint8Array(n);
		r.set(t.length > n ? e.create().update(t).digest() : t);
		for (let e = 0; e < r.length; e++) r[e] ^= 54;
		this.iHash.update(r), this.oHash = e.create();
		for (let e = 0; e < r.length; e++) r[e] ^= 106;
		this.oHash.update(r), S(r);
	}
	update(e) {
		return b(this), this.iHash.update(e), this;
	}
	digestInto(e) {
		b(this), x(e, this), this.finished = !0;
		let t = e.subarray(0, this.outputLen);
		this.iHash.digestInto(t), this.oHash.update(t), this.oHash.digestInto(t), this.destroy();
	}
	digest() {
		let e = new Uint8Array(this.oHash.outputLen);
		return this.digestInto(e), e;
	}
	_cloneInto(e) {
		e || (e = Object.create(Object.getPrototypeOf(this), {}));
		let { oHash: t, iHash: n, finished: r, destroyed: i, blockLen: a, outputLen: o, canXOF: s } = this;
		return e = e, e.finished = r, e.destroyed = i, e.blockLen = a, e.outputLen = o, e.canXOF = s, e.oHash = t._cloneInto(e.oHash), e.iHash = n._cloneInto(e.iHash), e;
	}
	clone() {
		return this._cloneInto();
	}
	destroy() {
		this.destroyed = !0, this.oHash.destroy(), this.iHash.destroy();
	}
}, ao = /* @__PURE__ */ (() => {
	let e = ((e, t, n) => new io(e, t).update(n).digest());
	return e.create = (e, t) => new io(e, t), e;
})(), 
// node_modules/@noble/curves/abstract/der.js
oo = /* @__PURE__ */ BigInt(0), J = {
	Err: class extends Error {
		constructor(e = "") {
			super(e);
		}
	},
	_tlv: {
		encode: (e, t) => {
			let { Err: n } = J;
			if (ot(e, "tag"), e < 0 || e > 255) throw new n("tlv.encode: wrong tag");
			if (oe(t, "data"), t.length & 1) throw new n("tlv.encode: unpadded data");
			let r = t.length / 2, i = st(r);
			if (i.length / 2 & 128) throw new n("tlv.encode: long form length too big");
			let a = r > 127 ? st(i.length / 2 | 128) : "";
			return st(e) + a + i + t;
		},
		decode(e, t) {
			let { Err: n } = J;
			t = B(t, void 0, "DER data");
			let r = 0;
			if (e < 0 || e > 255) throw new n("tlv.decode: wrong tag");
			if (t.length < 2 || t[r++] !== e) throw new n("tlv.decode: wrong tlv");
			let i = t[r++], a = !!(i & 128), o = 0;
			if (!a) o = i;
			else {
				let e = i & 127;
				if (!e) throw new n("tlv.decode(long): indefinite length not supported");
				if (e > 4) throw new n("tlv.decode(long): byte length is too big");
				let a = t.subarray(r, r + e);
				if (a.length !== e) throw new n("tlv.decode: length bytes not complete");
				if (a[0] === 0) throw new n("tlv.decode(long): zero leftmost byte");
				for (let e of a) o = o << 8 | e;
				if (r += e, o < 128) throw new n("tlv.decode(long): not minimal encoding");
			}
			let s = t.subarray(r, r + o);
			if (s.length !== o) throw new n("tlv.decode: wrong value length");
			return {
				v: s,
				l: t.subarray(r + o)
			};
		}
	},
	_int: {
		encode(e) {
			let { Err: t } = J;
			if (at(e), e < oo) throw new t("integer: negative integers are not allowed");
			let n = st(e);
			if (Number.parseInt(n[0], 16) & 8 && (n = "00" + n), n.length & 1) throw new t("unexpected DER parsing assertion: unpadded hex");
			return n;
		},
		decode(e) {
			let { Err: t } = J;
			if (e.length < 1) throw new t("invalid signature integer: empty");
			if (e[0] & 128) throw new t("invalid signature integer: negative");
			if (e.length > 1 && e[0] === 0 && !(e[1] & 128)) throw new t("invalid signature integer: unnecessary leading zero");
			return lt(e);
		}
	},
	toSig(e, t) {
		let { Err: n, _int: r, _tlv: i } = J;
		if (t !== void 0 && (ot(t, "maxScalarBytes"), t < 1)) throw new n("invalid signature: maxScalarBytes must be positive");
		let a = B(e, void 0, "signature"), { v: o, l: s } = i.decode(48, a);
		if (s.length) throw new n("invalid signature: left bytes after parsing");
		let { v: c, l } = i.decode(2, o), { v: u, l: d } = i.decode(2, l);
		if (d.length) throw new n("invalid signature: left bytes after parsing");
		if (t !== void 0 && (c.length > t || u.length > t)) throw new n("invalid signature: integer too large");
		return {
			r: r.decode(c),
			s: r.decode(u)
		};
	},
	hexFromSig(e) {
		let { _tlv: t, _int: n } = J;
		sn(e, {
			r: "bigint",
			s: "bigint"
		}, {}, "sig");
		let r = t.encode(2, n.encode(e.r)) + t.encode(2, n.encode(e.s));
		return t.encode(48, r);
	}
}, so = (Object.freeze(J._tlv), Object.freeze(J._int), Object.freeze(J)), 
// node_modules/@noble/curves/abstract/weierstrass.js
co = (e, t) => (e + (e >= 0 ? t : -t) / ts) / t;
function lo(e) {
	if (![
		"compact",
		"recovered",
		"der"
	].includes(e)) throw Error("Signature format must be \"compact\", \"recovered\", or \"der\"");
	return e;
}
function uo(e, t) {
	sn(e);
	let n = {};
	for (let r of Object.keys(t)) n[r] = e[r] === void 0 ? t[r] : e[r];
	return it(n.lowS, "lowS"), it(n.prehash, "prehash"), n.format !== void 0 && lo(n.format), n;
}
var Y = /* @__PURE__ */ BigInt(0), es = /* @__PURE__ */ BigInt(1), ts = /* @__PURE__ */ BigInt(2), ns = /* @__PURE__ */ BigInt(3), rs = /* @__PURE__ */ BigInt(4);
function is(e) {
	return Uint8Array.of(e ? 2 : 3);
}
function as(e, t) {
	return {
		secretKey: t.BYTES,
		publicKey: 1 + e.BYTES,
		publicKeyUncompressed: 1 + 2 * e.BYTES,
		publicKeyHasPrefix: !0,
		signature: 2 * t.BYTES
	};
}
function os(e, t = {}) {
	aa(e);
	let { Fn: n } = e, r = t.randomBytes === void 0 ? et : t.randomBytes, i = Object.assign(as(e.Fp, n), { seed: Math.max(ci(n.ORDER), 16) });
	function a(e) {
		return e = e === void 0 ? r(i.seed) : e, li(B(e, i.seed, "seed"), n.ORDER);
	}
	function o(t, r = !0) {
		return e.BASE.multiply(n.fromBytes(t)).toBytes(r);
	}
	function s(e) {
		let { secretKey: t, publicKey: r, publicKeyUncompressed: a } = i, o = n._lengths;
		if (!de(e)) return;
		let s = B(e, void 0, "key").length, c = s === r || s === a, l = s === t || !!o?.includes(s);
		if (!(c && l)) return c;
	}
	let c = {
		isValidSecretKey: function(e) {
			try {
				let t = n.fromBytes(e);
				return n.isValidNot0(t);
			} catch {
				return !1;
			}
		},
		isValidPublicKey: function(t, n) {
			let { publicKey: r, publicKeyUncompressed: a } = i;
			try {
				let i = t.length;
				return n === !0 && i !== r || n === !1 && i !== a ? !1 : !e.fromBytes(t).is0();
			} catch {
				return !1;
			}
		},
		randomSecretKey: a
	}, l = ro(a, o);
	return Object.freeze(c), Object.freeze(i), Object.freeze({
		getPublicKey: o,
		getSharedSecret: function(t, r, i = !0) {
			if (s(t) === !0) throw Error("first arg must be private key");
			if (s(r) === !1) throw Error("second arg must be public key");
			let a = n.fromBytes(t), o = e.fromBytes(r);
			if (o.is0()) throw Error("invalid public key: point at infinity");
			return o.multiply(a).toBytes(i);
		},
		keygen: l,
		Point: e,
		utils: c,
		lengths: i
	});
}
// node_modules/@noble/curves/secp256k1.js
var ss = {
	p: BigInt("0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2f"),
	n: BigInt("0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141"),
	h: BigInt(1),
	a: BigInt(0),
	b: BigInt(7),
	Gx: BigInt("0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798"),
	Gy: BigInt("0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8")
}, e = {
	beta: BigInt("0x7ae96a2b657c07106e64479eac3434e99cf0497512f58995c1396c28719501ee"),
	basises: [[BigInt("0x3086d221a7d46bcde86c90e49284eb15"), -BigInt("0xe4437ed6010e88286f547fa90abfe4c3")], [BigInt("0x114ca50f7a8e2f3f657c1108d9d44cfd8"), BigInt("0x3086d221a7d46bcde86c90e49284eb15")]]
}, ls = /* @__PURE__ */ BigInt(0), us = /* @__PURE__ */ BigInt(2), ds = /* @__PURE__ */ oi(ss.p, { sqrt: function(e) {
	let t = ss.p, n = BigInt(3), r = BigInt(6), i = BigInt(11), a = BigInt(22), o = BigInt(23), s = BigInt(44), c = BigInt(88), l = e * e * e % t, u = l * l * e % t, d = q(q(q(u, n, t) * u % t, n, t) * u % t, us, t) * l % t, f = q(d, i, t) * d % t, p = q(f, a, t) * f % t, m = q(p, s, t) * p % t, h = q(q(q(q(q(q(m, c, t) * m % t, s, t) * p % t, n, t) * u % t, o, t) * f % t, r, t) * l % t, us, t);
	if (!ds.eql(ds.sqr(h), e)) throw Error("Cannot find square root");
	return h;
} }), ec = /* @__PURE__ */ function(e, t = {}) {
	var n;
	let r = no("weierstrass", e, t), i = r.Fp, a = r.Fn, o = r.CURVE, { h: s, n: c } = o;
	sn(t, {}, {
		allowInfinityPoint: "boolean",
		clearCofactor: "function",
		isTorsionFree: "function",
		fromBytes: "function",
		toBytes: "function",
		endo: "object",
		randomBytes: "function"
	});
	let { endo: l, allowInfinityPoint: u, clearCofactor: d, isTorsionFree: f, fromBytes: p, toBytes: m } = t, h = t.randomBytes === void 0 ? et : t.randomBytes;
	if (l && (!i.is0(o.a) || typeof l.beta != "bigint" || !Array.isArray(l.basises))) throw Error("invalid endo: expected \"beta\": bigint and \"basises\": array");
	let g = l ? {
		beta: l.beta,
		basises: l.basises.map((e) => [...e])
	} : void 0, _ = as(i, a);
	function v() {
		if (!i.isOdd) throw Error("compression is not supported: Field does not have .isOdd()");
	}
	let y = m === void 0 ? function(e, t, n) {
		if (t.is0()) {
			if (!u) throw Error("bad point: ZERO");
			return Uint8Array.of(0);
		}
		let { x: r, y: a } = t.toAffine(), o = i.toBytes(r);
		return it(n, "isCompressed"), n ? (v(), V(is(!i.isOdd(a)), o)) : V(Uint8Array.of(4), o, i.toBytes(a));
	} : m, b = p === void 0 ? function(e) {
		B(e, void 0, "Point");
		let { publicKey: t, publicKeyUncompressed: n } = _, r = e.length, a = e[0], o = e.subarray(1);
		if (u && r === 1 && a === 0) return {
			x: i.ZERO,
			y: i.ZERO
		};
		if (r === t && (a === 2 || a === 3)) {
			let e = i.fromBytes(o);
			if (!i.isValid(e)) throw Error("bad point: is not on curve, wrong x");
			let t = C(e), n;
			try {
				n = i.sqrt(t);
			} catch (e) {
				let t = e instanceof Error ? ": " + e.message : "";
				throw Error("bad point: is not on curve, sqrt error" + t);
			}
			v();
			let r = i.isOdd(n);
			return (a & 1) == 1 !== r && (n = i.neg(n)), {
				x: e,
				y: n
			};
		}
		if (r === n && a === 4) {
			let e = i.BYTES, t = i.fromBytes(o.subarray(0, e)), n = i.fromBytes(o.subarray(e, e * 2));
			if (!w(t, n)) throw Error("bad point: is not on curve");
			return {
				x: t,
				y: n
			};
		}
		throw Error(`bad point: got length ${r}, expected compressed=${t} or uncompressed=${n}`);
	} : p, x = i.mul(o.b, ns), S = i.is0(o.a) ? (e) => i.ZERO : (e) => i.mul(o.a, e);
	function C(e) {
		let t = i.sqr(e), n = i.mul(t, e);
		return i.add(i.add(n, i.mul(e, o.a)), o.b);
	}
	function w(e, t) {
		let n = i.sqr(t), r = C(e);
		return i.eql(n, r);
	}
	if (!w(o.Gx, o.Gy)) throw Error("bad curve params: generator point");
	let T = i.mul(i.pow(o.a, ns), rs), E = i.mul(i.sqr(o.b), BigInt(27));
	if (i.is0(i.add(T, E))) throw Error("bad curve params: a or b");
	function D(e, t, n = !1) {
		if (!i.isValid(t) || n && i.is0(t)) throw Error(`bad point coordinate ${e}`);
		return typeof t == "object" && t ? i.create(t) : t;
	}
	function O(e) {
		if (!(e instanceof j)) throw Error("Weierstrass Point expected");
	}
	function k(e, t, n, r) {
		if (!a.isValid(r)) throw RangeError("invalid scalar: out of range");
		if (g) {
			let { k1neg: o, k1: s, k2neg: c, k2: l } = function(e) {
				if (!g || !g.basises) throw Error("no endo");
				return function(e, t, n) {
					rn("scalar", e, Y, n);
					let [[r, i], [a, o]] = t, s = co(o * e, n), c = co(-i * e, n), l = e - s * r - c * a, u = -s * i - c * o, d = l < Y, f = u < Y;
					d && (l = -l), f && (u = -u);
					let p = on(Math.ceil(an(n) / 2)) + es;
					if (l < Y || l >= p || u < Y || u >= p) throw Error("splitScalar (endomorphism): failed for k");
					return {
						k1neg: d,
						k1: l,
						k2neg: f,
						k2: u
					};
				}(e, g.basises, a.ORDER);
			}(r), u = new j(i.mul(n.X, g.beta), n.Y, n.Z);
			e.push(o ? n.negate() : n, c ? u.negate() : u), t.push(s, l);
		} else e.push(n), t.push(r);
	}
	let A = /* @__PURE__ */ new WeakSet();
	class j {
		constructor(e, t, n) {
			P(this, "X", void 0), P(this, "Y", void 0), P(this, "Z", void 0), this.X = D("x", e), this.Y = D("y", t, !0), this.Z = D("z", n), Object.freeze(this);
		}
		static CURVE() {
			return o;
		}
		static fromAffine(e) {
			let { x: t, y: n } = e || {};
			if (!e || !i.isValid(t) || !i.isValid(n)) throw Error("invalid affine point");
			if (e instanceof j) throw Error("projective point not allowed");
			return i.is0(t) && i.is0(n) ? j.ZERO : new j(t, n, i.ONE);
		}
		static fromBytes(e) {
			let t = j.fromAffine(b(B(e, void 0, "point")));
			return t.assertValidity(), t;
		}
		static fromHex(e) {
			return j.fromBytes(ue(e));
		}
		get x() {
			return this.toAffine().x;
		}
		get y() {
			return this.toAffine().y;
		}
		precompute(e = 6, t = !0) {
			return N.setWindowSize(this, e), t || this.multiply(ns), this;
		}
		assertValidity() {
			let e = this;
			if (e.is0()) {
				if (u && i.is0(e.X) && i.eql(e.Y, i.ONE) && i.is0(e.Z)) return;
				throw Error("bad point: ZERO");
			}
			if (A.has(e)) return;
			let { x: t, y: n } = e.toAffine();
			if (!i.isValid(t) || !i.isValid(n)) throw Error("bad point: x or y not field elements");
			if (!w(t, n)) throw Error("bad point: equation left != right");
			if (!e.isTorsionFree()) throw Error("bad point: not in prime-order subgroup");
			A.add(e);
		}
		hasEvenY() {
			let { y: e } = this.toAffine();
			if (!i.isOdd) throw Error("Field doesn't support isOdd");
			return !i.isOdd(e);
		}
		equals(e) {
			O(e);
			let { X: t, Y: n, Z: r } = this, { X: a, Y: o, Z: s } = e, c = i.eql(i.mul(t, s), i.mul(a, r)), l = i.eql(i.mul(n, s), i.mul(o, r));
			return c && l;
		}
		negate() {
			return new j(this.X, i.neg(this.Y), this.Z);
		}
		double() {
			let { X: e, Y: t, Z: n } = this, r = i.ZERO, a = i.ZERO, o = i.ZERO, s = i.mul(e, e), c = i.mul(t, t), l = i.mul(n, n), u = i.mul(e, t);
			return u = i.add(u, u), o = i.mul(e, n), o = i.add(o, o), r = S(o), a = i.mul(x, l), a = i.add(r, a), r = i.sub(c, a), a = i.add(c, a), a = i.mul(r, a), r = i.mul(u, r), o = i.mul(x, o), l = S(l), u = i.sub(s, l), u = S(u), u = i.add(u, o), o = i.add(s, s), s = i.add(o, s), s = i.add(s, l), s = i.mul(s, u), a = i.add(a, s), l = i.mul(t, n), l = i.add(l, l), s = i.mul(l, u), r = i.sub(r, s), o = i.mul(l, c), o = i.add(o, o), o = i.add(o, o), new j(r, a, o);
		}
		add(e) {
			O(e);
			let { X: t, Y: n, Z: r } = this, { X: a, Y: o, Z: s } = e, c = i.ZERO, l = i.ZERO, u = i.ZERO, d = i.mul(t, a), f = i.mul(n, o), p = i.mul(r, s), m = i.add(t, n), h = i.add(a, o);
			m = i.mul(m, h), h = i.add(d, f), m = i.sub(m, h), h = i.add(t, r);
			let g = i.add(a, s);
			return h = i.mul(h, g), g = i.add(d, p), h = i.sub(h, g), g = i.add(n, r), c = i.add(o, s), g = i.mul(g, c), c = i.add(f, p), g = i.sub(g, c), u = S(h), c = i.mul(x, p), u = i.add(c, u), c = i.sub(f, u), u = i.add(f, u), l = i.mul(c, u), f = i.add(d, d), f = i.add(f, d), p = S(p), h = i.mul(x, h), f = i.add(f, p), p = i.sub(d, p), p = S(p), h = i.add(h, p), d = i.mul(f, h), l = i.add(l, d), d = i.mul(g, h), c = i.mul(m, c), c = i.sub(c, d), d = i.mul(m, f), u = i.mul(g, u), u = i.add(u, d), new j(c, l, u);
		}
		subtract(e) {
			return O(e), this.add(e.negate());
		}
		is0() {
			return this.equals(j.ZERO);
		}
		multiply(e) {
			if (!a.isValidNot0(e)) throw RangeError("invalid scalar: out of range");
			let { p: t, f: n } = N.mulSecret(this, e, s, M);
			return M([t, n])[0];
		}
		multiplyUnsafe(e) {
			let t = this;
			if (!a.isValid(e)) throw RangeError("invalid scalar: out of range");
			if (e === Y || t.is0()) return j.ZERO;
			if (e === es) return t;
			if (N.hasWindowSize(this)) return N.mulUnsafe(t, e, M);
			let n = [], r = [];
			return k(n, r, t, e), eo(j, n, r);
		}
		mulAddUnsafe(e, t, n) {
			O(t);
			let r = [], i = [];
			return k(r, i, this, e), k(r, i, t, n), eo(j, r, i);
		}
		toAffine(e) {
			let t = this, n = e;
			if (n != null && !i.isValid(n)) throw RangeError("\"invertedZ\" expected valid field element");
			let { X: r, Y: a, Z: o } = t;
			if (i.eql(o, i.ONE)) return {
				x: r,
				y: a
			};
			let s = t.is0();
			n ?? (n = s ? i.ONE : i.inv(o));
			let c = i.mul(r, n), l = i.mul(a, n), u = i.mul(o, n);
			if (s) return {
				x: i.ZERO,
				y: i.ZERO
			};
			if (!i.eql(u, i.ONE)) throw Error("invZ was invalid");
			return {
				x: c,
				y: l
			};
		}
		isTorsionFree() {
			return s === es ? !0 : f ? f(j, this) : N.mulUnsafe(this, c).is0();
		}
		clearCofactor() {
			return s === es ? this : d ? d(j, this) : this.multiplyUnsafe(s);
		}
		isSmallOrder() {
			return s === es ? this.is0() : this.clearCofactor().is0();
		}
		toBytes(e = !0) {
			return it(e, "isCompressed"), this.assertValidity(), y(j, this, e);
		}
		toHex(e = !0) {
			return le(this.toBytes(e));
		}
		toString() {
			return `<Point ${this.is0() ? "ZERO" : this.toHex()}>`;
		}
	}
	n = j, P(j, "BASE", new n(o.Gx, o.Gy, i.ONE)), P(j, "ZERO", new n(i.ZERO, i.ONE, i.ZERO)), P(j, "Fp", i), P(j, "Fn", a);
	let M = (e) => function(e, t) {
		aa(e), ca(t, e);
		let n = ni(e.Fp, t.map((e) => e.Z));
		return t.map((t, r) => e.fromAffine(t.toAffine(n[r])));
	}(j, e), N = new da(j, h);
	return N.bits >= 6 && j.BASE.precompute(6), Object.freeze(j.prototype), Object.freeze(j), j;
}(ss, {
	Fp: ds,
	endo: e
}), tc = /* @__PURE__ */ function(e, t, n = {}) {
	aa(e);
	let r = t;
	_(r), sn(n, {}, {
		hmac: "function",
		lowS: "boolean",
		randomBytes: "function",
		bits2int: "function",
		bits2int_modN: "function"
	});
	let i = Object.assign({}, n), a = i.randomBytes === void 0 ? et : i.randomBytes, o = i.hmac === void 0 ? (e, t) => ao(r, e, t) : i.hmac, { Fp: s, Fn: c } = e, { ORDER: l, BITS: u } = c, d = ci(l), f = sa(a, d), { keygen: p, getPublicKey: m, getSharedSecret: g, utils: v, lengths: y } = os(e, i), b = {
		prehash: !0,
		lowS: typeof i.lowS != "boolean" || i.lowS,
		format: "compact",
		extraEntropy: !1
	}, x = l * ts + es < s.ORDER;
	function S(e) {
		return e > l >> es;
	}
	function C(e, t) {
		if (!c.isValidNot0(t)) throw Error(`invalid signature ${e}: out of range 1..Point.Fn.ORDER`);
		return t;
	}
	function w(e, t, n) {
		return function() {
			if (!s.isOdd) throw Error("Field doesn't support isOdd");
		}(), (e === n ? 0 : 2) | Number(s.isOdd(t));
	}
	function T() {
		if (x) throw Error("\"recovered\" sig type is not supported for cofactor >2 curves");
	}
	function E(e, t) {
		lo(t);
		let n = y.signature;
		return B(e, t === "compact" ? n : t === "recovered" ? n + 1 : void 0);
	}
	class D {
		constructor(e, t, n) {
			if (P(this, "r", void 0), P(this, "s", void 0), P(this, "recovery", void 0), this.r = C("r", e), this.s = C("s", t), n != null) {
				if (T(), ![
					0,
					1,
					2,
					3
				].includes(n)) throw Error("invalid recovery id");
				this.recovery = n;
			}
			Object.freeze(this);
		}
		static fromBytes(e, t = b.format) {
			E(e, t);
			let n;
			if (t === "der") {
				if (e.length > 2 * c.BYTES + 16) throw new so.Err("invalid signature: DER signature too long");
				let { r: t, s: n } = so.toSig(B(e), c.BYTES + 1);
				return new D(t, n);
			}
			t === "recovered" && (n = e[0], t = "compact", e = e.subarray(1));
			let r = y.signature / 2, i = e.subarray(0, r), a = e.subarray(r, r * 2);
			return new D(c.fromBytes(i), c.fromBytes(a), n);
		}
		static fromHex(e, t) {
			return this.fromBytes(ue(e), t);
		}
		assertRecovery() {
			let { recovery: e } = this;
			if (e == null) throw Error("invalid recovery id: must be present");
			return e;
		}
		addRecoveryBit(e) {
			return new D(this.r, this.s, e);
		}
		recoverPublicKey(t) {
			let { r: n, s: r } = this, i = this.assertRecovery(), a = i === 2 || i === 3 ? n + l : n;
			if (!s.isValid(a)) throw Error("invalid recovery id: sig.r+curve.n != R.x");
			let o = s.toBytes(a), u = e.fromBytes(V(is(!(i & 1)), o)), d = c.inv(a), f = k(B(t, void 0, "msgHash")), p = c.create(-f * d), m = c.create(r * d), h = e.BASE.mulAddUnsafe(p, u, m);
			if (h.is0()) throw Error("invalid recovery: point at infinify");
			return h.assertValidity(), h;
		}
		hasHighS() {
			return S(this.s);
		}
		toBytes(e = b.format) {
			if (lo(e), e === "der") return ue(so.hexFromSig(this));
			let { r: t, s: n } = this, r = c.toBytes(t), i = c.toBytes(n);
			return e === "recovered" ? (T(), V(Uint8Array.of(this.assertRecovery()), r, i)) : V(r, i);
		}
		toHex(e) {
			return le(this.toBytes(e));
		}
	}
	Object.freeze(D.prototype), Object.freeze(D);
	let O = i.bits2int === void 0 ? function(e) {
		if (e.length > 8192) throw Error("input is too large");
		let t = lt(e), n = e.length * 8 - u;
		return n > 0 ? t >> BigInt(n) : t;
	} : i.bits2int, k = i.bits2int_modN === void 0 ? function(e) {
		return c.create(O(e));
	} : i.bits2int_modN, A = on(u);
	function j(e) {
		return rn("num < 2^" + u, e, Y, A), c.toBytes(e);
	}
	function M(e, t) {
		return B(e, void 0, "message"), t ? B(r(e), void 0, "prehashed message") : e;
	}
	return Object.freeze({
		keygen: p,
		getPublicKey: m,
		getSharedSecret: g,
		utils: v,
		lengths: y,
		Point: e,
		sign: function(t, n, i = {}) {
			let { seed: s, k2sig: u } = function(t, n, r) {
				let { lowS: i, prehash: o, extraEntropy: s } = uo(r, b);
				t = M(t, o);
				let u = k(t), p = c.fromBytes(n);
				if (!c.isValidNot0(p)) throw Error("invalid private key");
				let m = [j(p), j(u)];
				if (s != null && s !== !1) {
					let e = s === !0 ? a(y.secretKey) : s;
					m.push(B(e, void 0, "extraEntropy"));
				}
				let h = V(...m), g = u;
				return {
					seed: h,
					k2sig: function(t) {
						let n = O(t);
						if (!c.isValidNot0(n)) return;
						let r = e.BASE.multiply(n).toAffine(), a = c.create(r.x), o;
						if (a === Y) return;
						if (f !== void 0) {
							let e = lt(li(f(d), l)), t = c.inv(c.mul(e, n)), r = c.mul(e, g), i = c.mul(e, p);
							o = c.create(t * c.create(r + i * a));
						} else {
							let e = function(e, t) {
								if (t <= W) throw Error("invertCt: expected prime modulus > 1, got " + t);
								let n = K(e, t);
								if (n === U) throw Error("invertCt: expected non-zero number");
								let r = ar(n, t - G, t);
								if (K(n * r, t) !== W) throw Error("invertCt: does not exist");
								return r;
							}(n, l);
							o = c.create(e * c.create(g + a * p));
						}
						if (o === Y) return;
						let s = w(r.x, r.y, a), u = o;
						return i && S(o) && (u = c.neg(o), s ^= 1), new D(a, u, x ? void 0 : s);
					}
				};
			}(t, n, i);
			return function(e, t, n) {
				if (h(e, "hashLen"), h(t, "qByteLen"), typeof n != "function") throw TypeError("hmacFn must be a function");
				let r = (e) => new Uint8Array(e), i = Uint8Array.of(), a = Uint8Array.of(0), o = Uint8Array.of(1), s = r(e), c = r(e), l = 0, u = () => {
					s.fill(1), c.fill(0), l = 0;
				}, d = (...e) => n(c, V(s, ...e)), f = (e = i) => {
					c = d(a, e), s = d(), e.length !== 0 && (c = d(o, e), s = d());
				}, p = () => {
					if (l++ >= 1e3) throw Error("drbg: tried max amount of iterations");
					let e = 0, n = [];
					for (; e < t;) {
						s = d();
						let t = s.slice();
						n.push(t), e += s.length;
					}
					return V(...n);
				};
				return (e, t) => {
					u(), f(e);
					let n;
					for (; (n = t(p())) === void 0;) f();
					return u(), n;
				};
			}(r.outputLen, c.BYTES, o)(s, u).toBytes(i.format);
		},
		verify: function(t, n, r, i = {}) {
			let { lowS: a, prehash: o, format: s } = uo(i, b);
			if (r = B(r, void 0, "publicKey"), n = M(n, o), !de(t)) {
				let e = t instanceof D ? ", use sig.toBytes()" : "";
				throw Error("verify expects Uint8Array signature" + e);
			}
			E(t, s);
			try {
				let i = D.fromBytes(t, s), o = e.fromBytes(r);
				if (o.is0() || a && i.hasHighS()) return !1;
				let { r: l, s: u } = i, d = k(n), f = c.inv(u), p = c.create(d * f), m = c.create(l * f), h = e.BASE.mulAddUnsafe(p, o, m);
				if (h.is0()) return !1;
				let g = h.toAffine();
				return !(c.create(g.x) !== l || s === "recovered" && i.recovery !== w(g.x, g.y, l));
			} catch {
				return !1;
			}
		},
		recoverPublicKey: function(e, t, n = {}) {
			let { prehash: r } = uo(n, b);
			return t = M(t, r), D.fromBytes(e, "recovered").recoverPublicKey(t).toBytes();
		},
		Signature: D,
		hash: r
	});
}(ec, z), nc = Object.create(null);
function rc(e, ...t) {
	let n = nc[e];
	if (n === void 0) {
		let t = z(function(e) {
			if (typeof e != "string") throw TypeError("ascii string expected, got " + typeof e);
			return Uint8Array.from(e, (t, n) => {
				let r = t.charCodeAt(0);
				if (t.length !== 1 || r > 127) throw RangeError(`string contains non-ASCII character "${e[n]}" with code ${r} at position ${n}`);
				return r;
			});
		}(e));
		n = V(t, t), nc[e] = n;
	}
	return z(V(n, ...t));
}
var ic = (e) => e.toBytes(!0).slice(1), ac = ({ x: e }) => ds.toBytes(e), oc = (e) => !ds.isOdd(e);
function sc(e) {
	let { Fn: t, BASE: n } = ec, r = t.fromBytes(B(e, 32, "secretKey")), i = n.multiply(r).toAffine();
	return {
		scalar: oc(i.y) ? r : t.neg(r),
		bytes: ac(i)
	};
}
function cc(e) {
	let t = ds;
	if (!t.isValidNot0(e)) throw Error("invalid x: Fail if x ≥ p");
	let n = t.sqr(e), r = t.add(t.mulN(n, e), BigInt(7)), i = t.sqrt(r);
	oc(i) || (i = t.neg(i));
	let a = ec.fromAffine({
		x: e,
		y: i
	});
	return a.assertValidity(), a;
}
var lc = lt;
function uc(...e) {
	return ec.Fn.create(lc(rc("BIP0340/challenge", ...e)));
}
function dc(e) {
	return sc(e).bytes;
}
function el(e, t, n = M(32)) {
	let { Fn: r, BASE: i } = ec, a = tn(B(e, void 0, "message")), { bytes: o, scalar: s } = sc(t), c = B(n, 32, "auxRand"), l = rc("BIP0340/nonce", r.toBytes(s ^ lc(rc("BIP0340/aux", c))), o, a), u = r.create(lc(l));
	if (u === ls) throw Error("sign failed: k is zero");
	let d = i.multiply(u).toAffine(), f = oc(d.y) ? u : r.neg(u), p = ac(d), m = uc(p, o, a), h = /* @__PURE__ */ new Uint8Array(64);
	if (h.set(p, 0), h.set(r.toBytes(r.create(f + m * s)), 32), !tl(h, a, o)) throw Error("sign: Invalid signature produced");
	return h;
}
function tl(e, t, n) {
	let { Fp: r, Fn: i, BASE: a } = ec, o = B(e, 64, "signature"), s = B(t, void 0, "message"), c = B(n, 32, "publicKey");
	try {
		let e = cc(lc(c)), t = o.subarray(0, 32), n = lc(t);
		if (!r.isValidNot0(n)) return !1;
		let l = lc(o.subarray(32, 64));
		if (!i.isValidNot0(l)) return !1;
		let u = uc(t, ic(e), s), d = a.mulAddUnsafe(l, e, i.neg(u)), { x: f, y: p } = d.toAffine();
		return !(d.is0() || !oc(p) || !r.eql(f, n));
	} catch {
		return !1;
	}
}
var nl = /* @__PURE__ */ (() => {
	let e = (e) => (e = e === void 0 ? M(48) : e, li(B(e, 48, "seed"), ss.n));
	return Object.freeze({
		keygen: ro(e, dc),
		getPublicKey: dc,
		sign: el,
		verify: tl,
		Point: ec,
		utils: Object.freeze({
			randomSecretKey: e,
			taggedHash: rc,
			lift_x: cc,
			pointToBytes: ic
		}),
		lengths: Object.freeze({
			secretKey: 32,
			publicKey: 32,
			publicKeyHasPrefix: !1,
			signature: 64,
			seed: 48
		})
	});
})();
// node_modules/nostr-tools/lib/esm/pure.js
new TextDecoder("utf-8");
var rl = new TextEncoder(), il = Symbol("verified"), al = (e) => e instanceof Object;
function ol(e) {
	return D(z(rl.encode(function(e) {
		if (!function(e) {
			if (!al(e) || typeof e.kind != "number" || typeof e.content != "string" || typeof e.created_at != "number" || typeof e.pubkey != "string" || !function(e) {
				if (e.length !== 64) return !1;
				for (let t = 0; t < 64; t++) {
					let n = e.charCodeAt(t);
					if (isNaN(n) || n < 48 || n > 102 || n > 57 && n < 97) return !1;
				}
				return !0;
			}(e.pubkey) || !Array.isArray(e.tags)) return !1;
			for (let t = 0; t < e.tags.length; t++) {
				let n = e.tags[t];
				if (!Array.isArray(n)) return !1;
				for (let e = 0; e < n.length; e++) if (typeof n[e] != "string") return !1;
			}
			return !0;
		}(e)) throw Error("can't serialize event with wrong or missing properties");
		return JSON.stringify([
			0,
			e.pubkey,
			e.created_at,
			e.kind,
			e.tags,
			e.content
		]);
	}(e))));
}
var t = new class {
	generateSecretKey() {
		return nl.utils.randomSecretKey();
	}
	getPublicKey(e) {
		return D(nl.getPublicKey(e));
	}
	finalizeEvent(e, t) {
		return e.pubkey = D(nl.getPublicKey(t)), e.id = ol(e), e.sig = D(nl.sign(k(ol(e)), t)), e[il] = !0, e;
	}
	verifyEvent(e) {
		if (typeof e[il] == "boolean") return e[il];
		try {
			let t = ol(e);
			if (t !== e.id) return e[il] = !1, !1;
			let n = nl.verify(k(e.sig), k(t), k(e.pubkey));
			return e[il] = n, n;
		} catch {
			return e[il] = !1, !1;
		}
	}
}(), cl = t.generateSecretKey, ll = t.getPublicKey, ul = t.finalizeEvent, dl = t.verifyEvent;
// node_modules/nostr-tools/lib/esm/filter.js
function eu(e, t) {
	if (e.ids && e.ids.indexOf(t.id) === -1 || e.kinds && e.kinds.indexOf(t.kind) === -1 || e.authors && e.authors.indexOf(t.pubkey) === -1) return !1;
	for (let n in e) if (n[0] === "#") {
		let r = e[`#${n.slice(1)}`];
		if (r && !t.tags.find(([e, t]) => e === n.slice(1) && r.indexOf(t) !== -1)) return !1;
	}
	return !(e.since && t.created_at < e.since || e.until && t.created_at > e.until);
}
// src/shared/relayList.ts
var tu = [
	1e3,
	2e3,
	5e3,
	15e3,
	3e4
], nu = 6e4, ru = 18e5, iu = /* @__PURE__ */ new Map(), au = (e) => e.replace(/\/$/, ""), ou = (e) => iu.get(au(e)), su = (e) => /rate.?limit|too many|too fast|slow down|\b429\b/i.test(String(e));
function cu(e) {
	let t = Date.now(), n = ou(e), r = n && t < n.avoidUntil + ru ? n.count + 1 : 1;
	iu.set(au(e), {
		count: r,
		retryAt: t + tu[Math.min(r, tu.length) - 1],
		avoidUntil: t + Math.min(nu * 2 ** (r - 1), ru)
	});
}
var lu = (e) => [.../* @__PURE__ */ new Set([...e, ...e.some((e) => cs.includes(e)) ? sl : []])];
function uu(e) {
	let t = Date.now(), n = lu(e).filter((e) => (ou(e)?.retryAt ?? 0) <= t), r = (e) => (ou(e)?.avoidUntil ?? 0) > t;
	return [...n.filter((e) => !r(e)), ...n.filter(r)];
}
// src/shared/connections.ts
var du = 6e4, ed = 1e4, td = 3e4, nd = 5e3, rd = class {
	constructor(e) {
		P(this, "relays", void 0), P(this, "sockets", /* @__PURE__ */ new Map()), P(this, "subscriptions", /* @__PURE__ */ new Map()), P(this, "outgoing", /* @__PURE__ */ new Map()), P(this, "lastSent", 0), P(this, "closing", !1), P(this, "count", 0), P(this, "timer", void 0), this.relays = e;
	}
	send(e, t) {
		this.lastSent = Date.now(), this.closing = !1;
		for (let [e, t] of this.outgoing) t.accepted && t.at < Date.now() - td && this.outgoing.delete(e);
		this.outgoing.set(e.id, {
			event: e,
			at: Date.now(),
			accepted: !1,
			onAccepted: t
		}), this.broadcast(["EVENT", e]), this.update();
	}
	drop(e) {
		e.forEach((e) => this.outgoing.delete(e)), this.closing = !0, this.closeIfDone();
	}
	closeIfDone() {
		this.closing && ![...this.outgoing.values()].some((e) => !e.accepted) && (this.lastSent = 0, this.update());
	}
	subscribe(e, t, n) {
		let r = `s${++this.count}`;
		return this.subscriptions.set(r, {
			filters: e,
			seen: /* @__PURE__ */ new Set(),
			onEvent: t,
			onReady: n
		}), this.broadcast([
			"REQ",
			r,
			...e
		]), this.update(), () => {
			this.subscriptions.delete(r) && (this.broadcast(["CLOSE", r]), this.update());
		};
	}
	broadcast(e) {
		let t = JSON.stringify(e);
		for (let e of this.sockets.values()) e.readyState === WebSocket.OPEN && e.send(t);
	}
	update() {
		clearTimeout(this.timer);
		let e = this.lastSent + du - Date.now();
		if (this.subscriptions.size === 0 && e <= 0) {
			let e = [...this.sockets.values()];
			this.sockets.clear(), e.forEach((e) => e.close());
			return;
		}
		for (let e of uu(this.relays)) {
			if (this.sockets.size >= this.relays.length) break;
			this.sockets.has(e) || this.open(e);
		}
		let t = [...this.subscriptions.size === 0 ? [e] : [], ...this.sockets.size < this.relays.length ? [function(e, t) {
			let n = lu(e).filter((e) => !t.has(e)).map((e) => ou(e)?.retryAt ?? 0);
			return n.length === 0 ? ru : Math.max(50, Math.min(...n) - Date.now());
		}(this.relays, new Set(this.sockets.keys()))] : []];
		t.length > 0 && (this.timer = setTimeout(() => this.update(), Math.min(...t)));
	}
	open(e) {
		let t;
		try {
			t = new WebSocket(e);
		} catch {
			return cu(e);
		}
		this.sockets.set(e, t);
		let n = 1e400;
		t.onopen = () => {
			n = Date.now();
			for (let [e, { filters: n }] of this.subscriptions) t.send(JSON.stringify([
				"REQ",
				e,
				...n
			]));
			for (let { event: e, at: n, accepted: r } of this.outgoing.values()) (!r || n > Date.now() - td) && t.send(JSON.stringify(["EVENT", e]));
		};
		let r = (n) => {
			this.sockets.get(e) === t && (this.sockets.delete(e), n && cu(e), t.close(), this.update());
		}, i = () => {
			n === 1e400 && r(!0);
		};
		setTimeout(i, ed), t.onerror = i, t.onclose = () => {
			let t = Date.now() - n > nd;
			t && ((e) => void iu.delete(au(e)))(e), r(!t);
		}, t.onmessage = ({ data: n }) => {
			if (this.sockets.get(e) === t) try {
				this.receive(JSON.parse(String(n))) && r(!0);
			} catch {}
		};
	}
	receive([e, t, ...n]) {
		let r = this.subscriptions.get(t);
		if (e === "EVENT" && r) {
			let e = n[0];
			if (r.seen.has(e.id) || !function(e, t) {
				for (let n = 0; n < e.length; n++) if (eu(e[n], t)) return !0;
				return !1;
			}(r.filters, e) || !dl(e)) return !1;
			r.seen.add(e.id), r.onEvent(e);
		} else if (e === "EOSE") r?.onReady();
		else if (e === "OK") {
			let [e, r] = n, i = this.outgoing.get(t);
			if (e !== !0) return su(r);
			if (!i || i.accepted) return !1;
			i.accepted = !0, i.onAccepted(), this.closeIfDone();
		} else if (e === "NOTICE") return su(t);
		else if (e === "CLOSED") return su(n[0]);
		return !1;
	}
}, id = /* @__PURE__ */ new Map();
function ad(e) {
	let t = e.join(" "), n = id.get(t);
	return n || id.set(t, n = new rd(e)), n;
}
// src/shared/player.ts
var od = (e) => D(z(k(e))).slice(0, 32), sd = (e) => `Player ${e.slice(0, 5)}`, cd = /^player\s*[0-9a-f]{5}$/i, ld = (e) => cd.test(e), 
// src/shared/scores.ts
ud = 30711, dd = 30712, ef = "hidden", tf = /^([a-z][a-z0-9-]{0,39}):([A-Za-z0-9_-]{1,40}):([A-Za-z0-9-]{1,10})$/, nf = 600, rf = (e, t, n) => {
	let r = `${e}:${t}:${n}`;
	if (!o(e) || !tf.test(r)) throw Error("board and period: letters, digits and hyphens only");
	return r;
}, af = (e) => typeof e == "string" ? c([...c(e)].slice(0, 20).join("")) : "", of = new Intl.DateTimeFormat("en-CA", {
	timeZone: "Europe/Berlin",
	year: "numeric",
	month: "2-digit"
}), sf = () => of.format(/* @__PURE__ */ new Date()), cf = (e, t, { maxPoints: n, minSeconds: r }) => Number.isInteger(e) && e >= 0 && e <= n && t >= r, lf = (e, t) => e.tags.find((e) => e[0] === t)?.[1] ?? "";
function uf(e) {
	let t = tf.exec(lf(e, "d"));
	if (e.kind !== 30711 || !t) return null;
	try {
		let { name: n, points: r, seconds: i, details: a } = JSON.parse(e.content), o = af(n);
		return !Number.isSafeInteger(r) || r < 0 || !Number.isFinite(i) || i < 0 ? null : {
			player: e.pubkey,
			app: t[1],
			board: t[2],
			period: t[3],
			points: r,
			seconds: i,
			at: e.created_at,
			name: o && !ld(o) ? o : sd(od(e.pubkey)),
			details: Object.fromEntries(Object.entries(a ?? {}).filter((e) => Number.isFinite(e[1])).slice(0, 8))
		};
	} catch {
		return null;
	}
}
var df = class {
	constructor(e) {
		P(this, "latest", /* @__PURE__ */ new Map()), P(this, "hidden", null), P(this, "owner", void 0), this.owner = e;
	}
	add(e) {
		if (e.created_at > Date.now() / 1e3 + nf) return !1;
		if (e.kind === 30712 && e.pubkey === this.owner && lf(e, "d") === "hidden") return this.hidden && !tp(e, this.hidden) ? !1 : (this.hidden = e, !0);
		if (e.kind !== 30711) return !1;
		let t = `${e.pubkey}/${lf(e, "d")}`, n = this.latest.get(t);
		return n && !tp(e, n) ? !1 : (this.latest.set(t, e), !0);
	}
	isHidden(e) {
		return ep(this.hidden).includes(e);
	}
	scores() {
		return [...this.latest.values()].map(uf).filter((e) => e !== null).sort((e, t) => t.points - e.points || e.at - t.at);
	}
}, ep = (e) => e ? e.tags.filter((e) => e[0] === "p" && e[1]).map((e) => e[1]) : [], tp = (e, t) => e.created_at > t.created_at || e.created_at === t.created_at && e.id < t.id, 
// node_modules/@scure/base/index.js
n = (e) => Object.freeze(e());
function rp(e) {
	return e instanceof Uint8Array || ArrayBuffer.isView(e) && e.constructor.name === "Uint8Array" && "BYTES_PER_ELEMENT" in e && e.BYTES_PER_ELEMENT === 1;
}
function ip(e) {
	if (!rp(e)) throw TypeError("Uint8Array expected");
}
function ap(e, t) {
	if (typeof t != "string") throw TypeError(`${e}: string expected`);
	return !0;
}
function op(e, t = "number") {
	if (typeof e != "number") throw TypeError(`${t}: expected number, got ${typeof e}`);
	if (!Number.isSafeInteger(e)) throw RangeError(`${t}: expected safe integer, got ${e}`);
}
function sp(e, t) {
	if (!Array.isArray(t) || t.length !== 0 && !t.every((e) => Number.isSafeInteger(e))) throw TypeError(`${e}: array of numbers expected`);
}
function cp(...e) {
	let t = (e) => e, n = (e, t) => (n) => e(t(n));
	return {
		encode: e.map((e) => e.encode).reduceRight(n, t),
		decode: e.map((e) => e.decode).reduce(n, t)
	};
}
var lp = /* @__PURE__ */ (() => {
	let e = [];
	for (let t = 0; t < 40; t++) e.push(2 ** t);
	return e;
})();
function up(e, t = e.length) {
	let n = Array(t);
	for (let r = 0; r < t; r++) n[r] = e[r];
	return n;
}
var dp = /* @__PURE__ */ (() => {
	try {
		let e = new TextDecoder();
		return e.decode(Uint8Array.of(65, 48, 43, 127)) === "A0+" ? e : void 0;
	} catch {}
})(), em = 8192;
function tm(e) {
	if (op(e), e <= 0 || e > 8) throw RangeError("radix2: bits should be in (0..8]");
	let t = lp[e] - 1;
	return {
		encode: (n) => {
			ip(n);
			let r = n.length, i = new Uint8Array(Math.ceil(r * 8 / e)), a = 0, o = 0, s = 0;
			for (let c = 0; c < r;) for (c + 2 < r ? (a = a << 24 | n[c] << 16 | n[c + 1] << 8 | n[c + 2], o += 24, c += 3) : (a = (a << 8 | n[c]) & 65535, o += 8, c++); o -= e, i[s++] = a >> o & t, !(o < e););
			return o > 0 && (i[s] = a << e - o & t), i;
		},
		decode: (t) => {
			let n = t.length, r = new Uint8Array(Math.floor(n * e / 8)), i = 0, a = 0, o = 0;
			for (let s = 0; s < n; s++) for (i = (i << e | t[s]) & 65535, a += e; a >= 8; a -= 8) r[o++] = i >> a - 8 & 255;
			if (i = i << 8 - a & 255, a >= e) throw Error("Excess padding");
			if (i > 0) throw Error(`Non-zero padding: ${i}`);
			return r;
		}
	};
}
function nm(e, t) {
	let n = e.length;
	if (n > 128) throw Error("alphabet: max 128 letters");
	let r = new Uint8Array(n), i = (/* @__PURE__ */ new Int8Array(128)).fill(-1);
	for (let t = 0; t < n; t++) {
		let n = e.charCodeAt(t);
		if (e.codePointAt(t) !== n || n > 127) throw Error("alphabet: single-char ASCII letters only");
		r[t] = n, i[n] = t;
	}
	if (t !== void 0) for (let e of Object.keys(t)) {
		let n = e.charCodeAt(0), r = i[t[e].charCodeAt(0)];
		if (e.length !== 1 || n > 127 || r === void 0 || r === -1) throw Error(`alphabet: invalid alias ${e}`);
		i[n] = r;
	}
	return {
		encode: (e) => {
			let t = new Uint8Array(e.length);
			for (let n = 0; n < e.length; n++) {
				let i = e[n], a = r[i];
				if (a === void 0) throw Error(`alphabet.encode: invalid digit ${i}`);
				t[n] = a;
			}
			return function(e) {
				let t = e.length;
				if (dp !== void 0 && t >= 12) return dp.decode(e);
				if (t <= em) return String.fromCharCode.apply(null, e);
				let n = "";
				for (let r = 0; r < t; r += em) n += String.fromCharCode.apply(null, e.subarray(r, r + em));
				return n;
			}(t);
		},
		decode: (t) => {
			ap("decode", t);
			let n = t.length, r = new Uint8Array(n);
			for (let a = 0; a < n; a++) {
				let n = t.charCodeAt(a), o = n < 128 ? i[n] : -1;
				if (o === -1) throw Error(`Unknown letter "${t[a]}". Allowed: ${e}`);
				r[a] = o;
			}
			return r;
		}
	};
}
function rm(e, t = "=") {
	return op(e), ap("padding", t), {
		encode(n) {
			for (; n.length * e % 8;) n += t;
			return n;
		},
		decode(n) {
			ap("decode", n);
			let r = n.length;
			if (r * e % 8) throw Error("padding: invalid length");
			for (; r > 0 && n[r - 1] === t; r--) if ((r - 1) * e % 8 == 0) throw Error("padding: excess padding");
			return n.slice(0, r);
		}
	};
}
function im(e) {
	return function(e) {
		if (typeof e != "function") throw TypeError("function expected");
		return !0;
	}(e), function(...t) {
		try {
			return e.apply(null, t);
		} catch {}
	};
}
var am = typeof Uint8Array.from([]).toBase64 == "function" && typeof Uint8Array.fromBase64 == "function", om = /[\t\n\f\r ]/, sm = (e, t) => {
	ap("base64", e);
	let n = t ? "base64url" : "base64";
	if (e.length > 0 && om.test(e)) throw Error("invalid base64");
	return Uint8Array.fromBase64(e, {
		alphabet: n,
		lastChunkHandling: "strict"
	});
}, cm = /* @__PURE__ */ n(() => cp(tm(6), nm("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"), rm(6))), lm = /* @__PURE__ */ n(() => am ? {
	encode(e) {
		return ip(e), e.toBase64();
	},
	decode(e) {
		return sm(e, !1);
	}
} : cm), um = /* @__PURE__ */ nm("qpzry9x8gf2tvdw0s3jn54khce6mua7l"), dm = /^[\x21-\x60\x7b-\x7e]+$/;
function eh(e, t) {
	for (let n = 0; n < t.length; n++) {
		let r = t.charCodeAt(n);
		if (r < 33 || r > 126) throw Error(`${e}: printable ASCII expected`);
	}
}
var th = [
	996825010,
	642813549,
	513874426,
	0x3d4233dd,
	705979059
];
function nh(e) {
	let t = e >> 25, n = (e & 33554431) << 5;
	for (let e = 0; e < th.length; e++) (t >> e & 1) == 1 && (n ^= th[e]);
	return n;
}
function rh(e, t, n = 1) {
	let r = e.length, i = 1;
	for (let t = 0; t < r; t++) {
		let n = e.charCodeAt(t);
		if (n < 33 || n > 126) throw Error(`Invalid prefix (${e})`);
		i = nh(i) ^ n >> 5;
	}
	i = nh(i);
	for (let t = 0; t < r; t++) i = nh(i) ^ e.charCodeAt(t) & 31;
	for (let e of t) i = nh(i) ^ e;
	for (let e = 0; e < 6; e++) i = nh(i);
	i ^= n;
	let a = /* @__PURE__ */ new Uint8Array(6);
	for (let e = 0; e < 6; e++) a[e] = i >>> 5 * (5 - e) & 31;
	return um.encode(a);
}
var ih = /* @__PURE__ */ n(() => function(e) {
	let t = tm(5), n = (e) => {
		ip(e);
		let t = e.length, n = Array(Math.ceil(t * 8 / 5)), r = 0, i = 0, a = 0;
		for (let o = 0; o < t; o++) for (r = r << 8 | e[o], i += 8; i >= 5; i -= 5) n[a++] = r >> i - 5 & 31;
		return i > 0 && (n[a] = r << 5 - i & 31), n;
	}, r = (e) => {
		sp("radix2.decode", e);
		let n = e.length, r = new Uint8Array(n);
		for (let t = 0; t < n; t++) {
			let n = e[t];
			if (n < 0 || n >= 32) throw Error(`convertRadix2: invalid word=${n}`);
			r[t] = n;
		}
		return t.decode(r);
	}, i = im(r);
	function a(e, t, n = 90) {
		ap("bech32.encode prefix", e), n !== !1 && op(n, "limit"), rp(t) && (t = up(t)), sp("bech32.encode", t);
		let r = e.length;
		if (r === 0) throw TypeError(`Invalid prefix length ${r}`);
		let i = r + 7 + t.length;
		if (n !== !1 && i > n) throw TypeError(`Length ${i} exceeds limit ${n}`);
		eh("bech32.encode prefix", e);
		let a = e.toLowerCase(), o = rh(a, t, 1);
		return `${a}1${um.encode(function(e) {
			let t = e.length, n = new Uint8Array(t);
			for (let r = 0; r < t; r++) {
				let t = e[r];
				if (t < 0 || t >= 32) throw Error(`alphabet.encode: invalid digit ${t}`);
				n[r] = t;
			}
			return n;
		}(t))}${o}`;
	}
	function o(e, t = 90) {
		ap("bech32.decode input", e), t !== !1 && op(t, "limit");
		let n = e.length;
		if (n < 8 || t !== !1 && n > t) throw TypeError(`invalid string length ${n}, expected (8..${t})`);
		let r = e.toLowerCase();
		if (e !== r && !dm.test(e)) throw eh("bech32.decode input", e), Error("mixed-case string not allowed");
		let i = r.lastIndexOf("1");
		if (i === 0 || i === -1) throw Error("invalid separator \"1\"");
		let a = r.slice(0, i), o = r.slice(i + 1);
		if (o.length < 6) throw Error("invalid data length");
		let s = um.decode(o), c = up(s, s.length - 6), l = rh(a, c, 1);
		if (!o.endsWith(l)) throw Error(`Invalid checksum in ${e}`);
		return {
			prefix: a,
			words: c
		};
	}
	return {
		encode: a,
		decode: o,
		encodeFromBytes: function(e, t) {
			return a(e, n(t));
		},
		decodeToBytes: function(e, t = 90) {
			let { prefix: n, words: i } = o(e, t);
			return {
				prefix: n,
				words: i,
				bytes: r(i)
			};
		},
		decodeUnsafe: im(o),
		fromWords: r,
		fromWordsUnsafe: i,
		toWords: n
	};
}("bech32")), 
// node_modules/nostr-tools/lib/esm/nip19.js
ah = new TextDecoder("utf-8");
new TextEncoder();
var oh = 5e3;
function sh(e) {
	let t = {}, n = e;
	for (; n.length > 0;) {
		if (n.length < 2) throw Error("not enough data to read TLV");
		let e = n[0], r = n[1], i = n.slice(2, 2 + r);
		if (n = n.slice(2 + r), i.length < r) throw Error(`not enough data to read on TLV ${e}`);
		t[e] = t[e] || [], t[e].push(i);
	}
	return t;
}
// src/sdk/key.ts
function ch(e) {
	if (/^[0-9a-f]{64}$/.test(e)) return e;
	if (e.startsWith("npub1")) {
		let t = function(e) {
			let { prefix: t, words: n } = ih.decode(e, oh), r = new Uint8Array(ih.fromWords(n));
			switch (t) {
				case "nprofile": {
					let e = sh(r);
					if (!e[0]?.[0]) throw Error("missing TLV 0 for nprofile");
					if (e[0][0].length !== 32) throw Error("TLV 0 should be 32 bytes");
					return {
						type: "nprofile",
						data: {
							pubkey: D(e[0][0]),
							relays: e[1] ? e[1].map((e) => ah.decode(e)) : []
						}
					};
				}
				case "nevent": {
					let e = sh(r);
					if (!e[0]?.[0]) throw Error("missing TLV 0 for nevent");
					if (e[0][0].length !== 32) throw Error("TLV 0 should be 32 bytes");
					if (e[2] && e[2][0].length !== 32) throw Error("TLV 2 should be 32 bytes");
					if (e[3] && e[3][0].length !== 4) throw Error("TLV 3 should be 4 bytes");
					return {
						type: "nevent",
						data: {
							id: D(e[0][0]),
							relays: e[1] ? e[1].map((e) => ah.decode(e)) : [],
							author: e[2]?.[0] ? D(e[2][0]) : void 0,
							kind: e[3]?.[0] ? parseInt(D(e[3][0]), 16) : void 0
						}
					};
				}
				case "naddr": {
					let e = sh(r);
					if (!e[0]?.[0]) throw Error("missing TLV 0 for naddr");
					if (!e[2]?.[0]) throw Error("missing TLV 2 for naddr");
					if (e[2][0].length !== 32) throw Error("TLV 2 should be 32 bytes");
					if (!e[3]?.[0]) throw Error("missing TLV 3 for naddr");
					if (e[3][0].length !== 4) throw Error("TLV 3 should be 4 bytes");
					return {
						type: "naddr",
						data: {
							identifier: ah.decode(e[0][0]),
							pubkey: D(e[2][0]),
							kind: parseInt(D(e[3][0]), 16),
							relays: e[1] ? e[1].map((e) => ah.decode(e)) : []
						}
					};
				}
				case "nsec": return {
					type: t,
					data: r
				};
				case "npub":
				case "note": return {
					type: t,
					data: D(r)
				};
				default: throw Error(`unknown prefix ${t}`);
			}
		}(e);
		if (t.type === "npub") return t.data;
	}
	throw Error("adminKey: public key from Crypto Manager expected (npub…)");
}
// src/sdk/outbox.ts
var lh = class {
	constructor(e, t) {
		P(this, "key", void 0), P(this, "connections", void 0), this.key = t, this.connections = ad(e);
	}
	add(e) {
		this.write([...this.read(), e].slice(-100)), this.deliver(e);
	}
	resend() {
		for (let e of this.read()) this.deliver(e);
	}
	discard() {
		this.connections.drop(this.read().map((e) => e.id)), this.write([]);
	}
	deliver(e) {
		this.connections.send(e, () => this.write(this.read().filter((t) => t.id !== e.id)));
	}
	read() {
		try {
			let e = JSON.parse(localStorage.getItem(this.key) ?? "[]");
			return Array.isArray(e) ? e : [];
		} catch {
			return [];
		}
	}
	write(e) {
		try {
			e.length === 0 ? localStorage.removeItem(this.key) : localStorage.setItem(this.key, JSON.stringify(e));
		} catch {}
	}
}, 
// src/sdk/storage.ts
uh = /* @__PURE__ */ new Map();
function X(e) {
	try {
		return JSON.parse(uh.get(e) ?? localStorage.getItem(e) ?? "null");
	} catch {
		return null;
	}
}
function dh(e, t) {
	let n = JSON.stringify(t);
	try {
		localStorage.setItem(e, n), uh.delete(e);
	} catch {
		uh.set(e, n);
	}
}
function Z(e) {
	uh.delete(e);
	try {
		localStorage.removeItem(e);
	} catch {}
}
// src/sdk/players.ts
var eg = /^[0-9a-f]{64}$/, tg = 8, ng = class {
	constructor(e) {
		P(this, "key", void 0), P(this, "oldKey", void 0), this.key = `cm:${e}:keys`, this.oldKey = `cm:${e}:players`;
	}
	read() {
		let e = X(this.key);
		return e && Array.isArray(e.players) && e.players.every((e) => eg.test(e.key)) ? e : {
			stats: !1,
			left: !1,
			players: Object.values(X(this.oldKey) ?? {}).filter((e) => eg.test(e.key)).map(({ key: e, best: t }) => ({
				key: e,
				name: "",
				best: t
			}))
		};
	}
	write(e) {
		Z(this.oldKey), dh(this.key, e);
	}
	writeRest(e) {
		if (e.players.some(rg)) return this.write(e);
		let t = {
			...e,
			players: e.stats ? e.players.slice(0, 1) : []
		};
		if (t.players.length > 0 || t.left) return this.write(t);
		Z(this.oldKey), Z(this.key);
	}
	allowStats() {
		let e = this.read(), t = e.players.length > 0, { key: n } = ig(e, 0);
		return this.write({
			...e,
			stats: !0
		}), {
			secret: k(n),
			known: t
		};
	}
	forbidStats() {
		let e = this.read();
		this.writeRest({
			...e,
			stats: !1
		});
	}
}, rg = (e) => Object.keys(e.best).length > 0;
function ig(e, t) {
	if (!Number.isInteger(t) || t < 0 || t >= tg) throw Error("player: 0 to 7");
	for (; e.players.length <= t;) e.players.push({
		key: D(cl()),
		name: "",
		best: {}
	});
	return e.players[t];
}
var ag = (e) => ll(k(e.key)), og = (e) => e.name || sd(od(ag(e))), 
// src/sdk/leaderboard.ts
sg = 86400, cg = 5, lg = 100, ug = 8e3, dg = 500;
function r({ app: e, adminKey: t, boards: n, relays: r = cs }) {
	if (!o(e)) throw Error("app: lower-case letters, digits and hyphens only");
	let i = ch(t), a = new ng(e), s = new lh(r, `cm:${e}:scores-outbox`);
	s.resend();
	function c(e, t = 0) {
		let n = a.read(), r = ig(n, t), i = af(e), o = ld(i) ? "" : i;
		if (o !== r.name) {
			r.name = o;
			for (let [e, t] of Object.entries(r.best)) t.seconds !== void 0 && l(r, e, t);
			a.write(n);
		}
	}
	function l(e, t, n) {
		let r = Math.max(t_(), n.at + 1);
		e.best[t] = {
			...n,
			at: r
		};
		let { points: a, seconds: o, details: s } = n;
		u(e, ud, r, [["d", t], ["p", i]], JSON.stringify({
			name: e.name,
			points: a,
			seconds: o,
			details: s
		}));
	}
	function u(e, t, n, r, i) {
		s.add(ul({
			kind: t,
			created_at: n,
			tags: [...r, ["expiration", String(n + 100 * sg)]],
			content: i
		}, k(e.key)));
	}
	let d = () => !a.read().left;
	return {
		submit: function({ player: t = 0, name: r, board: i, points: o, seconds: s, period: u = sf(), details: f = {} }) {
			let p = n[i];
			if (!p) throw Error(`The board "${i}" is not listed in boards`);
			let m = rf(e, i, u);
			if (!d() || (r !== void 0 && c(r, t), !cf(o, s, p))) return !1;
			let h = a.read(), g = ig(h, t), _ = g.best[m];
			if (_ && _.points >= o) return !1;
			for (let [e, t] of Object.entries(g.best)) t.at < t_() - 100 * sg && delete g.best[e];
			return l(g, m, {
				points: o,
				seconds: Math.round(s),
				details: f,
				at: _?.at ?? 0
			}), a.write(h), !0;
		},
		nameOf: function(e = 0) {
			let t = a.read(), n = t.players.length > e, r = og(ig(t, e));
			return n || a.write(t), r;
		},
		rename: c,
		watch: function({ board: t, period: o = sf() }, s) {
			let c = (t === void 0 ? Object.keys(n) : [t]).map((t) => rf(e, t, o)), l = new df(i), u = "loading", d, f = () => {
				d ?? (d = setTimeout(() => {
					d = void 0;
					let e = new Set(a.read().players.map(ag)), t = {}, r = l.scores().filter((e) => !l.isHidden(e.player) && (!n[e.board] || cf(e.points, e.seconds, n[e.board])));
					s({
						state: u,
						rows: r.map((n) => ({
							...n,
							place: t[n.board] = (t[n.board] ?? 0) + 1,
							own: e.has(n.player)
						}))
					});
				}, lg));
			}, p = ad(r).subscribe([{
				kinds: [ud],
				"#p": [i],
				"#d": c,
				limit: dg
			}, {
				kinds: [dd],
				authors: [i],
				"#d": [ef],
				limit: 1
			}], (e) => {
				l.add(e) && f();
			}, () => {
				u !== "ready" && (u = "ready", f());
			}), m = setTimeout(() => {
				u === "loading" && (u = "offline", f());
			}, ug);
			return () => {
				p(), clearTimeout(m), clearTimeout(d);
			};
		},
		hasEntries: () => a.read().players.some((e) => Object.keys(e.best).length > 0),
		removeAll: function() {
			let e = a.read();
			for (let t of e.players) {
				let e = ag(t);
				for (let [n, { at: r }] of Object.entries(t.best)) {
					let a = Math.max(t_(), r + 1);
					u(t, ud, a, [["d", n], ["p", i]], ""), u(t, cg, a, [["a", `${ud}:${e}:${n}`], ["k", String(ud)]], "");
				}
				t.best = {}, t.name = "";
			}
			a.writeRest({
				...e,
				left: !0
			});
		},
		joined: d,
		join: () => a.write({
			...a.read(),
			left: !1
		})
	};
}
var t_ = () => Math.floor(Date.now() / 1e3), 
// src/shared/feedback.ts
n_ = 1e3, r_ = 29700;
r_ * 32;
var i_ = 600, a_ = {
	"audio/webm": "webm",
	"audio/mp4": "m4a",
	"audio/ogg": "ogg"
}, o_ = "feedback", s_ = "feedback_context", c_ = (e) => ({
	n: "active",
	t: e,
	d: { seconds: 0 }
}), l_ = /^[0-9a-f]{16,32}$/, u_ = /^[A-Za-z0-9+/]+={0,2}$/, d_ = (e, t) => Number.isInteger(e) && e >= 0 && e <= t, e1 = (e) => typeof e == "object" && !!e && !Array.isArray(e), t1 = (e) => {
	let t = String(e).split(";")[0].trim().toLowerCase();
	return Object.hasOwn(a_, t) ? t : null;
};
function n1(e, t = 64) {
	let n = [], r = "";
	for (let i of e.split(/\s+/).filter(Boolean)) if (r && r.length + 1 + i.length <= t) r += ` ${i}`;
	else {
		r && n.push(r), r = "";
		for (let e of i) r.length + e.length > t && (n.push(r), r = ""), r += e;
	}
	return r ? [...n, r] : n;
}
var r1 = 11;
function i1({ id: e, text: t, recording: n, context: r }, i) {
	let a = [], o = n?.bytes ?? /* @__PURE__ */ new Uint8Array();
	for (let t = 0; t < o.length; t += r_) a.push({
		id: e,
		part: a.length,
		data: a1(o.subarray(t, t + r_))
	});
	let s = n ? {
		type: n.type,
		seconds: Math.round(n.seconds),
		bytes: o.length,
		parts: a.length
	} : void 0, c = function(e) {
		if (!e1(e) || typeof e.id != "string" || !l_.test(e.id)) return null;
		let { id: t, part: n, data: r } = e;
		if (r !== void 0) return typeof r != "string" || r.length > 39600 || !u_.test(r) || !d_(n, 31) ? null : {
			id: t,
			part: n,
			data: r
		};
		let i = typeof e.text == "string" ? function(e) {
			return [...e.slice(0, 4 * n_).replace(/\r\n?|[\p{Zl}\p{Zp}]/gu, "\n").replace(/\t/g, " ").replace(/[^\P{C}\n]/gu, "").replace(/\n{3,}/g, "\n\n").trim()].slice(0, n_).join("");
		}(e.text) : "", a = function(e) {
			if (!e1(e)) return null;
			let { type: t, seconds: n, bytes: r, parts: i } = e;
			return typeof t != "string" || !Object.hasOwn(a_, t) || !d_(r, 950400) || !d_(i, 32) || i === 0 || r < i || typeof n != "number" || !(n >= 0 && n <= i_) ? null : {
				type: t,
				seconds: Math.round(n),
				bytes: r,
				parts: i
			};
		}(e.audio);
		return i || a ? {
			id: t,
			text: i,
			...a ? { audio: a } : {}
		} : null;
	}({
		id: e,
		text: t,
		audio: s
	});
	if (!c || s && !c.audio) throw Error("feedback: a text, or a recording of the allowed type and size");
	let u = l({
		n: s_,
		t: i,
		d: r
	});
	return [{
		ev: [...function(e, t, n) {
			let r = n1(e).map((e, t) => [`text${t + 1}`, e]), i = [];
			for (let e = 0; e === 0 || e < r.length; e += r1) i.push({
				n: o_,
				t: n,
				d: {
					...e === 0 && t ? { recording_seconds: t.seconds } : {},
					...Object.fromEntries(r.slice(e, e + r1))
				}
			});
			return i;
		}(c.text, s, i), ...u && Object.keys(u.d).length > 0 ? [u] : []],
		fb: c
	}, ...a.map((e) => ({
		ev: [c_(i)],
		fb: e
	}))];
}
var a1 = (e) => btoa(String.fromCharCode(...e));
// node_modules/@noble/ciphers/utils.js
function o1(e) {
	return e instanceof Uint8Array || ArrayBuffer.isView(e) && e.constructor.name === "Uint8Array" && "BYTES_PER_ELEMENT" in e && e.BYTES_PER_ELEMENT === 1;
}
var s1 = (e) => e ? `"${e}" ` : "";
function c1(e, t = "") {
	if (typeof e != "boolean") throw TypeError(s1(t) + "expected boolean, got type=" + typeof e);
	return e;
}
function l1(e, t = "") {
	if (typeof e != "number") throw TypeError(s1(t) + "expected number, got " + typeof e);
	if (!Number.isSafeInteger(e) || e < 0) throw RangeError(s1(t) + "expected integer >= 0, got " + e);
	return e;
}
function u1(e, t, n = "") {
	if (o1(e) && (t === void 0 || e.length === t)) return e;
	t !== void 0 && l1(t, "length");
	let r = o1(e), i = t === void 0 ? "" : ` of length ${t}`, a = r ? `length=${e.length}` : `type=${typeof e}`, o = s1(n) + "expected Uint8Array" + i + ", got " + a;
	throw r ? RangeError(o) : TypeError(o);
}
var d1 = (e, t) => {
	if (typeof e != "object" || !e || Array.isArray(e)) throw TypeError(t === "object" ? "expected valid options object" : `"${t}" expected object, got type=${typeof e}`);
};
function Q(e) {
	return new Uint32Array(e.buffer, e.byteOffset, Math.floor(e.byteLength / 4));
}
function e0(...e) {
	for (let t = 0; t < e.length; t++) e[t].fill(0);
}
var t0 = new Uint8Array(new Uint32Array([287454020]).buffer)[0] === 68;
function n0(e) {
	return e << 24 & 0xff000000 | e << 8 & 0xff0000 | e >>> 8 & 65280 | e >>> 24 & 255;
}
var r0 = t0 ? (e) => e : function(e) {
	for (let t = 0; t < e.length; t++) e[t] = n0(e[t]);
	return e;
};
function i0(e, t, n = !0) {
	if (t === void 0) return new Uint8Array(e);
	if (u1(t, e, "output"), n && !a0(t)) throw Error("invalid output, must be aligned");
	return t;
}
function a0(e) {
	return e.byteOffset % 4 == 0;
}
function o0(e) {
	return Uint8Array.from(u1(e));
}
// node_modules/@noble/ciphers/_arx.js
var s0 = (e) => Uint8Array.from(e.split(""), (e) => e.charCodeAt(0)), c0 = /* @__PURE__ */ r0(Q(s0("expand 16-byte k"))), l0 = /* @__PURE__ */ r0(Q(s0("expand 32-byte k")));
function $(e, t) {
	return e << t | e >>> 32 - t;
}
var u0 = 2 ** 32 - 1, d0 = /* @__PURE__ */ Uint32Array.of();
function ev(e, t, n, r, i, a, o, s) {
	let c = i.length, l = /* @__PURE__ */ new Uint8Array(64), u = Q(l), d = t0 && a0(i) && a0(a), f = d ? Q(i) : d0, p = d ? Q(a) : d0;
	if (t0) for (let m = 0; m < c; o++) {
		if (e(t, n, r, u, o, s), o >= u0) throw Error("arx: counter overflow");
		let h = Math.min(64, c - m);
		if (d && h === 64) {
			let e = m / 4;
			if (m % 4 != 0) throw Error("arx: invalid block position");
			for (let t = 0, n; t < 16; t++) n = e + t, p[n] = f[n] ^ u[t];
			m += 64;
		} else {
			for (let e = 0, t; e < h; e++) t = m + e, a[t] = i[t] ^ l[e];
			m += h;
		}
	}
	else for (let d = 0; d < c; o++) {
		if (e(t, n, r, u, o, s), r0(u), o >= u0) throw Error("arx: counter overflow");
		let f = Math.min(64, c - d);
		for (let e = 0, t; e < f; e++) t = d + e, a[t] = i[t] ^ l[e];
		d += f;
	}
}
var tv = /* @__PURE__ */ function(e, t) {
	let { allowShortKeys: n, extendNonceFn: r, counterLength: i, counterRight: a, rounds: o } = function(e, t) {
		return d1(e, "defaults"), d1(t, "opts"), Object.assign(e, t);
	}({
		allowShortKeys: !1,
		counterLength: 8,
		counterRight: !1,
		rounds: 20
	}, t);
	if (typeof e != "function") throw Error("core must be a function");
	return l1(i), l1(o), c1(a), c1(n), (t, s, c, l, u = 0) => {
		u1(t, void 0, "key"), u1(s, void 0, "nonce"), u1(c, void 0, "data");
		let d = c.length, f = l !== void 0;
		if (l = i0(d, l, !1), f && function(e, t) {
			if (function(e, t) {
				return !e.byteLength || !t.byteLength ? !1 : e.buffer === t.buffer && e.byteOffset < t.byteOffset + t.byteLength && t.byteOffset < e.byteOffset + e.byteLength;
			}(e, t) && e.byteOffset < t.byteOffset) throw Error("complex overlap of input and output is not supported");
		}(c, l), l1(u), u < 0 || u >= u0) throw Error("arx: counter overflow");
		let p = [], m = t.length, h, g;
		if (m === 32) p.push(h = o0(t)), g = l0;
		else if (m === 16 && n) (h = /* @__PURE__ */ new Uint8Array(32)).set(t), h.set(t, 16), g = c0, p.push(h);
		else throw u1(t, 32, "arx key"), Error("invalid key size");
		t0 && a0(s) || p.push(s = o0(s));
		let _ = Q(h);
		if (r) {
			if (s.length !== 24) throw Error("arx: extended nonce must be 24 bytes");
			let e = s.subarray(0, 16);
			if (t0) r(g, _, Q(e), _);
			else {
				let t = r0(Uint32Array.from(g));
				r(t, _, Q(e), _), e0(t), r0(_);
			}
			s = s.subarray(16);
		} else t0 || r0(_);
		let v = 16 - i;
		if (v !== s.length) throw Error(`arx: nonce must be ${v} or 16 bytes`);
		if (v !== 12) {
			let e = /* @__PURE__ */ new Uint8Array(12);
			e.set(s, a ? 0 : 12 - s.length), s = e, p.push(s);
		}
		let y = r0(Q(s));
		try {
			return ev(e, g, _, y, c, l, u, o), l;
		} finally {
			e0(...p);
		}
	};
}(
	// node_modules/@noble/ciphers/chacha.js
	function(e, t, n, r, i, a = 20) {
		let o = e[0], s = e[1], c = e[2], l = e[3], u = t[0], d = t[1], f = t[2], p = t[3], m = t[4], h = t[5], g = t[6], _ = t[7], v = n[0], y = n[1], b = n[2], x = o, S = s, C = c, w = l, T = u, E = d, D = f, O = p, k = m, A = h, j = g, M = _, N = i, P = v, F = y, I = b;
		for (let e = 0; e < a; e += 2) x = x + T | 0, N = $(N ^ x, 16), k = k + N | 0, T = $(T ^ k, 12), x = x + T | 0, N = $(N ^ x, 8), k = k + N | 0, T = $(T ^ k, 7), S = S + E | 0, P = $(P ^ S, 16), A = A + P | 0, E = $(E ^ A, 12), S = S + E | 0, P = $(P ^ S, 8), A = A + P | 0, E = $(E ^ A, 7), C = C + D | 0, F = $(F ^ C, 16), j = j + F | 0, D = $(D ^ j, 12), C = C + D | 0, F = $(F ^ C, 8), j = j + F | 0, D = $(D ^ j, 7), w = w + O | 0, I = $(I ^ w, 16), M = M + I | 0, O = $(O ^ M, 12), w = w + O | 0, I = $(I ^ w, 8), M = M + I | 0, O = $(O ^ M, 7), x = x + E | 0, I = $(I ^ x, 16), j = j + I | 0, E = $(E ^ j, 12), x = x + E | 0, I = $(I ^ x, 8), j = j + I | 0, E = $(E ^ j, 7), S = S + D | 0, N = $(N ^ S, 16), M = M + N | 0, D = $(D ^ M, 12), S = S + D | 0, N = $(N ^ S, 8), M = M + N | 0, D = $(D ^ M, 7), C = C + O | 0, P = $(P ^ C, 16), k = k + P | 0, O = $(O ^ k, 12), C = C + O | 0, P = $(P ^ C, 8), k = k + P | 0, O = $(O ^ k, 7), w = w + T | 0, F = $(F ^ w, 16), A = A + F | 0, T = $(T ^ A, 12), w = w + T | 0, F = $(F ^ w, 8), A = A + F | 0, T = $(T ^ A, 7);
		let L = 0;
		r[L++] = o + x | 0, r[L++] = s + S | 0, r[L++] = c + C | 0, r[L++] = l + w | 0, r[L++] = u + T | 0, r[L++] = d + E | 0, r[L++] = f + D | 0, r[L++] = p + O | 0, r[L++] = m + k | 0, r[L++] = h + A | 0, r[L++] = g + j | 0, r[L++] = _ + M | 0, r[L++] = i + N | 0, r[L++] = v + P | 0, r[L++] = y + F | 0, r[L++] = b + I | 0;
	},
	{
		counterRight: !1,
		counterLength: 4,
		allowShortKeys: !1
	}
), nv = /* @__PURE__ */ Uint8Array.of(0), rv = /* @__PURE__ */ Uint8Array.of();
function iv(e, t, n, r = 32, i) {
	_(e), h(r, "length"), g(t, void 0, "prk");
	let a = e.outputLen;
	if (t.length < a) throw Error("\"prk\" must be at least HashLen octets");
	if (r > 255 * a) throw Error("Length must be <= 255*HashLen");
	let o = Math.ceil(r / a);
	if (n === void 0 ? n = rv : g(n, void 0, "info"), !o) return i && S(t), /* @__PURE__ */ new Uint8Array();
	let s = i && o === 1 ? t : new Uint8Array(o * a), { iHash: c, oHash: l } = ao.create(e, t), u = i ? t : new Uint8Array(a), d = o > 1 ? i?.iHash || e.create() : void 0;
	for (let e = 0; e < o - 1; e++) {
		nv[0] = e + 1;
		let t = c._cloneInto(d);
		e && t.update(u), t.update(n).update(nv).digestInto(u), l._cloneInto(d).update(u).digestInto(u), s.set(u, a * e);
	}
	if (nv[0] = o, o > 1 && c.update(u), c.update(n).update(nv).digestInto(u), l.update(u).digestInto(u), s.set(u, a * (o - 1)), c.destroy(), l.destroy(), d?.destroy(), u !== s && S(u), S(nv), r === s.length) return s;
	let f = s.slice(0, r);
	return S(s), f;
}
new TextDecoder("utf-8");
var av = new TextEncoder(), ov = 1, sv = 0xffffffff, cv = 65536;
function lv(e, t, n = M(32)) {
	let { chacha_key: r, chacha_nonce: i, hmac_key: a } = function(e, t) {
		let n = iv(z, e, t, 76);
		return {
			chacha_key: n.subarray(0, 32),
			chacha_nonce: n.subarray(32, 44),
			hmac_key: n.subarray(44, 76)
		};
	}(t, n), o = tv(r, i, function(e) {
		let t = av.encode(e), n = t.length;
		if (n < ov || n > sv) throw Error("invalid plaintext size: must be between 1 and 4294967295 bytes");
		return A(n >= cv ? A(new Uint8Array([0, 0]), function(e) {
			if (!Number.isSafeInteger(e) || e < cv || e > sv) throw Error("invalid plaintext size: must be between 65536 and 4294967295 bytes");
			let t = /* @__PURE__ */ new Uint8Array(4);
			return new DataView(t.buffer).setUint32(0, e, !1), t;
		}(n)) : function(e) {
			if (!Number.isSafeInteger(e) || e < ov || e > 65535) throw Error("invalid plaintext size: must be between 1 and 65535 bytes");
			let t = /* @__PURE__ */ new Uint8Array(2);
			return new DataView(t.buffer).setUint16(0, e, !1), t;
		}(n), t, new Uint8Array(function(e) {
			if (!Number.isSafeInteger(e) || e < 1) throw Error("expected positive integer");
			if (e <= 32) return 32;
			let t = 2 ** (Math.floor(Math.log2(e - 1)) + 1), n = t <= 256 ? 32 : t / 8;
			return n * (Math.floor((e - 1) / n) + 1);
		}(n) - n));
	}(e)), s = function(e, t, n) {
		if (n.length !== 32) throw Error("AAD associated data must be 32 bytes");
		return ao(z, e, A(n, t));
	}(a, o, n);
	return lm.encode(A(new Uint8Array([2]), n, o, s));
}
// src/shared/packet.ts
var uv = 86400, dv = (e, t) => ({
	secret: e,
	conversation: (
	// node_modules/@noble/hashes/hkdf.js
	function(e, t, n) {
		return _(e), n === void 0 && (n = new Uint8Array(e.outputLen)), ao(e, n, t);
	})(z, tc.getSharedSecret(e, k("02" + t)).subarray(1, 33), av.encode("nip44-v2"))
});
function ey({ p: e, ...t }, n, r, i, a) {
	let o = ul({
		kind: 4711,
		created_at: a,
		tags: [["p", r]],
		content: JSON.stringify(t)
	}, n);
	return ul({
		kind: 4711,
		created_at: a,
		tags: [["p", r], ["expiration", String(a + 100 * uv)]],
		content: lv(JSON.stringify(o), i.conversation)
	}, i.secret);
}
// src/sdk/device.ts
var ty = (e, t) => e.find(([, e]) => e.test(t))?.[0] ?? "other";
function ny() {
	let { userAgent: e, maxTouchPoints: t } = navigator, n = matchMedia("(pointer: coarse)").matches, r = /Tizen|Web0S|SMART-TV|SmartTV|AppleTV|GoogleTV/i.test(e), i = /Macintosh/.test(e) && t > 1;
	return {
		device: r ? "tv" : n ? Math.min(screen.width, screen.height) < 600 ? "phone" : "tablet" : "desktop",
		os: i ? "iOS" : ty([
			["TV", /Tizen|Web0S/],
			["Windows", /Windows/],
			["iOS", /iPhone|iPad|iPod/],
			["Android", /Android/],
			["macOS", /Mac OS X/],
			["ChromeOS", /CrOS/],
			["Linux", /Linux/]
		], e),
		browser: ty([
			["Edge", /Edg/],
			["Opera", /OPR/],
			["Samsung Internet", /SamsungBrowser/],
			["Firefox", /Firefox|FxiOS/],
			["Chrome", /Chrome|CriOS/],
			["Safari", /Safari/]
		], e)
	};
}
// src/sdk/feedbackOutbox.ts
var ry = 15e3, iy = 250, ay = [
	3e3,
	1e4,
	3e4,
	6e4
], oy = 604800, sy = 5, cy = "packets", ly = class {
	constructor(e, t) {
		P(this, "key", void 0), P(this, "connections", void 0), P(this, "queue", []), P(this, "news", /* @__PURE__ */ new Map()), P(this, "running", !1), P(this, "adding", 0), P(this, "round", 0), P(this, "wake", () => {}), this.key = t, this.connections = ad(e);
	}
	async add(e, t) {
		let { round: n } = this, r = t.map((t) => ({
			id: e,
			event: t
		}));
		this.adding++;
		let i = [...new Set(this.queue.map((e) => e.id))];
		if (i.length >= sy && await this.remove(this.queue.filter((e) => e.id === i[0])), dh(this.key, !0), await this.write((e) => r.forEach((t) => {
			e.add(t).onsuccess = (e) => {
				t.n = e.target.result;
			};
		})), this.adding--, n !== this.round) return await this.discard(), !1;
		let a = new Promise((t) => this.news.set(e, t));
		return this.queue.push(...r), this.wake(), this.run(), a;
	}
	async resume() {
		if (!X(this.key)) return;
		let { round: e } = this, t = await this.write((e) => e.getAll()) ?? [];
		if (e !== this.round) return;
		let n = Date.now() / 1e3 - oy, r = new Set(this.queue.map((e) => e.event.id));
		this.queue.push(...t.filter((e) => e.event.created_at >= n && !r.has(e.event.id))), await this.remove(t.filter((e) => e.event.created_at < n)), this.run();
	}
	async discard() {
		this.round++, this.connections.drop(this.queue.map((e) => e.event.id)), this.queue = [], this.postpone(), this.wake(), X(this.key) && (Z(this.key), await new Promise((e) => {
			try {
				let t = indexedDB.deleteDatabase(this.key);
				t.onsuccess = t.onerror = t.onblocked = () => e();
			} catch {
				e();
			}
		}));
	}
	async run() {
		if (this.running) return;
		this.running = !0;
		let e = 0;
		for (let t = this.queue[0]; t; t = this.queue[0]) navigator.onLine === !1 && this.postpone(), await this.accepted(t.event) ? (e = 0, await this.remove([t]), this.queue.some((e) => e.id === t.id) || this.tell(t.id, !0), await this.sleep(iy)) : this.queue[0] === t && (this.postpone(), navigator.onLine !== !1 && this.queue.push(this.queue.shift()), await this.sleep(ay[Math.min(e++, ay.length - 1)]));
		this.running = !1;
	}
	accepted(e) {
		return new Promise((t) => {
			this.connections.send(e, () => t(!0)), setTimeout(() => t(!1), ry);
		});
	}
	sleep(e) {
		return new Promise((t) => {
			let n = () => {
				clearTimeout(r), globalThis.removeEventListener?.("online", n), t();
			}, r = setTimeout(n, e);
			globalThis.addEventListener?.("online", n), this.wake = n;
		});
	}
	postpone() {
		for (let e of [...this.news.keys()]) this.tell(e, !1);
	}
	tell(e, t) {
		this.news.get(e)?.(t), this.news.delete(e);
	}
	async remove(e) {
		this.queue = this.queue.filter((t) => !e.includes(t)), X(this.key) && (await this.write((t) => e.forEach((e) => {
			e.n !== void 0 && t.delete(e.n);
		})), this.queue.length === 0 && this.adding === 0 && Z(this.key));
	}
	async write(e) {
		try {
			let t = await new Promise((e, t) => {
				let n = indexedDB.open(this.key, 1);
				n.onupgradeneeded = () => {
					n.result.createObjectStore(cy, {
						keyPath: "n",
						autoIncrement: !0
					});
				}, n.onsuccess = () => e(n.result), n.onerror = () => t(n.error);
			});
			try {
				let n = t.transaction(cy, "readwrite"), r = e(n.objectStore(cy));
				return await new Promise((e, t) => {
					n.oncomplete = () => e(), n.onabort = () => t(n.error);
				}), r?.result;
			} finally {
				t.close();
			}
		} catch {}
	}
}, 
// src/sdk/tracker.ts
uy = 86400, dy = 1e4, e2 = 2e3, t2 = 5, n2 = 30, r2 = 30, i2 = 300;
function a2({ app: e, adminKey: t, relays: n = cs }) {
	if (!o(e)) throw Error("app: lower-case letters, digits and hyphens only");
	let r = ch(t), i = {
		player: `cm:${e}:player`,
		ref: `cm:${e}:ref`,
		outbox: `cm:${e}:outbox`
	}, a = new ng(e), c = new lh(n, i.outbox), d = new ly(n, `cm:${e}:feedback`), f = dv(cl(), r), p = s2(), m = !1, h = null, g, _ = [], v, y, b = null, x = r2, S = 0;
	function C() {
		E() >= x && (D(), x = i2), T();
	}
	function w(e, t = {}) {
		if (!m) return;
		let n = l({
			n: e,
			t: o2(),
			d: t
		});
		n ? (_.push(n), clearTimeout(y), y = setTimeout(T, e2)) : console.warn(`Crypto Manager: event "${e}" has an invalid format`);
	}
	function T() {
		if (clearTimeout(y), h && _.length !== 0) try {
			let t = u({
				app: e,
				s: p,
				ref: g,
				ev: _
			}, "");
			_ = [], t && c.add(ey(t, h, r, f, o2()));
		} catch (e) {
			console.warn("Crypto Manager:", e);
		}
	}
	let E = () => b === null ? 0 : Math.round((Date.now() - b) / 1e3);
	function D() {
		let e = E();
		e > 0 && w("active", { seconds: e }), b = b === null ? null : Date.now();
	}
	function O(e, t) {
		m && S++ < t2 && w("error", {
			type: e instanceof Error ? e.name : "unknown",
			at: t
		});
	}
	return document.addEventListener("visibilitychange", () => {
		m && (document.visibilityState === "visible" ? b = Date.now() : (D(), b = null, T()));
	}), addEventListener("error", (e) => O(e.error, e.filename ? `${e.filename.split(/[?#]/)[0].split("/").pop()}:${e.lineno}` : "unknown")), addEventListener("unhandledrejection", (e) => O(e.reason, "promise")), {
		consent: async function(e) {
			if (!e) return m = !1, h = null, _ = [], clearInterval(v), clearTimeout(y), c.discard(), Z(i.player), Z(i.ref), a.forbidStats(), d.discard();
			if (m) return;
			m = !0;
			let { secret: t, known: n } = a.allowStats();
			h = t;
			let r = n || X(i.player) !== null;
			Z(i.player), g = function() {
				let e = new URLSearchParams(location.search).get("ref");
				if (s(e)) return dh(i.ref, {
					ref: e,
					until: o2() + n2 * uy
				}), e;
				let t = X(i.ref);
				return t && t.until > o2() && s(t.ref) ? t.ref : void 0;
			}(), b = document.visibilityState === "visible" ? Date.now() : null, v = setInterval(C, dy), c.resend(), d.resume(), w("session_start", {
				from: function() {
					try {
						let { host: e } = new URL(document.referrer);
						return e === location.host ? void 0 : e;
					} catch {}
				}(),
				lang: navigator.language,
				returning: r,
				...ny()
			});
		},
		track: w,
		score: function({ board: e, points: t, seconds: n, nickname: r, wallet: i }) {
			w("score", {
				board: e,
				points: t,
				seconds: n,
				nickname: r,
				wallet: s(i) ? i : void 0
			}), T();
		},
		feedback: async function({ text: t = "", recording: n, seconds: i = 0, context: a = {} }) {
			let o = h;
			if (!o) throw Error("feedback: only after consent(true)");
			let s = t1(n?.type);
			if (n && (!s || n.size > 950400)) throw Error("feedback: webm, mp4 or ogg with at most 950 KB");
			let c = n && new Uint8Array(await n.arrayBuffer()), l = s2(), u = {
				browser: function() {
					let { browser: e, os: t } = ny(), { userAgent: n } = navigator;
					return `${e} ${(/(?:Edg|OPR|SamsungBrowser|Firefox|FxiOS|CriOS)[^/ ]*\/(\d+)/.exec(n) ?? /(?:Chrome|Version)\/(\d+)/.exec(n))?.[1] ?? ""}`.trim() + `, ${t}`;
				}(),
				window: `${innerWidth}x${innerHeight}`,
				touch: matchMedia("(pointer: coarse)").matches,
				lang: document.documentElement.lang || navigator.language,
				...a
			}, m = i1({
				id: l,
				text: t,
				recording: c && s ? {
					type: s,
					seconds: i,
					bytes: c
				} : null,
				context: Object.fromEntries(Object.entries(u).filter((e) => e[1] !== void 0))
			}, o2()), _ = [];
			for (let t of m) _.push(ey({
				app: e,
				s: p,
				p: "",
				ref: g,
				...t
			}, o, r, f, o2())), await new Promise((e) => setTimeout(e));
			if (h !== o) throw Error("feedback: consent has been withdrawn");
			return d.add(l, _);
		},
		flush: T
	};
}
var o2 = () => Math.floor(Date.now() / 1e3);
function s2() {
	return Array.from(crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(12)), (e) => e.toString(16).padStart(2, "0")).join("");
}
export { cs as DEFAULT_RELAYS, sl as SPARE_RELAYS, r as createLeaderboard, a2 as createTracker };
