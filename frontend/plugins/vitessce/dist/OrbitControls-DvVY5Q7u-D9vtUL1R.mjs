import { r as D, Z as $l, aN as cu, ak as lr, ai as ir, X as Ro, aO as jl, aP as As, aQ as Fs, aR as Hs, aS as Qs, aT as Ws, aU as Us, B as Le, aV as wt, aW as Pt, aX as Io, I as Do, b as nn, q as fu, aY as Ys, aZ as $s, a_ as qs, i as Bs, az as Vs, a$ as Ml, a7 as Xs, aC as Js, aD as Gs, c as Zs, a9 as Ks, g as ec, b0 as nc, b1 as tc } from "./index-CwMUwSCD.mjs";
var Oo = { exports: {} }, it = {};
var Ao;
function rc() {
  return Ao || (Ao = 1, it.ConcurrentRoot = 1, it.ContinuousEventPriority = 4, it.DefaultEventPriority = 16, it.DiscreteEventPriority = 1, it.IdleEventPriority = 536870912, it.LegacyRoot = 0), it;
}
var Fo;
function ac() {
  return Fo || (Fo = 1, Oo.exports = rc()), Oo.exports;
}
var _t = ac();
function lc(o) {
  let u;
  const i = /* @__PURE__ */ new Set(), y = (z, v) => {
    const c = typeof z == "function" ? z(u) : z;
    if (c !== u) {
      const d = u;
      u = v ? c : Object.assign({}, u, c), i.forEach((m) => m(u, d));
    }
  }, S = () => u, f = (z, v = S, c = Object.is) => {
    console.warn("[DEPRECATED] Please use `subscribeWithSelector` middleware");
    let d = v(u);
    function m() {
      const k = v(u);
      if (!c(d, k)) {
        const x = d;
        z(d = k, x);
      }
    }
    return i.add(m), () => i.delete(m);
  }, P = { setState: y, getState: S, subscribe: (z, v, c) => v || c ? f(z, v, c) : (i.add(z), () => i.delete(z)), destroy: () => i.clear() };
  return u = o(y, S, P), P;
}
const ic = typeof window > "u" || !window.navigator || /ServerSideRendering|^Deno\//.test(window.navigator.userAgent), Ho = ic ? D.useEffect : D.useLayoutEffect;
function du(o) {
  const u = typeof o == "function" ? lc(o) : o, i = (y = u.getState, S = Object.is) => {
    const [, f] = D.useReducer((C) => C + 1, 0), P = u.getState(), z = D.useRef(P), v = D.useRef(y), c = D.useRef(S), d = D.useRef(!1), m = D.useRef();
    m.current === void 0 && (m.current = y(P));
    let k, x = !1;
    (z.current !== P || v.current !== y || c.current !== S || d.current) && (k = y(P), x = !S(m.current, k)), Ho(() => {
      x && (m.current = k), z.current = P, v.current = y, c.current = S, d.current = !1;
    });
    const L = D.useRef(P);
    Ho(() => {
      const C = () => {
        try {
          const _ = u.getState(), R = v.current(_);
          c.current(m.current, R) || (z.current = _, m.current = R, f());
        } catch {
          d.current = !0, f();
        }
      }, N = u.subscribe(C);
      return u.getState() !== L.current && C(), N;
    }, []);
    const T = x ? k : m.current;
    return D.useDebugValue(T), T;
  };
  return Object.assign(i, u), i[Symbol.iterator] = function() {
    console.warn("[useStore, api] = create() is deprecated and will be removed in v4");
    const y = [i, u];
    return {
      next() {
        const S = y.length <= 0;
        return { value: y.shift(), done: S };
      }
    };
  }, i;
}
var Qo = { exports: {} }, Wo = { exports: {} }, Uo = {};
var Yo;
function oc() {
  return Yo || (Yo = 1, (function(o) {
    function u(I, q) {
      var Q = I.length;
      I.push(q);
      e: for (; 0 < Q; ) {
        var Z = Q - 1 >>> 1, ae = I[Z];
        if (0 < S(ae, q)) I[Z] = q, I[Q] = ae, Q = Z;
        else break e;
      }
    }
    function i(I) {
      return I.length === 0 ? null : I[0];
    }
    function y(I) {
      if (I.length === 0) return null;
      var q = I[0], Q = I.pop();
      if (Q !== q) {
        I[0] = Q;
        e: for (var Z = 0, ae = I.length, pe = ae >>> 1; Z < pe; ) {
          var Ce = 2 * (Z + 1) - 1, hn = I[Ce], tn = Ce + 1, Ln = I[tn];
          if (0 > S(hn, Q)) tn < ae && 0 > S(Ln, hn) ? (I[Z] = Ln, I[tn] = Q, Z = tn) : (I[Z] = hn, I[Ce] = Q, Z = Ce);
          else if (tn < ae && 0 > S(Ln, Q)) I[Z] = Ln, I[tn] = Q, Z = tn;
          else break e;
        }
      }
      return q;
    }
    function S(I, q) {
      var Q = I.sortIndex - q.sortIndex;
      return Q !== 0 ? Q : I.id - q.id;
    }
    if (typeof performance == "object" && typeof performance.now == "function") {
      var f = performance;
      o.unstable_now = function() {
        return f.now();
      };
    } else {
      var P = Date, z = P.now();
      o.unstable_now = function() {
        return P.now() - z;
      };
    }
    var v = [], c = [], d = 1, m = null, k = 3, x = !1, L = !1, T = !1, C = typeof setTimeout == "function" ? setTimeout : null, N = typeof clearTimeout == "function" ? clearTimeout : null, _ = typeof setImmediate < "u" ? setImmediate : null;
    typeof navigator < "u" && navigator.scheduling !== void 0 && navigator.scheduling.isInputPending !== void 0 && navigator.scheduling.isInputPending.bind(navigator.scheduling);
    function R(I) {
      for (var q = i(c); q !== null; ) {
        if (q.callback === null) y(c);
        else if (q.startTime <= I) y(c), q.sortIndex = q.expirationTime, u(v, q);
        else break;
        q = i(c);
      }
    }
    function W(I) {
      if (T = !1, R(I), !L) if (i(v) !== null) L = !0, Xe(Y);
      else {
        var q = i(c);
        q !== null && ke(W, q.startTime - I);
      }
    }
    function Y(I, q) {
      L = !1, T && (T = !1, N(fe), fe = -1), x = !0;
      var Q = k;
      try {
        for (R(q), m = i(v); m !== null && (!(m.expirationTime > q) || I && !F()); ) {
          var Z = m.callback;
          if (typeof Z == "function") {
            m.callback = null, k = m.priorityLevel;
            var ae = Z(m.expirationTime <= q);
            q = o.unstable_now(), typeof ae == "function" ? m.callback = ae : m === i(v) && y(v), R(q);
          } else y(v);
          m = i(v);
        }
        if (m !== null) var pe = !0;
        else {
          var Ce = i(c);
          Ce !== null && ke(W, Ce.startTime - q), pe = !1;
        }
        return pe;
      } finally {
        m = null, k = Q, x = !1;
      }
    }
    var $ = !1, le = null, fe = -1, U = 5, re = -1;
    function F() {
      return !(o.unstable_now() - re < U);
    }
    function ie() {
      if (le !== null) {
        var I = o.unstable_now();
        re = I;
        var q = !0;
        try {
          q = le(!0, I);
        } finally {
          q ? ge() : ($ = !1, le = null);
        }
      } else $ = !1;
    }
    var ge;
    if (typeof _ == "function") ge = function() {
      _(ie);
    };
    else if (typeof MessageChannel < "u") {
      var Ae = new MessageChannel(), We = Ae.port2;
      Ae.port1.onmessage = ie, ge = function() {
        We.postMessage(null);
      };
    } else ge = function() {
      C(ie, 0);
    };
    function Xe(I) {
      le = I, $ || ($ = !0, ge());
    }
    function ke(I, q) {
      fe = C(function() {
        I(o.unstable_now());
      }, q);
    }
    o.unstable_IdlePriority = 5, o.unstable_ImmediatePriority = 1, o.unstable_LowPriority = 4, o.unstable_NormalPriority = 3, o.unstable_Profiling = null, o.unstable_UserBlockingPriority = 2, o.unstable_cancelCallback = function(I) {
      I.callback = null;
    }, o.unstable_continueExecution = function() {
      L || x || (L = !0, Xe(Y));
    }, o.unstable_forceFrameRate = function(I) {
      0 > I || 125 < I ? console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported") : U = 0 < I ? Math.floor(1e3 / I) : 5;
    }, o.unstable_getCurrentPriorityLevel = function() {
      return k;
    }, o.unstable_getFirstCallbackNode = function() {
      return i(v);
    }, o.unstable_next = function(I) {
      switch (k) {
        case 1:
        case 2:
        case 3:
          var q = 3;
          break;
        default:
          q = k;
      }
      var Q = k;
      k = q;
      try {
        return I();
      } finally {
        k = Q;
      }
    }, o.unstable_pauseExecution = function() {
    }, o.unstable_requestPaint = function() {
    }, o.unstable_runWithPriority = function(I, q) {
      switch (I) {
        case 1:
        case 2:
        case 3:
        case 4:
        case 5:
          break;
        default:
          I = 3;
      }
      var Q = k;
      k = I;
      try {
        return q();
      } finally {
        k = Q;
      }
    }, o.unstable_scheduleCallback = function(I, q, Q) {
      var Z = o.unstable_now();
      switch (typeof Q == "object" && Q !== null ? (Q = Q.delay, Q = typeof Q == "number" && 0 < Q ? Z + Q : Z) : Q = Z, I) {
        case 1:
          var ae = -1;
          break;
        case 2:
          ae = 250;
          break;
        case 5:
          ae = 1073741823;
          break;
        case 4:
          ae = 1e4;
          break;
        default:
          ae = 5e3;
      }
      return ae = Q + ae, I = { id: d++, callback: q, priorityLevel: I, startTime: Q, expirationTime: ae, sortIndex: -1 }, Q > Z ? (I.sortIndex = Q, u(c, I), i(v) === null && I === i(c) && (T ? (N(fe), fe = -1) : T = !0, ke(W, Q - Z))) : (I.sortIndex = ae, u(v, I), L || x || (L = !0, Xe(Y))), I;
    }, o.unstable_shouldYield = F, o.unstable_wrapCallback = function(I) {
      var q = k;
      return function() {
        var Q = k;
        k = q;
        try {
          return I.apply(this, arguments);
        } finally {
          k = Q;
        }
      };
    };
  })(Uo)), Uo;
}
var $o;
function pu() {
  return $o || ($o = 1, Wo.exports = oc()), Wo.exports;
}
var qo, Bo;
function uc() {
  return Bo || (Bo = 1, qo = function(o) {
    var u = {}, i = nc, y = pu(), S = Object.assign;
    function f(e) {
      for (var n = "https://reactjs.org/docs/error-decoder.html?invariant=" + e, t = 1; t < arguments.length; t++) n += "&args[]=" + encodeURIComponent(arguments[t]);
      return "Minified React error #" + e + "; visit " + n + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
    }
    var P = i.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED, z = /* @__PURE__ */ Symbol.for("react.element"), v = /* @__PURE__ */ Symbol.for("react.portal"), c = /* @__PURE__ */ Symbol.for("react.fragment"), d = /* @__PURE__ */ Symbol.for("react.strict_mode"), m = /* @__PURE__ */ Symbol.for("react.profiler"), k = /* @__PURE__ */ Symbol.for("react.provider"), x = /* @__PURE__ */ Symbol.for("react.context"), L = /* @__PURE__ */ Symbol.for("react.forward_ref"), T = /* @__PURE__ */ Symbol.for("react.suspense"), C = /* @__PURE__ */ Symbol.for("react.suspense_list"), N = /* @__PURE__ */ Symbol.for("react.memo"), _ = /* @__PURE__ */ Symbol.for("react.lazy"), R = /* @__PURE__ */ Symbol.for("react.offscreen"), W = Symbol.iterator;
    function Y(e) {
      return e === null || typeof e != "object" ? null : (e = W && e[W] || e["@@iterator"], typeof e == "function" ? e : null);
    }
    function $(e) {
      if (e == null) return null;
      if (typeof e == "function") return e.displayName || e.name || null;
      if (typeof e == "string") return e;
      switch (e) {
        case c:
          return "Fragment";
        case v:
          return "Portal";
        case m:
          return "Profiler";
        case d:
          return "StrictMode";
        case T:
          return "Suspense";
        case C:
          return "SuspenseList";
      }
      if (typeof e == "object") switch (e.$$typeof) {
        case x:
          return (e.displayName || "Context") + ".Consumer";
        case k:
          return (e._context.displayName || "Context") + ".Provider";
        case L:
          var n = e.render;
          return e = e.displayName, e || (e = n.displayName || n.name || "", e = e !== "" ? "ForwardRef(" + e + ")" : "ForwardRef"), e;
        case N:
          return n = e.displayName || null, n !== null ? n : $(e.type) || "Memo";
        case _:
          n = e._payload, e = e._init;
          try {
            return $(e(n));
          } catch {
          }
      }
      return null;
    }
    function le(e) {
      var n = e.type;
      switch (e.tag) {
        case 24:
          return "Cache";
        case 9:
          return (n.displayName || "Context") + ".Consumer";
        case 10:
          return (n._context.displayName || "Context") + ".Provider";
        case 18:
          return "DehydratedFragment";
        case 11:
          return e = n.render, e = e.displayName || e.name || "", n.displayName || (e !== "" ? "ForwardRef(" + e + ")" : "ForwardRef");
        case 7:
          return "Fragment";
        case 5:
          return n;
        case 4:
          return "Portal";
        case 3:
          return "Root";
        case 6:
          return "Text";
        case 16:
          return $(n);
        case 8:
          return n === d ? "StrictMode" : "Mode";
        case 22:
          return "Offscreen";
        case 12:
          return "Profiler";
        case 21:
          return "Scope";
        case 13:
          return "Suspense";
        case 19:
          return "SuspenseList";
        case 25:
          return "TracingMarker";
        case 1:
        case 0:
        case 17:
        case 2:
        case 14:
        case 15:
          if (typeof n == "function") return n.displayName || n.name || null;
          if (typeof n == "string") return n;
      }
      return null;
    }
    function fe(e) {
      var n = e, t = e;
      if (e.alternate) for (; n.return; ) n = n.return;
      else {
        e = n;
        do
          n = e, (n.flags & 4098) !== 0 && (t = n.return), e = n.return;
        while (e);
      }
      return n.tag === 3 ? t : null;
    }
    function U(e) {
      if (fe(e) !== e) throw Error(f(188));
    }
    function re(e) {
      var n = e.alternate;
      if (!n) {
        if (n = fe(e), n === null) throw Error(f(188));
        return n !== e ? null : e;
      }
      for (var t = e, r = n; ; ) {
        var a = t.return;
        if (a === null) break;
        var l = a.alternate;
        if (l === null) {
          if (r = a.return, r !== null) {
            t = r;
            continue;
          }
          break;
        }
        if (a.child === l.child) {
          for (l = a.child; l; ) {
            if (l === t) return U(a), e;
            if (l === r) return U(a), n;
            l = l.sibling;
          }
          throw Error(f(188));
        }
        if (t.return !== r.return) t = a, r = l;
        else {
          for (var s = !1, p = a.child; p; ) {
            if (p === t) {
              s = !0, t = a, r = l;
              break;
            }
            if (p === r) {
              s = !0, r = a, t = l;
              break;
            }
            p = p.sibling;
          }
          if (!s) {
            for (p = l.child; p; ) {
              if (p === t) {
                s = !0, t = l, r = a;
                break;
              }
              if (p === r) {
                s = !0, r = l, t = a;
                break;
              }
              p = p.sibling;
            }
            if (!s) throw Error(f(189));
          }
        }
        if (t.alternate !== r) throw Error(f(190));
      }
      if (t.tag !== 3) throw Error(f(188));
      return t.stateNode.current === t ? e : n;
    }
    function F(e) {
      return e = re(e), e !== null ? ie(e) : null;
    }
    function ie(e) {
      if (e.tag === 5 || e.tag === 6) return e;
      for (e = e.child; e !== null; ) {
        var n = ie(e);
        if (n !== null) return n;
        e = e.sibling;
      }
      return null;
    }
    function ge(e) {
      if (e.tag === 5 || e.tag === 6) return e;
      for (e = e.child; e !== null; ) {
        if (e.tag !== 4) {
          var n = ge(e);
          if (n !== null) return n;
        }
        e = e.sibling;
      }
      return null;
    }
    var Ae = Array.isArray, We = o.getPublicInstance, Xe = o.getRootHostContext, ke = o.getChildHostContext, I = o.prepareForCommit, q = o.resetAfterCommit, Q = o.createInstance, Z = o.appendInitialChild, ae = o.finalizeInitialChildren, pe = o.prepareUpdate, Ce = o.shouldSetTextContent, hn = o.createTextInstance, tn = o.scheduleTimeout, Ln = o.cancelTimeout, Lt = o.noTimeout, ot = o.isPrimaryRenderer, Ue = o.supportsMutation, qn = o.supportsPersistence, je = o.supportsHydration, ga = o.getInstanceFromNode, va = o.preparePortalMount, sr = o.getCurrentEventPriority, cr = o.detachDeletedInstance, fr = o.supportsMicrotasks, ba = o.scheduleMicrotask, Bn = o.supportsTestSelectors, dr = o.findFiberRoot, jt = o.getBoundingRect, Mt = o.getTextContent, jn = o.isHiddenSubtree, ya = o.matchAccessibilityRole, Sa = o.setFocusIfFocusable, pr = o.setupIntersectionObserver, Rt = o.appendChild, Ea = o.appendChildToContainer, ka = o.commitTextUpdate, hr = o.commitMount, wa = o.commitUpdate, mr = o.insertBefore, gr = o.insertInContainerBefore, It = o.removeChild, g = o.removeChildFromContainer, M = o.resetTextContent, J = o.hideInstance, oe = o.hideTextInstance, Fe = o.unhideInstance, Je = o.unhideTextInstance, ut = o.clearContainer, vr = o.cloneInstance, rn = o.createContainerChildSet, an = o.appendChildToContainerChildSet, Vn = o.finalizeContainerChildren, Mn = o.replaceContainerChildren, Rn = o.cloneHiddenInstance, Xn = o.cloneHiddenTextInstance, _u = o.canHydrateInstance, Tu = o.canHydrateTextInstance, Lu = o.canHydrateSuspenseInstance, Jl = o.isSuspenseInstancePending, Pa = o.isSuspenseInstanceFallback, ju = o.registerSuspenseInstanceRetry, Dt = o.getNextHydratableSibling, Mu = o.getFirstHydratableChild, Ru = o.getFirstHydratableChildWithinContainer, Iu = o.getFirstHydratableChildWithinSuspenseInstance, Du = o.hydrateInstance, Ou = o.hydrateTextInstance, Au = o.hydrateSuspenseInstance, Fu = o.getNextHydratableInstanceAfterSuspenseInstance, Gl = o.commitHydratedContainer, Hu = o.commitHydratedSuspenseInstance, Qu = o.clearSuspenseBoundary, Wu = o.clearSuspenseBoundaryFromContainer, Uu = o.shouldDeleteUnhydratedTailInstances, Yu = o.didNotMatchHydratedContainerTextInstance, $u = o.didNotMatchHydratedTextInstance, xa;
    function Ot(e) {
      if (xa === void 0) try {
        throw Error();
      } catch (t) {
        var n = t.stack.trim().match(/\n( *(at )?)/);
        xa = n && n[1] || "";
      }
      return `
` + xa + e;
    }
    var Ca = !1;
    function za(e, n) {
      if (!e || Ca) return "";
      Ca = !0;
      var t = Error.prepareStackTrace;
      Error.prepareStackTrace = void 0;
      try {
        if (n) if (n = function() {
          throw Error();
        }, Object.defineProperty(n.prototype, "props", { set: function() {
          throw Error();
        } }), typeof Reflect == "object" && Reflect.construct) {
          try {
            Reflect.construct(n, []);
          } catch (j) {
            var r = j;
          }
          Reflect.construct(e, [], n);
        } else {
          try {
            n.call();
          } catch (j) {
            r = j;
          }
          e.call(n.prototype);
        }
        else {
          try {
            throw Error();
          } catch (j) {
            r = j;
          }
          e();
        }
      } catch (j) {
        if (j && r && typeof j.stack == "string") {
          for (var a = j.stack.split(`
`), l = r.stack.split(`
`), s = a.length - 1, p = l.length - 1; 1 <= s && 0 <= p && a[s] !== l[p]; ) p--;
          for (; 1 <= s && 0 <= p; s--, p--) if (a[s] !== l[p]) {
            if (s !== 1 || p !== 1)
              do
                if (s--, p--, 0 > p || a[s] !== l[p]) {
                  var w = `
` + a[s].replace(" at new ", " at ");
                  return e.displayName && w.includes("<anonymous>") && (w = w.replace("<anonymous>", e.displayName)), w;
                }
              while (1 <= s && 0 <= p);
            break;
          }
        }
      } finally {
        Ca = !1, Error.prepareStackTrace = t;
      }
      return (e = e ? e.displayName || e.name : "") ? Ot(e) : "";
    }
    var qu = Object.prototype.hasOwnProperty, Na = [], st = -1;
    function In(e) {
      return { current: e };
    }
    function me(e) {
      0 > st || (e.current = Na[st], Na[st] = null, st--);
    }
    function he(e, n) {
      st++, Na[st] = e.current, e.current = n;
    }
    var Dn = {}, Me = In(Dn), Ye = In(!1), Jn = Dn;
    function ct(e, n) {
      var t = e.type.contextTypes;
      if (!t) return Dn;
      var r = e.stateNode;
      if (r && r.__reactInternalMemoizedUnmaskedChildContext === n) return r.__reactInternalMemoizedMaskedChildContext;
      var a = {}, l;
      for (l in t) a[l] = n[l];
      return r && (e = e.stateNode, e.__reactInternalMemoizedUnmaskedChildContext = n, e.__reactInternalMemoizedMaskedChildContext = a), a;
    }
    function $e(e) {
      return e = e.childContextTypes, e != null;
    }
    function br() {
      me(Ye), me(Me);
    }
    function Zl(e, n, t) {
      if (Me.current !== Dn) throw Error(f(168));
      he(Me, n), he(Ye, t);
    }
    function Kl(e, n, t) {
      var r = e.stateNode;
      if (n = n.childContextTypes, typeof r.getChildContext != "function") return t;
      r = r.getChildContext();
      for (var a in r) if (!(a in n)) throw Error(f(108, le(e) || "Unknown", a));
      return S({}, t, r);
    }
    function yr(e) {
      return e = (e = e.stateNode) && e.__reactInternalMemoizedMergedChildContext || Dn, Jn = Me.current, he(Me, e), he(Ye, Ye.current), !0;
    }
    function ei(e, n, t) {
      var r = e.stateNode;
      if (!r) throw Error(f(169));
      t ? (e = Kl(e, n, Jn), r.__reactInternalMemoizedMergedChildContext = e, me(Ye), me(Me), he(Me, e)) : me(Ye), he(Ye, t);
    }
    var mn = Math.clz32 ? Math.clz32 : Xu, Bu = Math.log, Vu = Math.LN2;
    function Xu(e) {
      return e >>>= 0, e === 0 ? 32 : 31 - (Bu(e) / Vu | 0) | 0;
    }
    var Sr = 64, Er = 4194304;
    function At(e) {
      switch (e & -e) {
        case 1:
          return 1;
        case 2:
          return 2;
        case 4:
          return 4;
        case 8:
          return 8;
        case 16:
          return 16;
        case 32:
          return 32;
        case 64:
        case 128:
        case 256:
        case 512:
        case 1024:
        case 2048:
        case 4096:
        case 8192:
        case 16384:
        case 32768:
        case 65536:
        case 131072:
        case 262144:
        case 524288:
        case 1048576:
        case 2097152:
          return e & 4194240;
        case 4194304:
        case 8388608:
        case 16777216:
        case 33554432:
        case 67108864:
          return e & 130023424;
        case 134217728:
          return 134217728;
        case 268435456:
          return 268435456;
        case 536870912:
          return 536870912;
        case 1073741824:
          return 1073741824;
        default:
          return e;
      }
    }
    function kr(e, n) {
      var t = e.pendingLanes;
      if (t === 0) return 0;
      var r = 0, a = e.suspendedLanes, l = e.pingedLanes, s = t & 268435455;
      if (s !== 0) {
        var p = s & ~a;
        p !== 0 ? r = At(p) : (l &= s, l !== 0 && (r = At(l)));
      } else s = t & ~a, s !== 0 ? r = At(s) : l !== 0 && (r = At(l));
      if (r === 0) return 0;
      if (n !== 0 && n !== r && (n & a) === 0 && (a = r & -r, l = n & -n, a >= l || a === 16 && (l & 4194240) !== 0)) return n;
      if ((r & 4) !== 0 && (r |= t & 16), n = e.entangledLanes, n !== 0) for (e = e.entanglements, n &= r; 0 < n; ) t = 31 - mn(n), a = 1 << t, r |= e[t], n &= ~a;
      return r;
    }
    function Ju(e, n) {
      switch (e) {
        case 1:
        case 2:
        case 4:
          return n + 250;
        case 8:
        case 16:
        case 32:
        case 64:
        case 128:
        case 256:
        case 512:
        case 1024:
        case 2048:
        case 4096:
        case 8192:
        case 16384:
        case 32768:
        case 65536:
        case 131072:
        case 262144:
        case 524288:
        case 1048576:
        case 2097152:
          return n + 5e3;
        case 4194304:
        case 8388608:
        case 16777216:
        case 33554432:
        case 67108864:
          return -1;
        case 134217728:
        case 268435456:
        case 536870912:
        case 1073741824:
          return -1;
        default:
          return -1;
      }
    }
    function Gu(e, n) {
      for (var t = e.suspendedLanes, r = e.pingedLanes, a = e.expirationTimes, l = e.pendingLanes; 0 < l; ) {
        var s = 31 - mn(l), p = 1 << s, w = a[s];
        w === -1 ? ((p & t) === 0 || (p & r) !== 0) && (a[s] = Ju(p, n)) : w <= n && (e.expiredLanes |= p), l &= ~p;
      }
    }
    function _a(e) {
      return e = e.pendingLanes & -1073741825, e !== 0 ? e : e & 1073741824 ? 1073741824 : 0;
    }
    function Ta(e) {
      for (var n = [], t = 0; 31 > t; t++) n.push(e);
      return n;
    }
    function Ft(e, n, t) {
      e.pendingLanes |= n, n !== 536870912 && (e.suspendedLanes = 0, e.pingedLanes = 0), e = e.eventTimes, n = 31 - mn(n), e[n] = t;
    }
    function Zu(e, n) {
      var t = e.pendingLanes & ~n;
      e.pendingLanes = n, e.suspendedLanes = 0, e.pingedLanes = 0, e.expiredLanes &= n, e.mutableReadLanes &= n, e.entangledLanes &= n, n = e.entanglements;
      var r = e.eventTimes;
      for (e = e.expirationTimes; 0 < t; ) {
        var a = 31 - mn(t), l = 1 << a;
        n[a] = 0, r[a] = -1, e[a] = -1, t &= ~l;
      }
    }
    function La(e, n) {
      var t = e.entangledLanes |= n;
      for (e = e.entanglements; t; ) {
        var r = 31 - mn(t), a = 1 << r;
        a & n | e[r] & n && (e[r] |= n), t &= ~a;
      }
    }
    var ue = 0;
    function ni(e) {
      return e &= -e, 1 < e ? 4 < e ? (e & 268435455) !== 0 ? 16 : 536870912 : 4 : 1;
    }
    var ja = y.unstable_scheduleCallback, ti = y.unstable_cancelCallback, Ku = y.unstable_shouldYield, es = y.unstable_requestPaint, ze = y.unstable_now, Ma = y.unstable_ImmediatePriority, ns = y.unstable_UserBlockingPriority, Ra = y.unstable_NormalPriority, ts = y.unstable_IdlePriority, wr = null, bn = null;
    function rs(e) {
      if (bn && typeof bn.onCommitFiberRoot == "function") try {
        bn.onCommitFiberRoot(wr, e, void 0, (e.current.flags & 128) === 128);
      } catch {
      }
    }
    function as(e, n) {
      return e === n && (e !== 0 || 1 / e === 1 / n) || e !== e && n !== n;
    }
    var yn = typeof Object.is == "function" ? Object.is : as, xn = null, Pr = !1, Ia = !1;
    function ri(e) {
      xn === null ? xn = [e] : xn.push(e);
    }
    function ls(e) {
      Pr = !0, ri(e);
    }
    function Sn() {
      if (!Ia && xn !== null) {
        Ia = !0;
        var e = 0, n = ue;
        try {
          var t = xn;
          for (ue = 1; e < t.length; e++) {
            var r = t[e];
            do
              r = r(!0);
            while (r !== null);
          }
          xn = null, Pr = !1;
        } catch (a) {
          throw xn !== null && (xn = xn.slice(e + 1)), ja(Ma, Sn), a;
        } finally {
          ue = n, Ia = !1;
        }
      }
      return null;
    }
    var is = P.ReactCurrentBatchConfig;
    function xr(e, n) {
      if (yn(e, n)) return !0;
      if (typeof e != "object" || e === null || typeof n != "object" || n === null) return !1;
      var t = Object.keys(e), r = Object.keys(n);
      if (t.length !== r.length) return !1;
      for (r = 0; r < t.length; r++) {
        var a = t[r];
        if (!qu.call(n, a) || !yn(e[a], n[a])) return !1;
      }
      return !0;
    }
    function os(e) {
      switch (e.tag) {
        case 5:
          return Ot(e.type);
        case 16:
          return Ot("Lazy");
        case 13:
          return Ot("Suspense");
        case 19:
          return Ot("SuspenseList");
        case 0:
        case 2:
        case 15:
          return e = za(e.type, !1), e;
        case 11:
          return e = za(e.type.render, !1), e;
        case 1:
          return e = za(e.type, !0), e;
        default:
          return "";
      }
    }
    function gn(e, n) {
      if (e && e.defaultProps) {
        n = S({}, n), e = e.defaultProps;
        for (var t in e) n[t] === void 0 && (n[t] = e[t]);
        return n;
      }
      return n;
    }
    var Cr = In(null), zr = null, ft = null, Da = null;
    function Oa() {
      Da = ft = zr = null;
    }
    function ai(e, n, t) {
      ot ? (he(Cr, n._currentValue), n._currentValue = t) : (he(Cr, n._currentValue2), n._currentValue2 = t);
    }
    function Aa(e) {
      var n = Cr.current;
      me(Cr), ot ? e._currentValue = n : e._currentValue2 = n;
    }
    function Fa(e, n, t) {
      for (; e !== null; ) {
        var r = e.alternate;
        if ((e.childLanes & n) !== n ? (e.childLanes |= n, r !== null && (r.childLanes |= n)) : r !== null && (r.childLanes & n) !== n && (r.childLanes |= n), e === t) break;
        e = e.return;
      }
    }
    function dt(e, n) {
      zr = e, Da = ft = null, e = e.dependencies, e !== null && e.firstContext !== null && ((e.lanes & n) !== 0 && (Ke = !0), e.firstContext = null);
    }
    function ln(e) {
      var n = ot ? e._currentValue : e._currentValue2;
      if (Da !== e) if (e = { context: e, memoizedValue: n, next: null }, ft === null) {
        if (zr === null) throw Error(f(308));
        ft = e, zr.dependencies = { lanes: 0, firstContext: e };
      } else ft = ft.next = e;
      return n;
    }
    var En = null, On = !1;
    function Ha(e) {
      e.updateQueue = { baseState: e.memoizedState, firstBaseUpdate: null, lastBaseUpdate: null, shared: { pending: null, interleaved: null, lanes: 0 }, effects: null };
    }
    function li(e, n) {
      e = e.updateQueue, n.updateQueue === e && (n.updateQueue = { baseState: e.baseState, firstBaseUpdate: e.firstBaseUpdate, lastBaseUpdate: e.lastBaseUpdate, shared: e.shared, effects: e.effects });
    }
    function Cn(e, n) {
      return { eventTime: e, lane: n, tag: 0, payload: null, callback: null, next: null };
    }
    function An(e, n) {
      var t = e.updateQueue;
      t !== null && (t = t.shared, we !== null && (e.mode & 1) !== 0 && (te & 2) === 0 ? (e = t.interleaved, e === null ? (n.next = n, En === null ? En = [t] : En.push(t)) : (n.next = e.next, e.next = n), t.interleaved = n) : (e = t.pending, e === null ? n.next = n : (n.next = e.next, e.next = n), t.pending = n));
    }
    function Nr(e, n, t) {
      if (n = n.updateQueue, n !== null && (n = n.shared, (t & 4194240) !== 0)) {
        var r = n.lanes;
        r &= e.pendingLanes, t |= r, n.lanes = t, La(e, t);
      }
    }
    function ii(e, n) {
      var t = e.updateQueue, r = e.alternate;
      if (r !== null && (r = r.updateQueue, t === r)) {
        var a = null, l = null;
        if (t = t.firstBaseUpdate, t !== null) {
          do {
            var s = { eventTime: t.eventTime, lane: t.lane, tag: t.tag, payload: t.payload, callback: t.callback, next: null };
            l === null ? a = l = s : l = l.next = s, t = t.next;
          } while (t !== null);
          l === null ? a = l = n : l = l.next = n;
        } else a = l = n;
        t = { baseState: r.baseState, firstBaseUpdate: a, lastBaseUpdate: l, shared: r.shared, effects: r.effects }, e.updateQueue = t;
        return;
      }
      e = t.lastBaseUpdate, e === null ? t.firstBaseUpdate = n : e.next = n, t.lastBaseUpdate = n;
    }
    function _r(e, n, t, r) {
      var a = e.updateQueue;
      On = !1;
      var l = a.firstBaseUpdate, s = a.lastBaseUpdate, p = a.shared.pending;
      if (p !== null) {
        a.shared.pending = null;
        var w = p, j = w.next;
        w.next = null, s === null ? l = j : s.next = j, s = w;
        var H = e.alternate;
        H !== null && (H = H.updateQueue, p = H.lastBaseUpdate, p !== s && (p === null ? H.firstBaseUpdate = j : p.next = j, H.lastBaseUpdate = w));
      }
      if (l !== null) {
        var K = a.baseState;
        s = 0, H = j = w = null, p = l;
        do {
          var X = p.lane, de = p.eventTime;
          if ((r & X) === X) {
            H !== null && (H = H.next = {
              eventTime: de,
              lane: 0,
              tag: p.tag,
              payload: p.payload,
              callback: p.callback,
              next: null
            });
            e: {
              var B = e, Oe = p;
              switch (X = n, de = t, Oe.tag) {
                case 1:
                  if (B = Oe.payload, typeof B == "function") {
                    K = B.call(de, K, X);
                    break e;
                  }
                  K = B;
                  break e;
                case 3:
                  B.flags = B.flags & -65537 | 128;
                case 0:
                  if (B = Oe.payload, X = typeof B == "function" ? B.call(de, K, X) : B, X == null) break e;
                  K = S({}, K, X);
                  break e;
                case 2:
                  On = !0;
              }
            }
            p.callback !== null && p.lane !== 0 && (e.flags |= 64, X = a.effects, X === null ? a.effects = [p] : X.push(p));
          } else de = { eventTime: de, lane: X, tag: p.tag, payload: p.payload, callback: p.callback, next: null }, H === null ? (j = H = de, w = K) : H = H.next = de, s |= X;
          if (p = p.next, p === null) {
            if (p = a.shared.pending, p === null) break;
            X = p, p = X.next, X.next = null, a.lastBaseUpdate = X, a.shared.pending = null;
          }
        } while (!0);
        if (H === null && (w = K), a.baseState = w, a.firstBaseUpdate = j, a.lastBaseUpdate = H, n = a.shared.interleaved, n !== null) {
          a = n;
          do
            s |= a.lane, a = a.next;
          while (a !== n);
        } else l === null && (a.shared.lanes = 0);
        Et |= s, e.lanes = s, e.memoizedState = K;
      }
    }
    function oi(e, n, t) {
      if (e = n.effects, n.effects = null, e !== null) for (n = 0; n < e.length; n++) {
        var r = e[n], a = r.callback;
        if (a !== null) {
          if (r.callback = null, r = t, typeof a != "function") throw Error(f(191, a));
          a.call(r);
        }
      }
    }
    var ui = new i.Component().refs;
    function Qa(e, n, t, r) {
      n = e.memoizedState, t = t(r, n), t = t == null ? n : S({}, n, t), e.memoizedState = t, e.lanes === 0 && (e.updateQueue.baseState = t);
    }
    var Tr = { isMounted: function(e) {
      return (e = e._reactInternals) ? fe(e) === e : !1;
    }, enqueueSetState: function(e, n, t) {
      e = e._reactInternals;
      var r = Qe(), a = Qn(e), l = Cn(r, a);
      l.payload = n, t != null && (l.callback = t), An(e, l), n = fn(e, a, r), n !== null && Nr(n, e, a);
    }, enqueueReplaceState: function(e, n, t) {
      e = e._reactInternals;
      var r = Qe(), a = Qn(e), l = Cn(r, a);
      l.tag = 1, l.payload = n, t != null && (l.callback = t), An(e, l), n = fn(e, a, r), n !== null && Nr(n, e, a);
    }, enqueueForceUpdate: function(e, n) {
      e = e._reactInternals;
      var t = Qe(), r = Qn(e), a = Cn(
        t,
        r
      );
      a.tag = 2, n != null && (a.callback = n), An(e, a), n = fn(e, r, t), n !== null && Nr(n, e, r);
    } };
    function si(e, n, t, r, a, l, s) {
      return e = e.stateNode, typeof e.shouldComponentUpdate == "function" ? e.shouldComponentUpdate(r, l, s) : n.prototype && n.prototype.isPureReactComponent ? !xr(t, r) || !xr(a, l) : !0;
    }
    function ci(e, n, t) {
      var r = !1, a = Dn, l = n.contextType;
      return typeof l == "object" && l !== null ? l = ln(l) : (a = $e(n) ? Jn : Me.current, r = n.contextTypes, l = (r = r != null) ? ct(e, a) : Dn), n = new n(t, l), e.memoizedState = n.state !== null && n.state !== void 0 ? n.state : null, n.updater = Tr, e.stateNode = n, n._reactInternals = e, r && (e = e.stateNode, e.__reactInternalMemoizedUnmaskedChildContext = a, e.__reactInternalMemoizedMaskedChildContext = l), n;
    }
    function fi(e, n, t, r) {
      e = n.state, typeof n.componentWillReceiveProps == "function" && n.componentWillReceiveProps(t, r), typeof n.UNSAFE_componentWillReceiveProps == "function" && n.UNSAFE_componentWillReceiveProps(t, r), n.state !== e && Tr.enqueueReplaceState(n, n.state, null);
    }
    function Wa(e, n, t, r) {
      var a = e.stateNode;
      a.props = t, a.state = e.memoizedState, a.refs = ui, Ha(e);
      var l = n.contextType;
      typeof l == "object" && l !== null ? a.context = ln(l) : (l = $e(n) ? Jn : Me.current, a.context = ct(e, l)), a.state = e.memoizedState, l = n.getDerivedStateFromProps, typeof l == "function" && (Qa(e, n, l, t), a.state = e.memoizedState), typeof n.getDerivedStateFromProps == "function" || typeof a.getSnapshotBeforeUpdate == "function" || typeof a.UNSAFE_componentWillMount != "function" && typeof a.componentWillMount != "function" || (n = a.state, typeof a.componentWillMount == "function" && a.componentWillMount(), typeof a.UNSAFE_componentWillMount == "function" && a.UNSAFE_componentWillMount(), n !== a.state && Tr.enqueueReplaceState(a, a.state, null), _r(e, t, a, r), a.state = e.memoizedState), typeof a.componentDidMount == "function" && (e.flags |= 4194308);
    }
    var pt = [], ht = 0, Lr = null, jr = 0, on = [], un = 0, Gn = null, zn = 1, Nn = "";
    function Zn(e, n) {
      pt[ht++] = jr, pt[ht++] = Lr, Lr = e, jr = n;
    }
    function di(e, n, t) {
      on[un++] = zn, on[un++] = Nn, on[un++] = Gn, Gn = e;
      var r = zn;
      e = Nn;
      var a = 32 - mn(r) - 1;
      r &= ~(1 << a), t += 1;
      var l = 32 - mn(n) + a;
      if (30 < l) {
        var s = a - a % 5;
        l = (r & (1 << s) - 1).toString(32), r >>= s, a -= s, zn = 1 << 32 - mn(n) + a | t << a | r, Nn = l + e;
      } else zn = 1 << l | t << a | r, Nn = e;
    }
    function Ua(e) {
      e.return !== null && (Zn(e, 1), di(e, 1, 0));
    }
    function Ya(e) {
      for (; e === Lr; ) Lr = pt[--ht], pt[ht] = null, jr = pt[--ht], pt[ht] = null;
      for (; e === Gn; ) Gn = on[--un], on[un] = null, Nn = on[--un], on[un] = null, zn = on[--un], on[un] = null;
    }
    var Ge = null, Ze = null, ve = !1, Ht = !1, vn = null;
    function pi(e, n) {
      var t = dn(5, null, null, 0);
      t.elementType = "DELETED", t.stateNode = n, t.return = e, n = e.deletions, n === null ? (e.deletions = [t], e.flags |= 16) : n.push(t);
    }
    function hi(e, n) {
      switch (e.tag) {
        case 5:
          return n = _u(n, e.type, e.pendingProps), n !== null ? (e.stateNode = n, Ge = e, Ze = Mu(n), !0) : !1;
        case 6:
          return n = Tu(n, e.pendingProps), n !== null ? (e.stateNode = n, Ge = e, Ze = null, !0) : !1;
        case 13:
          if (n = Lu(n), n !== null) {
            var t = Gn !== null ? { id: zn, overflow: Nn } : null;
            return e.memoizedState = { dehydrated: n, treeContext: t, retryLane: 1073741824 }, t = dn(18, null, null, 0), t.stateNode = n, t.return = e, e.child = t, Ge = e, Ze = null, !0;
          }
          return !1;
        default:
          return !1;
      }
    }
    function $a(e) {
      return (e.mode & 1) !== 0 && (e.flags & 128) === 0;
    }
    function qa(e) {
      if (ve) {
        var n = Ze;
        if (n) {
          var t = n;
          if (!hi(e, n)) {
            if ($a(e)) throw Error(f(418));
            n = Dt(t);
            var r = Ge;
            n && hi(e, n) ? pi(r, t) : (e.flags = e.flags & -4097 | 2, ve = !1, Ge = e);
          }
        } else {
          if ($a(e)) throw Error(f(418));
          e.flags = e.flags & -4097 | 2, ve = !1, Ge = e;
        }
      }
    }
    function mi(e) {
      for (e = e.return; e !== null && e.tag !== 5 && e.tag !== 3 && e.tag !== 13; ) e = e.return;
      Ge = e;
    }
    function Qt(e) {
      if (!je || e !== Ge) return !1;
      if (!ve) return mi(e), ve = !0, !1;
      if (e.tag !== 3 && (e.tag !== 5 || Uu(e.type) && !Ce(e.type, e.memoizedProps))) {
        var n = Ze;
        if (n) {
          if ($a(e)) {
            for (e = Ze; e; ) e = Dt(e);
            throw Error(f(418));
          }
          for (; n; ) pi(e, n), n = Dt(n);
        }
      }
      if (mi(e), e.tag === 13) {
        if (!je) throw Error(f(316));
        if (e = e.memoizedState, e = e !== null ? e.dehydrated : null, !e) throw Error(f(317));
        Ze = Fu(e);
      } else Ze = Ge ? Dt(e.stateNode) : null;
      return !0;
    }
    function mt() {
      je && (Ze = Ge = null, Ht = ve = !1);
    }
    function Ba(e) {
      vn === null ? vn = [e] : vn.push(e);
    }
    function Wt(e, n, t) {
      if (e = t.ref, e !== null && typeof e != "function" && typeof e != "object") {
        if (t._owner) {
          if (t = t._owner, t) {
            if (t.tag !== 1) throw Error(f(309));
            var r = t.stateNode;
          }
          if (!r) throw Error(f(147, e));
          var a = r, l = "" + e;
          return n !== null && n.ref !== null && typeof n.ref == "function" && n.ref._stringRef === l ? n.ref : (n = function(s) {
            var p = a.refs;
            p === ui && (p = a.refs = {}), s === null ? delete p[l] : p[l] = s;
          }, n._stringRef = l, n);
        }
        if (typeof e != "string") throw Error(f(284));
        if (!t._owner) throw Error(f(290, e));
      }
      return e;
    }
    function Mr(e, n) {
      throw e = Object.prototype.toString.call(n), Error(f(31, e === "[object Object]" ? "object with keys {" + Object.keys(n).join(", ") + "}" : e));
    }
    function gi(e) {
      var n = e._init;
      return n(e._payload);
    }
    function vi(e) {
      function n(b, h) {
        if (e) {
          var E = b.deletions;
          E === null ? (b.deletions = [h], b.flags |= 16) : E.push(h);
        }
      }
      function t(b, h) {
        if (!e) return null;
        for (; h !== null; ) n(b, h), h = h.sibling;
        return null;
      }
      function r(b, h) {
        for (b = /* @__PURE__ */ new Map(); h !== null; ) h.key !== null ? b.set(h.key, h) : b.set(h.index, h), h = h.sibling;
        return b;
      }
      function a(b, h) {
        return b = Un(b, h), b.index = 0, b.sibling = null, b;
      }
      function l(b, h, E) {
        return b.index = E, e ? (E = b.alternate, E !== null ? (E = E.index, E < h ? (b.flags |= 2, h) : E) : (b.flags |= 2, h)) : (b.flags |= 1048576, h);
      }
      function s(b) {
        return e && b.alternate === null && (b.flags |= 2), b;
      }
      function p(b, h, E, A) {
        return h === null || h.tag !== 6 ? (h = _l(E, b.mode, A), h.return = b, h) : (h = a(h, E), h.return = b, h);
      }
      function w(b, h, E, A) {
        var V = E.type;
        return V === c ? H(b, h, E.props.children, A, E.key) : h !== null && (h.elementType === V || typeof V == "object" && V !== null && V.$$typeof === _ && gi(V) === h.type) ? (A = a(h, E.props), A.ref = Wt(b, h, E), A.return = b, A) : (A = ca(E.type, E.key, E.props, null, b.mode, A), A.ref = Wt(b, h, E), A.return = b, A);
      }
      function j(b, h, E, A) {
        return h === null || h.tag !== 4 || h.stateNode.containerInfo !== E.containerInfo || h.stateNode.implementation !== E.implementation ? (h = Tl(E, b.mode, A), h.return = b, h) : (h = a(h, E.children || []), h.return = b, h);
      }
      function H(b, h, E, A, V) {
        return h === null || h.tag !== 7 ? (h = lt(E, b.mode, A, V), h.return = b, h) : (h = a(h, E), h.return = b, h);
      }
      function K(b, h, E) {
        if (typeof h == "string" && h !== "" || typeof h == "number") return h = _l("" + h, b.mode, E), h.return = b, h;
        if (typeof h == "object" && h !== null) {
          switch (h.$$typeof) {
            case z:
              return E = ca(h.type, h.key, h.props, null, b.mode, E), E.ref = Wt(b, null, h), E.return = b, E;
            case v:
              return h = Tl(h, b.mode, E), h.return = b, h;
            case _:
              var A = h._init;
              return K(b, A(h._payload), E);
          }
          if (Ae(h) || Y(h)) return h = lt(h, b.mode, E, null), h.return = b, h;
          Mr(b, h);
        }
        return null;
      }
      function X(b, h, E, A) {
        var V = h !== null ? h.key : null;
        if (typeof E == "string" && E !== "" || typeof E == "number") return V !== null ? null : p(b, h, "" + E, A);
        if (typeof E == "object" && E !== null) {
          switch (E.$$typeof) {
            case z:
              return E.key === V ? w(b, h, E, A) : null;
            case v:
              return E.key === V ? j(b, h, E, A) : null;
            case _:
              return V = E._init, X(
                b,
                h,
                V(E._payload),
                A
              );
          }
          if (Ae(E) || Y(E)) return V !== null ? null : H(b, h, E, A, null);
          Mr(b, E);
        }
        return null;
      }
      function de(b, h, E, A, V) {
        if (typeof A == "string" && A !== "" || typeof A == "number") return b = b.get(E) || null, p(h, b, "" + A, V);
        if (typeof A == "object" && A !== null) {
          switch (A.$$typeof) {
            case z:
              return b = b.get(A.key === null ? E : A.key) || null, w(h, b, A, V);
            case v:
              return b = b.get(A.key === null ? E : A.key) || null, j(h, b, A, V);
            case _:
              var ne = A._init;
              return de(b, h, E, ne(A._payload), V);
          }
          if (Ae(A) || Y(A)) return b = b.get(E) || null, H(h, b, A, V, null);
          Mr(h, A);
        }
        return null;
      }
      function B(b, h, E, A) {
        for (var V = null, ne = null, ee = h, se = h = 0, _e = null; ee !== null && se < E.length; se++) {
          ee.index > se ? (_e = ee, ee = null) : _e = ee.sibling;
          var ce = X(b, ee, E[se], A);
          if (ce === null) {
            ee === null && (ee = _e);
            break;
          }
          e && ee && ce.alternate === null && n(b, ee), h = l(ce, h, se), ne === null ? V = ce : ne.sibling = ce, ne = ce, ee = _e;
        }
        if (se === E.length) return t(b, ee), ve && Zn(b, se), V;
        if (ee === null) {
          for (; se < E.length; se++) ee = K(b, E[se], A), ee !== null && (h = l(ee, h, se), ne === null ? V = ee : ne.sibling = ee, ne = ee);
          return ve && Zn(b, se), V;
        }
        for (ee = r(b, ee); se < E.length; se++) _e = de(ee, b, se, E[se], A), _e !== null && (e && _e.alternate !== null && ee.delete(_e.key === null ? se : _e.key), h = l(_e, h, se), ne === null ? V = _e : ne.sibling = _e, ne = _e);
        return e && ee.forEach(function(Yn) {
          return n(b, Yn);
        }), ve && Zn(b, se), V;
      }
      function Oe(b, h, E, A) {
        var V = Y(E);
        if (typeof V != "function") throw Error(f(150));
        if (E = V.call(E), E == null) throw Error(f(151));
        for (var ne = V = null, ee = h, se = h = 0, _e = null, ce = E.next(); ee !== null && !ce.done; se++, ce = E.next()) {
          ee.index > se ? (_e = ee, ee = null) : _e = ee.sibling;
          var Yn = X(b, ee, ce.value, A);
          if (Yn === null) {
            ee === null && (ee = _e);
            break;
          }
          e && ee && Yn.alternate === null && n(b, ee), h = l(Yn, h, se), ne === null ? V = Yn : ne.sibling = Yn, ne = Yn, ee = _e;
        }
        if (ce.done) return t(
          b,
          ee
        ), ve && Zn(b, se), V;
        if (ee === null) {
          for (; !ce.done; se++, ce = E.next()) ce = K(b, ce.value, A), ce !== null && (h = l(ce, h, se), ne === null ? V = ce : ne.sibling = ce, ne = ce);
          return ve && Zn(b, se), V;
        }
        for (ee = r(b, ee); !ce.done; se++, ce = E.next()) ce = de(ee, b, se, ce.value, A), ce !== null && (e && ce.alternate !== null && ee.delete(ce.key === null ? se : ce.key), h = l(ce, h, se), ne === null ? V = ce : ne.sibling = ce, ne = ce);
        return e && ee.forEach(function(Os) {
          return n(b, Os);
        }), ve && Zn(b, se), V;
      }
      function pn(b, h, E, A) {
        if (typeof E == "object" && E !== null && E.type === c && E.key === null && (E = E.props.children), typeof E == "object" && E !== null) {
          switch (E.$$typeof) {
            case z:
              e: {
                for (var V = E.key, ne = h; ne !== null; ) {
                  if (ne.key === V) {
                    if (V = E.type, V === c) {
                      if (ne.tag === 7) {
                        t(b, ne.sibling), h = a(ne, E.props.children), h.return = b, b = h;
                        break e;
                      }
                    } else if (ne.elementType === V || typeof V == "object" && V !== null && V.$$typeof === _ && gi(V) === ne.type) {
                      t(b, ne.sibling), h = a(ne, E.props), h.ref = Wt(b, ne, E), h.return = b, b = h;
                      break e;
                    }
                    t(b, ne);
                    break;
                  } else n(b, ne);
                  ne = ne.sibling;
                }
                E.type === c ? (h = lt(E.props.children, b.mode, A, E.key), h.return = b, b = h) : (A = ca(E.type, E.key, E.props, null, b.mode, A), A.ref = Wt(b, h, E), A.return = b, b = A);
              }
              return s(b);
            case v:
              e: {
                for (ne = E.key; h !== null; ) {
                  if (h.key === ne) if (h.tag === 4 && h.stateNode.containerInfo === E.containerInfo && h.stateNode.implementation === E.implementation) {
                    t(b, h.sibling), h = a(h, E.children || []), h.return = b, b = h;
                    break e;
                  } else {
                    t(b, h);
                    break;
                  }
                  else n(b, h);
                  h = h.sibling;
                }
                h = Tl(E, b.mode, A), h.return = b, b = h;
              }
              return s(b);
            case _:
              return ne = E._init, pn(b, h, ne(E._payload), A);
          }
          if (Ae(E)) return B(b, h, E, A);
          if (Y(E)) return Oe(b, h, E, A);
          Mr(b, E);
        }
        return typeof E == "string" && E !== "" || typeof E == "number" ? (E = "" + E, h !== null && h.tag === 6 ? (t(b, h.sibling), h = a(h, E), h.return = b, b = h) : (t(b, h), h = _l(E, b.mode, A), h.return = b, b = h), s(b)) : t(b, h);
      }
      return pn;
    }
    var gt = vi(!0), bi = vi(!1), Ut = {}, sn = In(Ut), Yt = In(Ut), vt = In(Ut);
    function kn(e) {
      if (e === Ut) throw Error(f(174));
      return e;
    }
    function Va(e, n) {
      he(vt, n), he(Yt, e), he(sn, Ut), e = Xe(n), me(sn), he(sn, e);
    }
    function bt() {
      me(sn), me(Yt), me(vt);
    }
    function yi(e) {
      var n = kn(vt.current), t = kn(sn.current);
      n = ke(t, e.type, n), t !== n && (he(Yt, e), he(sn, n));
    }
    function Xa(e) {
      Yt.current === e && (me(sn), me(Yt));
    }
    var ye = In(0);
    function Rr(e) {
      for (var n = e; n !== null; ) {
        if (n.tag === 13) {
          var t = n.memoizedState;
          if (t !== null && (t = t.dehydrated, t === null || Jl(t) || Pa(t))) return n;
        } else if (n.tag === 19 && n.memoizedProps.revealOrder !== void 0) {
          if ((n.flags & 128) !== 0) return n;
        } else if (n.child !== null) {
          n.child.return = n, n = n.child;
          continue;
        }
        if (n === e) break;
        for (; n.sibling === null; ) {
          if (n.return === null || n.return === e) return null;
          n = n.return;
        }
        n.sibling.return = n.return, n = n.sibling;
      }
      return null;
    }
    var Ja = [];
    function Ga() {
      for (var e = 0; e < Ja.length; e++) {
        var n = Ja[e];
        ot ? n._workInProgressVersionPrimary = null : n._workInProgressVersionSecondary = null;
      }
      Ja.length = 0;
    }
    var Ir = P.ReactCurrentDispatcher, cn = P.ReactCurrentBatchConfig, yt = 0, Se = null, Re = null, Ne = null, Dr = !1, $t = !1, qt = 0, us = 0;
    function Ie() {
      throw Error(f(321));
    }
    function Za(e, n) {
      if (n === null) return !1;
      for (var t = 0; t < n.length && t < e.length; t++) if (!yn(e[t], n[t])) return !1;
      return !0;
    }
    function Ka(e, n, t, r, a, l) {
      if (yt = l, Se = n, n.memoizedState = null, n.updateQueue = null, n.lanes = 0, Ir.current = e === null || e.memoizedState === null ? ds : ps, e = t(r, a), $t) {
        l = 0;
        do {
          if ($t = !1, qt = 0, 25 <= l) throw Error(f(301));
          l += 1, Ne = Re = null, n.updateQueue = null, Ir.current = hs, e = t(r, a);
        } while ($t);
      }
      if (Ir.current = Qr, n = Re !== null && Re.next !== null, yt = 0, Ne = Re = Se = null, Dr = !1, n) throw Error(f(300));
      return e;
    }
    function el() {
      var e = qt !== 0;
      return qt = 0, e;
    }
    function _n() {
      var e = { memoizedState: null, baseState: null, baseQueue: null, queue: null, next: null };
      return Ne === null ? Se.memoizedState = Ne = e : Ne = Ne.next = e, Ne;
    }
    function wn() {
      if (Re === null) {
        var e = Se.alternate;
        e = e !== null ? e.memoizedState : null;
      } else e = Re.next;
      var n = Ne === null ? Se.memoizedState : Ne.next;
      if (n !== null) Ne = n, Re = e;
      else {
        if (e === null) throw Error(f(310));
        Re = e, e = { memoizedState: Re.memoizedState, baseState: Re.baseState, baseQueue: Re.baseQueue, queue: Re.queue, next: null }, Ne === null ? Se.memoizedState = Ne = e : Ne = Ne.next = e;
      }
      return Ne;
    }
    function Kn(e, n) {
      return typeof n == "function" ? n(e) : n;
    }
    function Or(e) {
      var n = wn(), t = n.queue;
      if (t === null) throw Error(f(311));
      t.lastRenderedReducer = e;
      var r = Re, a = r.baseQueue, l = t.pending;
      if (l !== null) {
        if (a !== null) {
          var s = a.next;
          a.next = l.next, l.next = s;
        }
        r.baseQueue = a = l, t.pending = null;
      }
      if (a !== null) {
        l = a.next, r = r.baseState;
        var p = s = null, w = null, j = l;
        do {
          var H = j.lane;
          if ((yt & H) === H) w !== null && (w = w.next = { lane: 0, action: j.action, hasEagerState: j.hasEagerState, eagerState: j.eagerState, next: null }), r = j.hasEagerState ? j.eagerState : e(r, j.action);
          else {
            var K = {
              lane: H,
              action: j.action,
              hasEagerState: j.hasEagerState,
              eagerState: j.eagerState,
              next: null
            };
            w === null ? (p = w = K, s = r) : w = w.next = K, Se.lanes |= H, Et |= H;
          }
          j = j.next;
        } while (j !== null && j !== l);
        w === null ? s = r : w.next = p, yn(r, n.memoizedState) || (Ke = !0), n.memoizedState = r, n.baseState = s, n.baseQueue = w, t.lastRenderedState = r;
      }
      if (e = t.interleaved, e !== null) {
        a = e;
        do
          l = a.lane, Se.lanes |= l, Et |= l, a = a.next;
        while (a !== e);
      } else a === null && (t.lanes = 0);
      return [n.memoizedState, t.dispatch];
    }
    function Ar(e) {
      var n = wn(), t = n.queue;
      if (t === null) throw Error(f(311));
      t.lastRenderedReducer = e;
      var r = t.dispatch, a = t.pending, l = n.memoizedState;
      if (a !== null) {
        t.pending = null;
        var s = a = a.next;
        do
          l = e(l, s.action), s = s.next;
        while (s !== a);
        yn(l, n.memoizedState) || (Ke = !0), n.memoizedState = l, n.baseQueue === null && (n.baseState = l), t.lastRenderedState = l;
      }
      return [l, r];
    }
    function Si() {
    }
    function Ei(e, n) {
      var t = Se, r = wn(), a = n(), l = !yn(r.memoizedState, a);
      if (l && (r.memoizedState = a, Ke = !0), r = r.queue, Vt(Pi.bind(null, t, r, e), [e]), r.getSnapshot !== n || l || Ne !== null && Ne.memoizedState.tag & 1) {
        if (t.flags |= 2048, Bt(9, wi.bind(null, t, r, a, n), void 0, null), we === null) throw Error(f(349));
        (yt & 30) !== 0 || ki(t, n, a);
      }
      return a;
    }
    function ki(e, n, t) {
      e.flags |= 16384, e = { getSnapshot: n, value: t }, n = Se.updateQueue, n === null ? (n = { lastEffect: null, stores: null }, Se.updateQueue = n, n.stores = [e]) : (t = n.stores, t === null ? n.stores = [e] : t.push(e));
    }
    function wi(e, n, t, r) {
      n.value = t, n.getSnapshot = r, xi(n) && fn(e, 1, -1);
    }
    function Pi(e, n, t) {
      return t(function() {
        xi(n) && fn(e, 1, -1);
      });
    }
    function xi(e) {
      var n = e.getSnapshot;
      e = e.value;
      try {
        var t = n();
        return !yn(e, t);
      } catch {
        return !0;
      }
    }
    function nl(e) {
      var n = _n();
      return typeof e == "function" && (e = e()), n.memoizedState = n.baseState = e, e = { pending: null, interleaved: null, lanes: 0, dispatch: null, lastRenderedReducer: Kn, lastRenderedState: e }, n.queue = e, e = e.dispatch = fs.bind(null, Se, e), [n.memoizedState, e];
    }
    function Bt(e, n, t, r) {
      return e = { tag: e, create: n, destroy: t, deps: r, next: null }, n = Se.updateQueue, n === null ? (n = { lastEffect: null, stores: null }, Se.updateQueue = n, n.lastEffect = e.next = e) : (t = n.lastEffect, t === null ? n.lastEffect = e.next = e : (r = t.next, t.next = e, e.next = r, n.lastEffect = e)), e;
    }
    function Ci() {
      return wn().memoizedState;
    }
    function Fr(e, n, t, r) {
      var a = _n();
      Se.flags |= e, a.memoizedState = Bt(1 | n, t, void 0, r === void 0 ? null : r);
    }
    function Hr(e, n, t, r) {
      var a = wn();
      r = r === void 0 ? null : r;
      var l = void 0;
      if (Re !== null) {
        var s = Re.memoizedState;
        if (l = s.destroy, r !== null && Za(r, s.deps)) {
          a.memoizedState = Bt(n, t, l, r);
          return;
        }
      }
      Se.flags |= e, a.memoizedState = Bt(1 | n, t, l, r);
    }
    function tl(e, n) {
      return Fr(8390656, 8, e, n);
    }
    function Vt(e, n) {
      return Hr(2048, 8, e, n);
    }
    function zi(e, n) {
      return Hr(4, 2, e, n);
    }
    function Ni(e, n) {
      return Hr(4, 4, e, n);
    }
    function _i(e, n) {
      if (typeof n == "function") return e = e(), n(e), function() {
        n(null);
      };
      if (n != null) return e = e(), n.current = e, function() {
        n.current = null;
      };
    }
    function Ti(e, n, t) {
      return t = t != null ? t.concat([e]) : null, Hr(4, 4, _i.bind(null, n, e), t);
    }
    function rl() {
    }
    function Li(e, n) {
      var t = wn();
      n = n === void 0 ? null : n;
      var r = t.memoizedState;
      return r !== null && n !== null && Za(n, r[1]) ? r[0] : (t.memoizedState = [e, n], e);
    }
    function ji(e, n) {
      var t = wn();
      n = n === void 0 ? null : n;
      var r = t.memoizedState;
      return r !== null && n !== null && Za(n, r[1]) ? r[0] : (e = e(), t.memoizedState = [e, n], e);
    }
    function ss(e, n) {
      var t = ue;
      ue = t !== 0 && 4 > t ? t : 4, e(!0);
      var r = cn.transition;
      cn.transition = {};
      try {
        e(!1), n();
      } finally {
        ue = t, cn.transition = r;
      }
    }
    function Mi() {
      return wn().memoizedState;
    }
    function cs(e, n, t) {
      var r = Qn(e);
      t = { lane: r, action: t, hasEagerState: !1, eagerState: null, next: null }, Ri(e) ? Ii(n, t) : (Di(e, n, t), t = Qe(), e = fn(e, r, t), e !== null && Oi(e, n, r));
    }
    function fs(e, n, t) {
      var r = Qn(e), a = { lane: r, action: t, hasEagerState: !1, eagerState: null, next: null };
      if (Ri(e)) Ii(n, a);
      else {
        Di(e, n, a);
        var l = e.alternate;
        if (e.lanes === 0 && (l === null || l.lanes === 0) && (l = n.lastRenderedReducer, l !== null)) try {
          var s = n.lastRenderedState, p = l(s, t);
          if (a.hasEagerState = !0, a.eagerState = p, yn(p, s)) return;
        } catch {
        }
        t = Qe(), e = fn(e, r, t), e !== null && Oi(e, n, r);
      }
    }
    function Ri(e) {
      var n = e.alternate;
      return e === Se || n !== null && n === Se;
    }
    function Ii(e, n) {
      $t = Dr = !0;
      var t = e.pending;
      t === null ? n.next = n : (n.next = t.next, t.next = n), e.pending = n;
    }
    function Di(e, n, t) {
      we !== null && (e.mode & 1) !== 0 && (te & 2) === 0 ? (e = n.interleaved, e === null ? (t.next = t, En === null ? En = [n] : En.push(n)) : (t.next = e.next, e.next = t), n.interleaved = t) : (e = n.pending, e === null ? t.next = t : (t.next = e.next, e.next = t), n.pending = t);
    }
    function Oi(e, n, t) {
      if ((t & 4194240) !== 0) {
        var r = n.lanes;
        r &= e.pendingLanes, t |= r, n.lanes = t, La(e, t);
      }
    }
    var Qr = { readContext: ln, useCallback: Ie, useContext: Ie, useEffect: Ie, useImperativeHandle: Ie, useInsertionEffect: Ie, useLayoutEffect: Ie, useMemo: Ie, useReducer: Ie, useRef: Ie, useState: Ie, useDebugValue: Ie, useDeferredValue: Ie, useTransition: Ie, useMutableSource: Ie, useSyncExternalStore: Ie, useId: Ie, unstable_isNewReconciler: !1 }, ds = { readContext: ln, useCallback: function(e, n) {
      return _n().memoizedState = [e, n === void 0 ? null : n], e;
    }, useContext: ln, useEffect: tl, useImperativeHandle: function(e, n, t) {
      return t = t != null ? t.concat([e]) : null, Fr(
        4194308,
        4,
        _i.bind(null, n, e),
        t
      );
    }, useLayoutEffect: function(e, n) {
      return Fr(4194308, 4, e, n);
    }, useInsertionEffect: function(e, n) {
      return Fr(4, 2, e, n);
    }, useMemo: function(e, n) {
      var t = _n();
      return n = n === void 0 ? null : n, e = e(), t.memoizedState = [e, n], e;
    }, useReducer: function(e, n, t) {
      var r = _n();
      return n = t !== void 0 ? t(n) : n, r.memoizedState = r.baseState = n, e = { pending: null, interleaved: null, lanes: 0, dispatch: null, lastRenderedReducer: e, lastRenderedState: n }, r.queue = e, e = e.dispatch = cs.bind(null, Se, e), [r.memoizedState, e];
    }, useRef: function(e) {
      var n = _n();
      return e = { current: e }, n.memoizedState = e;
    }, useState: nl, useDebugValue: rl, useDeferredValue: function(e) {
      var n = nl(e), t = n[0], r = n[1];
      return tl(function() {
        var a = cn.transition;
        cn.transition = {};
        try {
          r(e);
        } finally {
          cn.transition = a;
        }
      }, [e]), t;
    }, useTransition: function() {
      var e = nl(!1), n = e[0];
      return e = ss.bind(null, e[1]), _n().memoizedState = e, [n, e];
    }, useMutableSource: function() {
    }, useSyncExternalStore: function(e, n, t) {
      var r = Se, a = _n();
      if (ve) {
        if (t === void 0) throw Error(f(407));
        t = t();
      } else {
        if (t = n(), we === null) throw Error(f(349));
        (yt & 30) !== 0 || ki(r, n, t);
      }
      a.memoizedState = t;
      var l = { value: t, getSnapshot: n };
      return a.queue = l, tl(Pi.bind(null, r, l, e), [e]), r.flags |= 2048, Bt(9, wi.bind(null, r, l, t, n), void 0, null), t;
    }, useId: function() {
      var e = _n(), n = we.identifierPrefix;
      if (ve) {
        var t = Nn, r = zn;
        t = (r & ~(1 << 32 - mn(r) - 1)).toString(32) + t, n = ":" + n + "R" + t, t = qt++, 0 < t && (n += "H" + t.toString(32)), n += ":";
      } else t = us++, n = ":" + n + "r" + t.toString(32) + ":";
      return e.memoizedState = n;
    }, unstable_isNewReconciler: !1 }, ps = {
      readContext: ln,
      useCallback: Li,
      useContext: ln,
      useEffect: Vt,
      useImperativeHandle: Ti,
      useInsertionEffect: zi,
      useLayoutEffect: Ni,
      useMemo: ji,
      useReducer: Or,
      useRef: Ci,
      useState: function() {
        return Or(Kn);
      },
      useDebugValue: rl,
      useDeferredValue: function(e) {
        var n = Or(Kn), t = n[0], r = n[1];
        return Vt(function() {
          var a = cn.transition;
          cn.transition = {};
          try {
            r(e);
          } finally {
            cn.transition = a;
          }
        }, [e]), t;
      },
      useTransition: function() {
        var e = Or(Kn)[0], n = wn().memoizedState;
        return [e, n];
      },
      useMutableSource: Si,
      useSyncExternalStore: Ei,
      useId: Mi,
      unstable_isNewReconciler: !1
    }, hs = {
      readContext: ln,
      useCallback: Li,
      useContext: ln,
      useEffect: Vt,
      useImperativeHandle: Ti,
      useInsertionEffect: zi,
      useLayoutEffect: Ni,
      useMemo: ji,
      useReducer: Ar,
      useRef: Ci,
      useState: function() {
        return Ar(Kn);
      },
      useDebugValue: rl,
      useDeferredValue: function(e) {
        var n = Ar(Kn), t = n[0], r = n[1];
        return Vt(function() {
          var a = cn.transition;
          cn.transition = {};
          try {
            r(e);
          } finally {
            cn.transition = a;
          }
        }, [e]), t;
      },
      useTransition: function() {
        var e = Ar(Kn)[0], n = wn().memoizedState;
        return [e, n];
      },
      useMutableSource: Si,
      useSyncExternalStore: Ei,
      useId: Mi,
      unstable_isNewReconciler: !1
    };
    function al(e, n) {
      try {
        var t = "", r = n;
        do
          t += os(r), r = r.return;
        while (r);
        var a = t;
      } catch (l) {
        a = `
Error generating stack: ` + l.message + `
` + l.stack;
      }
      return { value: e, source: n, stack: a };
    }
    function ll(e, n) {
      try {
        console.error(n.value);
      } catch (t) {
        setTimeout(function() {
          throw t;
        });
      }
    }
    var ms = typeof WeakMap == "function" ? WeakMap : Map;
    function Ai(e, n, t) {
      t = Cn(-1, t), t.tag = 3, t.payload = { element: null };
      var r = n.value;
      return t.callback = function() {
        ra || (ra = !0, kl = r), ll(e, n);
      }, t;
    }
    function Fi(e, n, t) {
      t = Cn(-1, t), t.tag = 3;
      var r = e.type.getDerivedStateFromError;
      if (typeof r == "function") {
        var a = n.value;
        t.payload = function() {
          return r(a);
        }, t.callback = function() {
          ll(e, n);
        };
      }
      var l = e.stateNode;
      return l !== null && typeof l.componentDidCatch == "function" && (t.callback = function() {
        ll(e, n), typeof r != "function" && (Fn === null ? Fn = /* @__PURE__ */ new Set([this]) : Fn.add(this));
        var s = n.stack;
        this.componentDidCatch(n.value, { componentStack: s !== null ? s : "" });
      }), t;
    }
    function Hi(e, n, t) {
      var r = e.pingCache;
      if (r === null) {
        r = e.pingCache = new ms();
        var a = /* @__PURE__ */ new Set();
        r.set(n, a);
      } else a = r.get(n), a === void 0 && (a = /* @__PURE__ */ new Set(), r.set(n, a));
      a.has(t) || (a.add(t), e = _s.bind(null, e, n, t), n.then(e, e));
    }
    function Qi(e) {
      do {
        var n;
        if ((n = e.tag === 13) && (n = e.memoizedState, n = n !== null ? n.dehydrated !== null : !0), n) return e;
        e = e.return;
      } while (e !== null);
      return null;
    }
    function Wi(e, n, t, r, a) {
      return (e.mode & 1) === 0 ? (e === n ? e.flags |= 65536 : (e.flags |= 128, t.flags |= 131072, t.flags &= -52805, t.tag === 1 && (t.alternate === null ? t.tag = 17 : (n = Cn(-1, 1), n.tag = 2, An(t, n))), t.lanes |= 1), e) : (e.flags |= 65536, e.lanes = a, e);
    }
    function Pn(e) {
      e.flags |= 4;
    }
    function Ui(e, n) {
      if (e !== null && e.child === n.child) return !0;
      if ((n.flags & 16) !== 0) return !1;
      for (e = n.child; e !== null; ) {
        if ((e.flags & 12854) !== 0 || (e.subtreeFlags & 12854) !== 0) return !1;
        e = e.sibling;
      }
      return !0;
    }
    var Xt, Jt, Wr, Ur;
    if (Ue) Xt = function(e, n) {
      for (var t = n.child; t !== null; ) {
        if (t.tag === 5 || t.tag === 6) Z(e, t.stateNode);
        else if (t.tag !== 4 && t.child !== null) {
          t.child.return = t, t = t.child;
          continue;
        }
        if (t === n) break;
        for (; t.sibling === null; ) {
          if (t.return === null || t.return === n) return;
          t = t.return;
        }
        t.sibling.return = t.return, t = t.sibling;
      }
    }, Jt = function() {
    }, Wr = function(e, n, t, r, a) {
      if (e = e.memoizedProps, e !== r) {
        var l = n.stateNode, s = kn(sn.current);
        t = pe(l, t, e, r, a, s), (n.updateQueue = t) && Pn(n);
      }
    }, Ur = function(e, n, t, r) {
      t !== r && Pn(n);
    };
    else if (qn) {
      Xt = function(e, n, t, r) {
        for (var a = n.child; a !== null; ) {
          if (a.tag === 5) {
            var l = a.stateNode;
            t && r && (l = Rn(l, a.type, a.memoizedProps, a)), Z(e, l);
          } else if (a.tag === 6) l = a.stateNode, t && r && (l = Xn(l, a.memoizedProps, a)), Z(e, l);
          else if (a.tag !== 4) {
            if (a.tag === 22 && a.memoizedState !== null) l = a.child, l !== null && (l.return = a), Xt(e, a, !0, !0);
            else if (a.child !== null) {
              a.child.return = a, a = a.child;
              continue;
            }
          }
          if (a === n) break;
          for (; a.sibling === null; ) {
            if (a.return === null || a.return === n) return;
            a = a.return;
          }
          a.sibling.return = a.return, a = a.sibling;
        }
      };
      var Yi = function(e, n, t, r) {
        for (var a = n.child; a !== null; ) {
          if (a.tag === 5) {
            var l = a.stateNode;
            t && r && (l = Rn(l, a.type, a.memoizedProps, a)), an(e, l);
          } else if (a.tag === 6) l = a.stateNode, t && r && (l = Xn(l, a.memoizedProps, a)), an(e, l);
          else if (a.tag !== 4) {
            if (a.tag === 22 && a.memoizedState !== null) l = a.child, l !== null && (l.return = a), Yi(e, a, !0, !0);
            else if (a.child !== null) {
              a.child.return = a, a = a.child;
              continue;
            }
          }
          if (a === n) break;
          for (; a.sibling === null; ) {
            if (a.return === null || a.return === n) return;
            a = a.return;
          }
          a.sibling.return = a.return, a = a.sibling;
        }
      };
      Jt = function(e, n) {
        var t = n.stateNode;
        if (!Ui(e, n)) {
          e = t.containerInfo;
          var r = rn(e);
          Yi(r, n, !1, !1), t.pendingChildren = r, Pn(n), Vn(e, r);
        }
      }, Wr = function(e, n, t, r, a) {
        var l = e.stateNode, s = e.memoizedProps;
        if ((e = Ui(e, n)) && s === r) n.stateNode = l;
        else {
          var p = n.stateNode, w = kn(sn.current), j = null;
          s !== r && (j = pe(p, t, s, r, a, w)), e && j === null ? n.stateNode = l : (l = vr(l, j, t, s, r, n, e, p), ae(l, t, r, a, w) && Pn(n), n.stateNode = l, e ? Pn(n) : Xt(l, n, !1, !1));
        }
      }, Ur = function(e, n, t, r) {
        t !== r ? (e = kn(vt.current), t = kn(sn.current), n.stateNode = hn(r, e, t, n), Pn(n)) : n.stateNode = e.stateNode;
      };
    } else Jt = function() {
    }, Wr = function() {
    }, Ur = function() {
    };
    function Gt(e, n) {
      if (!ve) switch (e.tailMode) {
        case "hidden":
          n = e.tail;
          for (var t = null; n !== null; ) n.alternate !== null && (t = n), n = n.sibling;
          t === null ? e.tail = null : t.sibling = null;
          break;
        case "collapsed":
          t = e.tail;
          for (var r = null; t !== null; ) t.alternate !== null && (r = t), t = t.sibling;
          r === null ? n || e.tail === null ? e.tail = null : e.tail.sibling = null : r.sibling = null;
      }
    }
    function De(e) {
      var n = e.alternate !== null && e.alternate.child === e.child, t = 0, r = 0;
      if (n) for (var a = e.child; a !== null; ) t |= a.lanes | a.childLanes, r |= a.subtreeFlags & 14680064, r |= a.flags & 14680064, a.return = e, a = a.sibling;
      else for (a = e.child; a !== null; ) t |= a.lanes | a.childLanes, r |= a.subtreeFlags, r |= a.flags, a.return = e, a = a.sibling;
      return e.subtreeFlags |= r, e.childLanes = t, n;
    }
    function gs(e, n, t) {
      var r = n.pendingProps;
      switch (Ya(n), n.tag) {
        case 2:
        case 16:
        case 15:
        case 0:
        case 11:
        case 7:
        case 8:
        case 12:
        case 9:
        case 14:
          return De(n), null;
        case 1:
          return $e(n.type) && br(), De(n), null;
        case 3:
          return r = n.stateNode, bt(), me(Ye), me(Me), Ga(), r.pendingContext && (r.context = r.pendingContext, r.pendingContext = null), (e === null || e.child === null) && (Qt(n) ? Pn(n) : e === null || e.memoizedState.isDehydrated && (n.flags & 256) === 0 || (n.flags |= 1024, vn !== null && (xl(vn), vn = null))), Jt(e, n), De(n), null;
        case 5:
          Xa(n), t = kn(vt.current);
          var a = n.type;
          if (e !== null && n.stateNode != null) Wr(e, n, a, r, t), e.ref !== n.ref && (n.flags |= 512, n.flags |= 2097152);
          else {
            if (!r) {
              if (n.stateNode === null) throw Error(f(166));
              return De(n), null;
            }
            if (e = kn(sn.current), Qt(n)) {
              if (!je) throw Error(f(175));
              e = Du(n.stateNode, n.type, n.memoizedProps, t, e, n, !Ht), n.updateQueue = e, e !== null && Pn(n);
            } else {
              var l = Q(a, r, t, e, n);
              Xt(l, n, !1, !1), n.stateNode = l, ae(l, a, r, t, e) && Pn(n);
            }
            n.ref !== null && (n.flags |= 512, n.flags |= 2097152);
          }
          return De(n), null;
        case 6:
          if (e && n.stateNode != null) Ur(e, n, e.memoizedProps, r);
          else {
            if (typeof r != "string" && n.stateNode === null) throw Error(f(166));
            if (e = kn(vt.current), t = kn(sn.current), Qt(n)) {
              if (!je) throw Error(f(176));
              if (e = n.stateNode, r = n.memoizedProps, (t = Ou(e, r, n, !Ht)) && (a = Ge, a !== null)) switch (l = (a.mode & 1) !== 0, a.tag) {
                case 3:
                  Yu(a.stateNode.containerInfo, e, r, l);
                  break;
                case 5:
                  $u(a.type, a.memoizedProps, a.stateNode, e, r, l);
              }
              t && Pn(n);
            } else n.stateNode = hn(r, e, t, n);
          }
          return De(n), null;
        case 13:
          if (me(ye), r = n.memoizedState, ve && Ze !== null && (n.mode & 1) !== 0 && (n.flags & 128) === 0) {
            for (e = Ze; e; ) e = Dt(e);
            return mt(), n.flags |= 98560, n;
          }
          if (r !== null && r.dehydrated !== null) {
            if (r = Qt(n), e === null) {
              if (!r) throw Error(f(318));
              if (!je) throw Error(f(344));
              if (e = n.memoizedState, e = e !== null ? e.dehydrated : null, !e) throw Error(f(317));
              Au(e, n);
            } else mt(), (n.flags & 128) === 0 && (n.memoizedState = null), n.flags |= 4;
            return De(n), null;
          }
          return vn !== null && (xl(vn), vn = null), (n.flags & 128) !== 0 ? (n.lanes = t, n) : (r = r !== null, t = !1, e === null ? Qt(n) : t = e.memoizedState !== null, r && !t && (n.child.flags |= 8192, (n.mode & 1) !== 0 && (e === null || (ye.current & 1) !== 0 ? xe === 0 && (xe = 3) : zl())), n.updateQueue !== null && (n.flags |= 4), De(n), null);
        case 4:
          return bt(), Jt(e, n), e === null && va(n.stateNode.containerInfo), De(n), null;
        case 10:
          return Aa(n.type._context), De(n), null;
        case 17:
          return $e(n.type) && br(), De(n), null;
        case 19:
          if (me(ye), a = n.memoizedState, a === null) return De(n), null;
          if (r = (n.flags & 128) !== 0, l = a.rendering, l === null) if (r) Gt(a, !1);
          else {
            if (xe !== 0 || e !== null && (e.flags & 128) !== 0) for (e = n.child; e !== null; ) {
              if (l = Rr(e), l !== null) {
                for (n.flags |= 128, Gt(a, !1), e = l.updateQueue, e !== null && (n.updateQueue = e, n.flags |= 4), n.subtreeFlags = 0, e = t, r = n.child; r !== null; ) t = r, a = e, t.flags &= 14680066, l = t.alternate, l === null ? (t.childLanes = 0, t.lanes = a, t.child = null, t.subtreeFlags = 0, t.memoizedProps = null, t.memoizedState = null, t.updateQueue = null, t.dependencies = null, t.stateNode = null) : (t.childLanes = l.childLanes, t.lanes = l.lanes, t.child = l.child, t.subtreeFlags = 0, t.deletions = null, t.memoizedProps = l.memoizedProps, t.memoizedState = l.memoizedState, t.updateQueue = l.updateQueue, t.type = l.type, a = l.dependencies, t.dependencies = a === null ? null : { lanes: a.lanes, firstContext: a.firstContext }), r = r.sibling;
                return he(ye, ye.current & 1 | 2), n.child;
              }
              e = e.sibling;
            }
            a.tail !== null && ze() > El && (n.flags |= 128, r = !0, Gt(a, !1), n.lanes = 4194304);
          }
          else {
            if (!r) if (e = Rr(l), e !== null) {
              if (n.flags |= 128, r = !0, e = e.updateQueue, e !== null && (n.updateQueue = e, n.flags |= 4), Gt(a, !0), a.tail === null && a.tailMode === "hidden" && !l.alternate && !ve) return De(n), null;
            } else 2 * ze() - a.renderingStartTime > El && t !== 1073741824 && (n.flags |= 128, r = !0, Gt(a, !1), n.lanes = 4194304);
            a.isBackwards ? (l.sibling = n.child, n.child = l) : (e = a.last, e !== null ? e.sibling = l : n.child = l, a.last = l);
          }
          return a.tail !== null ? (n = a.tail, a.rendering = n, a.tail = n.sibling, a.renderingStartTime = ze(), n.sibling = null, e = ye.current, he(ye, r ? e & 1 | 2 : e & 1), n) : (De(n), null);
        case 22:
        case 23:
          return Cl(), r = n.memoizedState !== null, e !== null && e.memoizedState !== null !== r && (n.flags |= 8192), r && (n.mode & 1) !== 0 ? (en & 1073741824) !== 0 && (De(n), Ue && n.subtreeFlags & 6 && (n.flags |= 8192)) : De(n), null;
        case 24:
          return null;
        case 25:
          return null;
      }
      throw Error(f(156, n.tag));
    }
    var vs = P.ReactCurrentOwner, Ke = !1;
    function He(e, n, t, r) {
      n.child = e === null ? bi(n, null, t, r) : gt(n, e.child, t, r);
    }
    function $i(e, n, t, r, a) {
      t = t.render;
      var l = n.ref;
      return dt(n, a), r = Ka(e, n, t, r, l, a), t = el(), e !== null && !Ke ? (n.updateQueue = e.updateQueue, n.flags &= -2053, e.lanes &= ~a, Tn(e, n, a)) : (ve && t && Ua(n), n.flags |= 1, He(e, n, r, a), n.child);
    }
    function qi(e, n, t, r, a) {
      if (e === null) {
        var l = t.type;
        return typeof l == "function" && !Nl(l) && l.defaultProps === void 0 && t.compare === null && t.defaultProps === void 0 ? (n.tag = 15, n.type = l, Bi(e, n, l, r, a)) : (e = ca(t.type, null, r, n, n.mode, a), e.ref = n.ref, e.return = n, n.child = e);
      }
      if (l = e.child, (e.lanes & a) === 0) {
        var s = l.memoizedProps;
        if (t = t.compare, t = t !== null ? t : xr, t(s, r) && e.ref === n.ref) return Tn(e, n, a);
      }
      return n.flags |= 1, e = Un(l, r), e.ref = n.ref, e.return = n, n.child = e;
    }
    function Bi(e, n, t, r, a) {
      if (e !== null && xr(e.memoizedProps, r) && e.ref === n.ref) if (Ke = !1, (e.lanes & a) !== 0) (e.flags & 131072) !== 0 && (Ke = !0);
      else return n.lanes = e.lanes, Tn(e, n, a);
      return il(e, n, t, r, a);
    }
    function Vi(e, n, t) {
      var r = n.pendingProps, a = r.children, l = e !== null ? e.memoizedState : null;
      if (r.mode === "hidden") if ((n.mode & 1) === 0) n.memoizedState = { baseLanes: 0, cachePool: null }, he(St, en), en |= t;
      else if ((t & 1073741824) !== 0) n.memoizedState = { baseLanes: 0, cachePool: null }, r = l !== null ? l.baseLanes : t, he(St, en), en |= r;
      else return e = l !== null ? l.baseLanes | t : t, n.lanes = n.childLanes = 1073741824, n.memoizedState = { baseLanes: e, cachePool: null }, n.updateQueue = null, he(St, en), en |= e, null;
      else l !== null ? (r = l.baseLanes | t, n.memoizedState = null) : r = t, he(St, en), en |= r;
      return He(e, n, a, t), n.child;
    }
    function Xi(e, n) {
      var t = n.ref;
      (e === null && t !== null || e !== null && e.ref !== t) && (n.flags |= 512, n.flags |= 2097152);
    }
    function il(e, n, t, r, a) {
      var l = $e(t) ? Jn : Me.current;
      return l = ct(n, l), dt(n, a), t = Ka(e, n, t, r, l, a), r = el(), e !== null && !Ke ? (n.updateQueue = e.updateQueue, n.flags &= -2053, e.lanes &= ~a, Tn(e, n, a)) : (ve && r && Ua(n), n.flags |= 1, He(e, n, t, a), n.child);
    }
    function Ji(e, n, t, r, a) {
      if ($e(t)) {
        var l = !0;
        yr(n);
      } else l = !1;
      if (dt(n, a), n.stateNode === null) e !== null && (e.alternate = null, n.alternate = null, n.flags |= 2), ci(n, t, r), Wa(n, t, r, a), r = !0;
      else if (e === null) {
        var s = n.stateNode, p = n.memoizedProps;
        s.props = p;
        var w = s.context, j = t.contextType;
        typeof j == "object" && j !== null ? j = ln(j) : (j = $e(t) ? Jn : Me.current, j = ct(n, j));
        var H = t.getDerivedStateFromProps, K = typeof H == "function" || typeof s.getSnapshotBeforeUpdate == "function";
        K || typeof s.UNSAFE_componentWillReceiveProps != "function" && typeof s.componentWillReceiveProps != "function" || (p !== r || w !== j) && fi(n, s, r, j), On = !1;
        var X = n.memoizedState;
        s.state = X, _r(n, r, s, a), w = n.memoizedState, p !== r || X !== w || Ye.current || On ? (typeof H == "function" && (Qa(n, t, H, r), w = n.memoizedState), (p = On || si(n, t, p, r, X, w, j)) ? (K || typeof s.UNSAFE_componentWillMount != "function" && typeof s.componentWillMount != "function" || (typeof s.componentWillMount == "function" && s.componentWillMount(), typeof s.UNSAFE_componentWillMount == "function" && s.UNSAFE_componentWillMount()), typeof s.componentDidMount == "function" && (n.flags |= 4194308)) : (typeof s.componentDidMount == "function" && (n.flags |= 4194308), n.memoizedProps = r, n.memoizedState = w), s.props = r, s.state = w, s.context = j, r = p) : (typeof s.componentDidMount == "function" && (n.flags |= 4194308), r = !1);
      } else {
        s = n.stateNode, li(e, n), p = n.memoizedProps, j = n.type === n.elementType ? p : gn(n.type, p), s.props = j, K = n.pendingProps, X = s.context, w = t.contextType, typeof w == "object" && w !== null ? w = ln(w) : (w = $e(t) ? Jn : Me.current, w = ct(n, w));
        var de = t.getDerivedStateFromProps;
        (H = typeof de == "function" || typeof s.getSnapshotBeforeUpdate == "function") || typeof s.UNSAFE_componentWillReceiveProps != "function" && typeof s.componentWillReceiveProps != "function" || (p !== K || X !== w) && fi(n, s, r, w), On = !1, X = n.memoizedState, s.state = X, _r(n, r, s, a);
        var B = n.memoizedState;
        p !== K || X !== B || Ye.current || On ? (typeof de == "function" && (Qa(n, t, de, r), B = n.memoizedState), (j = On || si(n, t, j, r, X, B, w) || !1) ? (H || typeof s.UNSAFE_componentWillUpdate != "function" && typeof s.componentWillUpdate != "function" || (typeof s.componentWillUpdate == "function" && s.componentWillUpdate(
          r,
          B,
          w
        ), typeof s.UNSAFE_componentWillUpdate == "function" && s.UNSAFE_componentWillUpdate(r, B, w)), typeof s.componentDidUpdate == "function" && (n.flags |= 4), typeof s.getSnapshotBeforeUpdate == "function" && (n.flags |= 1024)) : (typeof s.componentDidUpdate != "function" || p === e.memoizedProps && X === e.memoizedState || (n.flags |= 4), typeof s.getSnapshotBeforeUpdate != "function" || p === e.memoizedProps && X === e.memoizedState || (n.flags |= 1024), n.memoizedProps = r, n.memoizedState = B), s.props = r, s.state = B, s.context = w, r = j) : (typeof s.componentDidUpdate != "function" || p === e.memoizedProps && X === e.memoizedState || (n.flags |= 4), typeof s.getSnapshotBeforeUpdate != "function" || p === e.memoizedProps && X === e.memoizedState || (n.flags |= 1024), r = !1);
      }
      return ol(e, n, t, r, l, a);
    }
    function ol(e, n, t, r, a, l) {
      Xi(e, n);
      var s = (n.flags & 128) !== 0;
      if (!r && !s) return a && ei(n, t, !1), Tn(e, n, l);
      r = n.stateNode, vs.current = n;
      var p = s && typeof t.getDerivedStateFromError != "function" ? null : r.render();
      return n.flags |= 1, e !== null && s ? (n.child = gt(n, e.child, null, l), n.child = gt(n, null, p, l)) : He(e, n, p, l), n.memoizedState = r.state, a && ei(n, t, !0), n.child;
    }
    function Gi(e) {
      var n = e.stateNode;
      n.pendingContext ? Zl(e, n.pendingContext, n.pendingContext !== n.context) : n.context && Zl(e, n.context, !1), Va(e, n.containerInfo);
    }
    function Zi(e, n, t, r, a) {
      return mt(), Ba(a), n.flags |= 256, He(e, n, t, r), n.child;
    }
    var Yr = { dehydrated: null, treeContext: null, retryLane: 0 };
    function $r(e) {
      return { baseLanes: e, cachePool: null };
    }
    function Ki(e, n, t) {
      var r = n.pendingProps, a = ye.current, l = !1, s = (n.flags & 128) !== 0, p;
      if ((p = s) || (p = e !== null && e.memoizedState === null ? !1 : (a & 2) !== 0), p ? (l = !0, n.flags &= -129) : (e === null || e.memoizedState !== null) && (a |= 1), he(ye, a & 1), e === null)
        return qa(n), e = n.memoizedState, e !== null && (e = e.dehydrated, e !== null) ? ((n.mode & 1) === 0 ? n.lanes = 1 : Pa(e) ? n.lanes = 8 : n.lanes = 1073741824, null) : (a = r.children, e = r.fallback, l ? (r = n.mode, l = n.child, a = { mode: "hidden", children: a }, (r & 1) === 0 && l !== null ? (l.childLanes = 0, l.pendingProps = a) : l = fa(a, r, 0, null), e = lt(e, r, t, null), l.return = n, e.return = n, l.sibling = e, n.child = l, n.child.memoizedState = $r(t), n.memoizedState = Yr, e) : ul(n, a));
      if (a = e.memoizedState, a !== null) {
        if (p = a.dehydrated, p !== null) {
          if (s)
            return n.flags & 256 ? (n.flags &= -257, qr(e, n, t, Error(f(422)))) : n.memoizedState !== null ? (n.child = e.child, n.flags |= 128, null) : (l = r.fallback, a = n.mode, r = fa({ mode: "visible", children: r.children }, a, 0, null), l = lt(l, a, t, null), l.flags |= 2, r.return = n, l.return = n, r.sibling = l, n.child = r, (n.mode & 1) !== 0 && gt(
              n,
              e.child,
              null,
              t
            ), n.child.memoizedState = $r(t), n.memoizedState = Yr, l);
          if ((n.mode & 1) === 0) n = qr(e, n, t, null);
          else if (Pa(p)) n = qr(e, n, t, Error(f(419)));
          else if (r = (t & e.childLanes) !== 0, Ke || r) {
            if (r = we, r !== null) {
              switch (t & -t) {
                case 4:
                  l = 2;
                  break;
                case 16:
                  l = 8;
                  break;
                case 64:
                case 128:
                case 256:
                case 512:
                case 1024:
                case 2048:
                case 4096:
                case 8192:
                case 16384:
                case 32768:
                case 65536:
                case 131072:
                case 262144:
                case 524288:
                case 1048576:
                case 2097152:
                case 4194304:
                case 8388608:
                case 16777216:
                case 33554432:
                case 67108864:
                  l = 32;
                  break;
                case 536870912:
                  l = 268435456;
                  break;
                default:
                  l = 0;
              }
              r = (l & (r.suspendedLanes | t)) !== 0 ? 0 : l, r !== 0 && r !== a.retryLane && (a.retryLane = r, fn(e, r, -1));
            }
            zl(), n = qr(e, n, t, Error(f(421)));
          } else Jl(p) ? (n.flags |= 128, n.child = e.child, n = Ts.bind(null, e), ju(p, n), n = null) : (t = a.treeContext, je && (Ze = Iu(p), Ge = n, ve = !0, vn = null, Ht = !1, t !== null && (on[un++] = zn, on[un++] = Nn, on[un++] = Gn, zn = t.id, Nn = t.overflow, Gn = n)), n = ul(n, n.pendingProps.children), n.flags |= 4096);
          return n;
        }
        return l ? (r = no(e, n, r.children, r.fallback, t), l = n.child, a = e.child.memoizedState, l.memoizedState = a === null ? $r(t) : { baseLanes: a.baseLanes | t, cachePool: null }, l.childLanes = e.childLanes & ~t, n.memoizedState = Yr, r) : (t = eo(e, n, r.children, t), n.memoizedState = null, t);
      }
      return l ? (r = no(e, n, r.children, r.fallback, t), l = n.child, a = e.child.memoizedState, l.memoizedState = a === null ? $r(t) : { baseLanes: a.baseLanes | t, cachePool: null }, l.childLanes = e.childLanes & ~t, n.memoizedState = Yr, r) : (t = eo(e, n, r.children, t), n.memoizedState = null, t);
    }
    function ul(e, n) {
      return n = fa({ mode: "visible", children: n }, e.mode, 0, null), n.return = e, e.child = n;
    }
    function eo(e, n, t, r) {
      var a = e.child;
      return e = a.sibling, t = Un(a, { mode: "visible", children: t }), (n.mode & 1) === 0 && (t.lanes = r), t.return = n, t.sibling = null, e !== null && (r = n.deletions, r === null ? (n.deletions = [e], n.flags |= 16) : r.push(e)), n.child = t;
    }
    function no(e, n, t, r, a) {
      var l = n.mode;
      e = e.child;
      var s = e.sibling, p = { mode: "hidden", children: t };
      return (l & 1) === 0 && n.child !== e ? (t = n.child, t.childLanes = 0, t.pendingProps = p, n.deletions = null) : (t = Un(e, p), t.subtreeFlags = e.subtreeFlags & 14680064), s !== null ? r = Un(s, r) : (r = lt(r, l, a, null), r.flags |= 2), r.return = n, t.return = n, t.sibling = r, n.child = t, r;
    }
    function qr(e, n, t, r) {
      return r !== null && Ba(r), gt(n, e.child, null, t), e = ul(n, n.pendingProps.children), e.flags |= 2, n.memoizedState = null, e;
    }
    function to(e, n, t) {
      e.lanes |= n;
      var r = e.alternate;
      r !== null && (r.lanes |= n), Fa(e.return, n, t);
    }
    function sl(e, n, t, r, a) {
      var l = e.memoizedState;
      l === null ? e.memoizedState = { isBackwards: n, rendering: null, renderingStartTime: 0, last: r, tail: t, tailMode: a } : (l.isBackwards = n, l.rendering = null, l.renderingStartTime = 0, l.last = r, l.tail = t, l.tailMode = a);
    }
    function ro(e, n, t) {
      var r = n.pendingProps, a = r.revealOrder, l = r.tail;
      if (He(e, n, r.children, t), r = ye.current, (r & 2) !== 0) r = r & 1 | 2, n.flags |= 128;
      else {
        if (e !== null && (e.flags & 128) !== 0) e: for (e = n.child; e !== null; ) {
          if (e.tag === 13) e.memoizedState !== null && to(e, t, n);
          else if (e.tag === 19) to(e, t, n);
          else if (e.child !== null) {
            e.child.return = e, e = e.child;
            continue;
          }
          if (e === n) break e;
          for (; e.sibling === null; ) {
            if (e.return === null || e.return === n) break e;
            e = e.return;
          }
          e.sibling.return = e.return, e = e.sibling;
        }
        r &= 1;
      }
      if (he(ye, r), (n.mode & 1) === 0) n.memoizedState = null;
      else switch (a) {
        case "forwards":
          for (t = n.child, a = null; t !== null; ) e = t.alternate, e !== null && Rr(e) === null && (a = t), t = t.sibling;
          t = a, t === null ? (a = n.child, n.child = null) : (a = t.sibling, t.sibling = null), sl(n, !1, a, t, l);
          break;
        case "backwards":
          for (t = null, a = n.child, n.child = null; a !== null; ) {
            if (e = a.alternate, e !== null && Rr(e) === null) {
              n.child = a;
              break;
            }
            e = a.sibling, a.sibling = t, t = a, a = e;
          }
          sl(n, !0, t, null, l);
          break;
        case "together":
          sl(n, !1, null, null, void 0);
          break;
        default:
          n.memoizedState = null;
      }
      return n.child;
    }
    function Tn(e, n, t) {
      if (e !== null && (n.dependencies = e.dependencies), Et |= n.lanes, (t & n.childLanes) === 0) return null;
      if (e !== null && n.child !== e.child) throw Error(f(153));
      if (n.child !== null) {
        for (e = n.child, t = Un(e, e.pendingProps), n.child = t, t.return = n; e.sibling !== null; ) e = e.sibling, t = t.sibling = Un(e, e.pendingProps), t.return = n;
        t.sibling = null;
      }
      return n.child;
    }
    function bs(e, n, t) {
      switch (n.tag) {
        case 3:
          Gi(n), mt();
          break;
        case 5:
          yi(n);
          break;
        case 1:
          $e(n.type) && yr(n);
          break;
        case 4:
          Va(n, n.stateNode.containerInfo);
          break;
        case 10:
          ai(n, n.type._context, n.memoizedProps.value);
          break;
        case 13:
          var r = n.memoizedState;
          if (r !== null)
            return r.dehydrated !== null ? (he(ye, ye.current & 1), n.flags |= 128, null) : (t & n.child.childLanes) !== 0 ? Ki(e, n, t) : (he(ye, ye.current & 1), e = Tn(e, n, t), e !== null ? e.sibling : null);
          he(ye, ye.current & 1);
          break;
        case 19:
          if (r = (t & n.childLanes) !== 0, (e.flags & 128) !== 0) {
            if (r) return ro(
              e,
              n,
              t
            );
            n.flags |= 128;
          }
          var a = n.memoizedState;
          if (a !== null && (a.rendering = null, a.tail = null, a.lastEffect = null), he(ye, ye.current), r) break;
          return null;
        case 22:
        case 23:
          return n.lanes = 0, Vi(e, n, t);
      }
      return Tn(e, n, t);
    }
    function ys(e, n) {
      switch (Ya(n), n.tag) {
        case 1:
          return $e(n.type) && br(), e = n.flags, e & 65536 ? (n.flags = e & -65537 | 128, n) : null;
        case 3:
          return bt(), me(Ye), me(Me), Ga(), e = n.flags, (e & 65536) !== 0 && (e & 128) === 0 ? (n.flags = e & -65537 | 128, n) : null;
        case 5:
          return Xa(n), null;
        case 13:
          if (me(ye), e = n.memoizedState, e !== null && e.dehydrated !== null) {
            if (n.alternate === null) throw Error(f(340));
            mt();
          }
          return e = n.flags, e & 65536 ? (n.flags = e & -65537 | 128, n) : null;
        case 19:
          return me(ye), null;
        case 4:
          return bt(), null;
        case 10:
          return Aa(n.type._context), null;
        case 22:
        case 23:
          return Cl(), null;
        case 24:
          return null;
        default:
          return null;
      }
    }
    var Br = !1, et = !1, Ss = typeof WeakSet == "function" ? WeakSet : Set, O = null;
    function Vr(e, n) {
      var t = e.ref;
      if (t !== null) if (typeof t == "function") try {
        t(null);
      } catch (r) {
        Ve(e, n, r);
      }
      else t.current = null;
    }
    function ao(e, n, t) {
      try {
        t();
      } catch (r) {
        Ve(e, n, r);
      }
    }
    var lo = !1;
    function Es(e, n) {
      for (I(e.containerInfo), O = n; O !== null; ) if (e = O, n = e.child, (e.subtreeFlags & 1028) !== 0 && n !== null) n.return = e, O = n;
      else for (; O !== null; ) {
        e = O;
        try {
          var t = e.alternate;
          if ((e.flags & 1024) !== 0) switch (e.tag) {
            case 0:
            case 11:
            case 15:
              break;
            case 1:
              if (t !== null) {
                var r = t.memoizedProps, a = t.memoizedState, l = e.stateNode, s = l.getSnapshotBeforeUpdate(e.elementType === e.type ? r : gn(e.type, r), a);
                l.__reactInternalSnapshotBeforeUpdate = s;
              }
              break;
            case 3:
              Ue && ut(e.stateNode.containerInfo);
              break;
            case 5:
            case 6:
            case 4:
            case 17:
              break;
            default:
              throw Error(f(163));
          }
        } catch (p) {
          Ve(e, e.return, p);
        }
        if (n = e.sibling, n !== null) {
          n.return = e.return, O = n;
          break;
        }
        O = e.return;
      }
      return t = lo, lo = !1, t;
    }
    function nt(e, n, t) {
      var r = n.updateQueue;
      if (r = r !== null ? r.lastEffect : null, r !== null) {
        var a = r = r.next;
        do {
          if ((a.tag & e) === e) {
            var l = a.destroy;
            a.destroy = void 0, l !== void 0 && ao(n, t, l);
          }
          a = a.next;
        } while (a !== r);
      }
    }
    function Zt(e, n) {
      if (n = n.updateQueue, n = n !== null ? n.lastEffect : null, n !== null) {
        var t = n = n.next;
        do {
          if ((t.tag & e) === e) {
            var r = t.create;
            t.destroy = r();
          }
          t = t.next;
        } while (t !== n);
      }
    }
    function cl(e) {
      var n = e.ref;
      if (n !== null) {
        var t = e.stateNode;
        e.tag === 5 ? e = We(t) : e = t, typeof n == "function" ? n(e) : n.current = e;
      }
    }
    function io(e, n, t) {
      if (bn && typeof bn.onCommitFiberUnmount == "function") try {
        bn.onCommitFiberUnmount(wr, n);
      } catch {
      }
      switch (n.tag) {
        case 0:
        case 11:
        case 14:
        case 15:
          if (e = n.updateQueue, e !== null && (e = e.lastEffect, e !== null)) {
            var r = e = e.next;
            do {
              var a = r, l = a.destroy;
              a = a.tag, l !== void 0 && ((a & 2) !== 0 || (a & 4) !== 0) && ao(n, t, l), r = r.next;
            } while (r !== e);
          }
          break;
        case 1:
          if (Vr(n, t), e = n.stateNode, typeof e.componentWillUnmount == "function") try {
            e.props = n.memoizedProps, e.state = n.memoizedState, e.componentWillUnmount();
          } catch (s) {
            Ve(
              n,
              t,
              s
            );
          }
          break;
        case 5:
          Vr(n, t);
          break;
        case 4:
          Ue ? po(e, n, t) : qn && qn && (n = n.stateNode.containerInfo, t = rn(n), Mn(n, t));
      }
    }
    function oo(e, n, t) {
      for (var r = n; ; ) if (io(e, r, t), r.child === null || Ue && r.tag === 4) {
        if (r === n) break;
        for (; r.sibling === null; ) {
          if (r.return === null || r.return === n) return;
          r = r.return;
        }
        r.sibling.return = r.return, r = r.sibling;
      } else r.child.return = r, r = r.child;
    }
    function uo(e) {
      var n = e.alternate;
      n !== null && (e.alternate = null, uo(n)), e.child = null, e.deletions = null, e.sibling = null, e.tag === 5 && (n = e.stateNode, n !== null && cr(n)), e.stateNode = null, e.return = null, e.dependencies = null, e.memoizedProps = null, e.memoizedState = null, e.pendingProps = null, e.stateNode = null, e.updateQueue = null;
    }
    function so(e) {
      return e.tag === 5 || e.tag === 3 || e.tag === 4;
    }
    function co(e) {
      e: for (; ; ) {
        for (; e.sibling === null; ) {
          if (e.return === null || so(e.return)) return null;
          e = e.return;
        }
        for (e.sibling.return = e.return, e = e.sibling; e.tag !== 5 && e.tag !== 6 && e.tag !== 18; ) {
          if (e.flags & 2 || e.child === null || e.tag === 4) continue e;
          e.child.return = e, e = e.child;
        }
        if (!(e.flags & 2)) return e.stateNode;
      }
    }
    function fo(e) {
      if (Ue) {
        e: {
          for (var n = e.return; n !== null; ) {
            if (so(n)) break e;
            n = n.return;
          }
          throw Error(f(160));
        }
        var t = n;
        switch (t.tag) {
          case 5:
            n = t.stateNode, t.flags & 32 && (M(n), t.flags &= -33), t = co(e), dl(e, t, n);
            break;
          case 3:
          case 4:
            n = t.stateNode.containerInfo, t = co(e), fl(e, t, n);
            break;
          default:
            throw Error(f(161));
        }
      }
    }
    function fl(e, n, t) {
      var r = e.tag;
      if (r === 5 || r === 6) e = e.stateNode, n ? gr(t, e, n) : Ea(t, e);
      else if (r !== 4 && (e = e.child, e !== null)) for (fl(e, n, t), e = e.sibling; e !== null; ) fl(e, n, t), e = e.sibling;
    }
    function dl(e, n, t) {
      var r = e.tag;
      if (r === 5 || r === 6) e = e.stateNode, n ? mr(t, e, n) : Rt(t, e);
      else if (r !== 4 && (e = e.child, e !== null)) for (dl(e, n, t), e = e.sibling; e !== null; ) dl(e, n, t), e = e.sibling;
    }
    function po(e, n, t) {
      for (var r = n, a = !1, l, s; ; ) {
        if (!a) {
          a = r.return;
          e: for (; ; ) {
            if (a === null) throw Error(f(160));
            switch (l = a.stateNode, a.tag) {
              case 5:
                s = !1;
                break e;
              case 3:
                l = l.containerInfo, s = !0;
                break e;
              case 4:
                l = l.containerInfo, s = !0;
                break e;
            }
            a = a.return;
          }
          a = !0;
        }
        if (r.tag === 5 || r.tag === 6) oo(e, r, t), s ? g(l, r.stateNode) : It(l, r.stateNode);
        else if (r.tag === 18) s ? Wu(l, r.stateNode) : Qu(l, r.stateNode);
        else if (r.tag === 4) {
          if (r.child !== null) {
            l = r.stateNode.containerInfo, s = !0, r.child.return = r, r = r.child;
            continue;
          }
        } else if (io(e, r, t), r.child !== null) {
          r.child.return = r, r = r.child;
          continue;
        }
        if (r === n) break;
        for (; r.sibling === null; ) {
          if (r.return === null || r.return === n) return;
          r = r.return, r.tag === 4 && (a = !1);
        }
        r.sibling.return = r.return, r = r.sibling;
      }
    }
    function pl(e, n) {
      if (Ue) {
        switch (n.tag) {
          case 0:
          case 11:
          case 14:
          case 15:
            nt(3, n, n.return), Zt(3, n), nt(5, n, n.return);
            return;
          case 1:
            return;
          case 5:
            var t = n.stateNode;
            if (t != null) {
              var r = n.memoizedProps;
              e = e !== null ? e.memoizedProps : r;
              var a = n.type, l = n.updateQueue;
              n.updateQueue = null, l !== null && wa(t, l, a, e, r, n);
            }
            return;
          case 6:
            if (n.stateNode === null) throw Error(f(162));
            t = n.memoizedProps, ka(n.stateNode, e !== null ? e.memoizedProps : t, t);
            return;
          case 3:
            je && e !== null && e.memoizedState.isDehydrated && Gl(n.stateNode.containerInfo);
            return;
          case 12:
            return;
          case 13:
            Xr(n);
            return;
          case 19:
            Xr(n);
            return;
          case 17:
            return;
        }
        throw Error(f(163));
      }
      switch (n.tag) {
        case 0:
        case 11:
        case 14:
        case 15:
          nt(3, n, n.return), Zt(3, n), nt(5, n, n.return);
          return;
        case 12:
          return;
        case 13:
          Xr(n);
          return;
        case 19:
          Xr(n);
          return;
        case 3:
          je && e !== null && e.memoizedState.isDehydrated && Gl(n.stateNode.containerInfo);
          break;
        case 22:
        case 23:
          return;
      }
      e: if (qn) {
        switch (n.tag) {
          case 1:
          case 5:
          case 6:
            break e;
          case 3:
          case 4:
            n = n.stateNode, Mn(n.containerInfo, n.pendingChildren);
            break e;
        }
        throw Error(f(163));
      }
    }
    function Xr(e) {
      var n = e.updateQueue;
      if (n !== null) {
        e.updateQueue = null;
        var t = e.stateNode;
        t === null && (t = e.stateNode = new Ss()), n.forEach(function(r) {
          var a = Ls.bind(null, e, r);
          t.has(r) || (t.add(r), r.then(a, a));
        });
      }
    }
    function ks(e, n) {
      for (O = n; O !== null; ) {
        n = O;
        var t = n.deletions;
        if (t !== null) for (var r = 0; r < t.length; r++) {
          var a = t[r];
          try {
            var l = e;
            Ue ? po(l, a, n) : oo(l, a, n);
            var s = a.alternate;
            s !== null && (s.return = null), a.return = null;
          } catch (V) {
            Ve(a, n, V);
          }
        }
        if (t = n.child, (n.subtreeFlags & 12854) !== 0 && t !== null) t.return = n, O = t;
        else for (; O !== null; ) {
          n = O;
          try {
            var p = n.flags;
            if (p & 32 && Ue && M(n.stateNode), p & 512) {
              var w = n.alternate;
              if (w !== null) {
                var j = w.ref;
                j !== null && (typeof j == "function" ? j(null) : j.current = null);
              }
            }
            if (p & 8192) switch (n.tag) {
              case 13:
                if (n.memoizedState !== null) {
                  var H = n.alternate;
                  (H === null || H.memoizedState === null) && (Sl = ze());
                }
                break;
              case 22:
                var K = n.memoizedState !== null, X = n.alternate, de = X !== null && X.memoizedState !== null;
                if (t = n, Ue) {
                  e: if (r = t, a = K, l = null, Ue) for (var B = r; ; ) {
                    if (B.tag === 5) {
                      if (l === null) {
                        l = B;
                        var Oe = B.stateNode;
                        a ? J(Oe) : Fe(B.stateNode, B.memoizedProps);
                      }
                    } else if (B.tag === 6) {
                      if (l === null) {
                        var pn = B.stateNode;
                        a ? oe(pn) : Je(pn, B.memoizedProps);
                      }
                    } else if ((B.tag !== 22 && B.tag !== 23 || B.memoizedState === null || B === r) && B.child !== null) {
                      B.child.return = B, B = B.child;
                      continue;
                    }
                    if (B === r) break;
                    for (; B.sibling === null; ) {
                      if (B.return === null || B.return === r) break e;
                      l === B && (l = null), B = B.return;
                    }
                    l === B && (l = null), B.sibling.return = B.return, B = B.sibling;
                  }
                }
                if (K && !de && (t.mode & 1) !== 0) {
                  O = t;
                  for (var b = t.child; b !== null; ) {
                    for (t = O = b; O !== null; ) {
                      r = O;
                      var h = r.child;
                      switch (r.tag) {
                        case 0:
                        case 11:
                        case 14:
                        case 15:
                          nt(4, r, r.return);
                          break;
                        case 1:
                          Vr(r, r.return);
                          var E = r.stateNode;
                          if (typeof E.componentWillUnmount == "function") {
                            var A = r.return;
                            try {
                              E.props = r.memoizedProps, E.state = r.memoizedState, E.componentWillUnmount();
                            } catch (V) {
                              Ve(
                                r,
                                A,
                                V
                              );
                            }
                          }
                          break;
                        case 5:
                          Vr(r, r.return);
                          break;
                        case 22:
                          if (r.memoizedState !== null) {
                            go(t);
                            continue;
                          }
                      }
                      h !== null ? (h.return = r, O = h) : go(t);
                    }
                    b = b.sibling;
                  }
                }
            }
            switch (p & 4102) {
              case 2:
                fo(n), n.flags &= -3;
                break;
              case 6:
                fo(n), n.flags &= -3, pl(n.alternate, n);
                break;
              case 4096:
                n.flags &= -4097;
                break;
              case 4100:
                n.flags &= -4097, pl(n.alternate, n);
                break;
              case 4:
                pl(n.alternate, n);
            }
          } catch (V) {
            Ve(n, n.return, V);
          }
          if (t = n.sibling, t !== null) {
            t.return = n.return, O = t;
            break;
          }
          O = n.return;
        }
      }
    }
    function ws(e, n, t) {
      O = e, ho(e);
    }
    function ho(e, n, t) {
      for (var r = (e.mode & 1) !== 0; O !== null; ) {
        var a = O, l = a.child;
        if (a.tag === 22 && r) {
          var s = a.memoizedState !== null || Br;
          if (!s) {
            var p = a.alternate, w = p !== null && p.memoizedState !== null || et;
            p = Br;
            var j = et;
            if (Br = s, (et = w) && !j) for (O = a; O !== null; ) s = O, w = s.child, s.tag === 22 && s.memoizedState !== null ? vo(a) : w !== null ? (w.return = s, O = w) : vo(a);
            for (; l !== null; ) O = l, ho(l), l = l.sibling;
            O = a, Br = p, et = j;
          }
          mo(e);
        } else (a.subtreeFlags & 8772) !== 0 && l !== null ? (l.return = a, O = l) : mo(e);
      }
    }
    function mo(e) {
      for (; O !== null; ) {
        var n = O;
        if ((n.flags & 8772) !== 0) {
          var t = n.alternate;
          try {
            if ((n.flags & 8772) !== 0) switch (n.tag) {
              case 0:
              case 11:
              case 15:
                et || Zt(5, n);
                break;
              case 1:
                var r = n.stateNode;
                if (n.flags & 4 && !et) if (t === null) r.componentDidMount();
                else {
                  var a = n.elementType === n.type ? t.memoizedProps : gn(n.type, t.memoizedProps);
                  r.componentDidUpdate(a, t.memoizedState, r.__reactInternalSnapshotBeforeUpdate);
                }
                var l = n.updateQueue;
                l !== null && oi(n, l, r);
                break;
              case 3:
                var s = n.updateQueue;
                if (s !== null) {
                  if (t = null, n.child !== null) switch (n.child.tag) {
                    case 5:
                      t = We(n.child.stateNode);
                      break;
                    case 1:
                      t = n.child.stateNode;
                  }
                  oi(n, s, t);
                }
                break;
              case 5:
                var p = n.stateNode;
                t === null && n.flags & 4 && hr(p, n.type, n.memoizedProps, n);
                break;
              case 6:
                break;
              case 4:
                break;
              case 12:
                break;
              case 13:
                if (je && n.memoizedState === null) {
                  var w = n.alternate;
                  if (w !== null) {
                    var j = w.memoizedState;
                    if (j !== null) {
                      var H = j.dehydrated;
                      H !== null && Hu(H);
                    }
                  }
                }
                break;
              case 19:
              case 17:
              case 21:
              case 22:
              case 23:
                break;
              default:
                throw Error(f(163));
            }
            et || n.flags & 512 && cl(n);
          } catch (K) {
            Ve(n, n.return, K);
          }
        }
        if (n === e) {
          O = null;
          break;
        }
        if (t = n.sibling, t !== null) {
          t.return = n.return, O = t;
          break;
        }
        O = n.return;
      }
    }
    function go(e) {
      for (; O !== null; ) {
        var n = O;
        if (n === e) {
          O = null;
          break;
        }
        var t = n.sibling;
        if (t !== null) {
          t.return = n.return, O = t;
          break;
        }
        O = n.return;
      }
    }
    function vo(e) {
      for (; O !== null; ) {
        var n = O;
        try {
          switch (n.tag) {
            case 0:
            case 11:
            case 15:
              var t = n.return;
              try {
                Zt(4, n);
              } catch (w) {
                Ve(n, t, w);
              }
              break;
            case 1:
              var r = n.stateNode;
              if (typeof r.componentDidMount == "function") {
                var a = n.return;
                try {
                  r.componentDidMount();
                } catch (w) {
                  Ve(n, a, w);
                }
              }
              var l = n.return;
              try {
                cl(n);
              } catch (w) {
                Ve(n, l, w);
              }
              break;
            case 5:
              var s = n.return;
              try {
                cl(n);
              } catch (w) {
                Ve(n, s, w);
              }
          }
        } catch (w) {
          Ve(n, n.return, w);
        }
        if (n === e) {
          O = null;
          break;
        }
        var p = n.sibling;
        if (p !== null) {
          p.return = n.return, O = p;
          break;
        }
        O = n.return;
      }
    }
    var Jr = 0, Gr = 1, Zr = 2, Kr = 3, ea = 4;
    if (typeof Symbol == "function" && Symbol.for) {
      var Kt = Symbol.for;
      Jr = Kt("selector.component"), Gr = Kt("selector.has_pseudo_class"), Zr = Kt("selector.role"), Kr = Kt("selector.test_id"), ea = Kt("selector.text");
    }
    function hl(e) {
      var n = ga(e);
      if (n != null) {
        if (typeof n.memoizedProps["data-testname"] != "string") throw Error(f(364));
        return n;
      }
      if (e = dr(e), e === null) throw Error(f(362));
      return e.stateNode.current;
    }
    function ml(e, n) {
      switch (n.$$typeof) {
        case Jr:
          if (e.type === n.value) return !0;
          break;
        case Gr:
          e: {
            n = n.value, e = [e, 0];
            for (var t = 0; t < e.length; ) {
              var r = e[t++], a = e[t++], l = n[a];
              if (r.tag !== 5 || !jn(r)) {
                for (; l != null && ml(r, l); ) a++, l = n[a];
                if (a === n.length) {
                  n = !0;
                  break e;
                } else for (r = r.child; r !== null; ) e.push(r, a), r = r.sibling;
              }
            }
            n = !1;
          }
          return n;
        case Zr:
          if (e.tag === 5 && ya(e.stateNode, n.value)) return !0;
          break;
        case ea:
          if ((e.tag === 5 || e.tag === 6) && (e = Mt(e), e !== null && 0 <= e.indexOf(n.value))) return !0;
          break;
        case Kr:
          if (e.tag === 5 && (e = e.memoizedProps["data-testname"], typeof e == "string" && e.toLowerCase() === n.value.toLowerCase())) return !0;
          break;
        default:
          throw Error(f(365));
      }
      return !1;
    }
    function gl(e) {
      switch (e.$$typeof) {
        case Jr:
          return "<" + ($(e.value) || "Unknown") + ">";
        case Gr:
          return ":has(" + (gl(e) || "") + ")";
        case Zr:
          return '[role="' + e.value + '"]';
        case ea:
          return '"' + e.value + '"';
        case Kr:
          return '[data-testname="' + e.value + '"]';
        default:
          throw Error(f(365));
      }
    }
    function bo(e, n) {
      var t = [];
      e = [e, 0];
      for (var r = 0; r < e.length; ) {
        var a = e[r++], l = e[r++], s = n[l];
        if (a.tag !== 5 || !jn(a)) {
          for (; s != null && ml(a, s); ) l++, s = n[l];
          if (l === n.length) t.push(a);
          else for (a = a.child; a !== null; ) e.push(a, l), a = a.sibling;
        }
      }
      return t;
    }
    function vl(e, n) {
      if (!Bn) throw Error(f(363));
      e = hl(e), e = bo(e, n), n = [], e = Array.from(e);
      for (var t = 0; t < e.length; ) {
        var r = e[t++];
        if (r.tag === 5) jn(r) || n.push(r.stateNode);
        else for (r = r.child; r !== null; ) e.push(r), r = r.sibling;
      }
      return n;
    }
    var Ps = Math.ceil, na = P.ReactCurrentDispatcher, bl = P.ReactCurrentOwner, Ee = P.ReactCurrentBatchConfig, te = 0, we = null, Pe = null, Te = 0, en = 0, St = In(0), xe = 0, er = null, Et = 0, ta = 0, yl = 0, nr = null, qe = null, Sl = 0, El = 1 / 0;
    function kt() {
      El = ze() + 500;
    }
    var ra = !1, kl = null, Fn = null, aa = !1, Hn = null, la = 0, tr = 0, wl = null, ia = -1, oa = 0;
    function Qe() {
      return (te & 6) !== 0 ? ze() : ia !== -1 ? ia : ia = ze();
    }
    function Qn(e) {
      return (e.mode & 1) === 0 ? 1 : (te & 2) !== 0 && Te !== 0 ? Te & -Te : is.transition !== null ? (oa === 0 && (e = Sr, Sr <<= 1, (Sr & 4194240) === 0 && (Sr = 64), oa = e), oa) : (e = ue, e !== 0 ? e : sr());
    }
    function fn(e, n, t) {
      if (50 < tr) throw tr = 0, wl = null, Error(f(185));
      var r = ua(e, n);
      return r === null ? null : (Ft(r, n, t), ((te & 2) === 0 || r !== we) && (r === we && ((te & 2) === 0 && (ta |= n), xe === 4 && Wn(r, Te)), Be(r, t), n === 1 && te === 0 && (e.mode & 1) === 0 && (kt(), Pr && Sn())), r);
    }
    function ua(e, n) {
      e.lanes |= n;
      var t = e.alternate;
      for (t !== null && (t.lanes |= n), t = e, e = e.return; e !== null; ) e.childLanes |= n, t = e.alternate, t !== null && (t.childLanes |= n), t = e, e = e.return;
      return t.tag === 3 ? t.stateNode : null;
    }
    function Be(e, n) {
      var t = e.callbackNode;
      Gu(e, n);
      var r = kr(e, e === we ? Te : 0);
      if (r === 0) t !== null && ti(t), e.callbackNode = null, e.callbackPriority = 0;
      else if (n = r & -r, e.callbackPriority !== n) {
        if (t != null && ti(t), n === 1) e.tag === 0 ? ls(So.bind(null, e)) : ri(So.bind(null, e)), fr ? ba(function() {
          te === 0 && Sn();
        }) : ja(Ma, Sn), t = null;
        else {
          switch (ni(r)) {
            case 1:
              t = Ma;
              break;
            case 4:
              t = ns;
              break;
            case 16:
              t = Ra;
              break;
            case 536870912:
              t = ts;
              break;
            default:
              t = Ra;
          }
          t = _o(t, yo.bind(null, e));
        }
        e.callbackPriority = n, e.callbackNode = t;
      }
    }
    function yo(e, n) {
      if (ia = -1, oa = 0, (te & 6) !== 0) throw Error(f(327));
      var t = e.callbackNode;
      if (at() && e.callbackNode !== t) return null;
      var r = kr(e, e === we ? Te : 0);
      if (r === 0) return null;
      if ((r & 30) !== 0 || (r & e.expiredLanes) !== 0 || n) n = sa(e, r);
      else {
        n = r;
        var a = te;
        te |= 2;
        var l = wo();
        (we !== e || Te !== n) && (kt(), tt(e, n));
        do
          try {
            zs();
            break;
          } catch (p) {
            ko(e, p);
          }
        while (!0);
        Oa(), na.current = l, te = a, Pe !== null ? n = 0 : (we = null, Te = 0, n = xe);
      }
      if (n !== 0) {
        if (n === 2 && (a = _a(e), a !== 0 && (r = a, n = Pl(e, a))), n === 1) throw t = er, tt(e, 0), Wn(e, r), Be(e, ze()), t;
        if (n === 6) Wn(e, r);
        else {
          if (a = e.current.alternate, (r & 30) === 0 && !xs(a) && (n = sa(e, r), n === 2 && (l = _a(e), l !== 0 && (r = l, n = Pl(e, l))), n === 1)) throw t = er, tt(e, 0), Wn(e, r), Be(e, ze()), t;
          switch (e.finishedWork = a, e.finishedLanes = r, n) {
            case 0:
            case 1:
              throw Error(f(345));
            case 2:
              rt(e, qe);
              break;
            case 3:
              if (Wn(e, r), (r & 130023424) === r && (n = Sl + 500 - ze(), 10 < n)) {
                if (kr(e, 0) !== 0) break;
                if (a = e.suspendedLanes, (a & r) !== r) {
                  Qe(), e.pingedLanes |= e.suspendedLanes & a;
                  break;
                }
                e.timeoutHandle = tn(rt.bind(null, e, qe), n);
                break;
              }
              rt(e, qe);
              break;
            case 4:
              if (Wn(e, r), (r & 4194240) === r) break;
              for (n = e.eventTimes, a = -1; 0 < r; ) {
                var s = 31 - mn(r);
                l = 1 << s, s = n[s], s > a && (a = s), r &= ~l;
              }
              if (r = a, r = ze() - r, r = (120 > r ? 120 : 480 > r ? 480 : 1080 > r ? 1080 : 1920 > r ? 1920 : 3e3 > r ? 3e3 : 4320 > r ? 4320 : 1960 * Ps(r / 1960)) - r, 10 < r) {
                e.timeoutHandle = tn(rt.bind(null, e, qe), r);
                break;
              }
              rt(e, qe);
              break;
            case 5:
              rt(e, qe);
              break;
            default:
              throw Error(f(329));
          }
        }
      }
      return Be(e, ze()), e.callbackNode === t ? yo.bind(null, e) : null;
    }
    function Pl(e, n) {
      var t = nr;
      return e.current.memoizedState.isDehydrated && (tt(e, n).flags |= 256), e = sa(e, n), e !== 2 && (n = qe, qe = t, n !== null && xl(n)), e;
    }
    function xl(e) {
      qe === null ? qe = e : qe.push.apply(qe, e);
    }
    function xs(e) {
      for (var n = e; ; ) {
        if (n.flags & 16384) {
          var t = n.updateQueue;
          if (t !== null && (t = t.stores, t !== null)) for (var r = 0; r < t.length; r++) {
            var a = t[r], l = a.getSnapshot;
            a = a.value;
            try {
              if (!yn(l(), a)) return !1;
            } catch {
              return !1;
            }
          }
        }
        if (t = n.child, n.subtreeFlags & 16384 && t !== null) t.return = n, n = t;
        else {
          if (n === e) break;
          for (; n.sibling === null; ) {
            if (n.return === null || n.return === e) return !0;
            n = n.return;
          }
          n.sibling.return = n.return, n = n.sibling;
        }
      }
      return !0;
    }
    function Wn(e, n) {
      for (n &= ~yl, n &= ~ta, e.suspendedLanes |= n, e.pingedLanes &= ~n, e = e.expirationTimes; 0 < n; ) {
        var t = 31 - mn(n), r = 1 << t;
        e[t] = -1, n &= ~r;
      }
    }
    function So(e) {
      if ((te & 6) !== 0) throw Error(f(327));
      at();
      var n = kr(e, 0);
      if ((n & 1) === 0) return Be(e, ze()), null;
      var t = sa(e, n);
      if (e.tag !== 0 && t === 2) {
        var r = _a(e);
        r !== 0 && (n = r, t = Pl(e, r));
      }
      if (t === 1) throw t = er, tt(e, 0), Wn(e, n), Be(e, ze()), t;
      if (t === 6) throw Error(f(345));
      return e.finishedWork = e.current.alternate, e.finishedLanes = n, rt(e, qe), Be(e, ze()), null;
    }
    function Eo(e) {
      Hn !== null && Hn.tag === 0 && (te & 6) === 0 && at();
      var n = te;
      te |= 1;
      var t = Ee.transition, r = ue;
      try {
        if (Ee.transition = null, ue = 1, e) return e();
      } finally {
        ue = r, Ee.transition = t, te = n, (te & 6) === 0 && Sn();
      }
    }
    function Cl() {
      en = St.current, me(St);
    }
    function tt(e, n) {
      e.finishedWork = null, e.finishedLanes = 0;
      var t = e.timeoutHandle;
      if (t !== Lt && (e.timeoutHandle = Lt, Ln(t)), Pe !== null) for (t = Pe.return; t !== null; ) {
        var r = t;
        switch (Ya(r), r.tag) {
          case 1:
            r = r.type.childContextTypes, r != null && br();
            break;
          case 3:
            bt(), me(Ye), me(Me), Ga();
            break;
          case 5:
            Xa(r);
            break;
          case 4:
            bt();
            break;
          case 13:
            me(ye);
            break;
          case 19:
            me(ye);
            break;
          case 10:
            Aa(r.type._context);
            break;
          case 22:
          case 23:
            Cl();
        }
        t = t.return;
      }
      if (we = e, Pe = e = Un(e.current, null), Te = en = n, xe = 0, er = null, yl = ta = Et = 0, qe = nr = null, En !== null) {
        for (n = 0; n < En.length; n++) if (t = En[n], r = t.interleaved, r !== null) {
          t.interleaved = null;
          var a = r.next, l = t.pending;
          if (l !== null) {
            var s = l.next;
            l.next = a, r.next = s;
          }
          t.pending = r;
        }
        En = null;
      }
      return e;
    }
    function ko(e, n) {
      do {
        var t = Pe;
        try {
          if (Oa(), Ir.current = Qr, Dr) {
            for (var r = Se.memoizedState; r !== null; ) {
              var a = r.queue;
              a !== null && (a.pending = null), r = r.next;
            }
            Dr = !1;
          }
          if (yt = 0, Ne = Re = Se = null, $t = !1, qt = 0, bl.current = null, t === null || t.return === null) {
            xe = 1, er = n, Pe = null;
            break;
          }
          e: {
            var l = e, s = t.return, p = t, w = n;
            if (n = Te, p.flags |= 32768, w !== null && typeof w == "object" && typeof w.then == "function") {
              var j = w, H = p, K = H.tag;
              if ((H.mode & 1) === 0 && (K === 0 || K === 11 || K === 15)) {
                var X = H.alternate;
                X ? (H.updateQueue = X.updateQueue, H.memoizedState = X.memoizedState, H.lanes = X.lanes) : (H.updateQueue = null, H.memoizedState = null);
              }
              var de = Qi(s);
              if (de !== null) {
                de.flags &= -257, Wi(de, s, p, l, n), de.mode & 1 && Hi(l, j, n), n = de, w = j;
                var B = n.updateQueue;
                if (B === null) {
                  var Oe = /* @__PURE__ */ new Set();
                  Oe.add(w), n.updateQueue = Oe;
                } else B.add(w);
                break e;
              } else {
                if ((n & 1) === 0) {
                  Hi(l, j, n), zl();
                  break e;
                }
                w = Error(f(426));
              }
            } else if (ve && p.mode & 1) {
              var pn = Qi(s);
              if (pn !== null) {
                (pn.flags & 65536) === 0 && (pn.flags |= 256), Wi(pn, s, p, l, n), Ba(w);
                break e;
              }
            }
            l = w, xe !== 4 && (xe = 2), nr === null ? nr = [l] : nr.push(l), w = al(w, p), p = s;
            do {
              switch (p.tag) {
                case 3:
                  p.flags |= 65536, n &= -n, p.lanes |= n;
                  var b = Ai(p, w, n);
                  ii(p, b);
                  break e;
                case 1:
                  l = w;
                  var h = p.type, E = p.stateNode;
                  if ((p.flags & 128) === 0 && (typeof h.getDerivedStateFromError == "function" || E !== null && typeof E.componentDidCatch == "function" && (Fn === null || !Fn.has(E)))) {
                    p.flags |= 65536, n &= -n, p.lanes |= n;
                    var A = Fi(p, l, n);
                    ii(p, A);
                    break e;
                  }
              }
              p = p.return;
            } while (p !== null);
          }
          xo(t);
        } catch (V) {
          n = V, Pe === t && t !== null && (Pe = t = t.return);
          continue;
        }
        break;
      } while (!0);
    }
    function wo() {
      var e = na.current;
      return na.current = Qr, e === null ? Qr : e;
    }
    function zl() {
      (xe === 0 || xe === 3 || xe === 2) && (xe = 4), we === null || (Et & 268435455) === 0 && (ta & 268435455) === 0 || Wn(we, Te);
    }
    function sa(e, n) {
      var t = te;
      te |= 2;
      var r = wo();
      we === e && Te === n || tt(e, n);
      do
        try {
          Cs();
          break;
        } catch (a) {
          ko(e, a);
        }
      while (!0);
      if (Oa(), te = t, na.current = r, Pe !== null) throw Error(f(261));
      return we = null, Te = 0, xe;
    }
    function Cs() {
      for (; Pe !== null; ) Po(Pe);
    }
    function zs() {
      for (; Pe !== null && !Ku(); ) Po(Pe);
    }
    function Po(e) {
      var n = No(e.alternate, e, en);
      e.memoizedProps = e.pendingProps, n === null ? xo(e) : Pe = n, bl.current = null;
    }
    function xo(e) {
      var n = e;
      do {
        var t = n.alternate;
        if (e = n.return, (n.flags & 32768) === 0) {
          if (t = gs(t, n, en), t !== null) {
            Pe = t;
            return;
          }
        } else {
          if (t = ys(t, n), t !== null) {
            t.flags &= 32767, Pe = t;
            return;
          }
          if (e !== null) e.flags |= 32768, e.subtreeFlags = 0, e.deletions = null;
          else {
            xe = 6, Pe = null;
            return;
          }
        }
        if (n = n.sibling, n !== null) {
          Pe = n;
          return;
        }
        Pe = n = e;
      } while (n !== null);
      xe === 0 && (xe = 5);
    }
    function rt(e, n) {
      var t = ue, r = Ee.transition;
      try {
        Ee.transition = null, ue = 1, Ns(e, n, t);
      } finally {
        Ee.transition = r, ue = t;
      }
      return null;
    }
    function Ns(e, n, t) {
      do
        at();
      while (Hn !== null);
      if ((te & 6) !== 0) throw Error(f(327));
      var r = e.finishedWork, a = e.finishedLanes;
      if (r === null) return null;
      if (e.finishedWork = null, e.finishedLanes = 0, r === e.current) throw Error(f(177));
      e.callbackNode = null, e.callbackPriority = 0;
      var l = r.lanes | r.childLanes;
      if (Zu(e, l), e === we && (Pe = we = null, Te = 0), (r.subtreeFlags & 2064) === 0 && (r.flags & 2064) === 0 || aa || (aa = !0, _o(Ra, function() {
        return at(), null;
      })), l = (r.flags & 15990) !== 0, (r.subtreeFlags & 15990) !== 0 || l) {
        l = Ee.transition, Ee.transition = null;
        var s = ue;
        ue = 1;
        var p = te;
        te |= 4, bl.current = null, Es(e, r), ks(e, r), q(e.containerInfo), e.current = r, ws(r), es(), te = p, ue = s, Ee.transition = l;
      } else e.current = r;
      if (aa && (aa = !1, Hn = e, la = a), l = e.pendingLanes, l === 0 && (Fn = null), rs(r.stateNode), Be(e, ze()), n !== null) for (t = e.onRecoverableError, r = 0; r < n.length; r++) t(n[r]);
      if (ra) throw ra = !1, e = kl, kl = null, e;
      return (la & 1) !== 0 && e.tag !== 0 && at(), l = e.pendingLanes, (l & 1) !== 0 ? e === wl ? tr++ : (tr = 0, wl = e) : tr = 0, Sn(), null;
    }
    function at() {
      if (Hn !== null) {
        var e = ni(la), n = Ee.transition, t = ue;
        try {
          if (Ee.transition = null, ue = 16 > e ? 16 : e, Hn === null) var r = !1;
          else {
            if (e = Hn, Hn = null, la = 0, (te & 6) !== 0) throw Error(f(331));
            var a = te;
            for (te |= 4, O = e.current; O !== null; ) {
              var l = O, s = l.child;
              if ((O.flags & 16) !== 0) {
                var p = l.deletions;
                if (p !== null) {
                  for (var w = 0; w < p.length; w++) {
                    var j = p[w];
                    for (O = j; O !== null; ) {
                      var H = O;
                      switch (H.tag) {
                        case 0:
                        case 11:
                        case 15:
                          nt(8, H, l);
                      }
                      var K = H.child;
                      if (K !== null) K.return = H, O = K;
                      else for (; O !== null; ) {
                        H = O;
                        var X = H.sibling, de = H.return;
                        if (uo(H), H === j) {
                          O = null;
                          break;
                        }
                        if (X !== null) {
                          X.return = de, O = X;
                          break;
                        }
                        O = de;
                      }
                    }
                  }
                  var B = l.alternate;
                  if (B !== null) {
                    var Oe = B.child;
                    if (Oe !== null) {
                      B.child = null;
                      do {
                        var pn = Oe.sibling;
                        Oe.sibling = null, Oe = pn;
                      } while (Oe !== null);
                    }
                  }
                  O = l;
                }
              }
              if ((l.subtreeFlags & 2064) !== 0 && s !== null) s.return = l, O = s;
              else e: for (; O !== null; ) {
                if (l = O, (l.flags & 2048) !== 0) switch (l.tag) {
                  case 0:
                  case 11:
                  case 15:
                    nt(9, l, l.return);
                }
                var b = l.sibling;
                if (b !== null) {
                  b.return = l.return, O = b;
                  break e;
                }
                O = l.return;
              }
            }
            var h = e.current;
            for (O = h; O !== null; ) {
              s = O;
              var E = s.child;
              if ((s.subtreeFlags & 2064) !== 0 && E !== null) E.return = s, O = E;
              else e: for (s = h; O !== null; ) {
                if (p = O, (p.flags & 2048) !== 0) try {
                  switch (p.tag) {
                    case 0:
                    case 11:
                    case 15:
                      Zt(9, p);
                  }
                } catch (V) {
                  Ve(p, p.return, V);
                }
                if (p === s) {
                  O = null;
                  break e;
                }
                var A = p.sibling;
                if (A !== null) {
                  A.return = p.return, O = A;
                  break e;
                }
                O = p.return;
              }
            }
            if (te = a, Sn(), bn && typeof bn.onPostCommitFiberRoot == "function") try {
              bn.onPostCommitFiberRoot(wr, e);
            } catch {
            }
            r = !0;
          }
          return r;
        } finally {
          ue = t, Ee.transition = n;
        }
      }
      return !1;
    }
    function Co(e, n, t) {
      n = al(t, n), n = Ai(e, n, 1), An(e, n), n = Qe(), e = ua(e, 1), e !== null && (Ft(e, 1, n), Be(e, n));
    }
    function Ve(e, n, t) {
      if (e.tag === 3) Co(e, e, t);
      else for (; n !== null; ) {
        if (n.tag === 3) {
          Co(n, e, t);
          break;
        } else if (n.tag === 1) {
          var r = n.stateNode;
          if (typeof n.type.getDerivedStateFromError == "function" || typeof r.componentDidCatch == "function" && (Fn === null || !Fn.has(r))) {
            e = al(t, e), e = Fi(n, e, 1), An(n, e), e = Qe(), n = ua(n, 1), n !== null && (Ft(n, 1, e), Be(n, e));
            break;
          }
        }
        n = n.return;
      }
    }
    function _s(e, n, t) {
      var r = e.pingCache;
      r !== null && r.delete(n), n = Qe(), e.pingedLanes |= e.suspendedLanes & t, we === e && (Te & t) === t && (xe === 4 || xe === 3 && (Te & 130023424) === Te && 500 > ze() - Sl ? tt(e, 0) : yl |= t), Be(e, n);
    }
    function zo(e, n) {
      n === 0 && ((e.mode & 1) === 0 ? n = 1 : (n = Er, Er <<= 1, (Er & 130023424) === 0 && (Er = 4194304)));
      var t = Qe();
      e = ua(e, n), e !== null && (Ft(e, n, t), Be(e, t));
    }
    function Ts(e) {
      var n = e.memoizedState, t = 0;
      n !== null && (t = n.retryLane), zo(e, t);
    }
    function Ls(e, n) {
      var t = 0;
      switch (e.tag) {
        case 13:
          var r = e.stateNode, a = e.memoizedState;
          a !== null && (t = a.retryLane);
          break;
        case 19:
          r = e.stateNode;
          break;
        default:
          throw Error(f(314));
      }
      r !== null && r.delete(n), zo(e, t);
    }
    var No;
    No = function(e, n, t) {
      if (e !== null) if (e.memoizedProps !== n.pendingProps || Ye.current) Ke = !0;
      else {
        if ((e.lanes & t) === 0 && (n.flags & 128) === 0) return Ke = !1, bs(e, n, t);
        Ke = (e.flags & 131072) !== 0;
      }
      else Ke = !1, ve && (n.flags & 1048576) !== 0 && di(n, jr, n.index);
      switch (n.lanes = 0, n.tag) {
        case 2:
          var r = n.type;
          e !== null && (e.alternate = null, n.alternate = null, n.flags |= 2), e = n.pendingProps;
          var a = ct(n, Me.current);
          dt(n, t), a = Ka(null, n, r, e, a, t);
          var l = el();
          return n.flags |= 1, typeof a == "object" && a !== null && typeof a.render == "function" && a.$$typeof === void 0 ? (n.tag = 1, n.memoizedState = null, n.updateQueue = null, $e(r) ? (l = !0, yr(n)) : l = !1, n.memoizedState = a.state !== null && a.state !== void 0 ? a.state : null, Ha(n), a.updater = Tr, n.stateNode = a, a._reactInternals = n, Wa(n, r, e, t), n = ol(null, n, r, !0, l, t)) : (n.tag = 0, ve && l && Ua(n), He(null, n, a, t), n = n.child), n;
        case 16:
          r = n.elementType;
          e: {
            switch (e !== null && (e.alternate = null, n.alternate = null, n.flags |= 2), e = n.pendingProps, a = r._init, r = a(r._payload), n.type = r, a = n.tag = Ms(r), e = gn(r, e), a) {
              case 0:
                n = il(null, n, r, e, t);
                break e;
              case 1:
                n = Ji(
                  null,
                  n,
                  r,
                  e,
                  t
                );
                break e;
              case 11:
                n = $i(null, n, r, e, t);
                break e;
              case 14:
                n = qi(null, n, r, gn(r.type, e), t);
                break e;
            }
            throw Error(f(306, r, ""));
          }
          return n;
        case 0:
          return r = n.type, a = n.pendingProps, a = n.elementType === r ? a : gn(r, a), il(e, n, r, a, t);
        case 1:
          return r = n.type, a = n.pendingProps, a = n.elementType === r ? a : gn(r, a), Ji(e, n, r, a, t);
        case 3:
          e: {
            if (Gi(n), e === null) throw Error(f(387));
            r = n.pendingProps, l = n.memoizedState, a = l.element, li(e, n), _r(n, r, null, t);
            var s = n.memoizedState;
            if (r = s.element, je && l.isDehydrated) if (l = {
              element: r,
              isDehydrated: !1,
              cache: s.cache,
              transitions: s.transitions
            }, n.updateQueue.baseState = l, n.memoizedState = l, n.flags & 256) {
              a = Error(f(423)), n = Zi(e, n, r, t, a);
              break e;
            } else if (r !== a) {
              a = Error(f(424)), n = Zi(e, n, r, t, a);
              break e;
            } else for (je && (Ze = Ru(n.stateNode.containerInfo), Ge = n, ve = !0, vn = null, Ht = !1), t = bi(n, null, r, t), n.child = t; t; ) t.flags = t.flags & -3 | 4096, t = t.sibling;
            else {
              if (mt(), r === a) {
                n = Tn(e, n, t);
                break e;
              }
              He(e, n, r, t);
            }
            n = n.child;
          }
          return n;
        case 5:
          return yi(n), e === null && qa(n), r = n.type, a = n.pendingProps, l = e !== null ? e.memoizedProps : null, s = a.children, Ce(r, a) ? s = null : l !== null && Ce(r, l) && (n.flags |= 32), Xi(e, n), He(e, n, s, t), n.child;
        case 6:
          return e === null && qa(n), null;
        case 13:
          return Ki(e, n, t);
        case 4:
          return Va(n, n.stateNode.containerInfo), r = n.pendingProps, e === null ? n.child = gt(n, null, r, t) : He(e, n, r, t), n.child;
        case 11:
          return r = n.type, a = n.pendingProps, a = n.elementType === r ? a : gn(r, a), $i(e, n, r, a, t);
        case 7:
          return He(e, n, n.pendingProps, t), n.child;
        case 8:
          return He(e, n, n.pendingProps.children, t), n.child;
        case 12:
          return He(e, n, n.pendingProps.children, t), n.child;
        case 10:
          e: {
            if (r = n.type._context, a = n.pendingProps, l = n.memoizedProps, s = a.value, ai(n, r, s), l !== null) if (yn(l.value, s)) {
              if (l.children === a.children && !Ye.current) {
                n = Tn(e, n, t);
                break e;
              }
            } else for (l = n.child, l !== null && (l.return = n); l !== null; ) {
              var p = l.dependencies;
              if (p !== null) {
                s = l.child;
                for (var w = p.firstContext; w !== null; ) {
                  if (w.context === r) {
                    if (l.tag === 1) {
                      w = Cn(-1, t & -t), w.tag = 2;
                      var j = l.updateQueue;
                      if (j !== null) {
                        j = j.shared;
                        var H = j.pending;
                        H === null ? w.next = w : (w.next = H.next, H.next = w), j.pending = w;
                      }
                    }
                    l.lanes |= t, w = l.alternate, w !== null && (w.lanes |= t), Fa(l.return, t, n), p.lanes |= t;
                    break;
                  }
                  w = w.next;
                }
              } else if (l.tag === 10) s = l.type === n.type ? null : l.child;
              else if (l.tag === 18) {
                if (s = l.return, s === null) throw Error(f(341));
                s.lanes |= t, p = s.alternate, p !== null && (p.lanes |= t), Fa(s, t, n), s = l.sibling;
              } else s = l.child;
              if (s !== null) s.return = l;
              else for (s = l; s !== null; ) {
                if (s === n) {
                  s = null;
                  break;
                }
                if (l = s.sibling, l !== null) {
                  l.return = s.return, s = l;
                  break;
                }
                s = s.return;
              }
              l = s;
            }
            He(e, n, a.children, t), n = n.child;
          }
          return n;
        case 9:
          return a = n.type, r = n.pendingProps.children, dt(n, t), a = ln(a), r = r(a), n.flags |= 1, He(e, n, r, t), n.child;
        case 14:
          return r = n.type, a = gn(r, n.pendingProps), a = gn(r.type, a), qi(e, n, r, a, t);
        case 15:
          return Bi(e, n, n.type, n.pendingProps, t);
        case 17:
          return r = n.type, a = n.pendingProps, a = n.elementType === r ? a : gn(r, a), e !== null && (e.alternate = null, n.alternate = null, n.flags |= 2), n.tag = 1, $e(r) ? (e = !0, yr(n)) : e = !1, dt(n, t), ci(n, r, a), Wa(n, r, a, t), ol(null, n, r, !0, e, t);
        case 19:
          return ro(e, n, t);
        case 22:
          return Vi(e, n, t);
      }
      throw Error(f(156, n.tag));
    };
    function _o(e, n) {
      return ja(e, n);
    }
    function js(e, n, t, r) {
      this.tag = e, this.key = t, this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null, this.index = 0, this.ref = null, this.pendingProps = n, this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null, this.mode = r, this.subtreeFlags = this.flags = 0, this.deletions = null, this.childLanes = this.lanes = 0, this.alternate = null;
    }
    function dn(e, n, t, r) {
      return new js(e, n, t, r);
    }
    function Nl(e) {
      return e = e.prototype, !(!e || !e.isReactComponent);
    }
    function Ms(e) {
      if (typeof e == "function") return Nl(e) ? 1 : 0;
      if (e != null) {
        if (e = e.$$typeof, e === L) return 11;
        if (e === N) return 14;
      }
      return 2;
    }
    function Un(e, n) {
      var t = e.alternate;
      return t === null ? (t = dn(e.tag, n, e.key, e.mode), t.elementType = e.elementType, t.type = e.type, t.stateNode = e.stateNode, t.alternate = e, e.alternate = t) : (t.pendingProps = n, t.type = e.type, t.flags = 0, t.subtreeFlags = 0, t.deletions = null), t.flags = e.flags & 14680064, t.childLanes = e.childLanes, t.lanes = e.lanes, t.child = e.child, t.memoizedProps = e.memoizedProps, t.memoizedState = e.memoizedState, t.updateQueue = e.updateQueue, n = e.dependencies, t.dependencies = n === null ? null : { lanes: n.lanes, firstContext: n.firstContext }, t.sibling = e.sibling, t.index = e.index, t.ref = e.ref, t;
    }
    function ca(e, n, t, r, a, l) {
      var s = 2;
      if (r = e, typeof e == "function") Nl(e) && (s = 1);
      else if (typeof e == "string") s = 5;
      else e: switch (e) {
        case c:
          return lt(t.children, a, l, n);
        case d:
          s = 8, a |= 8;
          break;
        case m:
          return e = dn(12, t, n, a | 2), e.elementType = m, e.lanes = l, e;
        case T:
          return e = dn(13, t, n, a), e.elementType = T, e.lanes = l, e;
        case C:
          return e = dn(19, t, n, a), e.elementType = C, e.lanes = l, e;
        case R:
          return fa(t, a, l, n);
        default:
          if (typeof e == "object" && e !== null) switch (e.$$typeof) {
            case k:
              s = 10;
              break e;
            case x:
              s = 9;
              break e;
            case L:
              s = 11;
              break e;
            case N:
              s = 14;
              break e;
            case _:
              s = 16, r = null;
              break e;
          }
          throw Error(f(130, e == null ? e : typeof e, ""));
      }
      return n = dn(s, t, n, a), n.elementType = e, n.type = r, n.lanes = l, n;
    }
    function lt(e, n, t, r) {
      return e = dn(7, e, r, n), e.lanes = t, e;
    }
    function fa(e, n, t, r) {
      return e = dn(22, e, r, n), e.elementType = R, e.lanes = t, e.stateNode = {}, e;
    }
    function _l(e, n, t) {
      return e = dn(6, e, null, n), e.lanes = t, e;
    }
    function Tl(e, n, t) {
      return n = dn(4, e.children !== null ? e.children : [], e.key, n), n.lanes = t, n.stateNode = { containerInfo: e.containerInfo, pendingChildren: null, implementation: e.implementation }, n;
    }
    function Rs(e, n, t, r, a) {
      this.tag = n, this.containerInfo = e, this.finishedWork = this.pingCache = this.current = this.pendingChildren = null, this.timeoutHandle = Lt, this.callbackNode = this.pendingContext = this.context = null, this.callbackPriority = 0, this.eventTimes = Ta(0), this.expirationTimes = Ta(-1), this.entangledLanes = this.finishedLanes = this.mutableReadLanes = this.expiredLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0, this.entanglements = Ta(0), this.identifierPrefix = r, this.onRecoverableError = a, je && (this.mutableSourceEagerHydrationData = null);
    }
    function To(e, n, t, r, a, l, s, p, w) {
      return e = new Rs(e, n, t, p, w), n === 1 ? (n = 1, l === !0 && (n |= 8)) : n = 0, l = dn(3, null, null, n), e.current = l, l.stateNode = e, l.memoizedState = { element: r, isDehydrated: t, cache: null, transitions: null }, Ha(l), e;
    }
    function Lo(e) {
      if (!e) return Dn;
      e = e._reactInternals;
      e: {
        if (fe(e) !== e || e.tag !== 1) throw Error(f(170));
        var n = e;
        do {
          switch (n.tag) {
            case 3:
              n = n.stateNode.context;
              break e;
            case 1:
              if ($e(n.type)) {
                n = n.stateNode.__reactInternalMemoizedMergedChildContext;
                break e;
              }
          }
          n = n.return;
        } while (n !== null);
        throw Error(f(171));
      }
      if (e.tag === 1) {
        var t = e.type;
        if ($e(t)) return Kl(e, t, n);
      }
      return n;
    }
    function jo(e) {
      var n = e._reactInternals;
      if (n === void 0)
        throw typeof e.render == "function" ? Error(f(188)) : (e = Object.keys(e).join(","), Error(f(268, e)));
      return e = F(n), e === null ? null : e.stateNode;
    }
    function Mo(e, n) {
      if (e = e.memoizedState, e !== null && e.dehydrated !== null) {
        var t = e.retryLane;
        e.retryLane = t !== 0 && t < n ? t : n;
      }
    }
    function Ll(e, n) {
      Mo(e, n), (e = e.alternate) && Mo(e, n);
    }
    function Is(e) {
      return e = F(e), e === null ? null : e.stateNode;
    }
    function Ds() {
      return null;
    }
    return u.attemptContinuousHydration = function(e) {
      if (e.tag === 13) {
        var n = Qe();
        fn(e, 134217728, n), Ll(e, 134217728);
      }
    }, u.attemptHydrationAtCurrentPriority = function(e) {
      if (e.tag === 13) {
        var n = Qe(), t = Qn(e);
        fn(e, t, n), Ll(e, t);
      }
    }, u.attemptSynchronousHydration = function(e) {
      switch (e.tag) {
        case 3:
          var n = e.stateNode;
          if (n.current.memoizedState.isDehydrated) {
            var t = At(n.pendingLanes);
            t !== 0 && (La(n, t | 1), Be(n, ze()), (te & 6) === 0 && (kt(), Sn()));
          }
          break;
        case 13:
          var r = Qe();
          Eo(function() {
            return fn(e, 1, r);
          }), Ll(e, 1);
      }
    }, u.batchedUpdates = function(e, n) {
      var t = te;
      te |= 1;
      try {
        return e(n);
      } finally {
        te = t, te === 0 && (kt(), Pr && Sn());
      }
    }, u.createComponentSelector = function(e) {
      return { $$typeof: Jr, value: e };
    }, u.createContainer = function(e, n, t, r, a, l, s) {
      return To(e, n, !1, null, t, r, a, l, s);
    }, u.createHasPseudoClassSelector = function(e) {
      return { $$typeof: Gr, value: e };
    }, u.createHydrationContainer = function(e, n, t, r, a, l, s, p, w) {
      return e = To(t, r, !0, e, a, l, s, p, w), e.context = Lo(null), t = e.current, r = Qe(), a = Qn(t), l = Cn(r, a), l.callback = n ?? null, An(t, l), e.current.lanes = a, Ft(e, a, r), Be(e, r), e;
    }, u.createPortal = function(e, n, t) {
      var r = 3 < arguments.length && arguments[3] !== void 0 ? arguments[3] : null;
      return { $$typeof: v, key: r == null ? null : "" + r, children: e, containerInfo: n, implementation: t };
    }, u.createRoleSelector = function(e) {
      return { $$typeof: Zr, value: e };
    }, u.createTestNameSelector = function(e) {
      return { $$typeof: Kr, value: e };
    }, u.createTextSelector = function(e) {
      return { $$typeof: ea, value: e };
    }, u.deferredUpdates = function(e) {
      var n = ue, t = Ee.transition;
      try {
        return Ee.transition = null, ue = 16, e();
      } finally {
        ue = n, Ee.transition = t;
      }
    }, u.discreteUpdates = function(e, n, t, r, a) {
      var l = ue, s = Ee.transition;
      try {
        return Ee.transition = null, ue = 1, e(n, t, r, a);
      } finally {
        ue = l, Ee.transition = s, te === 0 && kt();
      }
    }, u.findAllNodes = vl, u.findBoundingRects = function(e, n) {
      if (!Bn) throw Error(f(363));
      n = vl(e, n), e = [];
      for (var t = 0; t < n.length; t++) e.push(jt(n[t]));
      for (n = e.length - 1; 0 < n; n--) {
        t = e[n];
        for (var r = t.x, a = r + t.width, l = t.y, s = l + t.height, p = n - 1; 0 <= p; p--) if (n !== p) {
          var w = e[p], j = w.x, H = j + w.width, K = w.y, X = K + w.height;
          if (r >= j && l >= K && a <= H && s <= X) {
            e.splice(n, 1);
            break;
          } else if (r !== j || t.width !== w.width || X < l || K > s) {
            if (!(l !== K || t.height !== w.height || H < r || j > a)) {
              j > r && (w.width += j - r, w.x = r), H < a && (w.width = a - j), e.splice(n, 1);
              break;
            }
          } else {
            K > l && (w.height += K - l, w.y = l), X < s && (w.height = s - K), e.splice(n, 1);
            break;
          }
        }
      }
      return e;
    }, u.findHostInstance = jo, u.findHostInstanceWithNoPortals = function(e) {
      return e = re(e), e = e !== null ? ge(e) : null, e === null ? null : e.stateNode;
    }, u.findHostInstanceWithWarning = function(e) {
      return jo(e);
    }, u.flushControlled = function(e) {
      var n = te;
      te |= 1;
      var t = Ee.transition, r = ue;
      try {
        Ee.transition = null, ue = 1, e();
      } finally {
        ue = r, Ee.transition = t, te = n, te === 0 && (kt(), Sn());
      }
    }, u.flushPassiveEffects = at, u.flushSync = Eo, u.focusWithin = function(e, n) {
      if (!Bn) throw Error(f(363));
      for (e = hl(e), n = bo(e, n), n = Array.from(n), e = 0; e < n.length; ) {
        var t = n[e++];
        if (!jn(t)) {
          if (t.tag === 5 && Sa(t.stateNode)) return !0;
          for (t = t.child; t !== null; ) n.push(t), t = t.sibling;
        }
      }
      return !1;
    }, u.getCurrentUpdatePriority = function() {
      return ue;
    }, u.getFindAllNodesFailureDescription = function(e, n) {
      if (!Bn) throw Error(f(363));
      var t = 0, r = [];
      e = [hl(e), 0];
      for (var a = 0; a < e.length; ) {
        var l = e[a++], s = e[a++], p = n[s];
        if ((l.tag !== 5 || !jn(l)) && (ml(l, p) && (r.push(gl(p)), s++, s > t && (t = s)), s < n.length)) for (l = l.child; l !== null; ) e.push(l, s), l = l.sibling;
      }
      if (t < n.length) {
        for (e = []; t < n.length; t++) e.push(gl(n[t]));
        return `findAllNodes was able to match part of the selector:
  ` + (r.join(" > ") + `

No matching component was found for:
  `) + e.join(" > ");
      }
      return null;
    }, u.getPublicRootInstance = function(e) {
      return e = e.current, e.child ? e.child.tag === 5 ? We(e.child.stateNode) : e.child.stateNode : null;
    }, u.injectIntoDevTools = function(e) {
      if (e = { bundleType: e.bundleType, version: e.version, rendererPackageName: e.rendererPackageName, rendererConfig: e.rendererConfig, overrideHookState: null, overrideHookStateDeletePath: null, overrideHookStateRenamePath: null, overrideProps: null, overridePropsDeletePath: null, overridePropsRenamePath: null, setErrorHandler: null, setSuspenseHandler: null, scheduleUpdate: null, currentDispatcherRef: P.ReactCurrentDispatcher, findHostInstanceByFiber: Is, findFiberByHostInstance: e.findFiberByHostInstance || Ds, findHostInstancesForRefresh: null, scheduleRefresh: null, scheduleRoot: null, setRefreshHandler: null, getCurrentFiber: null, reconcilerVersion: "18.0.0-fc46dba67-20220329" }, typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ > "u") e = !1;
      else {
        var n = __REACT_DEVTOOLS_GLOBAL_HOOK__;
        if (n.isDisabled || !n.supportsFiber) e = !0;
        else {
          try {
            wr = n.inject(e), bn = n;
          } catch {
          }
          e = !!n.checkDCE;
        }
      }
      return e;
    }, u.isAlreadyRendering = function() {
      return !1;
    }, u.observeVisibleRects = function(e, n, t, r) {
      if (!Bn) throw Error(f(363));
      e = vl(e, n);
      var a = pr(e, t, r).disconnect;
      return { disconnect: function() {
        a();
      } };
    }, u.registerMutableSourceForHydration = function(e, n) {
      var t = n._getVersion;
      t = t(n._source), e.mutableSourceEagerHydrationData == null ? e.mutableSourceEagerHydrationData = [n, t] : e.mutableSourceEagerHydrationData.push(n, t);
    }, u.runWithPriority = function(e, n) {
      var t = ue;
      try {
        return ue = e, n();
      } finally {
        ue = t;
      }
    }, u.shouldError = function() {
      return null;
    }, u.shouldSuspend = function() {
      return !1;
    }, u.updateContainer = function(e, n, t, r) {
      var a = n.current, l = Qe(), s = Qn(a);
      return t = Lo(t), n.context === null ? n.context = t : n.pendingContext = t, n = Cn(l, s), n.payload = { element: e }, r = r === void 0 ? null : r, r !== null && (n.callback = r), An(a, n), e = fn(a, s, l), e !== null && Nr(e, a, s), s;
    }, u;
  }), qo;
}
var Vo;
function sc() {
  return Vo || (Vo = 1, Qo.exports = uc()), Qo.exports;
}
var cc = sc();
const fc = /* @__PURE__ */ fu(cc);
var Xo = pu();
const ql = {}, dc = (o) => {
  Object.assign(ql, o);
};
function pc(o, u) {
  function i(c, {
    args: d = [],
    attach: m,
    ...k
  }, x) {
    let L = `${c[0].toUpperCase()}${c.slice(1)}`, T;
    if (c === "primitive") {
      if (k.object === void 0) throw new Error("R3F: Primitives without 'object' are invalid!");
      const C = k.object;
      T = zt(C, {
        type: c,
        root: x,
        attach: m,
        primitive: !0
      });
    } else {
      const C = ql[L];
      if (!C)
        throw new Error(`R3F: ${L} is not part of the THREE namespace! Did you forget to extend? See: https://docs.pmnd.rs/react-three-fiber/api/objects#using-3rd-party-objects-declaratively`);
      if (!Array.isArray(d)) throw new Error("R3F: The args prop must be an array!");
      T = zt(new C(...d), {
        type: c,
        root: x,
        attach: m,
        // Save args in case we need to reconstruct later for HMR
        memoizedProps: {
          args: d
        }
      });
    }
    return T.__r3f.attach === void 0 && (T instanceof Zs ? T.__r3f.attach = "geometry" : T instanceof Ks && (T.__r3f.attach = "material")), L !== "inject" && Dl(T, k), T;
  }
  function y(c, d) {
    let m = !1;
    if (d) {
      var k, x;
      (k = d.__r3f) != null && k.attach ? Il(c, d, d.__r3f.attach) : d.isObject3D && c.isObject3D && (c.add(d), m = !0), m || (x = c.__r3f) == null || x.objects.push(d), d.__r3f || zt(d, {}), d.__r3f.parent = c, Yl(d), Nt(d);
    }
  }
  function S(c, d, m) {
    let k = !1;
    if (d) {
      var x, L;
      if ((x = d.__r3f) != null && x.attach)
        Il(c, d, d.__r3f.attach);
      else if (d.isObject3D && c.isObject3D) {
        d.parent = c, d.dispatchEvent({
          type: "added"
        });
        const T = c.children.filter((N) => N !== d), C = T.indexOf(m);
        c.children = [...T.slice(0, C), d, ...T.slice(C)], k = !0;
      }
      k || (L = c.__r3f) == null || L.objects.push(d), d.__r3f || zt(d, {}), d.__r3f.parent = c, Yl(d), Nt(d);
    }
  }
  function f(c, d, m = !1) {
    c && [...c].forEach((k) => P(d, k, m));
  }
  function P(c, d, m) {
    if (d) {
      var k, x, L;
      if (d.__r3f && (d.__r3f.parent = null), (k = c.__r3f) != null && k.objects && (c.__r3f.objects = c.__r3f.objects.filter((R) => R !== d)), (x = d.__r3f) != null && x.attach)
        eu(c, d, d.__r3f.attach);
      else if (d.isObject3D && c.isObject3D) {
        var T;
        c.remove(d), (T = d.__r3f) != null && T.root && yc(ma(d), d);
      }
      const N = (L = d.__r3f) == null ? void 0 : L.primitive, _ = !N && (m === void 0 ? d.dispose !== null : m);
      if (!N) {
        var C;
        f((C = d.__r3f) == null ? void 0 : C.objects, d, _), f(d.children, d, _);
      }
      if (delete d.__r3f, _ && d.dispose && d.type !== "Scene") {
        const R = () => {
          try {
            d.dispose();
          } catch {
          }
        };
        typeof IS_REACT_ACT_ENVIRONMENT > "u" ? Xo.unstable_scheduleCallback(Xo.unstable_IdlePriority, R) : R();
      }
      Nt(c);
    }
  }
  function z(c, d, m, k) {
    var x;
    const L = (x = c.__r3f) == null ? void 0 : x.parent;
    if (!L) return;
    const T = i(d, m, c.__r3f.root);
    if (c.children) {
      for (const C of c.children)
        C.__r3f && y(T, C);
      c.children = c.children.filter((C) => !C.__r3f);
    }
    c.__r3f.objects.forEach((C) => y(T, C)), c.__r3f.objects = [], c.__r3f.autoRemovedBeforeAppend || P(L, c), T.parent && (T.__r3f.autoRemovedBeforeAppend = !0), y(L, T), T.raycast && T.__r3f.eventCount && ma(T).getState().internal.interaction.push(T), [k, k.alternate].forEach((C) => {
      C !== null && (C.stateNode = T, C.ref && (typeof C.ref == "function" ? C.ref(T) : C.ref.current = T));
    });
  }
  const v = () => console.warn("Text is not allowed in the R3F tree! This could be stray whitespace or characters.");
  return {
    reconciler: fc({
      createInstance: i,
      removeChild: P,
      appendChild: y,
      appendInitialChild: y,
      insertBefore: S,
      supportsMutation: !0,
      isPrimaryRenderer: !1,
      supportsPersistence: !1,
      supportsHydration: !1,
      noTimeout: -1,
      appendChildToContainer: (c, d) => {
        if (!d) return;
        const m = c.getState().scene;
        m.__r3f && (m.__r3f.root = c, y(m, d));
      },
      removeChildFromContainer: (c, d) => {
        d && P(c.getState().scene, d);
      },
      insertInContainerBefore: (c, d, m) => {
        if (!d || !m) return;
        const k = c.getState().scene;
        k.__r3f && S(k, d, m);
      },
      getRootHostContext: () => null,
      getChildHostContext: (c) => c,
      finalizeInitialChildren(c) {
        var d;
        return !!((d = c?.__r3f) != null ? d : {}).handlers;
      },
      prepareUpdate(c, d, m, k) {
        var x;
        if (((x = c?.__r3f) != null ? x : {}).primitive && k.object && k.object !== c)
          return [!0];
        {
          const {
            args: L = [],
            children: T,
            ...C
          } = k, {
            args: N = [],
            children: _,
            ...R
          } = m;
          if (!Array.isArray(L)) throw new Error("R3F: the args prop must be an array!");
          if (L.some((Y, $) => Y !== N[$])) return [!0];
          const W = Su(c, C, R, !0);
          return W.changes.length ? [!1, W] : null;
        }
      },
      commitUpdate(c, [d, m], k, x, L, T) {
        d ? z(c, k, L, T) : Dl(c, m);
      },
      commitMount(c, d, m, k) {
        var x;
        const L = (x = c.__r3f) != null ? x : {};
        c.raycast && L.handlers && L.eventCount && ma(c).getState().internal.interaction.push(c);
      },
      getPublicInstance: (c) => c,
      prepareForCommit: () => null,
      preparePortalMount: (c) => zt(c.getState().scene),
      resetAfterCommit: () => {
      },
      shouldSetTextContent: () => !1,
      clearContainer: () => !1,
      hideInstance(c) {
        var d;
        const {
          attach: m,
          parent: k
        } = (d = c.__r3f) != null ? d : {};
        m && k && eu(k, c, m), c.isObject3D && (c.visible = !1), Nt(c);
      },
      unhideInstance(c, d) {
        var m;
        const {
          attach: k,
          parent: x
        } = (m = c.__r3f) != null ? m : {};
        k && x && Il(x, c, k), (c.isObject3D && d.visible == null || d.visible) && (c.visible = !0), Nt(c);
      },
      createTextInstance: v,
      hideTextInstance: v,
      unhideTextInstance: v,
      // https://github.com/pmndrs/react-three-fiber/pull/2360#discussion_r916356874
      // @ts-ignore
      getCurrentEventPriority: () => u ? u() : _t.DefaultEventPriority,
      beforeActiveInstanceBlur: () => {
      },
      afterActiveInstanceBlur: () => {
      },
      detachDeletedInstance: () => {
      },
      now: typeof performance < "u" && be.fun(performance.now) ? performance.now : be.fun(Date.now) ? Date.now : () => 0,
      // https://github.com/pmndrs/react-three-fiber/pull/2360#discussion_r920883503
      scheduleTimeout: be.fun(setTimeout) ? setTimeout : void 0,
      cancelTimeout: be.fun(clearTimeout) ? clearTimeout : void 0
    }),
    applyProps: Dl
  };
}
var Jo, Go;
const Rl = (o) => "colorSpace" in o || "outputColorSpace" in o, hu = () => {
  var o;
  return (o = ql.ColorManagement) != null ? o : null;
}, mu = (o) => o && o.isOrthographicCamera, hc = (o) => o && o.hasOwnProperty("current"), ur = typeof window < "u" && ((Jo = window.document) != null && Jo.createElement || ((Go = window.navigator) == null ? void 0 : Go.product) === "ReactNative") ? D.useLayoutEffect : D.useEffect;
function gu(o) {
  const u = D.useRef(o);
  return ur(() => {
    u.current = o;
  }, [o]), u;
}
function mc({
  set: o
}) {
  return ur(() => (o(new Promise(() => null)), () => o(!1)), [o]), null;
}
class vu extends D.Component {
  constructor(...u) {
    super(...u), this.state = {
      error: !1
    };
  }
  componentDidCatch(u) {
    this.props.set(u);
  }
  render() {
    return this.state.error ? null : this.props.children;
  }
}
vu.getDerivedStateFromError = () => ({
  error: !0
});
const bu = "__default", Zo = /* @__PURE__ */ new Map(), gc = (o) => o && !!o.memoized && !!o.changes;
function yu(o) {
  var u;
  const i = typeof window < "u" ? (u = window.devicePixelRatio) != null ? u : 2 : 1;
  return Array.isArray(o) ? Math.min(Math.max(o[0], i), o[1]) : o;
}
const rr = (o) => {
  var u;
  return (u = o.__r3f) == null ? void 0 : u.root.getState();
};
function ma(o) {
  let u = o.__r3f.root;
  for (; u.getState().previousRoot; ) u = u.getState().previousRoot;
  return u;
}
const be = {
  obj: (o) => o === Object(o) && !be.arr(o) && typeof o != "function",
  fun: (o) => typeof o == "function",
  str: (o) => typeof o == "string",
  num: (o) => typeof o == "number",
  boo: (o) => typeof o == "boolean",
  und: (o) => o === void 0,
  arr: (o) => Array.isArray(o),
  equ(o, u, {
    arrays: i = "shallow",
    objects: y = "reference",
    strict: S = !0
  } = {}) {
    if (typeof o != typeof u || !!o != !!u) return !1;
    if (be.str(o) || be.num(o)) return o === u;
    const f = be.obj(o);
    if (f && y === "reference") return o === u;
    const P = be.arr(o);
    if (P && i === "reference") return o === u;
    if ((P || f) && o === u) return !0;
    let z;
    for (z in o) if (!(z in u)) return !1;
    if (f && i === "shallow" && y === "shallow") {
      for (z in S ? u : o) if (!be.equ(o[z], u[z], {
        strict: S,
        objects: "reference"
      })) return !1;
    } else
      for (z in S ? u : o) if (o[z] !== u[z]) return !1;
    if (be.und(z)) {
      if (P && o.length === 0 && u.length === 0 || f && Object.keys(o).length === 0 && Object.keys(u).length === 0) return !0;
      if (o !== u) return !1;
    }
    return !0;
  }
};
function vc(o) {
  o.dispose && o.type !== "Scene" && o.dispose();
  for (const u in o)
    u.dispose == null || u.dispose(), delete o[u];
}
function zt(o, u) {
  const i = o;
  return i.__r3f = {
    type: "",
    root: null,
    previousAttach: null,
    memoizedProps: {},
    eventCount: 0,
    handlers: {},
    objects: [],
    parent: null,
    ...u
  }, o;
}
function Ul(o, u) {
  let i = o;
  if (u.includes("-")) {
    const y = u.split("-"), S = y.pop();
    return i = y.reduce((f, P) => f[P], o), {
      target: i,
      key: S
    };
  } else return {
    target: i,
    key: u
  };
}
const Ko = /-\d+$/;
function Il(o, u, i) {
  if (be.str(i)) {
    if (Ko.test(i)) {
      const f = i.replace(Ko, ""), {
        target: P,
        key: z
      } = Ul(o, f);
      Array.isArray(P[z]) || (P[z] = []);
    }
    const {
      target: y,
      key: S
    } = Ul(o, i);
    u.__r3f.previousAttach = y[S], y[S] = u;
  } else u.__r3f.previousAttach = i(o, u);
}
function eu(o, u, i) {
  var y, S;
  if (be.str(i)) {
    const {
      target: f,
      key: P
    } = Ul(o, i), z = u.__r3f.previousAttach;
    z === void 0 ? delete f[P] : f[P] = z;
  } else (y = u.__r3f) == null || y.previousAttach == null || y.previousAttach(o, u);
  (S = u.__r3f) == null || delete S.previousAttach;
}
function Su(o, {
  children: u,
  key: i,
  ref: y,
  ...S
}, {
  children: f,
  key: P,
  ref: z,
  ...v
} = {}, c = !1) {
  var d;
  const m = (d = o?.__r3f) != null ? d : {}, k = Object.entries(S), x = [];
  if (c) {
    const T = Object.keys(v);
    for (let C = 0; C < T.length; C++)
      S.hasOwnProperty(T[C]) || k.unshift([T[C], bu + "remove"]);
  }
  k.forEach(([T, C]) => {
    var N;
    if ((N = o.__r3f) != null && N.primitive && T === "object" || be.equ(C, v[T])) return;
    if (/^on(Pointer|Click|DoubleClick|ContextMenu|Wheel)/.test(T)) return x.push([T, C, !0, []]);
    let _ = [];
    T.includes("-") && (_ = T.split("-")), x.push([T, C, !1, _]);
    for (const R in S) {
      const W = S[R];
      R.startsWith(`${T}-`) && x.push([R, W, !1, R.split("-")]);
    }
  });
  const L = {
    ...S
  };
  return m.memoizedProps && m.memoizedProps.args && (L.args = m.memoizedProps.args), m.memoizedProps && m.memoizedProps.attach && (L.attach = m.memoizedProps.attach), {
    memoized: L,
    changes: x
  };
}
function Dl(o, u) {
  var i, y, S;
  const f = (i = o.__r3f) != null ? i : {}, P = f.root, z = (y = P == null || P.getState == null ? void 0 : P.getState()) != null ? y : {}, {
    memoized: v,
    changes: c
  } = gc(u) ? u : Su(o, u), d = f.eventCount;
  o.__r3f && (o.__r3f.memoizedProps = v);
  for (let m = 0; m < c.length; m++) {
    let [k, x, L, T] = c[m];
    if (Rl(o)) {
      const _ = "srgb", R = "srgb-linear";
      k === "encoding" ? (k = "colorSpace", x = x === 3001 ? _ : R) : k === "outputEncoding" && (k = "outputColorSpace", x = x === 3001 ? _ : R);
    }
    let C = o, N = C[k];
    if (T.length && (N = T.reduce((_, R) => _[R], o), !(N && N.set))) {
      const [_, ...R] = T.reverse();
      C = R.reverse().reduce((W, Y) => W[Y], o), k = _;
    }
    if (x === bu + "remove")
      if (C.constructor) {
        let _ = Zo.get(C.constructor);
        _ || (_ = new C.constructor(), Zo.set(C.constructor, _)), x = _[k];
      } else
        x = 0;
    if (L)
      x ? f.handlers[k] = x : delete f.handlers[k], f.eventCount = Object.keys(f.handlers).length;
    else if (N && N.set && (N.copy || N instanceof Ml)) {
      if (Array.isArray(x))
        N.fromArray ? N.fromArray(x) : N.set(...x);
      else if (N.copy && x && x.constructor && // Some environments may break strict identity checks by duplicating versions of three.js.
      // Loosen to unminified names, ignoring descendents.
      // https://github.com/pmndrs/react-three-fiber/issues/2856
      // TODO: fix upstream and remove in v9
      N.constructor === x.constructor)
        N.copy(x);
      else if (x !== void 0) {
        const _ = N instanceof ec;
        !_ && N.setScalar ? N.setScalar(x) : N instanceof Ml && x instanceof Ml ? N.mask = x.mask : N.set(x), !hu() && !z.linear && _ && N.convertSRGBToLinear();
      }
    } else if (C[k] = x, C[k] instanceof Xs && // sRGB textures must be RGBA8 since r137 https://github.com/mrdoob/three.js/pull/23129
    C[k].format === Js && C[k].type === Gs) {
      const _ = C[k];
      Rl(_) && Rl(z.gl) ? _.colorSpace = z.gl.outputColorSpace : _.encoding = z.gl.outputEncoding;
    }
    Nt(o);
  }
  if (f.parent && o.raycast && d !== f.eventCount) {
    const m = ma(o).getState().internal, k = m.interaction.indexOf(o);
    k > -1 && m.interaction.splice(k, 1), f.eventCount && m.interaction.push(o);
  }
  return !(c.length === 1 && c[0][0] === "onUpdate") && c.length && (S = o.__r3f) != null && S.parent && Yl(o), o;
}
function Nt(o) {
  var u, i;
  const y = (u = o.__r3f) == null || (i = u.root) == null || i.getState == null ? void 0 : i.getState();
  y && y.internal.frames === 0 && y.invalidate();
}
function Yl(o) {
  o.onUpdate == null || o.onUpdate(o);
}
function Eu(o, u) {
  o.manual || (mu(o) ? (o.left = u.width / -2, o.right = u.width / 2, o.top = u.height / 2, o.bottom = u.height / -2) : o.aspect = u.width / u.height, o.updateProjectionMatrix(), o.updateMatrixWorld());
}
function da(o) {
  return (o.eventObject || o.object).uuid + "/" + o.index + o.instanceId;
}
function bc() {
  var o;
  const u = typeof self < "u" && self || typeof window < "u" && window;
  if (!u) return _t.DefaultEventPriority;
  switch ((o = u.event) == null ? void 0 : o.type) {
    case "click":
    case "contextmenu":
    case "dblclick":
    case "pointercancel":
    case "pointerdown":
    case "pointerup":
      return _t.DiscreteEventPriority;
    case "pointermove":
    case "pointerout":
    case "pointerover":
    case "pointerenter":
    case "pointerleave":
    case "wheel":
      return _t.ContinuousEventPriority;
    default:
      return _t.DefaultEventPriority;
  }
}
function ku(o, u, i, y) {
  const S = i.get(u);
  S && (i.delete(u), i.size === 0 && (o.delete(y), S.target.releasePointerCapture(y)));
}
function yc(o, u) {
  const {
    internal: i
  } = o.getState();
  i.interaction = i.interaction.filter((y) => y !== u), i.initialHits = i.initialHits.filter((y) => y !== u), i.hovered.forEach((y, S) => {
    (y.eventObject === u || y.object === u) && i.hovered.delete(S);
  }), i.capturedMap.forEach((y, S) => {
    ku(i.capturedMap, u, y, S);
  });
}
function Sc(o) {
  function u(v) {
    const {
      internal: c
    } = o.getState(), d = v.offsetX - c.initialClick[0], m = v.offsetY - c.initialClick[1];
    return Math.round(Math.sqrt(d * d + m * m));
  }
  function i(v) {
    return v.filter((c) => ["Move", "Over", "Enter", "Out", "Leave"].some((d) => {
      var m;
      return (m = c.__r3f) == null ? void 0 : m.handlers["onPointer" + d];
    }));
  }
  function y(v, c) {
    const d = o.getState(), m = /* @__PURE__ */ new Set(), k = [], x = c ? c(d.internal.interaction) : d.internal.interaction;
    for (let N = 0; N < x.length; N++) {
      const _ = rr(x[N]);
      _ && (_.raycaster.camera = void 0);
    }
    d.previousRoot || d.events.compute == null || d.events.compute(v, d);
    function L(N) {
      const _ = rr(N);
      if (!_ || !_.events.enabled || _.raycaster.camera === null) return [];
      if (_.raycaster.camera === void 0) {
        var R;
        _.events.compute == null || _.events.compute(v, _, (R = _.previousRoot) == null ? void 0 : R.getState()), _.raycaster.camera === void 0 && (_.raycaster.camera = null);
      }
      return _.raycaster.camera ? _.raycaster.intersectObject(N, !0) : [];
    }
    let T = x.flatMap(L).sort((N, _) => {
      const R = rr(N.object), W = rr(_.object);
      return !R || !W ? N.distance - _.distance : W.events.priority - R.events.priority || N.distance - _.distance;
    }).filter((N) => {
      const _ = da(N);
      return m.has(_) ? !1 : (m.add(_), !0);
    });
    d.events.filter && (T = d.events.filter(T, d));
    for (const N of T) {
      let _ = N.object;
      for (; _; ) {
        var C;
        (C = _.__r3f) != null && C.eventCount && k.push({
          ...N,
          eventObject: _
        }), _ = _.parent;
      }
    }
    if ("pointerId" in v && d.internal.capturedMap.has(v.pointerId))
      for (let N of d.internal.capturedMap.get(v.pointerId).values())
        m.has(da(N.intersection)) || k.push(N.intersection);
    return k;
  }
  function S(v, c, d, m) {
    const k = o.getState();
    if (v.length) {
      const x = {
        stopped: !1
      };
      for (const L of v) {
        const T = rr(L.object) || k, {
          raycaster: C,
          pointer: N,
          camera: _,
          internal: R
        } = T, W = new Le(N.x, N.y, 0).unproject(_), Y = (re) => {
          var F, ie;
          return (F = (ie = R.capturedMap.get(re)) == null ? void 0 : ie.has(L.eventObject)) != null ? F : !1;
        }, $ = (re) => {
          const F = {
            intersection: L,
            target: c.target
          };
          R.capturedMap.has(re) ? R.capturedMap.get(re).set(L.eventObject, F) : R.capturedMap.set(re, /* @__PURE__ */ new Map([[L.eventObject, F]])), c.target.setPointerCapture(re);
        }, le = (re) => {
          const F = R.capturedMap.get(re);
          F && ku(R.capturedMap, L.eventObject, F, re);
        };
        let fe = {};
        for (let re in c) {
          let F = c[re];
          typeof F != "function" && (fe[re] = F);
        }
        let U = {
          ...L,
          ...fe,
          pointer: N,
          intersections: v,
          stopped: x.stopped,
          delta: d,
          unprojectedPoint: W,
          ray: C.ray,
          camera: _,
          // Hijack stopPropagation, which just sets a flag
          stopPropagation() {
            const re = "pointerId" in c && R.capturedMap.get(c.pointerId);
            if (
              // ...if this pointer hasn't been captured
              (!re || // ... or if the hit object is capturing the pointer
              re.has(L.eventObject)) && (U.stopped = x.stopped = !0, R.hovered.size && Array.from(R.hovered.values()).find((F) => F.eventObject === L.eventObject))
            ) {
              const F = v.slice(0, v.indexOf(L));
              f([...F, L]);
            }
          },
          // there should be a distinction between target and currentTarget
          target: {
            hasPointerCapture: Y,
            setPointerCapture: $,
            releasePointerCapture: le
          },
          currentTarget: {
            hasPointerCapture: Y,
            setPointerCapture: $,
            releasePointerCapture: le
          },
          nativeEvent: c
        };
        if (m(U), x.stopped === !0) break;
      }
    }
    return v;
  }
  function f(v) {
    const {
      internal: c
    } = o.getState();
    for (const d of c.hovered.values())
      if (!v.length || !v.find((m) => m.object === d.object && m.index === d.index && m.instanceId === d.instanceId)) {
        const m = d.eventObject.__r3f, k = m?.handlers;
        if (c.hovered.delete(da(d)), m != null && m.eventCount) {
          const x = {
            ...d,
            intersections: v
          };
          k.onPointerOut == null || k.onPointerOut(x), k.onPointerLeave == null || k.onPointerLeave(x);
        }
      }
  }
  function P(v, c) {
    for (let d = 0; d < c.length; d++) {
      const m = c[d].__r3f;
      m == null || m.handlers.onPointerMissed == null || m.handlers.onPointerMissed(v);
    }
  }
  function z(v) {
    switch (v) {
      case "onPointerLeave":
      case "onPointerCancel":
        return () => f([]);
      case "onLostPointerCapture":
        return (c) => {
          const {
            internal: d
          } = o.getState();
          "pointerId" in c && d.capturedMap.has(c.pointerId) && requestAnimationFrame(() => {
            d.capturedMap.has(c.pointerId) && (d.capturedMap.delete(c.pointerId), f([]));
          });
        };
    }
    return function(c) {
      const {
        onPointerMissed: d,
        internal: m
      } = o.getState();
      m.lastEvent.current = c;
      const k = v === "onPointerMove", x = v === "onClick" || v === "onContextMenu" || v === "onDoubleClick", L = y(c, k ? i : void 0), T = x ? u(c) : 0;
      v === "onPointerDown" && (m.initialClick = [c.offsetX, c.offsetY], m.initialHits = L.map((N) => N.eventObject)), x && !L.length && T <= 2 && (P(c, m.interaction), d && d(c)), k && f(L);
      function C(N) {
        const _ = N.eventObject, R = _.__r3f, W = R?.handlers;
        if (R != null && R.eventCount)
          if (k) {
            if (W.onPointerOver || W.onPointerEnter || W.onPointerOut || W.onPointerLeave) {
              const Y = da(N), $ = m.hovered.get(Y);
              $ ? $.stopped && N.stopPropagation() : (m.hovered.set(Y, N), W.onPointerOver == null || W.onPointerOver(N), W.onPointerEnter == null || W.onPointerEnter(N));
            }
            W.onPointerMove == null || W.onPointerMove(N);
          } else {
            const Y = W[v];
            Y ? (!x || m.initialHits.includes(_)) && (P(c, m.interaction.filter(($) => !m.initialHits.includes($))), Y(N)) : x && m.initialHits.includes(_) && P(c, m.interaction.filter(($) => !m.initialHits.includes($)));
          }
      }
      S(L, c, T, C);
    };
  }
  return {
    handlePointer: z
  };
}
const Ec = ["set", "get", "setSize", "setFrameloop", "setDpr", "events", "invalidate", "advance", "size", "viewport"], wu = (o) => !!(o != null && o.render), Bl = /* @__PURE__ */ D.createContext(null), kc = (o, u) => {
  const i = du((z, v) => {
    const c = new Le(), d = new Le(), m = new Le();
    function k(C = v().camera, N = d, _ = v().size) {
      const {
        width: R,
        height: W,
        top: Y,
        left: $
      } = _, le = R / W;
      N instanceof Le ? m.copy(N) : m.set(...N);
      const fe = C.getWorldPosition(c).distanceTo(m);
      if (mu(C))
        return {
          width: R / C.zoom,
          height: W / C.zoom,
          top: Y,
          left: $,
          factor: 1,
          distance: fe,
          aspect: le
        };
      {
        const U = C.fov * Math.PI / 180, re = 2 * Math.tan(U / 2) * fe, F = re * (R / W);
        return {
          width: F,
          height: re,
          top: Y,
          left: $,
          factor: R / F,
          distance: fe,
          aspect: le
        };
      }
    }
    let x;
    const L = (C) => z((N) => ({
      performance: {
        ...N.performance,
        current: C
      }
    })), T = new nn();
    return {
      set: z,
      get: v,
      // Mock objects that have to be configured
      gl: null,
      camera: null,
      raycaster: null,
      events: {
        priority: 1,
        enabled: !0,
        connected: !1
      },
      xr: null,
      scene: null,
      invalidate: (C = 1) => o(v(), C),
      advance: (C, N) => u(C, N, v()),
      legacy: !1,
      linear: !1,
      flat: !1,
      controls: null,
      clock: new Ys(),
      pointer: T,
      mouse: T,
      frameloop: "always",
      onPointerMissed: void 0,
      performance: {
        current: 1,
        min: 0.5,
        max: 1,
        debounce: 200,
        regress: () => {
          const C = v();
          x && clearTimeout(x), C.performance.current !== C.performance.min && L(C.performance.min), x = setTimeout(() => L(v().performance.max), C.performance.debounce);
        }
      },
      size: {
        width: 0,
        height: 0,
        top: 0,
        left: 0,
        updateStyle: !1
      },
      viewport: {
        initialDpr: 0,
        dpr: 0,
        width: 0,
        height: 0,
        top: 0,
        left: 0,
        aspect: 0,
        distance: 0,
        factor: 0,
        getCurrentViewport: k
      },
      setEvents: (C) => z((N) => ({
        ...N,
        events: {
          ...N.events,
          ...C
        }
      })),
      setSize: (C, N, _, R, W) => {
        const Y = v().camera, $ = {
          width: C,
          height: N,
          top: R || 0,
          left: W || 0,
          updateStyle: _
        };
        z((le) => ({
          size: $,
          viewport: {
            ...le.viewport,
            ...k(Y, d, $)
          }
        }));
      },
      setDpr: (C) => z((N) => {
        const _ = yu(C);
        return {
          viewport: {
            ...N.viewport,
            dpr: _,
            initialDpr: N.viewport.initialDpr || _
          }
        };
      }),
      setFrameloop: (C = "always") => {
        const N = v().clock;
        N.stop(), N.elapsedTime = 0, C !== "never" && (N.start(), N.elapsedTime = 0), z(() => ({
          frameloop: C
        }));
      },
      previousRoot: void 0,
      internal: {
        active: !1,
        priority: 0,
        frames: 0,
        lastEvent: /* @__PURE__ */ D.createRef(),
        interaction: [],
        hovered: /* @__PURE__ */ new Map(),
        subscribers: [],
        initialClick: [0, 0],
        initialHits: [],
        capturedMap: /* @__PURE__ */ new Map(),
        subscribe: (C, N, _) => {
          const R = v().internal;
          return R.priority = R.priority + (N > 0 ? 1 : 0), R.subscribers.push({
            ref: C,
            priority: N,
            store: _
          }), R.subscribers = R.subscribers.sort((W, Y) => W.priority - Y.priority), () => {
            const W = v().internal;
            W != null && W.subscribers && (W.priority = W.priority - (N > 0 ? 1 : 0), W.subscribers = W.subscribers.filter((Y) => Y.ref !== C));
          };
        }
      }
    };
  }), y = i.getState();
  let S = y.size, f = y.viewport.dpr, P = y.camera;
  return i.subscribe(() => {
    const {
      camera: z,
      size: v,
      viewport: c,
      gl: d,
      set: m
    } = i.getState();
    if (v.width !== S.width || v.height !== S.height || c.dpr !== f) {
      var k;
      S = v, f = c.dpr, Eu(z, v), d.setPixelRatio(c.dpr);
      const x = (k = v.updateStyle) != null ? k : typeof HTMLCanvasElement < "u" && d.domElement instanceof HTMLCanvasElement;
      d.setSize(v.width, v.height, x);
    }
    z !== P && (P = z, m((x) => ({
      viewport: {
        ...x.viewport,
        ...x.viewport.getCurrentViewport(z)
      }
    })));
  }), i.subscribe((z) => o(z)), i;
};
let pa, wc = /* @__PURE__ */ new Set(), Pc = /* @__PURE__ */ new Set(), xc = /* @__PURE__ */ new Set();
function Ol(o, u) {
  if (o.size)
    for (const {
      callback: i
    } of o.values())
      i(u);
}
function ar(o, u) {
  switch (o) {
    case "before":
      return Ol(wc, u);
    case "after":
      return Ol(Pc, u);
    case "tail":
      return Ol(xc, u);
  }
}
let Al, Fl;
function Hl(o, u, i) {
  let y = u.clock.getDelta();
  for (u.frameloop === "never" && typeof o == "number" && (y = o - u.clock.elapsedTime, u.clock.oldTime = u.clock.elapsedTime, u.clock.elapsedTime = o), Al = u.internal.subscribers, pa = 0; pa < Al.length; pa++)
    Fl = Al[pa], Fl.ref.current(Fl.store.getState(), y, i);
  return !u.internal.priority && u.gl.render && u.gl.render(u.scene, u.camera), u.internal.frames = Math.max(0, u.internal.frames - 1), u.frameloop === "always" ? 1 : u.internal.frames;
}
function Cc(o) {
  let u = !1, i, y, S;
  function f(v) {
    y = requestAnimationFrame(f), u = !0, i = 0, ar("before", v);
    for (const d of o.values()) {
      var c;
      S = d.store.getState(), S.internal.active && (S.frameloop === "always" || S.internal.frames > 0) && !((c = S.gl.xr) != null && c.isPresenting) && (i += Hl(v, S));
    }
    if (ar("after", v), i === 0)
      return ar("tail", v), u = !1, cancelAnimationFrame(y);
  }
  function P(v, c = 1) {
    var d;
    if (!v) return o.forEach((m) => P(m.store.getState(), c));
    (d = v.gl.xr) != null && d.isPresenting || !v.internal.active || v.frameloop === "never" || (v.internal.frames = Math.min(60, v.internal.frames + c), u || (u = !0, requestAnimationFrame(f)));
  }
  function z(v, c = !0, d, m) {
    if (c && ar("before", v), d) Hl(v, d, m);
    else for (const k of o.values()) Hl(v, k.store.getState());
    c && ar("after", v);
  }
  return {
    loop: f,
    invalidate: P,
    advance: z
  };
}
function Vl() {
  const o = D.useContext(Bl);
  if (!o) throw new Error("R3F: Hooks can only be used within the Canvas component!");
  return o;
}
function $n(o = (i) => i, u) {
  return Vl()(o, u);
}
function zc(o, u = 0) {
  const i = Vl(), y = i.getState().internal.subscribe, S = gu(o);
  return ur(() => y(S, u, i), [u, y, i]), null;
}
const Tt = /* @__PURE__ */ new Map(), {
  invalidate: nu,
  advance: tu
} = Cc(Tt), {
  reconciler: or,
  applyProps: xt
} = pc(Tt, bc), Ct = {
  objects: "shallow",
  strict: !1
}, Nc = (o, u) => {
  const i = typeof o == "function" ? o(u) : o;
  return wu(i) ? i : new $s({
    powerPreference: "high-performance",
    canvas: u,
    antialias: !0,
    alpha: !0,
    ...o
  });
};
function _c(o, u) {
  const i = typeof HTMLCanvasElement < "u" && o instanceof HTMLCanvasElement;
  if (u) {
    const {
      width: y,
      height: S,
      top: f,
      left: P,
      updateStyle: z = i
    } = u;
    return {
      width: y,
      height: S,
      top: f,
      left: P,
      updateStyle: z
    };
  } else if (typeof HTMLCanvasElement < "u" && o instanceof HTMLCanvasElement && o.parentElement) {
    const {
      width: y,
      height: S,
      top: f,
      left: P
    } = o.parentElement.getBoundingClientRect();
    return {
      width: y,
      height: S,
      top: f,
      left: P,
      updateStyle: i
    };
  } else if (typeof OffscreenCanvas < "u" && o instanceof OffscreenCanvas)
    return {
      width: o.width,
      height: o.height,
      top: 0,
      left: 0,
      updateStyle: i
    };
  return {
    width: 0,
    height: 0,
    top: 0,
    left: 0
  };
}
function Tc(o) {
  const u = Tt.get(o), i = u?.fiber, y = u?.store;
  u && console.warn("R3F.createRoot should only be called once!");
  const S = typeof reportError == "function" ? (
    // In modern browsers, reportError will dispatch an error event,
    // emulating an uncaught JavaScript error.
    reportError
  ) : (
    // In older browsers and test environments, fallback to console.error.
    console.error
  ), f = y || kc(nu, tu), P = i || or.createContainer(f, _t.ConcurrentRoot, null, !1, null, "", S, null);
  u || Tt.set(o, {
    fiber: P,
    store: f
  });
  let z, v = !1, c;
  return {
    configure(d = {}) {
      let {
        gl: m,
        size: k,
        scene: x,
        events: L,
        onCreated: T,
        shadows: C = !1,
        linear: N = !1,
        flat: _ = !1,
        legacy: R = !1,
        orthographic: W = !1,
        frameloop: Y = "always",
        dpr: $ = [1, 2],
        performance: le,
        raycaster: fe,
        camera: U,
        onPointerMissed: re
      } = d, F = f.getState(), ie = F.gl;
      F.gl || F.set({
        gl: ie = Nc(m, o)
      });
      let ge = F.raycaster;
      ge || F.set({
        raycaster: ge = new cu()
      });
      const {
        params: Ae,
        ...We
      } = fe || {};
      if (be.equ(We, ge, Ct) || xt(ge, {
        ...We
      }), be.equ(Ae, ge.params, Ct) || xt(ge, {
        params: {
          ...ge.params,
          ...Ae
        }
      }), !F.camera || F.camera === c && !be.equ(c, U, Ct)) {
        c = U;
        const Q = U instanceof qs, Z = Q ? U : W ? new lr(0, 0, 0, 0, 0.1, 1e3) : new ir(75, 0, 0.1, 1e3);
        Q || (Z.position.z = 5, U && xt(Z, U), !F.camera && !(U != null && U.rotation) && Z.lookAt(0, 0, 0)), F.set({
          camera: Z
        }), ge.camera = Z;
      }
      if (!F.scene) {
        let Q;
        x instanceof Ro ? Q = x : (Q = new Ro(), x && xt(Q, x)), F.set({
          scene: zt(Q)
        });
      }
      if (!F.xr) {
        var Xe;
        const Q = (pe, Ce) => {
          const hn = f.getState();
          hn.frameloop !== "never" && tu(pe, !0, hn, Ce);
        }, Z = () => {
          const pe = f.getState();
          pe.gl.xr.enabled = pe.gl.xr.isPresenting, pe.gl.xr.setAnimationLoop(pe.gl.xr.isPresenting ? Q : null), pe.gl.xr.isPresenting || nu(pe);
        }, ae = {
          connect() {
            const pe = f.getState().gl;
            pe.xr.addEventListener("sessionstart", Z), pe.xr.addEventListener("sessionend", Z);
          },
          disconnect() {
            const pe = f.getState().gl;
            pe.xr.removeEventListener("sessionstart", Z), pe.xr.removeEventListener("sessionend", Z);
          }
        };
        typeof ((Xe = ie.xr) == null ? void 0 : Xe.addEventListener) == "function" && ae.connect(), F.set({
          xr: ae
        });
      }
      if (ie.shadowMap) {
        const Q = ie.shadowMap.enabled, Z = ie.shadowMap.type;
        if (ie.shadowMap.enabled = !!C, be.boo(C))
          ie.shadowMap.type = jl;
        else if (be.str(C)) {
          var ke;
          const ae = {
            basic: Hs,
            percentage: Fs,
            soft: jl,
            variance: As
          };
          ie.shadowMap.type = (ke = ae[C]) != null ? ke : jl;
        } else be.obj(C) && Object.assign(ie.shadowMap, C);
        (Q !== ie.shadowMap.enabled || Z !== ie.shadowMap.type) && (ie.shadowMap.needsUpdate = !0);
      }
      const I = hu();
      I && ("enabled" in I ? I.enabled = !R : "legacyMode" in I && (I.legacyMode = R)), v || xt(ie, {
        outputEncoding: N ? 3e3 : 3001,
        toneMapping: _ ? Qs : Ws
      }), F.legacy !== R && F.set(() => ({
        legacy: R
      })), F.linear !== N && F.set(() => ({
        linear: N
      })), F.flat !== _ && F.set(() => ({
        flat: _
      })), m && !be.fun(m) && !wu(m) && !be.equ(m, ie, Ct) && xt(ie, m), L && !F.events.handlers && F.set({
        events: L(f)
      });
      const q = _c(o, k);
      return be.equ(q, F.size, Ct) || F.setSize(q.width, q.height, q.updateStyle, q.top, q.left), $ && F.viewport.dpr !== yu($) && F.setDpr($), F.frameloop !== Y && F.setFrameloop(Y), F.onPointerMissed || F.set({
        onPointerMissed: re
      }), le && !be.equ(le, F.performance, Ct) && F.set((Q) => ({
        performance: {
          ...Q.performance,
          ...le
        }
      })), z = T, v = !0, this;
    },
    render(d) {
      return v || this.configure(), or.updateContainer(/* @__PURE__ */ D.createElement(Lc, {
        store: f,
        children: d,
        onCreated: z,
        rootElement: o
      }), P, null, () => {
      }), f;
    },
    unmount() {
      Pu(o);
    }
  };
}
function Lc({
  store: o,
  children: u,
  onCreated: i,
  rootElement: y
}) {
  return ur(() => {
    const S = o.getState();
    S.set((f) => ({
      internal: {
        ...f.internal,
        active: !0
      }
    })), i && i(S), o.getState().events.connected || S.events.connect == null || S.events.connect(y);
  }, []), /* @__PURE__ */ D.createElement(Bl.Provider, {
    value: o
  }, u);
}
function Pu(o, u) {
  const i = Tt.get(o), y = i?.fiber;
  if (y) {
    const S = i?.store.getState();
    S && (S.internal.active = !1), or.updateContainer(null, y, null, () => {
      S && setTimeout(() => {
        try {
          var f, P, z, v;
          S.events.disconnect == null || S.events.disconnect(), (f = S.gl) == null || (P = f.renderLists) == null || P.dispose == null || P.dispose(), (z = S.gl) == null || z.forceContextLoss == null || z.forceContextLoss(), (v = S.gl) != null && v.xr && S.xr.disconnect(), vc(S), Tt.delete(o);
        } catch {
        }
      }, 500);
    });
  }
}
function af(o, u, i) {
  return /* @__PURE__ */ D.createElement(jc, {
    key: u.uuid,
    children: o,
    container: u,
    state: i
  });
}
function jc({
  state: o = {},
  children: u,
  container: i
}) {
  const {
    events: y,
    size: S,
    ...f
  } = o, P = Vl(), [z] = D.useState(() => new cu()), [v] = D.useState(() => new nn()), c = D.useCallback(
    (m, k) => {
      const x = {
        ...m
      };
      Object.keys(m).forEach((T) => {
        (Ec.includes(T) || // Otherwise filter out the props that are different and let the inject layer take precedence
        // Unless the inject layer props is undefined, then we keep the root layer
        m[T] !== k[T] && k[T]) && delete x[T];
      });
      let L;
      if (k && S) {
        const T = k.camera;
        L = m.viewport.getCurrentViewport(T, new Le(), S), T !== m.camera && Eu(T, S);
      }
      return {
        // The intersect consists of the previous root state
        ...x,
        // Portals have their own scene, which forms the root, a raycaster and a pointer
        scene: i,
        raycaster: z,
        pointer: v,
        mouse: v,
        // Their previous root is the layer before it
        previousRoot: P,
        // Events, size and viewport can be overridden by the inject layer
        events: {
          ...m.events,
          ...k?.events,
          ...y
        },
        size: {
          ...m.size,
          ...S
        },
        viewport: {
          ...m.viewport,
          ...L
        },
        ...f
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [o]
  ), [d] = D.useState(() => {
    const m = P.getState();
    return du((k, x) => ({
      ...m,
      scene: i,
      raycaster: z,
      pointer: v,
      mouse: v,
      previousRoot: P,
      events: {
        ...m.events,
        ...y
      },
      size: {
        ...m.size,
        ...S
      },
      ...f,
      // Set and get refer to this root-state
      set: k,
      get: x,
      // Layers are allowed to override events
      setEvents: (L) => k((T) => ({
        ...T,
        events: {
          ...T.events,
          ...L
        }
      }))
    }));
  });
  return D.useEffect(() => {
    const m = P.subscribe((k) => d.setState((x) => c(k, x)));
    return () => {
      m(), d.destroy();
    };
  }, []), D.useEffect(() => {
    d.setState((m) => c(P.getState(), m));
  }, [c]), /* @__PURE__ */ D.createElement(D.Fragment, null, or.createPortal(/* @__PURE__ */ D.createElement(Bl.Provider, {
    value: d
  }, u), d, null));
}
or.injectIntoDevTools({
  bundleType: 0,
  rendererPackageName: "@react-three/fiber",
  version: D.version
});
var Ql, ru;
function Mc() {
  if (ru) return Ql;
  ru = 1;
  function o(u, i, y) {
    var S, f, P, z, v;
    i == null && (i = 100);
    function c() {
      var m = Date.now() - z;
      m < i && m >= 0 ? S = setTimeout(c, i - m) : (S = null, y || (v = u.apply(P, f), P = f = null));
    }
    var d = function() {
      P = this, f = arguments, z = Date.now();
      var m = y && !S;
      return S || (S = setTimeout(c, i)), m && (v = u.apply(P, f), P = f = null), v;
    };
    return d.clear = function() {
      S && (clearTimeout(S), S = null);
    }, d.flush = function() {
      S && (v = u.apply(P, f), P = f = null, clearTimeout(S), S = null);
    }, d;
  }
  return o.debounce = o, Ql = o, Ql;
}
var Rc = Mc();
const au = /* @__PURE__ */ fu(Rc);
function Ic(o) {
  let {
    debounce: u,
    scroll: i,
    polyfill: y,
    offsetSize: S
  } = o === void 0 ? {
    debounce: 0,
    scroll: !1,
    offsetSize: !1
  } : o;
  const f = y || (typeof window > "u" ? class {
  } : window.ResizeObserver);
  if (!f)
    throw new Error("This browser does not support ResizeObserver out of the box. See: https://github.com/react-spring/react-use-measure/#resize-observer-polyfills");
  const [P, z] = D.useState({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    bottom: 0,
    right: 0,
    x: 0,
    y: 0
  }), v = D.useRef({
    element: null,
    scrollContainers: null,
    resizeObserver: null,
    lastBounds: P
  }), c = u ? typeof u == "number" ? u : u.scroll : null, d = u ? typeof u == "number" ? u : u.resize : null, m = D.useRef(!1);
  D.useEffect(() => (m.current = !0, () => {
    m.current = !1;
  }));
  const [k, x, L] = D.useMemo(() => {
    const _ = () => {
      if (!v.current.element) return;
      const {
        left: R,
        top: W,
        width: Y,
        height: $,
        bottom: le,
        right: fe,
        x: U,
        y: re
      } = v.current.element.getBoundingClientRect(), F = {
        left: R,
        top: W,
        width: Y,
        height: $,
        bottom: le,
        right: fe,
        x: U,
        y: re
      };
      v.current.element instanceof HTMLElement && S && (F.height = v.current.element.offsetHeight, F.width = v.current.element.offsetWidth), Object.freeze(F), m.current && !Fc(v.current.lastBounds, F) && z(v.current.lastBounds = F);
    };
    return [_, d ? au(_, d) : _, c ? au(_, c) : _];
  }, [z, S, c, d]);
  function T() {
    v.current.scrollContainers && (v.current.scrollContainers.forEach((_) => _.removeEventListener("scroll", L, !0)), v.current.scrollContainers = null), v.current.resizeObserver && (v.current.resizeObserver.disconnect(), v.current.resizeObserver = null);
  }
  function C() {
    v.current.element && (v.current.resizeObserver = new f(L), v.current.resizeObserver.observe(v.current.element), i && v.current.scrollContainers && v.current.scrollContainers.forEach((_) => _.addEventListener("scroll", L, {
      capture: !0,
      passive: !0
    })));
  }
  const N = (_) => {
    !_ || _ === v.current.element || (T(), v.current.element = _, v.current.scrollContainers = xu(_), C());
  };
  return Oc(L, !!i), Dc(x), D.useEffect(() => {
    T(), C();
  }, [i, L, x]), D.useEffect(() => T, []), [N, P, k];
}
function Dc(o) {
  D.useEffect(() => {
    const u = o;
    return window.addEventListener("resize", u), () => {
      window.removeEventListener("resize", u);
    };
  }, [o]);
}
function Oc(o, u) {
  D.useEffect(() => {
    if (u) {
      const i = o;
      return window.addEventListener("scroll", i, {
        capture: !0,
        passive: !0
      }), () => {
        window.removeEventListener("scroll", i, !0);
      };
    }
  }, [o, u]);
}
function xu(o) {
  const u = [];
  if (!o || o === document.body) return u;
  const {
    overflow: i,
    overflowX: y,
    overflowY: S
  } = window.getComputedStyle(o);
  return [i, y, S].some((f) => f === "auto" || f === "scroll") && u.push(o), [...u, ...xu(o.parentElement)];
}
const Ac = ["x", "y", "top", "bottom", "left", "right", "width", "height"], Fc = (o, u) => Ac.every((i) => o[i] === u[i]);
var Hc = Object.defineProperty, Qc = Object.defineProperties, Wc = Object.getOwnPropertyDescriptors, lu = Object.getOwnPropertySymbols, Uc = Object.prototype.hasOwnProperty, Yc = Object.prototype.propertyIsEnumerable, iu = (o, u, i) => u in o ? Hc(o, u, { enumerable: !0, configurable: !0, writable: !0, value: i }) : o[u] = i, ou = (o, u) => {
  for (var i in u || (u = {}))
    Uc.call(u, i) && iu(o, i, u[i]);
  if (lu)
    for (var i of lu(u))
      Yc.call(u, i) && iu(o, i, u[i]);
  return o;
}, $c = (o, u) => Qc(o, Wc(u));
function Cu(o, u, i) {
  if (!o)
    return;
  if (i(o) === !0)
    return o;
  let y = o.child;
  for (; y; ) {
    const S = Cu(y, u, i);
    if (S)
      return S;
    y = y.sibling;
  }
}
function zu(o) {
  try {
    return Object.defineProperties(o, {
      _currentRenderer: {
        get() {
          return null;
        },
        set() {
        }
      },
      _currentRenderer2: {
        get() {
          return null;
        },
        set() {
        }
      }
    });
  } catch {
    return o;
  }
}
const Xl = zu(D.createContext(null));
class Nu extends D.Component {
  render() {
    return /* @__PURE__ */ D.createElement(Xl.Provider, {
      value: this._reactInternals
    }, this.props.children);
  }
}
const { ReactCurrentOwner: qc, ReactCurrentDispatcher: Bc } = D.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED;
function Vc() {
  const o = D.useContext(Xl);
  if (o === null)
    throw new Error("its-fine: useFiber must be called within a <FiberProvider />!");
  const u = D.useId();
  return D.useMemo(() => {
    for (const i of [qc?.current, o, o?.alternate]) {
      if (!i)
        continue;
      const y = Cu(i, !1, (S) => {
        let f = S.memoizedState;
        for (; f; ) {
          if (f.memoizedState === u)
            return !0;
          f = f.next;
        }
      });
      if (y)
        return y;
    }
  }, [o, u]);
}
function Xc() {
  var o, u;
  const i = Vc(), [y] = D.useState(() => /* @__PURE__ */ new Map());
  y.clear();
  let S = i;
  for (; S; ) {
    const f = (o = S.type) == null ? void 0 : o._context;
    f && f !== Xl && !y.has(f) && y.set(f, (u = Bc?.current) == null ? void 0 : u.readContext(zu(f))), S = S.return;
  }
  return y;
}
function Jc() {
  const o = Xc();
  return D.useMemo(
    () => Array.from(o.keys()).reduce(
      (u, i) => (y) => /* @__PURE__ */ D.createElement(u, null, /* @__PURE__ */ D.createElement(i.Provider, $c(ou({}, y), {
        value: o.get(i)
      }))),
      (u) => /* @__PURE__ */ D.createElement(Nu, ou({}, u))
    ),
    [o]
  );
}
const Wl = {
  onClick: ["click", !1],
  onContextMenu: ["contextmenu", !1],
  onDoubleClick: ["dblclick", !1],
  onWheel: ["wheel", !0],
  onPointerDown: ["pointerdown", !0],
  onPointerUp: ["pointerup", !0],
  onPointerLeave: ["pointerleave", !0],
  onPointerMove: ["pointermove", !0],
  onPointerCancel: ["pointercancel", !0],
  onLostPointerCapture: ["lostpointercapture", !0]
};
function Gc(o) {
  const {
    handlePointer: u
  } = Sc(o);
  return {
    priority: 1,
    enabled: !0,
    compute(i, y, S) {
      y.pointer.set(i.offsetX / y.size.width * 2 - 1, -(i.offsetY / y.size.height) * 2 + 1), y.raycaster.setFromCamera(y.pointer, y.camera);
    },
    connected: void 0,
    handlers: Object.keys(Wl).reduce((i, y) => ({
      ...i,
      [y]: u(y)
    }), {}),
    update: () => {
      var i;
      const {
        events: y,
        internal: S
      } = o.getState();
      (i = S.lastEvent) != null && i.current && y.handlers && y.handlers.onPointerMove(S.lastEvent.current);
    },
    connect: (i) => {
      var y;
      const {
        set: S,
        events: f
      } = o.getState();
      f.disconnect == null || f.disconnect(), S((P) => ({
        events: {
          ...P.events,
          connected: i
        }
      })), Object.entries((y = f.handlers) != null ? y : []).forEach(([P, z]) => {
        const [v, c] = Wl[P];
        i.addEventListener(v, z, {
          passive: c
        });
      });
    },
    disconnect: () => {
      const {
        set: i,
        events: y
      } = o.getState();
      if (y.connected) {
        var S;
        Object.entries((S = y.handlers) != null ? S : []).forEach(([f, P]) => {
          if (y && y.connected instanceof HTMLElement) {
            const [z] = Wl[f];
            y.connected.removeEventListener(z, P);
          }
        }), i((f) => ({
          events: {
            ...f.events,
            connected: void 0
          }
        }));
      }
    }
  };
}
const Zc = /* @__PURE__ */ D.forwardRef(function({
  children: o,
  fallback: u,
  resize: i,
  style: y,
  gl: S,
  events: f = Gc,
  eventSource: P,
  eventPrefix: z,
  shadows: v,
  linear: c,
  flat: d,
  legacy: m,
  orthographic: k,
  frameloop: x,
  dpr: L,
  performance: T,
  raycaster: C,
  camera: N,
  scene: _,
  onPointerMissed: R,
  onCreated: W,
  ...Y
}, $) {
  D.useMemo(() => dc(tc), []);
  const le = Jc(), [fe, U] = Ic({
    scroll: !0,
    debounce: {
      scroll: 50,
      resize: 0
    },
    ...i
  }), re = D.useRef(null), F = D.useRef(null);
  D.useImperativeHandle($, () => re.current);
  const ie = gu(R), [ge, Ae] = D.useState(!1), [We, Xe] = D.useState(!1);
  if (ge) throw ge;
  if (We) throw We;
  const ke = D.useRef(null);
  ur(() => {
    const q = re.current;
    U.width > 0 && U.height > 0 && q && (ke.current || (ke.current = Tc(q)), ke.current.configure({
      gl: S,
      events: f,
      shadows: v,
      linear: c,
      flat: d,
      legacy: m,
      orthographic: k,
      frameloop: x,
      dpr: L,
      performance: T,
      raycaster: C,
      camera: N,
      scene: _,
      size: U,
      // Pass mutable reference to onPointerMissed so it's free to update
      onPointerMissed: (...Q) => ie.current == null ? void 0 : ie.current(...Q),
      onCreated: (Q) => {
        Q.events.connect == null || Q.events.connect(P ? hc(P) ? P.current : P : F.current), z && Q.setEvents({
          compute: (Z, ae) => {
            const pe = Z[z + "X"], Ce = Z[z + "Y"];
            ae.pointer.set(pe / ae.size.width * 2 - 1, -(Ce / ae.size.height) * 2 + 1), ae.raycaster.setFromCamera(ae.pointer, ae.camera);
          }
        }), W?.(Q);
      }
    }), ke.current.render(/* @__PURE__ */ D.createElement(le, null, /* @__PURE__ */ D.createElement(vu, {
      set: Xe
    }, /* @__PURE__ */ D.createElement(D.Suspense, {
      fallback: /* @__PURE__ */ D.createElement(mc, {
        set: Ae
      })
    }, o)))));
  }), D.useEffect(() => {
    const q = re.current;
    if (q) return () => Pu(q);
  }, []);
  const I = P ? "none" : "auto";
  return /* @__PURE__ */ D.createElement("div", $l({
    ref: F,
    style: {
      position: "relative",
      width: "100%",
      height: "100%",
      overflow: "hidden",
      pointerEvents: I,
      ...y
    }
  }, Y), /* @__PURE__ */ D.createElement("div", {
    ref: fe,
    style: {
      width: "100%",
      height: "100%"
    }
  }, /* @__PURE__ */ D.createElement("canvas", {
    ref: re,
    style: {
      display: "block"
    }
  }, u)));
}), lf = /* @__PURE__ */ D.forwardRef(function(o, u) {
  return /* @__PURE__ */ D.createElement(Nu, null, /* @__PURE__ */ D.createElement(Zc, $l({}, o, {
    ref: u
  })));
});
var Kc = Object.defineProperty, ef = (o, u, i) => u in o ? Kc(o, u, { enumerable: !0, configurable: !0, writable: !0, value: i }) : o[u] = i, G = (o, u, i) => (ef(o, typeof u != "symbol" ? u + "" : u, i), i);
const ha = new Bs(), uu = new Vs(), nf = Math.cos(70 * (Math.PI / 180)), su = (o, u) => (o % u + u) % u;
let tf = class extends Us {
  constructor(o, u) {
    super(), G(this, "object"), G(this, "domElement"), G(this, "enabled", !0), G(this, "target", new Le()), G(this, "minDistance", 0), G(this, "maxDistance", 1 / 0), G(this, "minZoom", 0), G(this, "maxZoom", 1 / 0), G(this, "minPolarAngle", 0), G(this, "maxPolarAngle", Math.PI), G(this, "minAzimuthAngle", -1 / 0), G(this, "maxAzimuthAngle", 1 / 0), G(this, "enableDamping", !1), G(this, "dampingFactor", 0.05), G(this, "enableZoom", !0), G(this, "zoomSpeed", 1), G(this, "enableRotate", !0), G(this, "rotateSpeed", 1), G(this, "enablePan", !0), G(this, "panSpeed", 1), G(this, "screenSpacePanning", !0), G(this, "keyPanSpeed", 7), G(this, "zoomToCursor", !1), G(this, "autoRotate", !1), G(this, "autoRotateSpeed", 2), G(this, "reverseOrbit", !1), G(this, "reverseHorizontalOrbit", !1), G(this, "reverseVerticalOrbit", !1), G(this, "keys", { LEFT: "ArrowLeft", UP: "ArrowUp", RIGHT: "ArrowRight", BOTTOM: "ArrowDown" }), G(this, "mouseButtons", {
      LEFT: wt.ROTATE,
      MIDDLE: wt.DOLLY,
      RIGHT: wt.PAN
    }), G(this, "touches", { ONE: Pt.ROTATE, TWO: Pt.DOLLY_PAN }), G(this, "target0"), G(this, "position0"), G(this, "zoom0"), G(this, "_domElementKeyEvents", null), G(this, "getPolarAngle"), G(this, "getAzimuthalAngle"), G(this, "setPolarAngle"), G(this, "setAzimuthalAngle"), G(this, "getDistance"), G(this, "listenToKeyEvents"), G(this, "stopListenToKeyEvents"), G(this, "saveState"), G(this, "reset"), G(this, "update"), G(this, "connect"), G(this, "dispose"), this.object = o, this.domElement = u, this.target0 = this.target.clone(), this.position0 = this.object.position.clone(), this.zoom0 = this.object.zoom, this.getPolarAngle = () => c.phi, this.getAzimuthalAngle = () => c.theta, this.setPolarAngle = (g) => {
      let M = su(g, 2 * Math.PI), J = c.phi;
      J < 0 && (J += 2 * Math.PI), M < 0 && (M += 2 * Math.PI);
      let oe = Math.abs(M - J);
      2 * Math.PI - oe < oe && (M < J ? M += 2 * Math.PI : J += 2 * Math.PI), d.phi = M - J, i.update();
    }, this.setAzimuthalAngle = (g) => {
      let M = su(g, 2 * Math.PI), J = c.theta;
      J < 0 && (J += 2 * Math.PI), M < 0 && (M += 2 * Math.PI);
      let oe = Math.abs(M - J);
      2 * Math.PI - oe < oe && (M < J ? M += 2 * Math.PI : J += 2 * Math.PI), d.theta = M - J, i.update();
    }, this.getDistance = () => i.object.position.distanceTo(i.target), this.listenToKeyEvents = (g) => {
      g.addEventListener("keydown", Rt), this._domElementKeyEvents = g;
    }, this.stopListenToKeyEvents = () => {
      this._domElementKeyEvents.removeEventListener("keydown", Rt), this._domElementKeyEvents = null;
    }, this.saveState = () => {
      i.target0.copy(i.target), i.position0.copy(i.object.position), i.zoom0 = i.object.zoom;
    }, this.reset = () => {
      i.target.copy(i.target0), i.object.position.copy(i.position0), i.object.zoom = i.zoom0, i.object.updateProjectionMatrix(), i.dispatchEvent(y), i.update(), z = P.NONE;
    }, this.update = (() => {
      const g = new Le(), M = new Le(0, 1, 0), J = new Do().setFromUnitVectors(o.up, M), oe = J.clone().invert(), Fe = new Le(), Je = new Do(), ut = 2 * Math.PI;
      return function() {
        const vr = i.object.position;
        J.setFromUnitVectors(o.up, M), oe.copy(J).invert(), g.copy(vr).sub(i.target), g.applyQuaternion(J), c.setFromVector3(g), i.autoRotate && z === P.NONE && ge(F()), i.enableDamping ? (c.theta += d.theta * i.dampingFactor, c.phi += d.phi * i.dampingFactor) : (c.theta += d.theta, c.phi += d.phi);
        let rn = i.minAzimuthAngle, an = i.maxAzimuthAngle;
        isFinite(rn) && isFinite(an) && (rn < -Math.PI ? rn += ut : rn > Math.PI && (rn -= ut), an < -Math.PI ? an += ut : an > Math.PI && (an -= ut), rn <= an ? c.theta = Math.max(rn, Math.min(an, c.theta)) : c.theta = c.theta > (rn + an) / 2 ? Math.max(rn, c.theta) : Math.min(an, c.theta)), c.phi = Math.max(i.minPolarAngle, Math.min(i.maxPolarAngle, c.phi)), c.makeSafe(), i.enableDamping === !0 ? i.target.addScaledVector(k, i.dampingFactor) : i.target.add(k), i.zoomToCursor && fe || i.object.isOrthographicCamera ? c.radius = Z(c.radius) : c.radius = Z(c.radius * m), g.setFromSpherical(c), g.applyQuaternion(oe), vr.copy(i.target).add(g), i.object.matrixAutoUpdate || i.object.updateMatrix(), i.object.lookAt(i.target), i.enableDamping === !0 ? (d.theta *= 1 - i.dampingFactor, d.phi *= 1 - i.dampingFactor, k.multiplyScalar(1 - i.dampingFactor)) : (d.set(0, 0, 0), k.set(0, 0, 0));
        let Vn = !1;
        if (i.zoomToCursor && fe) {
          let Mn = null;
          if (i.object instanceof ir && i.object.isPerspectiveCamera) {
            const Rn = g.length();
            Mn = Z(Rn * m);
            const Xn = Rn - Mn;
            i.object.position.addScaledVector($, Xn), i.object.updateMatrixWorld();
          } else if (i.object.isOrthographicCamera) {
            const Rn = new Le(le.x, le.y, 0);
            Rn.unproject(i.object), i.object.zoom = Math.max(i.minZoom, Math.min(i.maxZoom, i.object.zoom / m)), i.object.updateProjectionMatrix(), Vn = !0;
            const Xn = new Le(le.x, le.y, 0);
            Xn.unproject(i.object), i.object.position.sub(Xn).add(Rn), i.object.updateMatrixWorld(), Mn = g.length();
          } else
            console.warn("WARNING: OrbitControls.js encountered an unknown camera type - zoom to cursor disabled."), i.zoomToCursor = !1;
          Mn !== null && (i.screenSpacePanning ? i.target.set(0, 0, -1).transformDirection(i.object.matrix).multiplyScalar(Mn).add(i.object.position) : (ha.origin.copy(i.object.position), ha.direction.set(0, 0, -1).transformDirection(i.object.matrix), Math.abs(i.object.up.dot(ha.direction)) < nf ? o.lookAt(i.target) : (uu.setFromNormalAndCoplanarPoint(i.object.up, i.target), ha.intersectPlane(uu, i.target))));
        } else i.object instanceof lr && i.object.isOrthographicCamera && (Vn = m !== 1, Vn && (i.object.zoom = Math.max(i.minZoom, Math.min(i.maxZoom, i.object.zoom / m)), i.object.updateProjectionMatrix()));
        return m = 1, fe = !1, Vn || Fe.distanceToSquared(i.object.position) > v || 8 * (1 - Je.dot(i.object.quaternion)) > v ? (i.dispatchEvent(y), Fe.copy(i.object.position), Je.copy(i.object.quaternion), Vn = !1, !0) : !1;
      };
    })(), this.connect = (g) => {
      g === document && console.error(
        'THREE.OrbitControls: "document" should not be used as the target "domElement". Please use "renderer.domElement" instead.'
      ), i.domElement = g, i.domElement.style.touchAction = "none", i.domElement.addEventListener("contextmenu", hr), i.domElement.addEventListener("pointerdown", dr), i.domElement.addEventListener("pointercancel", jn), i.domElement.addEventListener("wheel", pr);
    }, this.dispose = () => {
      var g, M, J, oe, Fe, Je;
      (g = i.domElement) == null || g.removeEventListener("contextmenu", hr), (M = i.domElement) == null || M.removeEventListener("pointerdown", dr), (J = i.domElement) == null || J.removeEventListener("pointercancel", jn), (oe = i.domElement) == null || oe.removeEventListener("wheel", pr), (Fe = i.domElement) == null || Fe.ownerDocument.removeEventListener("pointermove", jt), (Je = i.domElement) == null || Je.ownerDocument.removeEventListener("pointerup", Mt), i._domElementKeyEvents !== null && i._domElementKeyEvents.removeEventListener("keydown", Rt);
    };
    const i = this, y = { type: "change" }, S = { type: "start" }, f = { type: "end" }, P = {
      NONE: -1,
      ROTATE: 0,
      DOLLY: 1,
      PAN: 2,
      TOUCH_ROTATE: 3,
      TOUCH_PAN: 4,
      TOUCH_DOLLY_PAN: 5,
      TOUCH_DOLLY_ROTATE: 6
    };
    let z = P.NONE;
    const v = 1e-6, c = new Io(), d = new Io();
    let m = 1;
    const k = new Le(), x = new nn(), L = new nn(), T = new nn(), C = new nn(), N = new nn(), _ = new nn(), R = new nn(), W = new nn(), Y = new nn(), $ = new Le(), le = new nn();
    let fe = !1;
    const U = [], re = {};
    function F() {
      return 2 * Math.PI / 60 / 60 * i.autoRotateSpeed;
    }
    function ie() {
      return Math.pow(0.95, i.zoomSpeed);
    }
    function ge(g) {
      i.reverseOrbit || i.reverseHorizontalOrbit ? d.theta += g : d.theta -= g;
    }
    function Ae(g) {
      i.reverseOrbit || i.reverseVerticalOrbit ? d.phi += g : d.phi -= g;
    }
    const We = (() => {
      const g = new Le();
      return function(M, J) {
        g.setFromMatrixColumn(J, 0), g.multiplyScalar(-M), k.add(g);
      };
    })(), Xe = (() => {
      const g = new Le();
      return function(M, J) {
        i.screenSpacePanning === !0 ? g.setFromMatrixColumn(J, 1) : (g.setFromMatrixColumn(J, 0), g.crossVectors(i.object.up, g)), g.multiplyScalar(M), k.add(g);
      };
    })(), ke = (() => {
      const g = new Le();
      return function(M, J) {
        const oe = i.domElement;
        if (oe && i.object instanceof ir && i.object.isPerspectiveCamera) {
          const Fe = i.object.position;
          g.copy(Fe).sub(i.target);
          let Je = g.length();
          Je *= Math.tan(i.object.fov / 2 * Math.PI / 180), We(2 * M * Je / oe.clientHeight, i.object.matrix), Xe(2 * J * Je / oe.clientHeight, i.object.matrix);
        } else oe && i.object instanceof lr && i.object.isOrthographicCamera ? (We(
          M * (i.object.right - i.object.left) / i.object.zoom / oe.clientWidth,
          i.object.matrix
        ), Xe(
          J * (i.object.top - i.object.bottom) / i.object.zoom / oe.clientHeight,
          i.object.matrix
        )) : (console.warn("WARNING: OrbitControls.js encountered an unknown camera type - pan disabled."), i.enablePan = !1);
      };
    })();
    function I(g) {
      i.object instanceof ir && i.object.isPerspectiveCamera || i.object instanceof lr && i.object.isOrthographicCamera ? m /= g : (console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."), i.enableZoom = !1);
    }
    function q(g) {
      i.object instanceof ir && i.object.isPerspectiveCamera || i.object instanceof lr && i.object.isOrthographicCamera ? m *= g : (console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."), i.enableZoom = !1);
    }
    function Q(g) {
      if (!i.zoomToCursor || !i.domElement)
        return;
      fe = !0;
      const M = i.domElement.getBoundingClientRect(), J = g.clientX - M.left, oe = g.clientY - M.top, Fe = M.width, Je = M.height;
      le.x = J / Fe * 2 - 1, le.y = -(oe / Je) * 2 + 1, $.set(le.x, le.y, 1).unproject(i.object).sub(i.object.position).normalize();
    }
    function Z(g) {
      return Math.max(i.minDistance, Math.min(i.maxDistance, g));
    }
    function ae(g) {
      x.set(g.clientX, g.clientY);
    }
    function pe(g) {
      Q(g), R.set(g.clientX, g.clientY);
    }
    function Ce(g) {
      C.set(g.clientX, g.clientY);
    }
    function hn(g) {
      L.set(g.clientX, g.clientY), T.subVectors(L, x).multiplyScalar(i.rotateSpeed);
      const M = i.domElement;
      M && (ge(2 * Math.PI * T.x / M.clientHeight), Ae(2 * Math.PI * T.y / M.clientHeight)), x.copy(L), i.update();
    }
    function tn(g) {
      W.set(g.clientX, g.clientY), Y.subVectors(W, R), Y.y > 0 ? I(ie()) : Y.y < 0 && q(ie()), R.copy(W), i.update();
    }
    function Ln(g) {
      N.set(g.clientX, g.clientY), _.subVectors(N, C).multiplyScalar(i.panSpeed), ke(_.x, _.y), C.copy(N), i.update();
    }
    function Lt(g) {
      Q(g), g.deltaY < 0 ? q(ie()) : g.deltaY > 0 && I(ie()), i.update();
    }
    function ot(g) {
      let M = !1;
      switch (g.code) {
        case i.keys.UP:
          ke(0, i.keyPanSpeed), M = !0;
          break;
        case i.keys.BOTTOM:
          ke(0, -i.keyPanSpeed), M = !0;
          break;
        case i.keys.LEFT:
          ke(i.keyPanSpeed, 0), M = !0;
          break;
        case i.keys.RIGHT:
          ke(-i.keyPanSpeed, 0), M = !0;
          break;
      }
      M && (g.preventDefault(), i.update());
    }
    function Ue() {
      if (U.length == 1)
        x.set(U[0].pageX, U[0].pageY);
      else {
        const g = 0.5 * (U[0].pageX + U[1].pageX), M = 0.5 * (U[0].pageY + U[1].pageY);
        x.set(g, M);
      }
    }
    function qn() {
      if (U.length == 1)
        C.set(U[0].pageX, U[0].pageY);
      else {
        const g = 0.5 * (U[0].pageX + U[1].pageX), M = 0.5 * (U[0].pageY + U[1].pageY);
        C.set(g, M);
      }
    }
    function je() {
      const g = U[0].pageX - U[1].pageX, M = U[0].pageY - U[1].pageY, J = Math.sqrt(g * g + M * M);
      R.set(0, J);
    }
    function ga() {
      i.enableZoom && je(), i.enablePan && qn();
    }
    function va() {
      i.enableZoom && je(), i.enableRotate && Ue();
    }
    function sr(g) {
      if (U.length == 1)
        L.set(g.pageX, g.pageY);
      else {
        const J = It(g), oe = 0.5 * (g.pageX + J.x), Fe = 0.5 * (g.pageY + J.y);
        L.set(oe, Fe);
      }
      T.subVectors(L, x).multiplyScalar(i.rotateSpeed);
      const M = i.domElement;
      M && (ge(2 * Math.PI * T.x / M.clientHeight), Ae(2 * Math.PI * T.y / M.clientHeight)), x.copy(L);
    }
    function cr(g) {
      if (U.length == 1)
        N.set(g.pageX, g.pageY);
      else {
        const M = It(g), J = 0.5 * (g.pageX + M.x), oe = 0.5 * (g.pageY + M.y);
        N.set(J, oe);
      }
      _.subVectors(N, C).multiplyScalar(i.panSpeed), ke(_.x, _.y), C.copy(N);
    }
    function fr(g) {
      const M = It(g), J = g.pageX - M.x, oe = g.pageY - M.y, Fe = Math.sqrt(J * J + oe * oe);
      W.set(0, Fe), Y.set(0, Math.pow(W.y / R.y, i.zoomSpeed)), I(Y.y), R.copy(W);
    }
    function ba(g) {
      i.enableZoom && fr(g), i.enablePan && cr(g);
    }
    function Bn(g) {
      i.enableZoom && fr(g), i.enableRotate && sr(g);
    }
    function dr(g) {
      var M, J;
      i.enabled !== !1 && (U.length === 0 && ((M = i.domElement) == null || M.ownerDocument.addEventListener("pointermove", jt), (J = i.domElement) == null || J.ownerDocument.addEventListener("pointerup", Mt)), wa(g), g.pointerType === "touch" ? Ea(g) : ya(g));
    }
    function jt(g) {
      i.enabled !== !1 && (g.pointerType === "touch" ? ka(g) : Sa(g));
    }
    function Mt(g) {
      var M, J, oe;
      mr(g), U.length === 0 && ((M = i.domElement) == null || M.releasePointerCapture(g.pointerId), (J = i.domElement) == null || J.ownerDocument.removeEventListener("pointermove", jt), (oe = i.domElement) == null || oe.ownerDocument.removeEventListener("pointerup", Mt)), i.dispatchEvent(f), z = P.NONE;
    }
    function jn(g) {
      mr(g);
    }
    function ya(g) {
      let M;
      switch (g.button) {
        case 0:
          M = i.mouseButtons.LEFT;
          break;
        case 1:
          M = i.mouseButtons.MIDDLE;
          break;
        case 2:
          M = i.mouseButtons.RIGHT;
          break;
        default:
          M = -1;
      }
      switch (M) {
        case wt.DOLLY:
          if (i.enableZoom === !1)
            return;
          pe(g), z = P.DOLLY;
          break;
        case wt.ROTATE:
          if (g.ctrlKey || g.metaKey || g.shiftKey) {
            if (i.enablePan === !1)
              return;
            Ce(g), z = P.PAN;
          } else {
            if (i.enableRotate === !1)
              return;
            ae(g), z = P.ROTATE;
          }
          break;
        case wt.PAN:
          if (g.ctrlKey || g.metaKey || g.shiftKey) {
            if (i.enableRotate === !1)
              return;
            ae(g), z = P.ROTATE;
          } else {
            if (i.enablePan === !1)
              return;
            Ce(g), z = P.PAN;
          }
          break;
        default:
          z = P.NONE;
      }
      z !== P.NONE && i.dispatchEvent(S);
    }
    function Sa(g) {
      if (i.enabled !== !1)
        switch (z) {
          case P.ROTATE:
            if (i.enableRotate === !1)
              return;
            hn(g);
            break;
          case P.DOLLY:
            if (i.enableZoom === !1)
              return;
            tn(g);
            break;
          case P.PAN:
            if (i.enablePan === !1)
              return;
            Ln(g);
            break;
        }
    }
    function pr(g) {
      i.enabled === !1 || i.enableZoom === !1 || z !== P.NONE && z !== P.ROTATE || (g.preventDefault(), i.dispatchEvent(S), Lt(g), i.dispatchEvent(f));
    }
    function Rt(g) {
      i.enabled === !1 || i.enablePan === !1 || ot(g);
    }
    function Ea(g) {
      switch (gr(g), U.length) {
        case 1:
          switch (i.touches.ONE) {
            case Pt.ROTATE:
              if (i.enableRotate === !1)
                return;
              Ue(), z = P.TOUCH_ROTATE;
              break;
            case Pt.PAN:
              if (i.enablePan === !1)
                return;
              qn(), z = P.TOUCH_PAN;
              break;
            default:
              z = P.NONE;
          }
          break;
        case 2:
          switch (i.touches.TWO) {
            case Pt.DOLLY_PAN:
              if (i.enableZoom === !1 && i.enablePan === !1)
                return;
              ga(), z = P.TOUCH_DOLLY_PAN;
              break;
            case Pt.DOLLY_ROTATE:
              if (i.enableZoom === !1 && i.enableRotate === !1)
                return;
              va(), z = P.TOUCH_DOLLY_ROTATE;
              break;
            default:
              z = P.NONE;
          }
          break;
        default:
          z = P.NONE;
      }
      z !== P.NONE && i.dispatchEvent(S);
    }
    function ka(g) {
      switch (gr(g), z) {
        case P.TOUCH_ROTATE:
          if (i.enableRotate === !1)
            return;
          sr(g), i.update();
          break;
        case P.TOUCH_PAN:
          if (i.enablePan === !1)
            return;
          cr(g), i.update();
          break;
        case P.TOUCH_DOLLY_PAN:
          if (i.enableZoom === !1 && i.enablePan === !1)
            return;
          ba(g), i.update();
          break;
        case P.TOUCH_DOLLY_ROTATE:
          if (i.enableZoom === !1 && i.enableRotate === !1)
            return;
          Bn(g), i.update();
          break;
        default:
          z = P.NONE;
      }
    }
    function hr(g) {
      i.enabled !== !1 && g.preventDefault();
    }
    function wa(g) {
      U.push(g);
    }
    function mr(g) {
      delete re[g.pointerId];
      for (let M = 0; M < U.length; M++)
        if (U[M].pointerId == g.pointerId) {
          U.splice(M, 1);
          return;
        }
    }
    function gr(g) {
      let M = re[g.pointerId];
      M === void 0 && (M = new nn(), re[g.pointerId] = M), M.set(g.pageX, g.pageY);
    }
    function It(g) {
      const M = g.pointerId === U[0].pointerId ? U[1] : U[0];
      return re[M.pointerId];
    }
    u !== void 0 && this.connect(u), this.update();
  }
};
const of = /* @__PURE__ */ D.forwardRef(({
  makeDefault: o,
  camera: u,
  regress: i,
  domElement: y,
  enableDamping: S = !0,
  keyEvents: f = !1,
  onChange: P,
  onStart: z,
  onEnd: v,
  ...c
}, d) => {
  const m = $n(($) => $.invalidate), k = $n(($) => $.camera), x = $n(($) => $.gl), L = $n(($) => $.events), T = $n(($) => $.setEvents), C = $n(($) => $.set), N = $n(($) => $.get), _ = $n(($) => $.performance), R = u || k, W = y || L.connected || x.domElement, Y = D.useMemo(() => new tf(R), [R]);
  return zc(() => {
    Y.enabled && Y.update();
  }, -1), D.useEffect(() => (f && Y.connect(f === !0 ? W : f), Y.connect(W), () => {
    Y.dispose();
  }), [f, W, i, Y, m]), D.useEffect(() => {
    const $ = (U) => {
      m(), i && _.regress(), P && P(U);
    }, le = (U) => {
      z && z(U);
    }, fe = (U) => {
      v && v(U);
    };
    return Y.addEventListener("change", $), Y.addEventListener("start", le), Y.addEventListener("end", fe), () => {
      Y.removeEventListener("start", le), Y.removeEventListener("end", fe), Y.removeEventListener("change", $);
    };
  }, [P, z, v, Y, m, T]), D.useEffect(() => {
    if (o) {
      const $ = N().controls;
      return C({
        controls: Y
      }), () => C({
        controls: $
      });
    }
  }, [o, Y]), /* @__PURE__ */ D.createElement("primitive", $l({
    ref: d,
    object: Y,
    enableDamping: S
  }, c));
});
export {
  zc as A,
  $n as K,
  dc as P,
  of as a,
  af as m,
  lf as v,
  du as y
};
