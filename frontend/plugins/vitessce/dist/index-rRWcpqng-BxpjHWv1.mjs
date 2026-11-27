import { W as B, r as R, aB as Ee, aC as Se, aD as xe, a3 as re, X as Te, ak as we, u as ze, b, p as ke, aE as Me, aF as r, aG as Z, aH as De, n as Ie, aI as Pe, B as _, y as q, V as Ae, a as I, aJ as ae, $ as ce, A as Be, e as ue, aK as Le, aL as Ne, aM as se } from "./index-CwMUwSCD.mjs";
import { v as Ue, K as he, A as Oe, a as de } from "./OrbitControls-DvVY5Q7u-D9vtUL1R.mjs";
const w = 32, A = 64, G = 64, le = 4, ie = A * G * le, fe = A * w, ve = G * w, me = le * w, V = {
  NOT_STARTED: "not_started",
  IN_PROGRESS: "in_progress",
  COMPLETE: "complete",
  FAILED: "failed"
};
function k(d) {
  ae(se.DEBUG) && console.warn(`%cDM: ${d}`, "background: blue; color: white; padding: 2px; border-radius: 3px;");
}
function Fe(d) {
  return d.map((t) => {
    const { dims: e } = t;
    return [
      // Other spatial-accelerated code assumes TCZYX dimension order
      e.t,
      // TODO: standardize lowercase/uppercase dim names at store-level
      e.c,
      // TODO: handle case when dimension(s) are missing
      e.z,
      e.y,
      e.x
    ];
  });
}
function Ve(d) {
  return d.map((t) => {
    const e = [
      t.depth,
      // z
      t.height,
      // y
      t.width
      // x
    ];
    return [
      Math.ceil((e[0] || 1) / w),
      Math.ceil((e[1] || 1) / w),
      Math.ceil((e[2] || 1) / w)
    ];
  });
}
function Ge(d, t) {
  r.debug("_initMRMCPT", d, t);
  const e = {
    channelOffsets: [
      [0, 0, 1],
      [0, 1, 0],
      [0, 1, 1],
      [1, 0, 0],
      [1, 0, 1],
      [1, 1, 0],
      [1, 1, 1]
    ],
    anchors: [],
    offsets: [],
    xExtent: 0,
    // includes the offset inclusive
    yExtent: 0,
    // includes the offset inclusive
    zExtent: 0,
    // includes the offset inclusive
    z0Extent: 0,
    // l0 z extent
    zTotal: 0
    // original z extent plus the l0 z extent times the channel count
  };
  e.xExtent = 1, e.yExtent = 1, e.zExtent = 1;
  const o = d[0][0];
  e.z0Extent = o, e.lowestDataRes = d.length - 1;
  for (let u = d.length - 1; u > 0; u--)
    e.anchors.push([
      e.xExtent,
      e.yExtent,
      e.zExtent
    ]), e.xExtent += d[u][2], e.yExtent += d[u][1], e.zExtent += d[u][0];
  e.anchors.push([0, 0, e.zExtent]), e.anchors.reverse(), e.zTotal = e.zExtent + t * o;
  const i = new Uint8Array(fe * ve * me);
  i.fill(0);
  const n = new Uint32Array(e.xExtent * e.yExtent * e.zTotal);
  n.fill(0);
  const s = new ce(i, fe, ve, me);
  s.format = Be, s.type = xe, s.internalFormat = "R8", s.minFilter = ue, s.magFilter = ue, s.generateMipmaps = !1, s.needsUpdate = !0;
  const l = new ce(n, e.xExtent, e.yExtent, e.zTotal);
  return l.format = Le, l.type = Ne, l.internalFormat = "R32UI", l.minFilter = re, l.magFilter = re, l.generateMipmaps = !1, l.needsUpdate = !0, r.debug("_initMRMCPT", e, l, s), {
    PT: e,
    ptTHREE: l,
    bcTHREE: s
  };
}
function qe(d, t, e, o, i) {
  const n = (s) => Math.max(0, Math.min(127, Math.floor(s / 2)));
  return (1 << 31 | 1 << 30 | n(d) << 23 | n(t) << 16 | (e & 63) << 10 | (o & 63) << 4 | i & 15) >>> 0;
}
function Xe(d, t, e, o) {
  const { PT_zExtent: i, PT_z0Extent: n, PT_anchors: s } = o;
  let l = -1, u = -1, a = -1, g = -1, p = -1;
  if (e >= i)
    u = 0, a = d, g = t, p = (e - i) % n, l = Math.floor((e - i) / n);
  else
    for (let c = 1; c < s.length; c++)
      if (!(d < s[c][0] && t < s[c][1] && e < s[c][2])) {
        u = c;
        const f = [0, 0, 0];
        d >= s[c][0] && (f[0] = 1), t >= s[c][1] && (f[1] = 1), e >= s[c][2] && (f[2] = 1);
        const v = f[0] << 2 | f[1] << 1 | f[2];
        l = Math.max(1, Math.min(7, v)) - 1;
        const h = f.map((m, C) => m * s[c][C]);
        a = d - h[0], g = t - h[1], p = e - h[2];
        break;
      }
  return {
    channel: l,
    resolution: u,
    x: a,
    y: g,
    z: p
  };
}
const Ze = 0.25;
function je(d, t, e) {
  const o = /* @__PURE__ */ new Map(), { width: i, height: n, sigmaNormalized: s } = e, l = Number.isInteger(i) && Number.isInteger(n) && i > 0 && n > 0 && typeof s == "number";
  l || r.warn("_requestBufferToRequestObjects: proceeding without weighting");
  const u = Math.floor(d.length / 4);
  for (let a = 0; a < u; a += 1) {
    const g = a * 4, p = d[g], c = d[g + 1], f = d[g + 2], v = d[g + 3];
    if ((p | c | f | v) === 0)
      continue;
    const h = (p << 24 | c << 16 | f << 8 | v) >>> 0;
    let m = 1;
    if (l) {
      const C = a % i, y = Math.floor(a / i), S = C - i / 2, M = y - n / 2, O = Math.sqrt(S * S / (i * i) + M * M / (n * n)) / s;
      m = Math.exp(-0.5 * O * O);
    }
    o.set(h, (o.get(h) || 0) + m);
  }
  return { requests: [...o.entries()].sort((a, g) => g[1] - a[1]).slice(0, t).map(([a]) => ({
    x: a >> 22 & 1023,
    y: a >> 12 & 1023,
    z: a & 4095
  })), origRequestCount: o.size };
}
class Ye {
  constructor(t) {
    k("CLASS INITIALIZING"), r.debug("VolumeDataManager constructor", { glParam: t, glParamContext: t.getContext?.() });
    const e = t.getContext?.() || t, o = t;
    e.domElement && e.getContext ? this.gl = e.getContext() : e.isWebGLRenderer ? this.gl = e.getContext() : this.gl = e, this.renderer = o, (!this.gl || typeof this.gl.getParameter != "function") && (r.debug("Unable to get WebGL context, using mock context"), this.gl = {
      getParameter: (i) => ({
        MAX_TEXTURE_SIZE: 4096,
        MAX_3D_TEXTURE_SIZE: 256,
        MAX_RENDERBUFFER_SIZE: 4096,
        MAX_UNIFORM_BUFFER_BINDINGS: 16
      })[i] || 0,
      isContextLost: () => !1,
      MAX_TEXTURE_SIZE: "MAX_TEXTURE_SIZE",
      MAX_3D_TEXTURE_SIZE: "MAX_3D_TEXTURE_SIZE",
      MAX_RENDERBUFFER_SIZE: "MAX_RENDERBUFFER_SIZE",
      MAX_UNIFORM_BUFFER_BINDINGS: "MAX_UNIFORM_BUFFER_BINDINGS"
    }), this._originalGlParam = t, this._isContextLost = !1, this._contextRestoredCallbacks = [], this.gl && this.gl.canvas && (this.gl.canvas.addEventListener("webglcontextlost", this._handleContextLost.bind(this)), this.gl.canvas.addEventListener("webglcontextrestored", this._handleContextRestored.bind(this))), r.debug("GL CONSTANTS"), r.debug(this.gl), r.debug(this.gl.TEXTURE0), r.debug(this.gl.textures), r.debug("RENDERER"), r.debug(this.renderer), this.deviceLimits = {
      maxTextureSize: this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE),
      max3DTextureSize: this.gl.getParameter(this.gl.MAX_3D_TEXTURE_SIZE),
      maxRenderbufferSize: this.gl.getParameter(this.gl.MAX_RENDERBUFFER_SIZE),
      maxUniformBufferBindings: this.gl.getParameter(this.gl.MAX_UNIFORM_BUFFER_BINDINGS)
    }, this.zarrStore = {
      resolutions: null,
      // 6 (the number of resolutions aka. pyramid levels in the file)
      chunkSize: [],
      // [32, 32, 32]
      shapes: [],
      // [[795, 1024, 1024], ..., [64, 64, 64], [32, 32, 32]]
      arrays: [],
      // [array0, array1, array2, array3, array4, array5]
      dtype: "",
      // 'uint8'
      physicalSizeTotal: [],
      // [795 x 0.0688, 1024 x 0.03417, 1024 x 0.03417]
      physicalSizeVoxel: [],
      // [0.0688, 0.03417, 0.03417]
      brickLayout: [],
      // [[25, 32, 32],[13, 16, 16], ..., [2,2,2],[1,1,1]]
      // store: '', // ref to this.store
      // group: '', // ref to this.group
      channelCount: 1,
      // MAX 7 TODO: get from zarr metadata
      scales: [],
      // downsample ratios, [x,y,z] per resolution level
      lowestDataRes: 0
      // lowest resolution level with data
    }, this.ptTHREE = null, this.bcTHREE = null, this.channels = {
      maxChannels: 7,
      // lower when dataset has fewer, dictates page table size
      zarrMappings: [],
      // stores the zarr channel index for every one of the up to 7 channels
      colorMappings: [],
      // stores the PT slot for every color
      downsampleMin: [],
      // stores the downsample min for every one of the up to 7 channels
      downsampleMax: []
      // stores the downsample max for every one of the up to 7 channels
    }, this.PT = {
      channelOffsets: [
        [0, 0, 1],
        [0, 1, 0],
        [0, 1, 1],
        [1, 0, 0],
        [1, 0, 1],
        [1, 1, 0],
        [1, 1, 1]
      ],
      anchors: [],
      offsets: [],
      xExtent: 0,
      // includes the offset inclusive
      yExtent: 0,
      // includes the offset inclusive
      zExtent: 0,
      // includes the offset inclusive
      z0Extent: 0,
      // l0 z extent
      zTotal: 0
      // original z extent plus the l0 z extent times the channel count
    }, this.bricksEverLoaded = /* @__PURE__ */ new Set(), this.isBusy = !1, this.BCTimeStamps = new Array(ie).fill(0), this.BCMinMax = new Array(ie).fill([0, 0]), this.BCFull = !1, this.BCUnusedIndex = 0, this.bc2pt = new Array(ie).fill(null), this.LRUStack = [], this.triggerUsage = !0, this.triggerRequest = !1, this.timeStamp = 0, this.k = 40, this.noNewRequests = !1, this.manuallyStopped = !1, this.needsBailout = !1, this.initStatus = V.NOT_STARTED, this.initError = null, this._lastChannelConfig = null, this.currentRequestCount = 0, this.totalBricksRequested = 0, k("VolumeDataManager constructor complete");
  }
  /**
   * Get loading progress information
   * @returns {Object} Loading progress with bricksLoaded, totalBricks, isLoading, and percentage
   */
  getLoadingProgress() {
    const t = this.bricksEverLoaded.size, e = !this.noNewRequests && this.currentRequestCount > 0, o = this.totalBricksRequested > 0 ? (this.totalBricksRequested - this.currentRequestCount) / this.totalBricksRequested * 100 : 0;
    return {
      bricksLoaded: t,
      currentRequestCount: this.currentRequestCount,
      totalBricksRequested: this.totalBricksRequested,
      isLoading: e,
      percentage: o,
      noNewRequests: this.noNewRequests
    };
  }
  /**
   * Manually stop loading and render at highest resolution
   */
  stopLoading() {
    r.debug("Manually stopping data loading"), this.noNewRequests = !0, this.manuallyStopped = !0, this.needsBailout = !0, this.currentRequestCount = 0, this.totalBricksRequested = 0;
  }
  /**
   * Manually restart loading
   */
  restartLoading() {
    r.debug("Manually restarting data loading"), this.noNewRequests = !1, this.manuallyStopped = !1, this.needsBailout = !1, this.triggerUsage = !0, this.currentRequestCount = 0, this.totalBricksRequested = 0;
  }
  /**
   * Handle WebGL context loss
   */
  _handleContextLost(t) {
    k("CONTEXT LOST"), r.warn("WebGL context lost, preventing default and setting flag"), t.preventDefault(), this._isContextLost = !0, this.channels && this.channels.zarrMappings && (this._lastChannelConfig = {
      zarrMappings: [...this.channels.zarrMappings],
      colorMappings: [...this.channels.colorMappings],
      downsampleMin: [...this.channels.downsampleMin],
      downsampleMax: [...this.channels.downsampleMax]
    });
  }
  /**
   * Handle WebGL context restoration
   */
  _handleContextRestored(t) {
    if (k("CONTEXT RESTORED"), r.warn("WebGL context restored, reinitializing textures"), this._isContextLost = !1, this._originalGlParam && this._originalGlParam.getContext && (this.gl = this._originalGlParam.getContext()), this._lastChannelConfig && (this.channels.zarrMappings = [...this._lastChannelConfig.zarrMappings], this.channels.colorMappings = [...this._lastChannelConfig.colorMappings], this.channels.downsampleMin = [...this._lastChannelConfig.downsampleMin], this.channels.downsampleMax = [...this._lastChannelConfig.downsampleMax], r.debug("Restored channel configuration after context loss")), this.PT && this.zarrStore && this.zarrStore.brickLayout)
      try {
        this.initMRMCPT(), r.debug("Successfully reinitialized MRMCPT after context restoration");
      } catch (e) {
        r.error("Failed to reinitialize MRMCPT after context restoration:", e);
      }
    this._contextRestoredCallbacks.forEach((e) => {
      try {
        e();
      } catch (o) {
        r.error("Error in context restored callback:", o);
      }
    });
  }
  /**
   * Check if WebGL context is lost
   */
  isContextLost() {
    return this._isContextLost ? !0 : this.gl && typeof this.gl.isContextLost == "function" ? this.gl.isContextLost() : !1;
  }
  /**
   * Register a callback to be called when context is restored
   */
  onContextRestored(t) {
    typeof t == "function" && this._contextRestoredCallbacks.push(t);
  }
  initImages(t, e) {
    k("INIT IMAGES"), this.images = t, this.imageLayerScopes = e;
  }
  /**
   * Initialize the VolumeDataManager with Zarr store details and device limits
   * This should be called ONCE at website initialization
   * TODO(mark): merge this with the constructor?
   * @returns {Promise<Object>} Object with Zarr store details and device limits
   */
  async init(t) {
    if (k("INIT()"), this.initStatus !== V.NOT_STARTED)
      return r.debug("VolumeDataManager init() was called more than once!"), this.initStatus === V.COMPLETE ? {
        success: !0,
        deviceLimits: this.deviceLimits,
        zarrStore: this.zarrStore,
        // physicalScale: this.physicalScale,
        physicalSizeTotal: this.zarrStore.physicalSizeTotal,
        physicalSizeVoxel: this.zarrStore.physicalSizeVoxel,
        error: null
      } : this.initStatus === V.FAILED ? {
        success: !1,
        error: this.initError || "Unknown initialization error"
      } : {
        success: !1,
        pending: !0,
        error: "Initialization in progress"
      };
    this.initStatus = V.IN_PROGRESS, k("INIT() IN PROGRESS");
    try {
      const e = this.images?.[this.imageLayerScopes?.[0]]?.image?.instance;
      if (this.ngffMetadata = e.vivLoader.metadata, r.debug("ngffMetadata", this.ngffMetadata), !e || e.getType() !== "ome-zarr")
        throw new Error("Invalid imageWrapper or not an OME-Zarr image");
      const o = e.getMultiResolutionStats(), i = Fe(o), n = o.length;
      this.zarrStore.resolutions = n;
      const s = e.getData();
      if (!Array.isArray(s) || s.length < 1)
        throw new Error("Not a multiresolution loader");
      if (!Pe(s[0].labels, ["t", "c", "z", "y", "x"]))
        throw new Error("Expected OME-Zarr data with dimensions [t, c, z, y, x]");
      r.debug("vivData", s);
      const l = s.map((a) => a._data), u = new Array(n).fill(null);
      if (l.length > 0) {
        const a = l[0];
        if (this.zarrStore = {
          resolutions: n,
          chunkSize: a.chunks,
          shapes: i,
          arrays: l,
          dtype: a.dtype,
          physicalSizeTotal: [],
          // Will be populated if metadata exists
          physicalSizeVoxel: [],
          // Will be populated if metadata exists
          brickLayout: [],
          // Calculate from shapes and chunk sizes
          // store: this.store,
          // group: this.group,
          channelCount: i[0][1],
          scales: u
        }, this.channels.colorMappings = new Array(Math.min(this.zarrStore.channelCount, 7)).fill(-1), this.channels.zarrMappings = new Array(Math.min(this.zarrStore.channelCount, 7)).fill(void 0), this.channels.downsampleMin = new Array(Math.min(this.zarrStore.channelCount, 7)).fill(void 0), this.channels.downsampleMax = new Array(Math.min(this.zarrStore.channelCount, 7)).fill(void 0), a.meta && a.meta.physicalSizes) {
          const { x: f, y: v, z: h } = a.meta.physicalSizes, m = h?.size || 1, C = v?.size || 1, y = f?.size || 1;
          this.zarrStore.physicalSizeVoxel = [m, C, y], a.shape && a.shape.length >= 5 && (this.zarrStore.physicalSizeTotal = [
            (a.shape[2] || 1) * m,
            (a.shape[3] || 1) * C,
            (a.shape[4] || 1) * y
          ]);
        } else
          this.zarrStore.physicalSizeVoxel = [1, 1, 1], this.zarrStore.physicalSizeTotal = [
            a.shape[2] || 1,
            a.shape[3] || 1,
            a.shape[4] || 1
          ];
        const { multiscales: g } = this.ngffMetadata;
        if (!g)
          throw new Error("Expected multiscales metadata in group.attrs");
        if (g?.[0]?.datasets?.[0]?.coordinateTransformations) {
          for (let f = 0; f < n; f++)
            if (g?.[0]?.datasets?.[f]?.coordinateTransformations?.[0]?.scale) {
              const { scale: v } = g[0].datasets[f].coordinateTransformations[0];
              u[f] = [v[4], v[3], v[2]];
            }
        } else {
          r.error("no coordinateTransformations available, assuming downsampling ratio of 2 per dimension");
          for (let f = 0; f < n; f++) {
            const v = 2 ** f;
            u[f] = [v, v, v];
          }
        }
        this.zarrStore.scales = u;
        const { coordinateTransformations: p } = this.ngffMetadata;
        if (p?.[0]?.scale) {
          const { scale: f } = p[0], v = f.length;
          if (v >= 3) {
            const h = f[v - 3], m = f[v - 2], C = f[v - 1];
            this.zarrStore.physicalSizeVoxel = [h, m, C], a.shape && a.shape.length >= 5 && (this.zarrStore.physicalSizeTotal = [
              (a.shape[2] || 1) * h,
              (a.shape[3] || 1) * m,
              (a.shape[4] || 1) * C
            ]);
          }
        }
        this.zarrStore.brickLayout = Ve(e.getMultiResolutionStats()), r.debug("config", t);
        const { omero: c } = this.ngffMetadata || {};
        if (!c)
          throw new Error("Expected omero metadata in ngffMetadata");
        r.debug("omero", c), Object.keys(t).forEach((f, v) => {
          const h = t[f].spatialTargetC;
          this.channels.zarrMappings[v] = h, this.channels.colorMappings[v] = v, this.channels.downsampleMin[v] = c?.channels?.[h]?.window?.min || 0, this.channels.downsampleMax[v] = c?.channels?.[h]?.window?.max || 65535;
        }), r.debug("zarrMappings after init", this.channels.zarrMappings), r.debug("colorMappings after init", this.channels.colorMappings), r.debug("downsampleMin after init", this.channels.downsampleMin), r.debug("downsampleMax after init", this.channels.downsampleMax), this.initMRMCPT();
      }
      return this.initStatus = V.COMPLETE, k("INIT() COMPLETE"), {
        success: !0,
        deviceLimits: this.deviceLimits,
        zarrStore: this.zarrStore,
        // physicalScale: this.physicalScale,
        physicalSizeTotal: this.zarrStore.physicalSizeTotal,
        physicalSizeVoxel: this.zarrStore.physicalSizeVoxel,
        error: null
      };
    } catch (e) {
      return k("INIT() FAILED"), r.error("Error initializing VolumeDataManager:", e), this.initStatus = V.FAILED, this.initError = e.message || "Unknown error", {
        success: !1,
        error: this.initError
      };
    }
  }
  /**
   * Initialize the BrickCache and PageTable
   * MRMCPT: multi-resolution multi-channel page table
   *
   * Depends on:
   *   - zarrStore.brickLayout
   *   - zarrMappings.length (zarrMappings: the zarr channel index for every one of the up to 7 channels)
   *   -
   */
  initMRMCPT() {
    k("initMRMCPT");
    const { PT: t, ptTHREE: e, bcTHREE: o } = Ge(this.zarrStore.brickLayout, this.channels.zarrMappings.length);
    this.PT = t, this.ptTHREE = e, this.bcTHREE = o, k("initMRMCPT() COMPLETE");
  }
  async initTexture() {
    const t = [
      { x: 0, y: 0, z: 1 }
    ];
    k("initTexture - loading first brick"), await this.handleBrickRequests(t);
  }
  updateChannels(t) {
    if (k("updateChannels"), r.debug("channelProps", t), r.debug("this.channels.zarrMappings", this.channels.zarrMappings), r.debug("this.channels.colorMappings", this.channels.colorMappings), r.debug("this.channels.downsampleMin", this.channels.downsampleMin), r.debug("this.channels.downsampleMax", this.channels.downsampleMax), this.channels.zarrMappings.length === 0) {
      r.debug("channels not initialized yet");
      return;
    }
    const e = Object.values(t).map((l) => l.spatialTargetC).filter((l) => l !== void 0), o = this.channels.zarrMappings.filter((l) => l !== void 0), i = [...new Set(e)].sort((l, u) => l - u), n = [...new Set(o)].sort((l, u) => l - u);
    i.length === n.length && i.every((l, u) => l === n[u]) && r.debug("Channel mappings unchanged, skipping update"), r.debug("Channel mappings changed:", {
      current: n,
      requested: i
    }), Object.entries(t).forEach(([l, u]) => {
      const a = u.spatialTargetC;
      r.debug(`UI channel "${l}" wants zarr channel ${a}`);
      const g = this.channels.zarrMappings.indexOf(a);
      if (g === -1) {
        const p = this.channels.zarrMappings.findIndex((c) => c === void 0);
        if (p !== -1)
          this.channels.zarrMappings[p] = a, r.debug("channelData", u), r.debug("this.ngffMetadata?.omero?.channels", this.ngffMetadata?.omero?.channels), r.debug("targetZarrChannel", a), this.channels.downsampleMin[p] = this.ngffMetadata?.omero?.channels?.[a]?.window?.min || 0, this.channels.downsampleMax[p] = this.ngffMetadata?.omero?.channels?.[a]?.window?.max || 65535, r.debug(`Mapped zarr channel ${a} to slot ${p}`), r.debug("channels", this.channels);
        else {
          r.debug("No free slots found, looking for unused mapped channels");
          const c = this.channels.zarrMappings.filter((h) => h !== void 0), f = e, v = c.filter((h) => !f.includes(h));
          if (r.debug("Currently mapped:", c), r.debug("Still requested:", f), r.debug("Unused mapped channels:", v), v.length > 0) {
            const h = this.channels.zarrMappings.findIndex((m) => v.includes(m));
            if (h !== -1) {
              const m = this.channels.zarrMappings[h];
              this.channels.zarrMappings[h] = a, this.channels.downsampleMin[h] = this.ngffMetadata?.omero?.channels?.[a]?.window?.min || 0, this.channels.downsampleMax[h] = this.ngffMetadata?.omero?.channels?.[a]?.window?.max || 65535, r.debug(`Reused slot ${h}: ${m} -> ${a}`), this._purgeChannel(h);
            } else
              r.error("Could not find slot to reuse - this should not happen");
          } else
            r.error("All slots are full and all mapped channels are still in use");
        }
      } else
        r.debug(`Zarr channel ${a} already mapped to slot ${g}`);
    });
    const s = Object.values(t).map((l) => {
      const u = this.channels.zarrMappings.indexOf(l.spatialTargetC);
      return u !== -1 ? u : -1;
    });
    for (; s.length < 7; )
      s.push(-1);
    r.debug("newColorMappings", s), this.channels.colorMappings = s, r.debug("updatedChannels", this.channels), this._lastChannelConfig = {
      zarrMappings: [...this.channels.zarrMappings],
      colorMappings: [...this.channels.colorMappings],
      downsampleMin: [...this.channels.downsampleMin],
      downsampleMax: [...this.channels.downsampleMax]
    };
  }
  /**
   * Try to load a resolution level
   * @param {number} resolutionIndex - The resolution level to load
   * @param {Array} arrays - Array to store the loaded arrays
   * @returns {Promise} Promise resolving when the resolution is loaded or rejected
   */
  /*
  async tryLoadResolution(resolutionIndex, arrays) {
    logWithColor('tryLoadResolution');
    log.debug(resolutionIndex, arrays);
    try {
      const array = await zarrita.open(this.group.resolve(String(resolutionIndex)));
      // Create new arrays to avoid modifying parameters directly
      const newArrays = [...arrays];
      newArrays[resolutionIndex] = array;
      // Update the original arrays
      Object.assign(arrays, newArrays);
      logWithColor('tryLoadResolution() COMPLETE');
      return { success: true, level: resolutionIndex };
    } catch (err) {
      log.error(`Failed to load resolution ${resolutionIndex}:`, err);
      return { success: false, level: resolutionIndex, error: err.message };
    }
  }
  */
  /**
   * Get physical dimensions
   * @returns {Array} Physical dimensions [X, Y, Z]
   */
  getPhysicalDimensionsXYZ() {
    r.debug("getPhysicalDimensionsXYZ"), r.debug("this.zarrStore.physicalSizeTotal", this.zarrStore.physicalSizeTotal);
    const t = [
      this.zarrStore.physicalSizeTotal[2],
      this.zarrStore.physicalSizeTotal[1],
      this.zarrStore.physicalSizeTotal[0]
    ];
    return r.debug("out", t), t;
  }
  /**
   * Get the maximum resolution
   * @returns {number} Maximum resolution
   */
  getMaxResolutionXYZ() {
    r.debug("getMaxResolutionXYZ"), r.debug("this.zarrStore.shapes", this.zarrStore.shapes);
    const t = [
      this.zarrStore.shapes[0][4],
      this.zarrStore.shapes[0][3],
      this.zarrStore.shapes[0][2]
    ];
    return r.debug("out", t), t;
  }
  getOriginalScaleXYZ() {
    k("getOriginalScaleXYZ"), r.debug("this.zarrStore.physicalSizeVoxel", this.zarrStore.physicalSizeVoxel);
    const t = [
      this.zarrStore.physicalSizeVoxel[2],
      this.zarrStore.physicalSizeVoxel[1],
      this.zarrStore.physicalSizeVoxel[0]
    ];
    return r.debug("out", t), t;
  }
  getNormalizedScaleXYZ() {
    r.debug("getNormalizedScaleXYZ");
    const t = [
      1,
      this.zarrStore.physicalSizeVoxel[1] / this.zarrStore.physicalSizeVoxel[2],
      this.zarrStore.physicalSizeVoxel[0] / this.zarrStore.physicalSizeVoxel[0]
    ];
    return r.debug("out", t), t;
  }
  getBoxDimensionsXYZ() {
    r.debug("getBoxDimensionsXYZ"), r.debug("this.zarrStore.shapes", this.zarrStore.shapes);
    const t = [
      1,
      this.zarrStore.shapes[0][3] / this.zarrStore.shapes[0][4],
      this.zarrStore.shapes[0][2] / this.zarrStore.shapes[0][4]
    ];
    return r.debug("out", t), t;
  }
  /**
   * Load a specific Zarr chunk based on [t,c,z,y,x] coordinates
   * @param {number} t - Time point (default 0)
   * @param {number} c - Channel (default 0)
   * @param {number} z - Z coordinate
   * @param {number} y - Y coordinate
   * @param {number} x - X coordinate
   * @param {number} resolution - Resolution level
   * @returns {Promise<Uint8Array>} 32x32x32 chunk data
   */
  async loadZarrChunk(t = 0, e = 0, o, i, n, s) {
    if (!this.zarrStore || !this.zarrStore.arrays[s])
      throw new Error("Zarr store or resolution not initialized");
    r.debug("loadZarrChunk", { t, c: e, z: o, y: i, x: n, resolution: s });
    const l = await this.zarrStore.arrays[s].getChunk([t, e, o, i, n]);
    if (!l)
      throw new Error(`No chunk found at coordinates [${t},${e},${o},${i},${n}]`);
    if (l.data.length !== w * w * w)
      throw new Error(`Unexpected chunk size: ${l.data.length}`);
    return l.data;
  }
  /**
   * Process the buffer of brick requests from the shader, turning them into
   * actual Promises for Zarr chunks on the JS side.
   * @param {Uint8Array} buffer The bufRequest (of length width*height*4)
   * containing the brick requests from the shader.
   * @param {object} optsForWeighting
   * @param {number} optsForWeighting.width The width of the render target.
   * @param {number} optsForWeighting.height The height of the render target.
   * @param {number} optsForWeighting.sigmaNormalized The normalized sigma value
   * to use for weighting the brick requests based on their distance from
   * the center of the render target.
   */
  async processRequestData(t, e) {
    if (this.isBusy) {
      r.debug("processRequestData: already busy, skipping");
      return;
    }
    if (this.noNewRequests) {
      r.debug("processRequestData: loading stopped by user, skipping");
      return;
    }
    if (this.isContextLost()) {
      r.debug("processRequestData: WebGL context is lost, skipping");
      return;
    }
    this.isBusy = !0, this.triggerRequest = !1;
    const { requests: o, origRequestCount: i } = je(t, this.k, e);
    o.length === 0 && (this.noNewRequests = !0), r.debug(`processRequestData: handling ${o.length} requests of ${i}`), await this.handleBrickRequests(o), this.triggerUsage = !0, this.isBusy = !1;
  }
  async processUsageData(t) {
    if (this.isBusy) {
      r.debug("processUsageData: already busy, skipping"), this.needsBailout = !0;
      return;
    }
    if (this.isContextLost()) {
      r.debug("processUsageData: WebGL context is lost, skipping");
      return;
    }
    this.isBusy = !0, this.triggerUsage = !1;
    const e = ++this.timeStamp, o = /* @__PURE__ */ new Set();
    for (let i = 0; i < t.length; i += 4) {
      const n = t[i], s = t[i + 1], l = t[i + 2];
      if ((n | s | l) === 0)
        continue;
      const u = l * A * G + s * A + n;
      u < this.BCTimeStamps.length && o.add(u);
    }
    Array.from(o).forEach((i) => {
      this.BCTimeStamps[i] = e;
    }), this.BCFull && this._buildLRU(), this.triggerRequest = !0, this.isBusy = !1;
  }
  // Helper method to update PT entries for evicted bricks
  _evictBrick(t) {
    const e = this.bc2pt[t];
    if (!e)
      return;
    const [o, i] = this.BCMinMax[t] || [0, 0], n = (0 | 1 << 30 | Math.min(127, o >> 1) << 23 | Math.min(127, i >> 1) << 16) >>> 0;
    this._updatePTEntry(e.x, e.y, e.z, n), this.bc2pt[t] = null;
  }
  _purgeChannel(t) {
    if (r.debug("purging channel", t), r.debug("corresponding zarr channel", this.channels.zarrMappings[t]), !this.ptTHREE) {
      r.error("pagetable texture not initialized");
      return;
    }
    if (this.isContextLost()) {
      r.warn("WebGL context is lost, skipping channel purge");
      return;
    }
    this.channels.downsampleMin[t] = void 0, this.channels.downsampleMax[t] = void 0, this.channels.zarrMappings[t] = void 0;
    const e = this.PT.channelOffsets[t];
    r.debug("channelMask", e), r.error("TODO: not tested yet");
    const { gl: o } = this, i = this.renderer.properties.get(this.ptTHREE).__webglTexture;
    o.activeTexture(o.TEXTURE0), o.bindTexture(o.TEXTURE_3D, i);
    for (let n = 0; n < this.zarrStore.resolutions; n++) {
      const s = [
        this.PT.anchors[n][2] * e[2],
        this.PT.anchors[n][1] * e[1],
        this.PT.anchors[n][0] * e[0]
      ];
      r.debug("anchor", s);
      const l = this.zarrStore.brickLayout[n], u = l[0] * l[1] * l[2];
      r.debug("extents", l), r.debug("size", u), o.texSubImage3D(o.TEXTURE_3D, 0, s[0], s[1], s[2], l[0], l[1], l[2], o.RED_INTEGER, o.UNSIGNED_INT, new Uint32Array(u));
    }
    o.bindTexture(o.TEXTURE_3D, null);
  }
  // Update a PT entry
  _updatePTEntry(t, e, o, i) {
    if (!this.ptTHREE)
      return;
    if (this.isContextLost()) {
      r.warn("WebGL context is lost, skipping PT entry update");
      return;
    }
    const { gl: n } = this, s = this.renderer.properties.get(this.ptTHREE).__webglTexture;
    n.activeTexture(n.TEXTURE0), n.bindTexture(n.TEXTURE_3D, s), n.texSubImage3D(n.TEXTURE_3D, 0, t, e, o, 1, 1, 1, n.RED_INTEGER, n.UNSIGNED_INT, new Uint32Array([i])), n.bindTexture(n.TEXTURE_3D, null);
  }
  /* ------------------------------------------------------------- *
  * 2. Allocate the next n free bricks in the brick cache         *
  * ------------------------------------------------------------- */
  /**
   *
   * @param {number} n The number of slots to allocate
   * @returns {{ bcIndex, x, y, z }[]} Array of brick cache coordinates for the allocated slots.
   */
  _allocateBCSlots(t) {
    let e = [];
    const o = A * G * le;
    if (!this.BCFull && this.BCUnusedIndex + t > o && (this.BCFull = !0, r.debug("BRICK CACHE FULL")), this.BCFull)
      this.LRUStack.length < t && this._buildLRU(), e = this.LRUStack.splice(0, t).map((i) => {
        this._evictBrick(i);
        const n = Math.floor(i / (A * G)), s = i - n * A * G, l = Math.floor(s / A), u = s % A;
        return { bcIndex: i, x: u, y: l, z: n };
      });
    else {
      for (let i = 0; i < t; ++i) {
        const n = (this.BCUnusedIndex + i) % o, s = Math.floor(n / (A * G)), l = n - s * A * G, u = Math.floor(l / A), a = l % A;
        e.push({ bcIndex: n, x: a, y: u, z: s });
      }
      this.BCUnusedIndex += t;
    }
    return e;
  }
  /* ------------------------------------------------------------- *
  * 4. Upload one brick + PT entry                                *
  * ------------------------------------------------------------- */
  async _uploadBrick(t, e) {
    if (r.debug("uploading brick", t, e), this.isContextLost()) {
      r.warn("WebGL context is lost, skipping brick upload");
      return;
    }
    if (t.x >= this.PT.xExtent || t.y >= this.PT.yExtent || t.z >= this.PT.zTotal || t.x < 0 || t.y < 0 || t.z < 0) {
      r.error("this.PT", this.PT), r.error("ptCoord out of bounds", t);
      return;
    }
    const { channel: o, resolution: i, x: n, y: s, z: l } = Xe(t.x, t.y, t.z, { PT_zExtent: this.PT.zExtent, PT_z0Extent: this.PT.z0Extent, PT_anchors: this.PT.anchors });
    if (!this.channels || !this.channels.zarrMappings || this.channels.zarrMappings.length === 0) {
      r.error("Channel mappings not initialized, skipping brick upload");
      return;
    }
    if (o < 0 || o >= this.channels.zarrMappings.length) {
      r.error("Channel index out of bounds", { channel: o, mappingsLength: this.channels.zarrMappings.length });
      return;
    }
    const u = this.channels.zarrMappings[o];
    if (u === void 0 || u === -1)
      if (r.warn("zarrChannel is undefined or -1", {
        zarrChannel: u,
        channel: o,
        ptCoord: t,
        channelMappings: this.channels.zarrMappings,
        contextLost: this.isContextLost()
      }), this._lastChannelConfig && this._lastChannelConfig.zarrMappings[o] !== void 0) {
        r.warn("Attempting to use last known channel config"), this.channels.zarrMappings = [...this._lastChannelConfig.zarrMappings], this.channels.colorMappings = [...this._lastChannelConfig.colorMappings], this.channels.downsampleMin = [...this._lastChannelConfig.downsampleMin], this.channels.downsampleMax = [...this._lastChannelConfig.downsampleMax];
        const y = this.channels.zarrMappings[o];
        if (y !== void 0 && y !== -1)
          r.debug("Successfully restored channel mapping, continuing with upload");
        else {
          r.error("Could not restore valid channel mapping, aborting brick upload");
          return;
        }
      } else {
        r.error("No fallback channel config available, aborting brick upload");
        return;
      }
    r.debug("starting to load zarr chunk", { resolution: i, z: l, y: s, x: n, zarrChannel: u });
    let a = await this.loadZarrChunk(0, u, l, s, n, i);
    if (r.debug("chunk", a), a instanceof Uint16Array) {
      if (r.debug("chunk is Uint16Array, converting to Uint8Array"), this.channels.downsampleMin[o] === void 0) {
        const T = this.channels.zarrMappings[o];
        r.debug("channelId was not found in this.channels.downsampleMin[channel]", T), this.channels.downsampleMin[o] = this.ngffMetadata?.omero?.channels?.[T]?.window?.min || 0, this.channels.downsampleMax[o] = this.ngffMetadata?.omero?.channels?.[T]?.window?.max || 65535, r.debug("this.channels.downsampleMin[channel]", this.channels.downsampleMin[o]), r.debug("this.channels.downsampleMax[channel]", this.channels.downsampleMax[o]);
      }
      const y = new Uint16Array(a.buffer), S = new Uint8Array(a.length), M = this.channels.downsampleMin[o], O = this.channels.downsampleMax[o], j = O - M;
      for (let T = 0; T < y.length; T++) {
        const U = y[T], L = Math.max(M, Math.min(O, U));
        S[T] = (L - M) * 255 / j | 0;
      }
      a = S;
    }
    if (!(a instanceof Uint8Array))
      throw new Error(`Unsupported chunk type: ${a.constructor.name}. Expected Uint8Array.`);
    let g = 255, p = 0;
    for (let y = 0; y < a.length; ++y) {
      const S = a[y];
      S < g && (g = S), S > p && (p = S);
    }
    const { gl: c } = this, f = this.renderer.properties.get(this.bcTHREE).__webglTexture;
    c.activeTexture(c.TEXTURE2), c.bindTexture(c.TEXTURE_3D, f), c.pixelStorei(c.UNPACK_ALIGNMENT, 1), c.texSubImage3D(c.TEXTURE_3D, 0, e.x * w, e.y * w, e.z * w, w, w, w, c.RED, c.UNSIGNED_BYTE, a), c.pixelStorei(c.UNPACK_ALIGNMENT, 4), c.bindTexture(c.TEXTURE_3D, null);
    const v = c.getError();
    v !== c.NO_ERROR && r.error("WebGL error during brick upload:", v, a), o >= this.channels.zarrMappings.length && (r.debug("channel is out of bounds", o), g = 255, p = 255);
    const h = qe(g, p, e.x, e.y, e.z), m = this.renderer.properties.get(this.ptTHREE).__webglTexture;
    c.activeTexture(c.TEXTURE0), c.bindTexture(c.TEXTURE_3D, m), c.texSubImage3D(c.TEXTURE_3D, 0, t.x, t.y, t.z, 1, 1, 1, c.RED_INTEGER, c.UNSIGNED_INT, new Uint32Array([h])), c.bindTexture(c.TEXTURE_3D, null);
    const C = c.getError();
    C !== c.NO_ERROR && r.error("WebGL error during pagetable upload:", C, a), this.BCTimeStamps[e.bcIndex] = this.timeStamp, this.BCMinMax[e.bcIndex] = [g, p], this.bc2pt[e.bcIndex] = t;
  }
  /* ------------------------------------------------------------- *
  * 5. Public: handle a batch of PT requests (array of {x,y,z})   *
  * ------------------------------------------------------------- */
  async handleBrickRequests(t) {
    if (t.length === 0)
      return;
    this.totalBricksRequested = t.length, this.currentRequestCount = t.length;
    const e = this._allocateBCSlots(t.length);
    r.debug("Handling brick requests:", { requestCount: t.length, slotCount: e.length }), r.debug("handleBrickRequests: starting for loop");
    for (let o = 0; o < t.length; ++o) {
      await this._uploadBrick(t[o], e[o]), this.currentRequestCount = t.length - o - 1;
      const i = this.bricksEverLoaded.size;
      if (this.bricksEverLoaded.add(`${t[o].x},${t[o].y},${t[o].z}`), i === this.bricksEverLoaded.size && r.debug("DUPLICATE BRICK LOADED", t[o]), this.needsBailout) {
        r.debug("Bailing out of handleBrickRequests early due to needsBailout flag"), this.needsBailout = !1, this.currentRequestCount = 0;
        break;
      }
    }
    this.currentRequestCount = 0, r.debug("this.bricksEverLoaded", this.bricksEverLoaded);
  }
  /* --------------------------------------------------------- *
   * Rebuild the LRUStack with the k least-recently-used bricks *
   * --------------------------------------------------------- */
  _buildLRU() {
    const t = this.BCTimeStamps.map((e, o) => ({ index: o, time: e }));
    this.LRUStack = t.sort((e, o) => e.time - o.time).slice(0, this.k).map((e) => e.index);
  }
}
const He = `//
// Output: Unnormalized ray direction from camera to each vertex
// Used by fragment shader for ray marching through the volume
out vec3 rayDirUnnorm;

// Output: Camera position transformed into volume's local coordinate system
// Used to calculate ray origins in the fragment shader
out vec3 cameraCorrected;

// Volume scale uniform (likely for anisotropic voxels)
uniform vec3 u_vol_scale;

// Volume size uniform
uniform vec3 u_size;

// Output: Vertex positions normalized to [0,1] range within volume bounds
// Standard coordinate system for volume sampling
varying vec3 worldSpaceCoords;

// Output: Texture coordinates for sampling volume data
varying vec2 vUv;

// Output: Final clip-space position (stored for fragment shader access)
varying vec4 glPosition;

// Volume bounding box size uniform
uniform highp vec3 boxSize;

void main()
{
   // Transform vertex positions from [-0.5, 0.5] range to [0, 1] range
   // This is the standard coordinate system for volume sampling
   //
   // Mathematical transformation:
   // worldSpaceCoords = (position / boxSize) + 0.5
   // 
   // Example:
   // position = (-0.5, -0.5, -0.5) → worldSpaceCoords = (0, 0, 0)
   // position = ( 0.0,  0.0,  0.0) → worldSpaceCoords = (0.5, 0.5, 0.5)
   // position = ( 0.5,  0.5,  0.5) → worldSpaceCoords = (1, 1, 1)
   worldSpaceCoords = position / boxSize + vec3(0.5, 0.5, 0.5); //move it from [-0.5;0.5] to [0,1]
   
   // Transform camera position into volume's local coordinate system
   // This gives us the ray origin in volume space
   cameraCorrected = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;
   
   // Calculate unnormalized ray direction from camera to each vertex
   // Used by fragment shader for ray marching through the volume
   rayDirUnnorm = position - cameraCorrected;
   
   // Apply standard MVP transformation to get clip-space coordinates
   gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
   
   // Store clip-space position for fragment shader access
   glPosition = gl_Position;
   
   // Pass through texture coordinates for volume sampling
   vUv = uv;
}
`, Ke = `//
// #include <packing>
precision highp float;
precision highp int;
precision highp sampler3D;
precision highp usampler3D;

// ========================================
// INPUT VARIABLES (from vertex shader)
// ========================================
// Unnormalized ray direction from camera
in vec3 rayDirUnnorm;
// Camera position in world space
in vec3 cameraCorrected;

// ========================================
// TEXTURE SAMPLERS
// ========================================
// 3D texture containing cached brick data (2048x2048x128)
// (2048*2048*128)/(32*32*32) = 16,384 bricks can be stored?
uniform sampler3D brickCacheTex;
// 3D texture containing page table entries (brick metadata)
uniform usampler3D pageTableTex;

// ========================================
// RENDERING PARAMETERS/CONSTANTS
// ========================================
// Rendering style: 0=MIP, 1=MinIP, 2=standard volume rendering, 3=DEBUG
uniform int u_renderstyle;
// Global opacity multiplier for volume rendering
uniform float opacity;

// ========================================
// CONTRAST LIMITS (per channel)
// per channel min/max values for value normalization
// ========================================
uniform vec2 clim0;
uniform vec2 clim1;
uniform vec2 clim2;
uniform vec2 clim3;
uniform vec2 clim4;
uniform vec2 clim5;
uniform vec2 clim6;

// ========================================
// CLIPPING PLANES
// e.g., for X-axis clipping: (min_x, max_x) or (-1, -1) if disabled
// ========================================
uniform vec2 xClip;
uniform vec2 yClip;
uniform vec2 zClip;

// ========================================
// CHANNEL COLORS AND OPACITIES
// rgb -- color values, a -- visibility (boolean)
// ========================================
uniform vec4 color0;
uniform vec4 color1;
uniform vec4 color2;
uniform vec4 color3;
uniform vec4 color4;
uniform vec4 color5;
uniform vec4 color6;

// maps colors to physical spaces
uniform int channelMapping[7];

// ========================================
// VOLUME AND RESOLUTION PARAMETERS
// ========================================
// Volume bounding box size in world space
uniform highp vec3 boxSize;
// Rendering resolution level (affects step size)
// stepsize, correlates with resolution
uniform int renderRes;
// Volume dimensions in voxels (x, y, z)
// resolution 0 voxel extents
uniform uvec3 voxelExtents;
// Global resolution range: (min_res, max_res)
// global range of requested resolutions
uniform ivec2 resGlobal;
// Maximum number of active channels
// max number of channels (relevant for the cache statistics)
// between 1 and 7
uniform int maxChannels;

// ========================================
// PER-CHANNEL RESOLUTION RANGES
// per color channel resolution range
// Each channel can have different available resolution levels
// e.g., for Channel 0: (min_res, max_res)
// ========================================
uniform ivec2 res0;
uniform ivec2 res1;
uniform ivec2 res2;
uniform ivec2 res3;
uniform ivec2 res4;
uniform ivec2 res5;
uniform ivec2 res6;
// Channel 7: unused
uniform ivec2 res7;

// ========================================
// LEVEL-OF-DETAIL PARAMETERS
// controls how fast we decrease the resolution
// ========================================
// LOD factor for distance-based resolution selection
uniform float lodFactor;

// ========================================
// ANCHOR POINTS (per resolution level)
// per resolution anchor point for pagetable
// ========================================
// Anchor points define the origin of page table for each resolution level
// Resolution 0 anchor point (highest detail)
uniform uvec3 anchor0;
uniform uvec3 anchor1;
uniform uvec3 anchor2;
uniform uvec3 anchor3;
uniform uvec3 anchor4;
uniform uvec3 anchor5;
uniform uvec3 anchor6;
uniform uvec3 anchor7;
uniform uvec3 anchor8;
uniform uvec3 anchor9;
// Resolution 9 anchor point (lowest detail)

// ========================================
// SCALE FACTORS (per resolution level)
// per resolution downsample factor
// ========================================
// Scale factors determine voxel size at each resolution level
// Resolution 0 scale factors (should be 1,1,1)
uniform vec3 scale0;
uniform vec3 scale1;
uniform vec3 scale2;
uniform vec3 scale3;
uniform vec3 scale4;
uniform vec3 scale5;
uniform vec3 scale6;
uniform vec3 scale7;
uniform vec3 scale8;
uniform vec3 scale9;
// Resolution 9 scale factors

// ========================================
// VARYING VARIABLES (unused but required)
// ========================================
// Fragment position (unused)
varying vec4 glPosition;
// World space coordinates (used for depth only)
varying vec3 worldSpaceCoords;

// ========================================
// OUTPUT VARIABLES (multiple render targets)
// output buffers
// ========================================
// Final rendered color (sRGB)
layout(location = 0) out vec4 gColor;
// Brick loading requests (packed coordinates)
layout(location = 1) out vec4 gRequest;
// Brick usage tracking (for cache management)
layout(location = 2) out vec4 gUsage;

// ========================================
// CONSTANTS
// ========================================
// Size of each brick in voxels (32x32x32)
const float BRICK_SIZE = 32.0;
// Brick cache texture width
const float BRICK_CACHE_SIZE_X = 2048.0;
// Brick cache texture height
const float BRICK_CACHE_SIZE_Y = 2048.0;
// Brick cache texture depth
const float BRICK_CACHE_SIZE_Z = 128.0;
// Number of bricks in X (64)
const float BRICK_CACHE_BRICKS_X = BRICK_CACHE_SIZE_X / BRICK_SIZE;
// Number of bricks in Y (64)
const float BRICK_CACHE_BRICKS_Y = BRICK_CACHE_SIZE_Y / BRICK_SIZE;
// Number of bricks in Z (4)
const float BRICK_CACHE_BRICKS_Z = BRICK_CACHE_SIZE_Z / BRICK_SIZE;

// ========================================
// RAY-VOLUME INTERSECTION
// calculating the intersection of the ray with the bounding box
// ========================================
// Calculates the intersection of a ray with the volume's bounding box
// Returns (entry_time, exit_time) for the ray-box intersection
// Handles clipping planes by adjusting the bounding box
//
// Parameters:
//   orig - vec3: Ray origin point in world space
//   dir - vec3: Ray direction vector (should be normalized)
//
// Returns:
//   vec2: (entry_time, exit_time) where:
//     - entry_time: Distance along ray to enter the volume
//     - exit_time: Distance along ray to exit the volume
//     - If no intersection: entry_time > exit_time
vec2 intersect_hit(vec3 orig, vec3 dir) {
    // Start with full volume bounds
    vec3 boxMin = vec3(-0.5) * boxSize;
    vec3 boxMax = vec3(0.5) * boxSize;
    
    // Apply clipping planes if they're active (xClip.x > -1.0 means active)
    if (xClip.x > -1.0) {
        boxMin.x = xClip.x - (boxSize.x / 2.0);
        if (xClip.y < boxSize.x)
        boxMax.x = xClip.y - (boxSize.x / 2.0);
    }
    if (yClip.x > -1.0) {
        boxMin.y = yClip.x - (boxSize.y / 2.0);
        if (yClip.y < boxSize.y)
        boxMax.y = yClip.y - (boxSize.y / 2.0);
    }
    if (zClip.x > -1.0) {
        boxMin.z = zClip.x - (boxSize.z / 2.0);
        if (zClip.y < boxSize.z)
        boxMax.z = zClip.y - (boxSize.z / 2.0);
    }
    
    // Standard ray-box intersection algorithm
    vec3 invDir = 1.0 / dir;
    vec3 tmin0 = (boxMin - orig) * invDir;
    vec3 tmax0 = (boxMax - orig) * invDir;
    vec3 tmin = min(tmin0, tmax0);
    vec3 tmax = max(tmin0, tmax0);
    float t0 = max(tmin.x, max(tmin.y, tmin.z));  // Entry time
    float t1 = min(tmax.x, min(tmax.y, tmax.z));  // Exit time
    return vec2(t0, t1);
}

// ========================================
// UTILITY FUNCTIONS
// ========================================

// Pseudo-random number generator for jittered sampling
// random number generator based on the uv coordinate
// Author @patriciogv - 2015
// http://patriciogonzalezvivo.com
//
// Parameters:
//   None (uses gl_FragCoord.xy as input)
//
// Returns:
//   float: Random value between 0.0 and 1.0 based on fragment coordinates
float random() {
    return fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233)))* 43758.5453123);
}

// Convert from linear RGB to sRGB color space
// Implements the standard sRGB transfer function for gamma correction
//
// Parameters:
//   x - float: Linear RGB value between 0.0 and 1.0
//
// Returns:
//   float: sRGB value between 0.0 and 1.0
float linear_to_srgb(float x) {
    if (x <= 0.0031308f) {
        return 12.92f * x;
    }
    return 1.055f * pow(x, 1.f / 2.4f) - 0.055f;
}

// Convert from linear RGB to sRGB color space (vector version)
// Applies sRGB conversion to each RGB component while preserving alpha
//
// Parameters:
//   x - vec4: Linear RGBA color with components between 0.0 and 1.0
//
// Returns:
//   vec4: sRGB RGBA color with components between 0.0 and 1.0
vec4 linear_to_srgb(vec4 x) {
    return vec4(linear_to_srgb(x.r), linear_to_srgb(x.g), linear_to_srgb(x.b), x.a);
}

// ========================================
// PAGE TABLE COORDINATE PACKING
// transform the pagetable coordinate into a RGBA8 value
// ========================================
// Packs 3D page table coordinates into RGBA8 texture format
// Uses 10 bits for X, 10 bits for Y, 12 bits for Z
//
// Parameters:
//   coord - uvec3: 3D coordinates to pack (X, Y, Z components)
//     - X coordinate: 10-bit unsigned integer (0-1023)
//     - Y coordinate: 10-bit unsigned integer (0-1023) 
//     - Z coordinate: 12-bit unsigned integer (0-4095)
//
// Returns:
//   vec4: RGBA8 encoded coordinates with components between 0.0 and 1.0
//     - R: Upper 8 bits of packed 32-bit value
//     - G: Middle-upper 8 bits of packed 32-bit value
//     - B: Middle-lower 8 bits of packed 32-bit value
//     - A: Lower 8 bits of packed 32-bit value
vec4 packPTCoordToRGBA8(uvec3 coord) {

    uint x = coord.x & 0x3FFu; // 10 bits for X coordinate
    uint y = coord.y & 0x3FFu; // 10 bits for Y coordinate
    uint z = coord.z & 0xFFFu; // 12 bits for Z coordinate

    // Pack into 32-bit integer
    uint packed =
        (x << 22u) |
        (y << 12u) |
        (z);

    // Decompose into RGBA8 format
    return vec4(
        float((packed >> 24u) & 0xFFu) / 255.0,
        float((packed >> 16u) & 0xFFu) / 255.0,
        float((packed >> 8u) & 0xFFu) / 255.0,
        float(packed & 0xFFu) / 255.0
    );
}

// ========================================
// RESOLUTION AND ANCHOR POINT ACCESSORS
// ========================================

// Get anchor point for a specific resolution level
// Anchor points define the origin of the page table for each resolution
//
// Parameters:
//   index - int: Resolution level index (0-9, where 0 is highest resolution)
//
// Returns:
//   uvec3: 3D anchor point coordinates in the page table, or (-1, -1, -1) if invalid
uvec3 getAnchorPoint(int index) {
    if (index == 0) return anchor0;
    if (index == 1) return anchor1;
    if (index == 2) return anchor2;
    if (index == 3) return anchor3;
    if (index == 4) return anchor4;
    if (index == 5) return anchor5;
    if (index == 6) return anchor6;
    if (index == 7) return anchor7;
    if (index == 8) return anchor8;
    if (index == 9) return anchor9;
    return uvec3(-1, -1, -1);
}

// Find the lowest available resolution level
// Returns the highest resolution index that has valid data
//
// Parameters:
//   None
//
// Returns:
//   int: Highest resolution level index (0-9) that has valid anchor point data
//        Returns 9 if no valid resolution levels are found
int getLowestRes() {
    for (int i = 0; i < 10; i++) {
        if (getAnchorPoint(i) == uvec3(0,0,0)) {
            return i - 1;
        }
    }
    return 9;
}

// Get the downsample factor for a resolution level
// Scale factors determine the voxel size at each resolution
//
// Parameters:
//   index - int: Resolution level index (0-9, where 0 is highest resolution)
//
// Returns:
//   vec3: Scale factors (x, y, z) for the resolution level, or (-1, -1, -1) if invalid
//         Higher scale factors indicate larger voxels (lower resolution)
vec3 getScale(int index) {
    if (index == 0) return scale0;
    if (index == 1) return scale1;
    if (index == 2) return scale2;
    if (index == 3) return scale3;
    if (index == 4) return scale4;
    if (index == 5) return scale5;
    if (index == 6) return scale6;
    if (index == 7) return scale7;
    if (index == 8) return scale8;
    if (index == 9) return scale9;
    return vec3(-1.0, -1.0, -1.0);
}

// Get the resolution range for a color channel
// Returns (min_res, max_res) for the channel
//
// Parameters:
//   index - int: Channel index (0-6)
//
// Returns:
//   ivec2: Resolution range as (min_resolution_level, max_resolution_level)
//          Returns (-1, -1) if channel index is invalid
ivec2 getRes(int index) {
    if (index == 0) return res0;
    if (index == 1) return res1;
    if (index == 2) return res2;
    if (index == 3) return res3;
    if (index == 4) return res4;
    if (index == 5) return res5;
    if (index == 6) return res6;
    return ivec2(-1, -1);
}

// Get the min/max values (contrast limits) for a color channel
// Returns (min_value, max_value) for normalization
//
// Parameters:
//   index - int: Channel index (0-6)
//
// Returns:
//   vec2: Contrast limits as (min_value, max_value) for data normalization
//         Returns (-1.0, -1.0) if channel index is invalid
vec2 getClim(int index) {
    if (index == 0) return clim0;
    if (index == 1) return clim1;
    if (index == 2) return clim2;
    if (index == 3) return clim3;
    if (index == 4) return clim4;
    if (index == 5) return clim5;
    if (index == 6) return clim6;
    return vec2(-1.0, -1.0);
}

// ========================================
// COORDINATE TRANSFORMATIONS
// ========================================

// Convert normalized coordinates (0-1) to voxel coordinates.
// get the voxel coordinate in the specified resolution from the normalized coordinate
//
// Parameters:
//   normalized - vec3: Normalized coordinates in range [0,1] for each axis
//   res - int: Resolution level (0=highest detail, 9=lowest detail)
//
// Returns:
//   vec3: Voxel coordinates in the volume space at the specified resolution
vec3 getVoxelFromNormalized(vec3 normalized, int res) {
    vec3 extents = (vec3(voxelExtents) / getScale(res)); // Voxel extents at this resolution
    vec3 voxel = normalized * extents;
    return voxel;
}

// Convert voxel coordinates to normalized coordinates (0-1)
// get the normalized coordinate based on the voxel coordinate in the specified resolution
//
// Parameters:
//   voxel - vec3: Voxel coordinates in the volume space
//   res - int: Resolution level (0=highest detail, 9=lowest detail)
//
// Returns:
//   vec3: Normalized coordinates in range [0,1] for each axis
vec3 getNormalizedFromVoxel(vec3 voxel, int res) {
    vec3 extents = (vec3(voxelExtents) / getScale(res)); // Voxel extents at this resolution
    vec3 normalized = voxel / extents;
    return normalized;
}

// Convert normalized coordinates to brick coordinates.
// get the brick coordinate in the specified resolution based on the normalized coordinate
// needed for pagetable calculations
//
// Parameters:
//   normalized - vec3: Normalized coordinates in range [0,1] for each axis
//   res - int: Resolution level (0=highest detail, 9=lowest detail)
//
// Returns:
//   vec3: Brick coordinates (each brick is 32x32x32 voxels)
vec3 getBrickFromNormalized(vec3 normalized, int res) {
    vec3 voxel = getVoxelFromNormalized(normalized, res);
    vec3 brick = floor(voxel / 32.0);  // Each brick is 32x32x32 voxels
    return brick;
}

// Convert voxel coordinates to brick coordinates.
// get the brick coordinate in the specified resolution based on the voxel coordinate
//
// Parameters:
//   voxel - vec3: Voxel coordinates in the volume space
//   res - int: Resolution level (0=highest detail, 9=lowest detail)
//
// Returns:
//   vec3: Brick coordinates (each brick is 32x32x32 voxels)
vec3 getBrickFromVoxel(vec3 voxel, int res) {
    vec3 brick = floor(voxel / 32.0);  // Each brick is 32x32x32 voxels
    return brick;
}

// ========================================
// CHANNEL-SPECIFIC ACCESSORS
// ========================================

// Get channel offset in page table.
// get the vector for the specified channel slot in the pagetable
// Different channels are stored at different Z-offsets in the page table
//
// Parameters:
//   index - int: Channel index (0-6)
//
// Returns:
//   uvec3: 3D offset coordinates for the channel in the page table
uvec3 getChannelOffset(int index) {
    if (index == 0) return uvec3(0, 0, 1);
    if (index == 1) return uvec3(0, 1, 0);
    if (index == 2) return uvec3(0, 1, 1);
    if (index == 3) return uvec3(1, 0, 0);
    if (index == 4) return uvec3(1, 0, 1);
    if (index == 5) return uvec3(1, 1, 0);
    if (index == 6) return uvec3(1, 1, 1);
    return uvec3(0, 0, 0);
}

// Get color for a channel.
// get the color per color channel
//
// Parameters:
//   index - int: Channel index (0-6)
//
// Returns:
//   vec3: RGB color values for the specified channel
vec3 getChannelColor(int index) {
    if (index == 0) return color0.xyz;
    if (index == 1) return color1.xyz;
    if (index == 2) return color2.xyz;
    if (index == 3) return color3.xyz;
    if (index == 4) return color4.xyz;
    if (index == 5) return color5.xyz;
    if (index == 6) return color6.xyz;
    return vec3(0.0, 0.0, 0.0);
}

// Get opacity for a channel
// get the opacity (used as visibility) per color channel
//
// Parameters:
//   index - int: Channel index (0-6)
//
// Returns:
//   float: Opacity value (0.0-1.0) for the specified channel
float getChannelOpacity(int index) {
    if (index == 0) return color0.w;
    if (index == 1) return color1.w;
    if (index == 2) return color2.w;
    if (index == 3) return color3.w;
    if (index == 4) return color4.w;
    if (index == 5) return color5.w;
    if (index == 6) return color6.w;
    return 0.0;
}

// ========================================
// PAGE TABLE DECODING
// ========================================

/**
 * retrieving the brick based on:
 * location   -- normalized coordinate
 * targetRes  -- target resolution
 * channel    -- physical channel slot
 * rnd        -- random number for jittering requests 
 * query      -- whether to query the brick (we dont query for interblock interpolation)
 * colorIndex -- color index for querying the min max values
 * 
 * returns:
 * w >= 0 -- xyz contains brick cache coordinate, w stores resolution
 * w == -1 -- not resident in any resolution, should be treated as empty
 * w == -2 -- empty (with respect to current transfer function)
 * w == -3 -- constant full (with respect to current transfer function)
 * w == -4 -- constant value within range, x stores that value
 *
 * bit layout:
 * [1] 31    | 0 — flag resident
 * [1] 30    | 1 — flag init
 * [7] 23…29 | 2…8 — min → 128
 * [7] 16…22 | 9…15 — max → 128
 * [6] 10…15 | 16…21 — x offset in brick cache → max 64
 * [6] 4…9   | 22…27 — y offset in brick cache →  max 64
 * [4] 0…3   | 28…31 — z offset in brick cache → max 16, effectively 4
*/

/*
Page table entry format (32 bits):
[31]    | 0 — flag resident (1=loaded in cache)
[30]    | 1 — flag init (1=initialized)
[29:23] | 2…8 — min value (7 bits) → 128 levels
[22:16] | 9…15 — max value (7 bits) → 128 levels  
[15:10] | 16…21 — x offset in brick cache (6 bits) → 64 bricks
[9:4]   | 22…27 — y offset in brick cache (6 bits) → 64 bricks
[3:0]   | 28…31 — z offset in brick cache (4 bits) → 16 bricks
*/

// Query page table to find brick location and status
// Searches for a brick at the specified location across multiple resolution levels
// and returns its cache coordinates and status information
//
// Parameters:
//   location - vec3: Normalized coordinates (0-1) within the volume
//   targetRes - int: Target resolution level to start searching from
//   channel - int: Channel index (0-6) to query
//   rnd - float: Random value (0-1) used for brick loading request selection
//   query - bool: Whether to allow brick loading requests (true) or just query (false)
//   colorIndex - int
//
// Returns:
//   ivec4: (x_offset, y_offset, z_offset, status) where:
//     - x_offset, y_offset, z_offset: Brick cache coordinates if found
//     - status: Resolution level (>=0) if found, or status code:
//       * -1: Not found at any resolution level
//       * -2: Empty brick (all values below threshold)
//       * -3: Constant full brick (all values above threshold)
//       * -4: Constant value brick (uniform value)
// add maxres here
ivec4 getBrickLocation(vec3 location, int targetRes, int channel, float rnd, bool query, int colorIndex) {

    // min max for current color 
    vec2 clim = getClim(colorIndex);

    // resolution ranges, TODO: connect this back to color
    int channelMin = getRes(channel).x;
    int channelMax = getRes(channel).y;

    // Clamp resolution to channel's available range
    int currentRes = clamp(targetRes, channelMin, channelMax);
    currentRes = clamp(currentRes, resGlobal.x, resGlobal.y);
    int lowestRes = clamp(resGlobal.y, channelMin, channelMax);

    // Determine if this channel should request brick loading.
    // request the current channel based on probability
    bool requestChannel = false;
    if (int(floor(rnd * float(maxChannels))) == colorIndex) {
        requestChannel = true;
    }

    // Try progressively lower resolutions until we find data.
    // loop through resolutions
    while (currentRes <= lowestRes) {

        // Calculate page table coordinates for this brick
        uvec3 anchorPoint = getAnchorPoint(currentRes);
        vec3 brickLocation = getBrickFromNormalized(location, currentRes);
        uvec3 channelOffset = getChannelOffset(channel);
        vec3 coordinate = floor(vec3(anchorPoint * channelOffset)) + brickLocation;
        
        // Special handling for resolution 0 (highest detail)
        if (currentRes == 0) {
            int zExtent = int(ceil(float(voxelExtents.z) / 32.0));
            coordinate = vec3(anchorPoint) + vec3(0.0, 0.0, zExtent * channel) + brickLocation;
        }

        // Query the page table.
        // get PT entry
        uint ptEntry = texelFetch(pageTableTex, ivec3(coordinate), 0).r;

        // Check if brick is initialized.
        // check if the PT entry is initialized
        uint isInit = (ptEntry >> 30u) & 1u;
        if (isInit == 0u) { 
            currentRes++; 
            // Request brick loading if needed
            if (requestChannel == true && (gRequest.a + gRequest.b + gRequest.g + gRequest.r == 0.0) && query == true) {
                gRequest = packPTCoordToRGBA8(uvec3(coordinate));
            }
            continue;
        }
        
        // Extract min/max values from page table entry.
        // get the min max values of the brick
        uint umin = ((ptEntry >> 23u) & 0x7Fu);
        uint umax = ((ptEntry >> 16u) & 0x7Fu);
        float min = float(int(umin)) / 127.0;
        float max = float(int(umax)) / 127.0;
        
        // Check if brick is empty (all values below threshold).
        // exit early if brick is constant
        if (float(max) <= clim.x) {
            return ivec4(0,0,0,-2);
            // EMPTY
        } else if (float(min) >= clim.y) {
            return ivec4(0,0,0,-3);  // CONSTANT FULL
        } else if ((umax - umin) < 2u) {
            return ivec4(min,0,0,-4);  // CONSTANT OTHER VALUE
        }
        
        // Check if brick is resident in cache.
        // return brick cache location if resident
        // continue to next resolution if not resident
        uint isResident = (ptEntry >> 31u) & 1u;
        if (isResident == 0u) {
            currentRes++;
            // Request brick loading if needed
            if (requestChannel == true && (gRequest.a + gRequest.b + gRequest.g + gRequest.r == 0.0) && query == true) {
                gRequest = packPTCoordToRGBA8(uvec3(coordinate));
            }
            continue;
        } else {
            // Extract brick cache coordinates
            uint xBrickCache = (ptEntry >> 10u) & 0x3Fu;
            uint yBrickCache = (ptEntry >> 4u) & 0x3Fu;
            uint zBrickCache = ptEntry & 0xFu;
            uvec3 brickCacheCoord = uvec3(xBrickCache, yBrickCache, zBrickCache);

            return ivec4(brickCacheCoord, currentRes);
        }
    }

    // not resident in any resolution, should be treated as empty
    return ivec4(0,0,0,-1);  // Not found
}

// Request brick loading for a specific location and resolution.
// Initiates a request to load a brick from disk into the brick cache.
// set the brick request for the specified slot channel
//
// Parameters:
//   location - vec3: Normalized world space coordinates (0.0 to 1.0) where the brick is needed
//   targetRes - int: Target resolution level (0-9, where 0 is highest resolution)
//   channel - int: Channel index (0-6) for multi-channel datasets
//   rnd - float: Random value between 0.0 and 1.0 used for load balancing across channels
//
// Returns:
//   void: No return value, but sets gRequest output variable if conditions are met
void setBrickRequest(vec3 location, int targetRes, int channel, float rnd) {
    uvec3 anchorPoint = getAnchorPoint(targetRes);
    vec3 brickLocation = getBrickFromNormalized(location, targetRes);
    uvec3 channelOffset = getChannelOffset(channel);
    vec3 coordinate = floor(vec3(anchorPoint * channelOffset)) + brickLocation;
    
    // Special handling for resolution 0
    if (targetRes == 0) {
        int zExtent = int(ceil(float(voxelExtents.z) / 32.0));
        coordinate = vec3(anchorPoint) + vec3(0.0, 0.0, zExtent * channel) + brickLocation;
    }
    
    // Pack coordinates and set request
    if (int(floor(rnd * float(maxChannels))) == channel) {
        gRequest = packPTCoordToRGBA8(uvec3(coordinate));
    }
}

// Track brick usage for cache management.
// Records which brick in the cache is being accessed for LRU (Least Recently Used) eviction.
// set the usage for the specified brick
//
// Parameters:
//   brickCacheOffset - ivec3: 3D coordinates of the brick within the brick cache texture
//   t_hit_min_os - float: Ray entry time in object space (start of ray-volume intersection)
//   t_hit_max_os - float: Ray exit time in object space (end of ray-volume intersection)
//   t_os - float: Current sampling position along the ray in object space
//   rnd - float: Random value between 0.0 and 1.0 used for probabilistic usage tracking
//
// Returns:
//   void: No return value, but sets gUsage output variable to track cache access patterns
void setUsage(ivec3 brickCacheOffset, float t_hit_min_os, float t_hit_max_os, float t_os, float rnd) {
    float normalized_t_os = (t_os - t_hit_min_os) / (t_hit_max_os - t_hit_min_os); // Normalize to 0-1
    if (normalized_t_os <= rnd || gUsage == vec4(0.0, 0.0, 0.0, 0.0)) {
        gUsage = vec4(vec3(brickCacheOffset) / 255.0, 1.0);
    }
}

// ========================================
// UTILITY FUNCTIONS
// ========================================

// Get maximum component of a 3D vector.
// get the max value of a vec3
//
// Parameters:
//   v - vec3: Input 3D vector
//
// Returns:
//   float: The maximum value among the x, y, and z components
float vec3_max(vec3 v) {
    return max(v.x, max(v.y, v.z));
}

// Get minimum component of a 3D vector.
// get the min value of a vec3
//
// Parameters:
//   v - vec3: Input 3D vector
//
// Returns:
//   float: The minimum value among the x, y, and z components
float vec3_min(vec3 v) {
    return min(v.x, min(v.y, v.z));
}

// Calculate level-of-detail based on distance.
// Uses logarithmic scaling to determine appropriate resolution level.
// get the LOD based on the distance to the camera
//
// Parameters:
//   distance - float: Distance from camera to sampling point
//   highestRes - int: Highest available resolution level (typically 0)
//   lowestRes - int: Lowest available resolution level (typically 9)
//   lodFactor - float: Scaling factor that controls LOD sensitivity
//
// Returns:
//   int: Resolution level index (0-9) where 0 is highest resolution
int getLOD(float distance, int highestRes, int lowestRes, float lodFactor) {
    int lod = int(log2(distance * lodFactor));
    return clamp(lod, highestRes, lowestRes);
}

// Calculate step size for ray marching at a given resolution.
// Determines optimal sampling step size based on voxel dimensions and ray direction.
// get the voxel step in object space
//
// Parameters:
//   res - int: Resolution level index (0-9, where 0 is highest resolution)
//   osDir - vec3: Ray direction vector in object space (should be normalized)
//
// Returns:
//   float: Optimal step size in object space units for stable ray marching
float voxelStepOS(int res, vec3 osDir) {
    vec3 voxelSize = getScale(res) / vec3(voxelExtents);
    vec3 dt_vec = voxelSize / abs(osDir);
    return min(dt_vec.x, min(dt_vec.y, dt_vec.z));
}

// ========================================
// INTERPOLATION FUNCTIONS
// ========================================

// Linear interpolation between two values.
// Performs smooth interpolation between two scalar values.
//
// Parameters:
//   v0 - float: First value to interpolate from
//   v1 - float: Second value to interpolate to
//   fx - float: Interpolation factor between 0.0 and 1.0
//
// Returns:
//   float: Interpolated value between v0 and v1 based on fx
float lerp(float v0, float v1, float fx) {
    return mix(v0, v1, fx); // (1-fx)·v0 + fx·v1
}

// Bilinear interpolation between four values
// Performs 2D interpolation using four corner values arranged in a square
//
// Parameters:
//   v00 - float: Bottom-left corner value
//   v10 - float: Bottom-right corner value
//   v01 - float: Top-left corner value
//   v11 - float: Top-right corner value
//   f - vec2: 2D interpolation factors (x, y) between 0.0 and 1.0
//
// Returns:
//   float: Interpolated value from the four corner values
float bilerp(float v00, float v10, float v01, float v11, vec2 f) {
    float c0 = mix(v00, v10, f.x); // Interpolate in X on bottom row
    float c1 = mix(v01, v11, f.x); // Interpolate in X on top row
    return mix(c0, c1, f.y); // Now interpolate those in Y
}

// Trilinear interpolation between eight values
// Performs 3D interpolation using eight corner values arranged in a cube
//
// Parameters:
//   v000 - float: Bottom-left-back corner value
//   v100 - float: Bottom-right-back corner value
//   v010 - float: Bottom-left-front corner value
//   v110 - float: Bottom-right-front corner value
//   v001 - float: Top-left-back corner value
//   v101 - float: Top-right-back corner value
//   v011 - float: Top-left-front corner value
//   v111 - float: Top-right-front corner value
//   f - vec3: 3D interpolation factors (x, y, z) between 0.0 and 1.0
//
// Returns:
//   float: Interpolated value from the eight corner values
float trilerp(
    float v000, float v100, float v010, float v110,
    float v001, float v101, float v011, float v111,
    vec3 f) { // f = fract(coord)
    // Interpolate along X for each of the four bottom-face voxels
    float c00 = mix(v000, v100, f.x);
    float c10 = mix(v010, v110, f.x);
    float c01 = mix(v001, v101, f.x);
    float c11 = mix(v011, v111, f.x);

    // Interpolate those along Y
    float c0 = mix(c00, c10, f.y);
    float c1 = mix(c01, c11, f.y);

    // Final interpolation along Z
    return mix(c0, c1, f.z);
}

// ========================================
// BRICK CACHE SAMPLING
// ========================================

// Sample a value from the brick cache texture.
// Converts brick coordinates and voxel position to texture coordinates for sampling.
// sample the brick cache based on the brick cache coordinate and the in-brick coordinate
//
// Parameters:
//   brickCacheCoord - vec3: 3D coordinates of the brick within the brick cache
//   voxelInBrick - vec3: 3D coordinates of the voxel within the brick (0-31 in each dimension)
//
// Returns:
//   float: Sampled voxel value from the brick cache texture (typically normalized 0.0-1.0)
float sampleBrick(vec3 brickCacheCoord, vec3 voxelInBrick) {
    vec3 brickCacheCoordNormalized = vec3(
        (float(brickCacheCoord.x) * BRICK_SIZE + float(voxelInBrick.x)) / BRICK_CACHE_SIZE_X,
        (float(brickCacheCoord.y) * BRICK_SIZE + float(voxelInBrick.y)) / BRICK_CACHE_SIZE_Y,
        (float(brickCacheCoord.z) * BRICK_SIZE + float(voxelInBrick.z)) / BRICK_CACHE_SIZE_Z
    );
    return texture(brickCacheTex, brickCacheCoordNormalized).r;
}

/**
 * main renderloop
*/
void main(void) {

    // ========================================
    // INITIALIZATION
    // ========================================
    
    // Initialize all render targets (multiple output textures)
    gRequest = vec4(0,0,0,0);  // Brick loading requests
    gUsage = vec4(0,0,0,0);    // Brick usage tracking
    gColor = vec4(0.0, 0.0, 0.0, 0.0);  // Final color output

    // out color sums up our accumulated value before writing it into the gColor buffer
    vec4 outColor = vec4(0.0, 0.0, 0.0, 0.0);  // Accumulated color

    // Generate random number for jittered sampling (reduces artifacts)
    float rnd = random();

    // Get the lowest available resolution level
    int lowestDataRes = getLowestRes();

    // ========================================
    // RAY-VOLUME INTERSECTION
    // ========================================
    
    // Normalize the view ray direction
    vec3 ws_rayDir = normalize(rayDirUnnorm);
    
    // Calculate intersection with volume bounding box
    // Returns (entry_time, exit_time) for the ray-box intersection
    vec2 t_hit = intersect_hit(cameraCorrected, ws_rayDir);
    if (t_hit.x >= t_hit.y) { discard; }  // Ray misses volume entirely
    
    t_hit.x = max(t_hit.x, 0.0); // Clamp entry to 0 (no negative distances)
    float t = t_hit.x;
    
    // Calculate distance from camera for LOD selection
    float distance = abs((cameraCorrected / boxSize).z + (ws_rayDir / boxSize).z * t );

    // ========================================
    // COORDINATE SPACE CONVERSION
    // ========================================
    
    // Convert from world space to object space (normalized 0-1 coordinates)
    float ws2os = length(ws_rayDir / boxSize);  // Scale factor for conversion
    float t_hit_min_os = t_hit.x * ws2os;       // Entry point in object space
    float t_hit_max_os = t_hit.y * ws2os;       // Exit point in object space
    float t_os = t_hit_min_os;                  // Current position in object space

    // Calculate effective LOD factor based on volume size.
    // voxel edge is the max extent of the volume
    float voxelEdge = float(max(voxelExtents.x, max(voxelExtents.y, voxelExtents.z)));

    // calculate LOD factor based on the voxel edge
    float lodFactorEffective = lodFactor * voxelEdge / 256.0;

    // ========================================
    // RESOLUTION AND SAMPLING SETUP
    // ========================================
    
    // Determine target resolution based on distance (LOD)
    int targetRes = getLOD(t, 0, 9, lodFactorEffective);
    
    // Set adaptive stepping resolution
    int stepResAdaptive = renderRes;
    int stepResEffective = clamp(stepResAdaptive, 0, lowestDataRes);

    // Convert ray to object space coordinates
    vec3 os_rayDir = normalize(ws_rayDir / boxSize);
    vec3 os_rayOrigin = cameraCorrected / boxSize + vec3(0.5);
    
    // Calculate step size based on current resolution
    float dt = voxelStepOS(stepResEffective, os_rayDir);

    // ========================================
    // SAMPLING POSITION INITIALIZATION
    // ========================================
    
    // Convert to normalized sampling coordinates (0-1 range)
    vec3 p = cameraCorrected + t_hit.x * ws_rayDir;
    p = p / boxSize + vec3(0.5); // Transform to 0-1 range
    
    // Calculate step vector in normalized space
    vec3 dp = (os_rayDir * dt);
    
    // Apply jittered sampling to reduce artifacts
    p += dp * (rnd);
    // Avoid boundary issues
    p = clamp(p, 0.0 + 0.0000028, 1.0 - 0.0000028);

    // ========================================
    // RENDERING VARIABLES
    // ========================================
    
    // Color accumulation for front-to-back compositing.
    // color accumulation variables, are calculated per 'slice'
    vec3 rgbCombo = vec3(0.0);
    float total = 0.0;

    // For alpha blending.
    // alpha accumulation variable runs globally
    float alphaMultiplicator = 1.0;

    // Request tracking (for brick loading).
    // if we have a request for a brick which not visible in lower
    // resolutions, we can overwrite it once
    bool overWrittenRequest = false;

    // Current state tracking
    vec3 currentTargetResPTCoord = vec3(0,0,0);
    int currentLOD = targetRes;

    // ========================================
    // CHANNEL-SPECIFIC CONSTANTS
    // ========================================
    
    // Pre-compute channel properties for efficiency.
    // constants per color channel
    vec3 [] c_color = vec3[7](getChannelColor(0), getChannelColor(1), getChannelColor(2), getChannelColor(3), getChannelColor(4), getChannelColor(5), getChannelColor(6));
    float [] c_opacity = float[7](getChannelOpacity(0), getChannelOpacity(1), getChannelOpacity(2), getChannelOpacity(3), getChannelOpacity(4), getChannelOpacity(5), getChannelOpacity(6));
    // resolution ranges (currently) per color channel
    // TODO: figure out how to hook it up with frontend
    int [] c_res_min = int[7](getRes(0).x, getRes(1).x, getRes(2).x, getRes(3).x, getRes(4).x, getRes(5).x, getRes(6).x);
    int [] c_res_max = int[7](getRes(0).y, getRes(1).y, getRes(2).y, getRes(3).y, getRes(4).y, getRes(5).y, getRes(6).y);
    vec3 [] res_color = vec3[10](
        vec3(1.0, 0.0, 0.0), 
        vec3(0.0, 0.0, 1.0), 
        vec3(0.0, 1.0, 0.0), 
        vec3(1.0, 0.0, 1.0), 
        vec3(0.0, 1.0, 1.0),
        vec3(1.0, 1.0, 0.0),
        vec3(1.0, 0.5, 0.5), 
        vec3(0.5, 0.5, 1.0), 
        vec3(0.5, 1.0, 0.5), 
        vec3(0.5, 0.5, 0.5)
    );

    // ========================================
    // PER-CHANNEL STATE ARRAYS
    // ========================================
    
    // Current state for each channel.
    // current state variables per color channel
    
    // current resolution
    int []   c_res_current =             int[7](0,0,0,0,0,0,0);
    // current value
    float [] c_val_current =             float[7](0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);
    // current brick cache coordinate
    vec3 []  c_brickCacheCoord_current = vec3[7](vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0));
    // current voxel in current resolution
    vec3 []  c_voxel_current =           vec3[7](vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0));
    // current pagetable coordinate
    vec3 []  c_ptCoord_current =         vec3[7](vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0));
    // current render mode -- 0: empty (add 0), 1: constant (add current val), 2: voxel (query new voxel)
    // upon change of PT we re-query anyways
    int []   c_renderMode_current =      int[7](-1, -1, -1, -1, -1, -1, -1);
    
    // Adjacent brick caching for interpolation
    // current pagetable coordinate of the adjacent bricks in X, Y, Z or diagonal direction
    vec3 []  c_PT_X_adjacent =           vec3[7](vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0));
    vec3 []  c_PT_Y_adjacent =           vec3[7](vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0));
    vec3 []  c_PT_Z_adjacent =           vec3[7](vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0));
    vec3 []  c_PT_XYZ_adjacent =         vec3[7](vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0));
    // corresponding brick coordinates of the adjacent bricks in X, Y, Z or diagonal direction
    vec4 []  c_brick_X_adjacent =        vec4[7](vec4(-1.0), vec4(-1.0), vec4(-1.0), vec4(-1.0), vec4(-1.0), vec4(-1.0), vec4(-1.0));
    vec4 []  c_brick_Y_adjacent =        vec4[7](vec4(-1.0), vec4(-1.0), vec4(-1.0), vec4(-1.0), vec4(-1.0), vec4(-1.0), vec4(-1.0));
    vec4 []  c_brick_Z_adjacent =        vec4[7](vec4(-1.0), vec4(-1.0), vec4(-1.0), vec4(-1.0), vec4(-1.0), vec4(-1.0), vec4(-1.0));
    vec4 []  c_brick_XYZ_adjacent =      vec4[7](vec4(-1.0), vec4(-1.0), vec4(-1.0), vec4(-1.0), vec4(-1.0), vec4(-1.0), vec4(-1.0));

    // Min/max tracking for MIP/MinIP rendering.
    // min and max values of the current color
    // used for minimum/maximum intensity projection
    float [] c_minVal = float[7](-1.0, -1.0, -1.0, -1.0, -1.0, -1.0, -1.0);
    float [] c_maxVal = float[7](0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);

    // Per-resolution coordinate tracking
    vec3 [] r_ptCoord = vec3[10](vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0));
    vec3 [] r_voxel = vec3[10](vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0));
    vec3 [] r_prevPTCoord = vec3[10](vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0));
    vec3 [] r_prevVoxel = vec3[10](vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0), vec3(-1.0));

    // resolution changed flag
    bool resolutionChanged = false;
    // number of repetitions (for debugging purposes)
    int reps = 0;

    // ========================================
    // MAIN RAY-MARCHING LOOP
    // ========================================
    
    // while we are 'in' the volume.
    // Continue marching until we exit the volume or reach maximum opacity.
    while (t_os < t_hit_max_os && t_os >= t_hit_min_os
        && vec3_max(p) < 1.0 && vec3_min(p) >= 0.0
    ) {

        // Reset per-sample accumulation.
        // initialize slice values
        vec3 rgbCombo = vec3(0.0);
        float total   = 0.0;

        // Update target resolution based on current distance (with jitter).
        // calculate target resolution based on distance and lod factor
        targetRes = getLOD(t, 0, 9, lodFactorEffective * (0.999 + 0.002 * rnd));

        // ========================================
        // RESOLUTION CHANGE HANDLING
        // ========================================
        
        // if target resolution changed, update the current resolution and stepsize
        if (targetRes != currentLOD) {
            currentLOD = targetRes;
            stepResAdaptive++;
            stepResEffective = clamp(stepResAdaptive, 0, lowestDataRes);
            
            // Adjust sampling position for new resolution
            p -= dp * rnd;
            dt = voxelStepOS(stepResEffective, os_rayDir);
            dp = os_rayDir * dt;
            p += dp * rnd;
            resolutionChanged = true;

            // Check bounds after resolution change
            if (p.x < 0.0 || p.x >= 1.0 || p.y < 0.0 || p.y >= 1.0 || p.z < 0.0 || p.z >= 1.0) {
                break;
            }
        } else {
            resolutionChanged = false;
        }

        // ========================================
        // UPDATE COORDINATES FOR ALL RESOLUTIONS
        // ========================================
        
        // Calculate page table coordinates and voxel positions for all resolution levels
        for (int r = 0; r < 10; r++) {
            r_prevPTCoord[r] = r_ptCoord[r];
            r_prevVoxel[r] = r_voxel[r];
            r_ptCoord[r] = getBrickFromNormalized(p, r);
            r_voxel[r] = getVoxelFromNormalized(p, r);
        }

        // ========================================
        // RENDER MODE DEFINITIONS
        // ========================================
        // 0: empty brick (no data)
        // 1: constant brick (uniform value)
        // 2: voxel brick (variable data)

        // initialize the per channel slice values
        vec3 sliceColor = vec3(0.0);
        float sliceAlpha = 0.0;

        // ========================================
        // MULTI-CHANNEL SAMPLING
        // ========================================
        
        // Process each channel independently.
        // iterate over up to 7 channels by color
        for (int c = 0; c < 7; c++) {
            // Skip channels with zero opacity.
            // skip if opacity is 0 or if color is not mapped to a physical slot
            if (c_opacity[c] <= 0.000001) {
                continue;
            } else if (channelMapping[c] == -1) {
                continue;
            }

            // physical slot in pagetable
            int slot = channelMapping[c];

            // keep track of status
            bool newBrick = false;
            bool newVoxel = false;
            // best possible resolution
            int bestRes = clamp(targetRes, c_res_min[c], c_res_max[c]);

            // Check if we need to load a new brick at a better resolution.
            // check if any new better resolution could be available, if so, we need to re-query the brick
            bool betterResChanged = false;
            for (int r = bestRes; r <= c_res_current[c]; r++ ) {
                if (r_ptCoord[r] != r_prevPTCoord[r]) {
                    betterResChanged = true;
                    break;
                }
            }

            // Determine if we need to load new brick data.
            // check if we need to re-query the brick / voxel or reuse past 'val'
            if (r_ptCoord[bestRes] != r_prevPTCoord[bestRes]
                || c_renderMode_current[c] == -1
                || resolutionChanged == true
                || betterResChanged
                ) {
                newBrick = true;
                newVoxel = true;
            } else if (c_renderMode_current[c] == 2) {
                newVoxel = true;
            } else if (c_renderMode_current[c] == 0) {
                continue;  // Skip empty bricks
            }

            // ========================================
            // BRICK LOADING AND CACHING
            // ========================================
            
            // check if a new brick is available in the best possible resolution
            if (newBrick) {
                // Query page table for brick location and status
                ivec4 brickCacheInfo = getBrickLocation(p, bestRes, slot, rnd, true, c);
                // check information about the newly queried brick
                // if the res is not at best res, possibly the same as previous brick
                if (brickCacheInfo.w == -1 || brickCacheInfo.w == -2) {
                    // Empty brick - no data available.
                    // we can skip the rest of the loop
                    c_val_current[c] = 0.0;
                    c_renderMode_current[c] = 0;
                    c_minVal[c] = 0.0;
                    continue;
                } else if (brickCacheInfo.w == -3) {
                    // Solid brick - constant maximum value.
                    // we set the value and do not need to query a voxel
                    c_val_current[c] = 1.0;
                    c_renderMode_current[c] = 1;
                    c_maxVal[c] = 1.0;
                    newVoxel = false;
                } else if (brickCacheInfo.w == -4) {
                    // Constant brick - uniform value.
                    // static value -- we set the value and do not need to query a voxel
                    float val = float(brickCacheInfo.x);
                    c_val_current[c] = max(0.0, (val - getClim(c).x) / (getClim(c).y - getClim(c).x));
                    c_renderMode_current[c] = 1;
                    newVoxel = false;
                } else if (brickCacheInfo.w >= 0) {
                    // Voxel brick - variable data, load from cache.
                    // new brick -- we set the coordinate and resolution and need to query a voxel
                    c_res_current[c] = brickCacheInfo.w;
                    c_ptCoord_current[c] = r_ptCoord[c_res_current[c]];
                    c_brickCacheCoord_current[c] = vec3(brickCacheInfo.xyz);
                    c_renderMode_current[c] = 2;
                    newVoxel = true;
                    
                    // Track brick usage for cache management.
                    // we set the usage of the brick based on the channel and the relative distance into the cube
                    if (int(floor(rnd * float(maxChannels))) == c) {
                        setUsage(brickCacheInfo.xyz, t_hit_min_os, t_hit_max_os, t_os, rnd);
                    }
                }
            }
            
            // ========================================
            // VOXEL SAMPLING WITH INTERPOLATION
            // ========================================
            
            // we need to query a new voxel e.g. sample the brick cache
            if (newVoxel) {
                c_voxel_current[c] = r_voxel[c_res_current[c]];

                // we clamp the coordinate to be inside the brick and sample the volume
                reps++;
                
                // Calculate position within the brick (0-31 range)
                vec3 voxelInBrick = mod(c_voxel_current[c], 32.0);
                vec3 clampedVoxelInBrick = clamp(voxelInBrick, 0.5, 31.5);
                // Sample the brick cache texture
                float val = sampleBrick(c_brickCacheCoord_current[c].xyz, clampedVoxelInBrick);

                // ========================================
                // HIGH-QUALITY INTERPOLATION (renderRes == 0)
                // ========================================
                
                // interblock interpolation
                if (renderRes == 0) {
                    // calculate what axis we need to interpolate
                    
                    // Check if we're near brick boundaries (need interpolation)
                    bvec3 clampedMin = lessThan(voxelInBrick, clampedVoxelInBrick);
                    bvec3 clampedMax = greaterThan(voxelInBrick, clampedVoxelInBrick);
                    bvec3 clamped = bvec3(clampedMin.x || clampedMax.x, clampedMin.y || clampedMax.y, clampedMin.z || clampedMax.z);
                    vec3 diff = voxelInBrick - clampedVoxelInBrick;
                    
                    if (any(clampedMin) || any(clampedMax)) {                       
                        int boundaryAxes = int(clamped.x) + int(clamped.y) + int(clamped.z);
                        float f = 0.0;
                                                
                        if (boundaryAxes == 1) {
                            // Linear interpolation across one boundary
                            vec3 otherGlobalVoxelPos = vec3(0,0,0);
                            vec3 otherP = vec3(0,0,0);
                            float otherVoxelVal = 0.0;

                            // Determine which axis we're interpolating across
                            if (clampedMin.x) {
                                otherGlobalVoxelPos = c_voxel_current[c] - vec3(1.0, 0.0, 0.0);
                                otherP = getNormalizedFromVoxel(otherGlobalVoxelPos, c_res_current[c]);
                                f = abs(diff.x);
                            } else if (clampedMax.x) {
                                otherGlobalVoxelPos = c_voxel_current[c] + vec3(1.0, 0.0, 0.0);
                                otherP = getNormalizedFromVoxel(otherGlobalVoxelPos, c_res_current[c]);
                                f = abs(diff.x);
                            } else if (clampedMin.y) {
                                otherGlobalVoxelPos = c_voxel_current[c] - vec3(0.0, 1.0, 0.0);
                                otherP = getNormalizedFromVoxel(otherGlobalVoxelPos, c_res_current[c]);
                                f = abs(diff.y);
                            } else if (clampedMax.y) {
                                otherGlobalVoxelPos = c_voxel_current[c] + vec3(0.0, 1.0, 0.0);
                                otherP = getNormalizedFromVoxel(otherGlobalVoxelPos, c_res_current[c]);
                                f = abs(diff.y);
                            } else if (clampedMin.z) {
                                otherGlobalVoxelPos = c_voxel_current[c] - vec3(0.0, 0.0, 1.0);
                                otherP = getNormalizedFromVoxel(otherGlobalVoxelPos, c_res_current[c]);
                                f = abs(diff.z);
                            } else if (clampedMax.z) {
                                otherGlobalVoxelPos = c_voxel_current[c] + vec3(0.0, 0.0, 1.0); 
                                otherP = getNormalizedFromVoxel(otherGlobalVoxelPos, c_res_current[c]);
                                f = abs(diff.z);
                            }

                            // Sample the neighboring voxel
                            vec3 otherPTcoord = getBrickFromNormalized(otherP, c_res_current[c]);
                            otherPTcoord = getBrickFromVoxel(otherGlobalVoxelPos, c_res_current[c]);
                            vec3 otherVoxelInBrick = mod(otherGlobalVoxelPos, 32.0);
                            otherVoxelInBrick -= diff;

                            // Check if neighbor is outside volume bounds
                            if (otherP.x < 0.0 || otherP.x >= 1.0 || otherP.y < 0.0 || otherP.y >= 1.0 || otherP.z < 0.0 || otherP.z >= 1.0) {
                                otherVoxelVal = val;
                            } else if (otherPTcoord == c_PT_XYZ_adjacent[c].xyz && c_brick_XYZ_adjacent[c].w >= 0.0) {
                                // Use cached adjacent brick
                                otherVoxelVal = sampleBrick(c_brick_XYZ_adjacent[c].xyz, otherVoxelInBrick);
                            } else {
                                // Load new adjacent brick
                                ivec4 otherBrickCacheInfo = ivec4(-1);
                                if (otherPTcoord == c_PT_XYZ_adjacent[c].xyz) {
                                    otherBrickCacheInfo = ivec4(c_brick_XYZ_adjacent[c]);
                                } else {
                                    otherBrickCacheInfo = getBrickLocation(otherP, c_res_current[c], slot, rnd, false, c); 
                                }
                                if (otherBrickCacheInfo.w == -1 || otherBrickCacheInfo.w == -2) {
                                    otherVoxelVal = val;
                                } else if (otherBrickCacheInfo.w == -3) {
                                    otherVoxelVal = 1.0;
                                } else if (otherBrickCacheInfo.w == -4) {
                                    otherVoxelVal = float(otherBrickCacheInfo.x);
                                } else {
                                    // TODO: we do not recalculate the voxelInBrick based on the resolution
                                    otherVoxelVal = sampleBrick(vec3(otherBrickCacheInfo.xyz), otherVoxelInBrick);
                                }
                                c_PT_XYZ_adjacent[c] = getBrickFromVoxel(otherGlobalVoxelPos, c_res_current[c]); 
                                c_brick_XYZ_adjacent[c] = vec4(otherBrickCacheInfo);
                            }
                            
                            // Perform linear interpolation
                            float originalVal = val;
                            val = lerp(originalVal, otherVoxelVal, f);                            
                        } else if (boundaryAxes == 2) {
                            // Bilinear interpolation across two boundaries
                            vec3 offA = vec3(0.0);
                            vec3 offB = vec3(0.0);
                            vec2 f = vec2(0.0);

                            // Determine which two axes we're interpolating across
                            if (clamped.x && clamped.y) {
                                offA.x = clampedMin.x ? -1.0 : 1.0;
                                offB.y = clampedMin.y ? -1.0 : 1.0;
                                f = vec2(abs(diff.x), abs(diff.y));
                            } else if (clamped.x && clamped.z) {
                                offA.x = clampedMin.x ? -1.0 : 1.0;
                                offB.z = clampedMin.z ? -1.0 : 1.0;
                                f = vec2(abs(diff.x), abs(diff.z));
                            } else if (clamped.y && clamped.z) {
                                offA.y = clampedMin.y ? -1.0 : 1.0;
                                offB.z = clampedMin.z ? -1.0 : 1.0;
                                f = vec2(abs(diff.y), abs(diff.z));
                            }

                            // Macro for sampling at offset positions
                            #define SAMPLE_AT_OFFSET(OFF, DEST)                                                                     {                                                                                                           vec3 otherGlobalVoxelPos = c_voxel_current[c] + (OFF);                                                  vec3 otherP              = getNormalizedFromVoxel(                                                                                   otherGlobalVoxelPos, c_res_current[c]);                                                                                                                                            if ( any(lessThan(otherP, vec3(0.0)))                                                                     || any(greaterThanEqual(otherP, vec3(1.0))) ) {                                                           DEST = val;                                                                                         } else {                                                                                                    vec3 otherPTcoord      = getBrickFromNormalized(                                                                                    otherP, c_res_current[c]);                                                 vec3 otherVoxelInBrick = mod(otherGlobalVoxelPos, 32.0) - diff;                                                                                                                                                 bool matched = false;                                                                                   if (otherPTcoord == c_PT_X_adjacent[c].xyz && c_brick_X_adjacent[c].w >= 0.0)   {                                                                 DEST = sampleBrick(c_brick_X_adjacent[c].xyz, otherVoxelInBrick);                                           matched = true;                                                                                     } else if (otherPTcoord == c_PT_Y_adjacent[c].xyz && c_brick_Y_adjacent[c].w >= 0.0) {                                                            DEST = sampleBrick(c_brick_Y_adjacent[c].xyz, otherVoxelInBrick);                                           matched = true;                                                                                     } else if (otherPTcoord == c_PT_Z_adjacent[c].xyz && c_brick_Z_adjacent[c].w >= 0.0) {                                                            DEST = sampleBrick(c_brick_Z_adjacent[c].xyz, otherVoxelInBrick);                                           matched = true;                                                                                     } else if (otherPTcoord == c_PT_XYZ_adjacent[c].xyz && c_brick_XYZ_adjacent[c].w >= 0.0) {                                                          DEST = sampleBrick(c_brick_XYZ_adjacent[c].xyz, otherVoxelInBrick);                                         matched = true;                                                                                     }                                                 ivec4 info = ivec4(-1);                                     if (otherPTcoord == c_PT_X_adjacent[c].xyz) { info = ivec4(c_brick_X_adjacent[c]); }                                     else if (otherPTcoord == c_PT_Y_adjacent[c].xyz) { info = ivec4(c_brick_Y_adjacent[c]); }                                     else if (otherPTcoord == c_PT_Z_adjacent[c].xyz) { info = ivec4(c_brick_Z_adjacent[c]); }                                     else if (otherPTcoord == c_PT_XYZ_adjacent[c].xyz) { info = ivec4(c_brick_XYZ_adjacent[c]); }                                     else { info = getBrickLocation(otherP, c_res_current[c], slot, rnd, false, c); }                                                                         if (!matched) {                                                                                             if (info.w == -1 || info.w == -2) {                                                                        DEST = val;                                                                                         } else if (info.w == -3) {                                                                                  DEST = 1.0;                                                                                         } else if (info.w == -4) {                                                                                  DEST = float(info.x);                                                                               } else {                                                                                                    DEST = sampleBrick(vec3(info.xyz), otherVoxelInBrick);                                              }                                                                                                       if (abs((OFF).x) > 0.5 && abs((OFF).y) < 0.5 && abs((OFF).z) < 0.5) {                                                         c_PT_X_adjacent[c]  = otherPTcoord;                                                                                 c_brick_X_adjacent[c] = vec4(info);                                                                         } else if (abs((OFF).y) > 0.5 && abs((OFF).x) < 0.5 && abs((OFF).z) < 0.5) {                                                  c_PT_Y_adjacent[c]  = otherPTcoord;                                                                                 c_brick_Y_adjacent[c] = vec4(info);                                                                         } else if (abs((OFF).z) > 0.5 && abs((OFF).x) < 0.5 && abs((OFF).y) < 0.5) {                                                  c_PT_Z_adjacent[c]  = otherPTcoord;                                                                                 c_brick_Z_adjacent[c] = vec4(info);                                                                         } else {                                                                                                              c_PT_XYZ_adjacent[c]     = otherPTcoord;                                                                    c_brick_XYZ_adjacent[c]  = vec4(info);                                                              }                                                                                                           }                                                                                                   }                                                                                                   }
                            
                            // Sample the four corners for bilinear interpolation
                            float v00 = val;
                            float v10; float v01; float v11;
                            SAMPLE_AT_OFFSET(offA, v10);
                            SAMPLE_AT_OFFSET(offB, v01);
                            SAMPLE_AT_OFFSET(offA + offB, v11);

                            val = bilerp(v00, v10, v01, v11, f);

                            #undef SAMPLE_AT_OFFSET

                        } else if (boundaryAxes == 3) {
                            // Trilinear interpolation across all three boundaries
                            
                            vec3 offA = vec3(0.0);
                            vec3 offB = vec3(0.0);
                            vec3 offC = vec3(0.0);
                            vec3 f = vec3(0.0);

                            offA.x = clampedMin.x ? -1.0 : 1.0;
                            offB.y = clampedMin.y ? -1.0 : 1.0;
                            offC.z = clampedMin.z ? -1.0 : 1.0;

                            f = vec3(abs(diff.x), abs(diff.y), abs(diff.z));

                            // Macro for sampling at offset positions
                            #define SAMPLE_AT_OFFSET(OFF, DEST)                                 {                                     vec3 otherGlobalVoxelPos = c_voxel_current[c] + (OFF);                                     vec3 otherP = getNormalizedFromVoxel(otherGlobalVoxelPos, c_res_current[c]);                                     if (any(lessThan(otherP, vec3(0.0))) || any(greaterThanEqual(otherP, vec3(1.0)))) {                                         DEST = val;                                     } else {                                         vec3 otherPTcoord      = getBrickFromNormalized(otherP, c_res_current[c]);                                                     vec3 otherVoxelInBrick = mod(otherGlobalVoxelPos, 32.0) - diff;                                             if (otherPTcoord == c_PT_X_adjacent[c] && c_brick_X_adjacent[c].w >= 0.0)   {                                                                     DEST = sampleBrick(c_brick_X_adjacent[c].xyz, otherVoxelInBrick);                                           } else if (otherPTcoord == c_PT_Y_adjacent[c].xyz && c_brick_Y_adjacent[c].w >= 0.0) {                                                                DEST = sampleBrick(c_brick_Y_adjacent[c].xyz, otherVoxelInBrick);                                           } else if (otherPTcoord == c_PT_Z_adjacent[c].xyz && c_brick_Z_adjacent[c].w >= 0.0) {                                                                DEST = sampleBrick(c_brick_Z_adjacent[c].xyz, otherVoxelInBrick);                                           } else if (otherPTcoord == c_PT_XYZ_adjacent[c].xyz && c_brick_XYZ_adjacent[c].w >= 0.0) {                                                              DEST = sampleBrick(c_brick_XYZ_adjacent[c].xyz, otherVoxelInBrick);                                         } else {                                                                                                           ivec4 otherBrickCacheInfo = getBrickLocation(otherP, c_res_current[c], slot, rnd, false, c);                                             vec3 otherVoxelInBrick = mod(otherGlobalVoxelPos, 32.0) - diff;                                             if (otherBrickCacheInfo.w == -1 || otherBrickCacheInfo.w == -2) {                                                 DEST = val;                                             } else if (otherBrickCacheInfo.w == -3) {                                                 DEST = 1.0;                                             } else if (otherBrickCacheInfo.w == -4) {                                                 DEST = float(otherBrickCacheInfo.x);                                             } else {                                                 DEST = sampleBrick(vec3(otherBrickCacheInfo.xyz), otherVoxelInBrick);                                             }                                         }                                     }                                 }
                            
                            // Sample all eight corners for trilinear interpolation
                            float v000 = val;
                            float v100; float v010; float v001; float v110; float v101; float v011; float v111;
                            SAMPLE_AT_OFFSET(offA, v100);
                            SAMPLE_AT_OFFSET(offB, v010);
                            SAMPLE_AT_OFFSET(offC, v001);
                            SAMPLE_AT_OFFSET(offA + offB, v110);
                            SAMPLE_AT_OFFSET(offA + offC, v101);
                            SAMPLE_AT_OFFSET(offB + offC, v011);
                            SAMPLE_AT_OFFSET(offA + offB + offC, v111);

                            val = trilerp(v000, v100, v010, v001, v110, v101, v011, v111, f);

                            #undef SAMPLE_AT_OFFSET
                            
                        }

                    } else {
                        // No boundary interpolation needed - clear adjacent brick cache.
                        // no adjacent bricks -> reset the adjacent trackers
                        c_PT_X_adjacent[c] = c_PT_Y_adjacent[c] = c_PT_Z_adjacent[c] = c_PT_XYZ_adjacent[c] = vec3(-1.0);
                        c_brick_X_adjacent[c] = c_brick_Y_adjacent[c] = c_brick_Z_adjacent[c] = c_brick_XYZ_adjacent[c] = vec4(-1.0);
                    }
                }

                // ========================================
                // VALUE NORMALIZATION AND TRACKING
                // ========================================
                
                // Normalize value to 0-1 range using channel-specific contrast limits.
                // we normalize the (accumulated) value to the range of the color channel
                c_val_current[c] = max(0.0, (val - getClim(c).x) / (getClim(c).y - getClim(c).x));

                // Track min/max values for MIP/MinIP rendering.
                // update the min and max values for the min/max projection
                if (c_minVal[c] == -1.0) {
                    c_minVal[c] = c_val_current[c];
                } else {
                    c_minVal[c] = min(c_minVal[c], c_val_current[c]);
                }
                c_maxVal[c] = max(c_maxVal[c], c_val_current[c]);

            }

            // ========================================
            // BRICK REQUEST GENERATION
            // ========================================
            
            // Request higher resolution bricks if we're using lower resolution than optimal.
            // potentially overwrite brick request
            if (!overWrittenRequest 
                && c_res_current[c] != bestRes
                && c_val_current[c] > 0.0
                && c_renderMode_current[c] == 2
                && int(floor(rnd * float(maxChannels))) == c) {
                setBrickRequest(p, bestRes, slot, rnd);
                overWrittenRequest = true;
            }

            // ========================================
            // CHANNEL COMPOSITING
            // ========================================
            
            // Accumulate this channel's contribution.
            // sum up the values onto the slice values
            total += c_val_current[c];
            if (u_renderstyle == 3) {
                rgbCombo += c_val_current[c] * res_color[targetRes];
            } else if (u_renderstyle == 4) {
                rgbCombo += c_val_current[c] * res_color[c_res_current[c]];
            } else {
                rgbCombo += c_val_current[c] * c_color[c];
            }

        }

        // ========================================
        // FRONT-TO-BACK COMPOSITING
        // ========================================
        
        // Clamp total intensity and calculate alpha.
        // add the calculated slice to the total color
        total = clamp(total, 0.0, 1.0);
        sliceAlpha = total * opacity * dt * 32.0;  // Scale by step size and brick size
        sliceColor = rgbCombo;

        // Front-to-back alpha blending
        outColor.rgb += sliceAlpha * alphaMultiplicator * sliceColor;
        outColor.a += sliceAlpha * alphaMultiplicator;
        alphaMultiplicator *= (1.0 - sliceAlpha);

        // Early termination for opaque regions (standard rendering only).
        // check if we can exit early
        if (outColor.a > 0.99 && u_renderstyle == 0) { break; }

        // ========================================
        // ADVANCE RAY POSITION
        // ========================================
        
        // Move to next sample position
        t += dt;
        p += dp;
        t_os += dt;
    }

    // ========================================
    // RENDERING STYLE POST-PROCESSING
    // ========================================
    
    if (u_renderstyle == 1) { 
        // Minimum Intensity Projection (MinIP)
        // Shows the minimum value encountered along each ray
        outColor = vec4(0.0);
        for (int c = 0; c < 7; c++) {
            if (c_color[c] != vec3(0.0, 0.0, 0.0)) {
                outColor.rgb += c_minVal[c] * c_color[c];
                outColor.a += c_minVal[c];
            }
        }
    } else if (u_renderstyle == 0) { 
        // Maximum Intensity Projection (MIP)
        // Shows the maximum value encountered along each ray
        outColor = vec4(0.0);
        for (int c = 0; c < 7; c++) {
            if (c_color[c] != vec3(0.0, 0.0, 0.0)) {
                outColor.rgb += c_maxVal[c] * c_color[c];
            }
        }
        outColor.a = 1.0;
    }

    // ========================================
    // FINAL OUTPUT
    // ========================================
    
    // Convert from linear to sRGB color space and set all render targets
    gColor = vec4(linear_to_srgb(outColor.r), 
                  linear_to_srgb(outColor.g), 
                  linear_to_srgb(outColor.b), 
                  outColor.a);
    
}
`, $e = {
  uniforms: {
    u_size: { value: new _(1, 1, 1) },
    clim0: { value: new b(0.2, 0.8) },
    clim1: { value: new b(0.2, 0.8) },
    clim2: { value: new b(0.2, 0.8) },
    clim3: { value: new b(0.2, 0.8) },
    clim4: { value: new b(0.2, 0.8) },
    clim5: { value: new b(0.2, 0.8) },
    clim6: { value: new b(0.2, 0.8) },
    clim7: { value: new b(0.2, 0.8) },
    xClip: { value: new b(0, 1e6) },
    yClip: { value: new b(0, 1e6) },
    zClip: { value: new b(0, 1e6) },
    u_window_size: { value: new b(1, 1) },
    u_vol_scale: { value: new _(1, 1, 1) },
    // Set renderstyle to 3 or 4 for debugging modes
    u_renderstyle: { value: 2 },
    brickCacheTex: { type: "sampler3D", value: null },
    pageTableTex: { type: "usampler3D", value: null },
    color0: { value: new q(0, 0, 0) },
    color1: { value: new q(0, 0, 0) },
    color2: { value: new q(0, 0, 0) },
    color3: { value: new q(0, 0, 0) },
    color4: { value: new q(0, 0, 0) },
    color5: { value: new q(0, 0, 0) },
    color6: { value: new q(0, 0, 0) },
    channelMapping: {
      value: [-1, -1, -1, -1, -1, -1, -1]
    },
    resGlobal: { value: new b(0, 9) },
    res0: { value: new b(0, 9) },
    res1: { value: new b(0, 9) },
    res2: { value: new b(0, 9) },
    res3: { value: new b(0, 9) },
    res4: { value: new b(0, 9) },
    res5: { value: new b(0, 9) },
    res6: { value: new b(0, 9) },
    maxChannels: { value: 0 },
    lodFactor: { value: 1 },
    near: { value: 0.1 },
    far: { value: 1e4 },
    opacity: { value: 1 },
    volumeCount: { value: 0 },
    boxSize: { value: new _(1, 1, 1) },
    renderRes: { value: 1e3 },
    voxelExtents: { value: new _(1, 1, 1) },
    anchor0: { value: new _(0, 0, 0) },
    anchor1: { value: new _(0, 0, 0) },
    anchor2: { value: new _(0, 0, 0) },
    anchor3: { value: new _(0, 0, 0) },
    anchor4: { value: new _(0, 0, 0) },
    anchor5: { value: new _(0, 0, 0) },
    anchor6: { value: new _(0, 0, 0) },
    anchor7: { value: new _(0, 0, 0) },
    anchor8: { value: new _(0, 0, 0) },
    anchor9: { value: new _(0, 0, 0) },
    scale0: { value: new _(1, 1, 1) },
    scale1: { value: new _(2, 2, 2) },
    scale2: { value: new _(4, 4, 4) },
    scale3: { value: new _(8, 8, 8) },
    scale4: { value: new _(16, 16, 16) },
    scale5: { value: new _(32, 32, 32) },
    scale6: { value: new _(64, 64, 64) },
    scale7: { value: new _(128, 128, 128) },
    scale8: { value: new _(256, 256, 256) },
    scale9: { value: new _(512, 512, 512) }
  },
  vertexShader: He,
  fragmentShader: Ke
};
function P(d) {
  ae(se.DEBUG) && console.warn(`%cRM: ${d}`, "background: orange; color: white; padding: 2px; border-radius: 3px;");
}
function te(d, t) {
  return d / t[1];
}
class We {
  constructor() {
    P("Initializing VolumeRenderManager"), this.uniforms = null, this.shader = null, this.meshScale = [1, 1, 1], this.geometrySize = [1, 1, 1], this.boxSize = [1, 1, 1], this.zarrInit = !1, this.channelsVisible = [], this.channelTargetC = [], this.zarrStoreNumResolutions = null, this.channelMaxResolutionIndex = [], this.colors = [], this.contrastLimits = [], this.layerTransparency = 1, this.xSlice = new b(-1, 1e5), this.ySlice = new b(-1, 1e5), this.zSlice = new b(-1, 1e5), this.originalScale = [1, 1, 1], this.physicalDimensions = [1, 1, 1], this.maxResolution = [1, 1, 1], this.maxRange = 255, this.maxRangeSet = !1, this.initializeShader();
  }
  /**
   * Initialize shader and uniform objects
   */
  initializeShader() {
    P("Initializing shader"), this.shader = $e, this.uniforms = Ae.clone(this.shader.uniforms);
  }
  /**
   * Extract rendering settings from coordination props
   * @param {Object} props - Component props
   * @returns {Object} Extracted rendering settings
   */
  extractRenderingSettingsFromProps(t) {
    const { images: e = {}, imageLayerScopes: o = [], imageLayerCoordination: i = [{}], imageChannelScopesByLayer: n = {}, imageChannelCoordination: s = [{}], spatialRenderingMode: l } = t, u = o[0];
    if (!u)
      return P("Extracting rendering settings from props - no layer scope"), {
        valid: !1
      };
    const a = n[u], g = i[0][u], p = s[0][u], c = e[u]?.image?.instance?.getData();
    if (!c)
      return P("Extracting rendering settings from props - no image data"), {
        valid: !1
      };
    if (!p[a?.[0]][I.SPATIAL_CHANNEL_WINDOW])
      return P("Extracting rendering settings from props - no channel window set"), {
        valid: !1
      };
    const f = e[u].image.instance, v = l === "3D", h = g[I.PHOTOMETRIC_INTERPRETATION] === "RGB", m = g[I.SPATIAL_LAYER_VISIBLE], C = g[I.SPATIAL_LAYER_OPACITY], y = h ? [
      [255, 0, 0],
      [0, 255, 0],
      [0, 0, 255]
    ] : a.map((D) => p[D][I.SPATIAL_CHANNEL_COLOR]), S = h ? [
      [0, 255],
      [0, 255],
      [0, 255]
    ] : a.map((D) => p[D][I.SPATIAL_CHANNEL_WINDOW] || [0, 255]);
    this.maxRangeSet || (this.maxRange = Math.max(...S.map((D) => D[1])), this.maxRangeSet = !0);
    const M = h ? [
      m && !0,
      m && !0,
      m && !0
    ] : a.map((D) => m && p[D][I.SPATIAL_CHANNEL_VISIBLE]), O = h ? [
      m && !0,
      m && !0,
      m && !0
    ] : a.map((D) => m && f.getChannelIndex(p[D][I.SPATIAL_TARGET_C])), j = h ? [
      m && null,
      m && null,
      m && null
    ] : a.map((D) => p[D][I.SPATIAL_MAX_RESOLUTION]);
    let T = g[I.SPATIAL_SLICE_X], U = g[I.SPATIAL_SLICE_Y], L = g[I.SPATIAL_SLICE_Z];
    const Y = g[I.SPATIAL_LOD_FACTOR] ?? 1;
    T = T !== null ? T : new b(-1, 1e5), U = U !== null ? U : new b(-1, 1e5), L = L !== null ? L : new b(-1, 1e5);
    const ne = e[u].image.loaders[0].channels;
    return P("Extracting rendering settings from props - success"), {
      valid: !0,
      channelsVisible: M,
      allChannels: ne,
      channelTargetC: O,
      channelMaxResolutionIndex: j,
      data: c,
      colors: y,
      contrastLimits: S,
      is3dMode: v,
      layerTransparency: C,
      xSlice: T,
      ySlice: U,
      zSlice: L,
      lodFactor: Y
    };
  }
  /**
   * Update the render settings from the given props
   * @param {Object} props - Component props
   * @returns {boolean} True if settings were successfully updated
   */
  updateFromProps(t) {
    const e = this.extractRenderingSettingsFromProps(t);
    return e.valid ? (this.channelsVisible = e.channelsVisible, this.channelTargetC = e.channelTargetC, this.channelMaxResolutionIndex = e.channelMaxResolutionIndex, this.colors = e.colors, this.contrastLimits = e.contrastLimits, this.renderingMode = e.renderingMode, this.layerTransparency = e.layerTransparency, this.xSlice = e.xSlice, this.ySlice = e.ySlice, this.zSlice = e.zSlice, this.uniforms.lodFactor.value = e.lodFactor, P(`lodFactor ${e.lodFactor}`), this.shader.uniforms.lodFactor.value = e.lodFactor, P("Updating from props - success"), !0) : (P("Updating from props - invalid settings"), !1);
  }
  /**
   * Update the rendering based on the current volume data from the data manager
   * @param {object} volumeDataManagerProps - Params derived from the volume data manager
   * @returns {Object|null} Updated rendering settings or null if rendering is not possible
   */
  updateRendering({ zarrStoreShapes: t, originalScaleXYZ: e, physicalDimensionsXYZ: o, maxResolutionXYZ: i, boxDimensionsXYZ: n, normalizedScaleXYZ: s, bcTHREE: l, ptTHREE: u }) {
    if (P("Updating rendering"), this.channelTargetC.findIndex((v, h) => this.channelsVisible[h]), !Array.isArray(t) || t.length === 0)
      return null;
    const a = t[0], g = {
      xLength: a[4] || 1,
      yLength: a[3] || 1,
      zLength: a[2] || 1
    }, p = [], c = [], f = [];
    if (this.channelTargetC.forEach((v, h) => {
      this.channelsVisible[h];
      {
        const m = [0, this.maxRange ? this.maxRange : 255];
        c.push([
          this.colors[h][0] / 255,
          this.colors[h][1] / 255,
          this.colors[h][2] / 255,
          this.channelsVisible[h] ? 1 : 0
        ]), r.debug("colorsSave", c), this.contrastLimits[h][0] === 0 && this.contrastLimits[h][1] === 255 ? f.push([
          te(m[0], m),
          te(m[1], m)
        ]) : f.push([
          te(this.contrastLimits[h][0], m),
          te(this.contrastLimits[h][1], m)
        ]);
      }
    }), !this.zarrInit) {
      this.originalScale = e, this.physicalDimensions = o, this.maxResolution = i;
      const v = n;
      this.normalizedScale = s, this.meshScale = [
        this.originalScale[0] / this.originalScale[0],
        this.originalScale[1] / this.originalScale[0],
        this.originalScale[2] / this.originalScale[0]
      ], this.geometrySize = v, this.boxSize = v, r.debug("this.boxSize", this.boxSize), r.debug("this.geometrySize", this.geometrySize), r.debug("this.meshScale", this.meshScale), r.debug("this.originalScale", this.originalScale), r.debug("this.physicalDimensions", this.physicalDimensions), r.debug("this.maxResolution", this.maxResolution), r.debug("scaledResolution", v), this.zarrInit = !0;
    }
    return this.updateUniforms(
      p,
      g,
      // Pass dimensions object instead of volume
      this.renderingMode,
      f,
      c,
      this.layerTransparency,
      this.xSlice,
      this.ySlice,
      this.zSlice,
      l,
      u
    ), {
      uniforms: this.uniforms,
      shader: this.shader,
      meshScale: this.meshScale,
      geometrySize: this.geometrySize,
      boxSize: this.boxSize
    };
  }
  /**
   * Update shader uniforms with current rendering values
   * @param {Array} textures - List of 3D textures
   * @param {Object} dimensions - Dimensions object
   * @param {number} renderstyle - Rendering mode value
   * @param {Array} contrastLimits - List of contrast limits for each channel
   * @param {Array} colors - List of colors for each channel
   * @param {number} layerTransparency - Overall transparency value
   * @param {Vector2} xSlice - X clipping plane
   * @param {Vector2} ySlice - Y clipping plane
   * @param {Vector2} zSlice - Z clipping plane
   */
  updateUniforms(t, e, o, i, n, s, l, u, a, g, p) {
    P("Updating uniforms"), this.uniforms.boxSize.value.set(this.boxSize[0], this.boxSize[1], this.boxSize[2]), this.uniforms.brickCacheTex.value = g, this.uniforms.pageTableTex.value = p, this.uniforms.near.value = 0.1, this.uniforms.far.value = 3e3, this.uniforms.opacity.value = s, this.uniforms.volumeCount.value = t.length, this.uniforms.u_size.value.set(e.xLength, e.yLength, e.zLength), this.uniforms.u_window_size.value.set(0, 0), this.uniforms.u_vol_scale.value.set(1 / e.xLength, 1 / e.yLength, 1 / e.zLength * 2), this.uniforms.clim0.value.set(i.length > 0 ? i[0][0] : null, i.length > 0 ? i[0][1] : null), this.uniforms.clim1.value.set(i.length > 1 ? i[1][0] : null, i.length > 1 ? i[1][1] : null), this.uniforms.clim2.value.set(i.length > 2 ? i[2][0] : null, i.length > 2 ? i[2][1] : null), this.uniforms.clim3.value.set(i.length > 3 ? i[3][0] : null, i.length > 3 ? i[3][1] : null), this.uniforms.clim4.value.set(i.length > 4 ? i[4][0] : null, i.length > 4 ? i[4][1] : null), this.uniforms.clim5.value.set(i.length > 5 ? i[5][0] : null, i.length > 5 ? i[5][1] : null), this.uniforms.clim6.value.set(i.length > 6 ? i[6][0] : null, i.length > 6 ? i[6][1] : null), this.uniforms.xClip.value.set(l[0] * (1 / this.maxResolution[0]) * this.boxSize[0], l[1] * (1 / this.maxResolution[0]) * this.boxSize[0]), this.uniforms.yClip.value.set(u[0] * (1 / this.maxResolution[1]) * this.boxSize[1], u[1] * (1 / this.maxResolution[1]) * this.boxSize[1]), this.uniforms.zClip.value.set(a[0] * (1 / this.maxResolution[2]) * this.boxSize[2], a[1] * (1 / this.maxResolution[2]) * this.boxSize[2]), this.uniforms.color0.value.set(n.length > 0 ? n[0][0] : null, n.length > 0 ? n[0][1] : null, n.length > 0 ? n[0][2] : null, n.length > 0 ? n[0][3] : null), this.uniforms.color1.value.set(n.length > 1 ? n[1][0] : null, n.length > 1 ? n[1][1] : null, n.length > 1 ? n[1][2] : null, n.length > 1 ? n[1][3] : null), this.uniforms.color2.value.set(n.length > 2 ? n[2][0] : null, n.length > 2 ? n[2][1] : null, n.length > 2 ? n[2][2] : null, n.length > 2 ? n[2][3] : null), this.uniforms.color3.value.set(n.length > 3 ? n[3][0] : null, n.length > 3 ? n[3][1] : null, n.length > 3 ? n[3][2] : null, n.length > 3 ? n[3][3] : null), this.uniforms.color4.value.set(n.length > 4 ? n[4][0] : null, n.length > 4 ? n[4][1] : null, n.length > 4 ? n[4][2] : null, n.length > 4 ? n[4][3] : null), this.uniforms.color5.value.set(n.length > 5 ? n[5][0] : null, n.length > 5 ? n[5][1] : null, n.length > 5 ? n[5][2] : null, n.length > 5 ? n[5][3] : null), this.uniforms.color6.value.set(n.length > 6 ? n[6][0] : null, n.length > 6 ? n[6][1] : null, n.length > 6 ? n[6][2] : null, n.length > 6 ? n[6][3] : null);
    for (let c = 0; c < 7; c++)
      typeof this.channelMaxResolutionIndex[c] == "number" && this.uniforms[`res${c}`].value.set(Math.max(1, this.channelMaxResolutionIndex[c]), this.zarrStoreNumResolutions - 1);
  }
  /**
   * Sets the processing render target
   * @param {WebGLMultipleRenderTargets} mrt - Multiple render targets object with 3 attachments
   */
  /*
  setProcessingTargets(mrt) {
    logWithColor('setting processing targets');
    this.mrt = mrt;
  }
  */
  setChannelMapping(t) {
    P("setting channel mapping"), r.debug("channelMapping", t), this.uniforms.channelMapping.value = t;
  }
  // Only called on initialization of the
  // VolumeDataManager and VolumeRenderManager for a particular image.
  setZarrUniforms(t, e) {
    P("setting zarr uniforms"), r.debug("zarrStore", t), r.debug("PT", e);
    for (let o = 0; o <= 9; o++)
      e.anchors && e.anchors[o] ? this.uniforms[`anchor${o}`].value.set(e.anchors[o][0] || 0, e.anchors[o][1] || 0, e.anchors[o][2] || 0) : (r.debug("anchor", o, "does not exist"), this.uniforms[`anchor${o}`].value.set(0, 0, 0)), t.scales && t.scales[o] ? this.uniforms[`scale${o}`].value.set(t.scales[o][0] || 1, t.scales[o][1] || 1, t.scales[o][2] || 1) : r.debug("scale", o, "does not exist");
    r.debug("zarrStore.brickLayout", t.brickLayout), this.zarrStoreNumResolutions = t.brickLayout.length;
    for (let o = 0; o < 7; o++)
      this.uniforms[`res${o}`].value.set(
        // TODO(mark) make this dependent on the per-channel maxResolution slider value.
        1,
        t.brickLayout.length - 1
      );
    this.uniforms.resGlobal.value.set(1, t.brickLayout.length - 1), this.uniforms.voxelExtents.value.set(t.shapes[0][4], t.shapes[0][3], t.shapes[0][2]), this.uniforms.maxChannels.value = Math.min(t.channelCount, 7), r.debug("this.channelsVisible", this.channelsVisible), r.debug("zarrStore.shapes[0]", t.shapes[0]), r.debug("PT", e), r.debug("uniforms", this.uniforms);
  }
}
const Qe = `//
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
}
`, Je = `//
// Input texture to blur
uniform sampler2D tDiffuse;
// Resolution of the texture (width, height)
uniform vec2 resolution;
// Blur strength: 1=no blur, 2-3=3x3 kernel, 4-5=5x5 kernel, 6+=7x7 kernel
uniform int gaussian;
// Texture coordinates for current pixel
varying vec2 vUv;

/**
 * No blur - returns the original pixel color
 */
vec4 noGaussian() {
    vec4 color = texture2D(tDiffuse, vUv);
    return color;
}

/**
 * Applies 3x3 Gaussian blur kernel
 * Samples 9 pixels in a 3x3 grid around the current pixel
 * Weights are based on 2D Gaussian distribution
 */
vec4 gaussian3(vec2 texel) {
    vec4 color = vec4(0.0);

    // Top row: weights [0.0625, 0.125, 0.0625]
    color += texture2D(tDiffuse, vUv + texel * vec2(-1.0, -1.0)) * 0.0625;
    color += texture2D(tDiffuse, vUv + texel * vec2( 0.0, -1.0)) * 0.125;
    color += texture2D(tDiffuse, vUv + texel * vec2( 1.0, -1.0)) * 0.0625;

    // Middle row: weights [0.125, 0.25, 0.125] (center pixel gets highest weight)
    color += texture2D(tDiffuse, vUv + texel * vec2(-1.0,  0.0)) * 0.125;
    color += texture2D(tDiffuse, vUv + texel * vec2( 0.0,  0.0)) * 0.25;
    color += texture2D(tDiffuse, vUv + texel * vec2( 1.0,  0.0)) * 0.125;

    // Bottom row: weights [0.0625, 0.125, 0.0625]
    color += texture2D(tDiffuse, vUv + texel * vec2(-1.0,  1.0)) * 0.0625;
    color += texture2D(tDiffuse, vUv + texel * vec2( 0.0,  1.0)) * 0.125;
    color += texture2D(tDiffuse, vUv + texel * vec2( 1.0,  1.0)) * 0.0625;

    return color;
}

/**
 * Applies 5x5 Gaussian blur kernel
 * Samples 25 pixels in a 5x5 grid around the current pixel
 * Weights sum to 1.0 (273/273) for proper normalization
 */
vec4 gaussian5(vec2 texel) {
    vec4 color = vec4(0.0);

    // Row 1: weights [1/273, 4/273, 7/273, 4/273, 1/273]
    color += texture2D(tDiffuse, vUv + texel * vec2(-2.0, -2.0)) * 1.0/273.0;
    color += texture2D(tDiffuse, vUv + texel * vec2(-1.0, -2.0)) * 4.0/273.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 0.0, -2.0)) * 7.0/273.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 1.0, -2.0)) * 4.0/273.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 2.0, -2.0)) * 1.0/273.0;
    
    // Row 2: weights [4/273, 16/273, 26/273, 16/273, 4/273]
    color += texture2D(tDiffuse, vUv + texel * vec2(-2.0, -1.0)) * 4.0/273.0;
    color += texture2D(tDiffuse, vUv + texel * vec2(-1.0, -1.0)) * 16.0/273.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 0.0, -1.0)) * 26.0/273.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 1.0, -1.0)) * 16.0/273.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 2.0, -1.0)) * 4.0/273.0;

    // Row 3 (center): weights [7/273, 26/273, 41/273, 26/273, 7/273]
    color += texture2D(tDiffuse, vUv + texel * vec2(-2.0,  0.0)) * 7.0/273.0;
    color += texture2D(tDiffuse, vUv + texel * vec2(-1.0,  0.0)) * 26.0/273.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 0.0,  0.0)) * 41.0/273.0; // Center pixel
    color += texture2D(tDiffuse, vUv + texel * vec2( 1.0,  0.0)) * 26.0/273.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 2.0,  0.0)) * 7.0/273.0;
    
    // Row 4: weights [4/273, 16/273, 26/273, 16/273, 4/273]
    color += texture2D(tDiffuse, vUv + texel * vec2(-2.0,  1.0)) * 4.0/273.0;
    color += texture2D(tDiffuse, vUv + texel * vec2(-1.0,  1.0)) * 16.0/273.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 0.0,  1.0)) * 26.0/273.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 1.0,  1.0)) * 16.0/273.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 2.0,  1.0)) * 4.0/273.0;
    
    // Row 5: weights [1/273, 4/273, 7/273, 4/273, 1/273]
    color += texture2D(tDiffuse, vUv + texel * vec2(-2.0,  2.0)) * 1.0/273.0;
    color += texture2D(tDiffuse, vUv + texel * vec2(-1.0,  2.0)) * 4.0/273.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 0.0,  2.0)) * 7.0/273.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 1.0,  2.0)) * 4.0/273.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 2.0,  2.0)) * 1.0/273.0;

    return color;
}

/**
 * Applies 7x7 Gaussian blur kernel
 * Samples 49 pixels in a 7x7 grid around the current pixel
 * Weights sum to 1.0 (1003/1003) for proper normalization
 * Creates the strongest blur effect
 */
vec4 gaussian7(vec2 texel) {
    vec4 color = vec4(0.0);

    // Row 1: weights [0, 0, 1/1003, 2/1003, 1/1003, 0, 0]
    color += texture2D(tDiffuse, vUv + texel * vec2(-1.0, -3.0)) * 1.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 0.0, -3.0)) * 2.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 1.0, -3.0)) * 1.0/1003.0;

    // Row 2: weights [0, 3/1003, 13/1003, 22/1003, 13/1003, 3/1003, 0]
    color += texture2D(tDiffuse, vUv + texel * vec2(-2.0, -2.0)) * 3.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2(-1.0, -2.0)) * 13.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 0.0, -2.0)) * 22.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 1.0, -2.0)) * 13.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 2.0, -2.0)) * 3.0/1003.0;

    // Row 3: weights [1/1003, 13/1003, 59/1003, 97/1003, 59/1003, 13/1003, 1/1003]
    color += texture2D(tDiffuse, vUv + texel * vec2(-3.0, -1.0)) * 1.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2(-2.0, -1.0)) * 13.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2(-1.0, -1.0)) * 59.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 0.0, -1.0)) * 97.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 1.0, -1.0)) * 59.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 2.0, -1.0)) * 13.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 3.0, -1.0)) * 1.0/1003.0;
    
    // Row 4 (center): weights [2/1003, 22/1003, 97/1003, 159/1003, 97/1003, 22/1003, 2/1003]
    color += texture2D(tDiffuse, vUv + texel * vec2(-3.0,  0.0)) * 2.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2(-2.0,  0.0)) * 22.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2(-1.0,  0.0)) * 97.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 0.0,  0.0)) * 159.0/1003.0; // Center pixel
    color += texture2D(tDiffuse, vUv + texel * vec2( 1.0,  0.0)) * 97.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 2.0,  0.0)) * 22.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 3.0,  0.0)) * 2.0/1003.0;
    
    // Row 5: weights [1/1003, 13/1003, 59/1003, 97/1003, 59/1003, 13/1003, 1/1003]
    color += texture2D(tDiffuse, vUv + texel * vec2(-3.0,  1.0)) * 1.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2(-2.0,  1.0)) * 13.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2(-1.0,  1.0)) * 59.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 0.0,  1.0)) * 97.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 1.0,  1.0)) * 59.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 2.0,  1.0)) * 13.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 3.0,  1.0)) * 1.0/1003.0;
    
    // Row 6: weights [0, 3/1003, 13/1003, 22/1003, 13/1003, 3/1003, 0]
    color += texture2D(tDiffuse, vUv + texel * vec2(-2.0,  2.0)) * 3.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2(-1.0,  2.0)) * 13.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 0.0,  2.0)) * 22.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 1.0,  2.0)) * 13.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 2.0,  2.0)) * 3.0/1003.0;

    // Row 7: weights [0, 0, 1/1003, 2/1003, 1/1003, 0, 0]
    color += texture2D(tDiffuse, vUv + texel * vec2(-1.0,  3.0)) * 1.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 0.0,  3.0)) * 2.0/1003.0;
    color += texture2D(tDiffuse, vUv + texel * vec2( 1.0,  3.0)) * 1.0/1003.0;

    return color;
}

/**
 * Main fragment shader function
 * Determines which blur kernel to apply based on the 'gaussian' uniform
 */
void main() {
    // Calculate the size of one texel (pixel) in texture coordinates
    vec2 texel = 1.0 / resolution;
    
    // Initialize output color (this line appears to be unused/debug code)
    vec4 color = vec4(1.0, 0.0, 0.0, 0.0);

    // TODO: remove these variables since not used
    bool left = vUv.x < 0.5;
    bool top = vUv.y < 0.5;

    if (gaussian > 1 && gaussian <= 3) {
        // Apply 3x3 Gaussian blur for values 2-3
        color = gaussian3(texel);
    } else if (gaussian > 3 && gaussian <= 5) {
        // Apply 5x5 Gaussian blur for values 4-5
        color = gaussian5(texel);
    } else if (gaussian > 5) {
        // Apply 7x7 Gaussian blur for values 6 and above
        color = gaussian7(texel);
    } else {
        // No blur for value 1 or less
        color = noGaussian();
    }

    // Output the final blurred color
    gl_FragColor = color;
}
`;
function ge(d, t) {
  const e = d.properties?.get(t);
  return e?.framebuffer || e?.__webglFramebuffer || t.__webglFramebuffer;
}
function W(d) {
  ae(se.DEBUG) && console.warn(`%cV: ${d}`, "background: deeppink; color: white; padding: 2px; border-radius: 3px;");
}
function et(d, t, e, { mrtRef: o }) {
  d.setRenderTarget(o.current), d.clear(!0, !0, !0), d.render(e, t);
}
function tt(d, { screenSceneRef: t, screenCameraRef: e }) {
  d.setRenderTarget(null), d.clear(!0, !0, !0), d.render(t.current, e.current);
}
function rt(d, { frameRef: t, dataManager: e, mrtRef: o, bufRequest: i, bufUsage: n }) {
  const s = d.getContext(), l = t.current;
  e.noNewRequests === !0 && !e.manuallyStopped && l % 100 === 0 && l < 500 && (e.noNewRequests = !1), e.triggerRequest === !0 && e.noNewRequests === !1 ? (s.bindFramebuffer(s.READ_FRAMEBUFFER, ge(d, o.current)), s.readBuffer(s.COLOR_ATTACHMENT1), s.readPixels(0, 0, o.current.width, o.current.height, s.RGBA, s.UNSIGNED_BYTE, i.current), e.processRequestData(i.current, {
    // If width/height are not yet available,
    // processRequestData will proceed without weighting.
    width: o?.current?.width,
    height: o?.current?.height,
    // Default sigmaNormalized = 0.25; can be tuned
    sigmaNormalized: Ze
  })) : e.triggerUsage === !0 && e.noNewRequests === !1 && (s.bindFramebuffer(s.READ_FRAMEBUFFER, ge(d, o.current)), s.readBuffer(s.COLOR_ATTACHMENT2), s.readPixels(0, 0, o.current.width, o.current.height, s.RGBA, s.UNSIGNED_BYTE, n.current), e.processUsageData(n.current));
}
function nt(d, t) {
  const { invalidate: e, isInteracting: o, dataManager: i, spatialRenderingModeChanging: n, meshRef: s, stillRef: l, screenQuadRef: u, lastSampleRef: a, frameRef: g, lastFrameCountRef: p } = t;
  if (u.current && (l.current ? u.current.material.uniforms.gaussian.value = 0 : u.current.material.uniforms.gaussian.value = 7), o) {
    i.manuallyStopped || (i.noNewRequests = !1, i.triggerUsage = !0);
    return;
  }
  if (n)
    return;
  const c = s.current?.material?.uniforms, f = c?.renderRes?.value ?? i?.PT?.lowestDataRes;
  if (i.noNewRequests) {
    f !== 0 ? (c && (c.renderRes.value = 0), r.debug("Adaptive Quality: No new requests. Setting renderSpeed to 0 (best quality)."), l.current = !1, u.current.material.uniforms.gaussian.value = 7, e()) : l.current || (r.debug("Adaptive Quality: No new requests and already at best quality. Setting stillRef to true."), l.current = !0, u.current.material.uniforms.gaussian.value = 0);
    return;
  }
  l.current && (l.current = !1, e());
  const v = d.getElapsedTime();
  if (v - a.current < 1)
    return;
  const h = v - a.current, m = g.current - p.current;
  let C = 0;
  h > 0 && (C = m / h), a.current = v, p.current = g.current;
  const y = C > 100 && f > 0, S = C < 30 && f < i.PT.lowestDataRes;
  if (y || S) {
    const M = f + (S ? 1 : -1);
    c && (c.renderRes.value = M), e();
  }
}
function ot(d) {
  const {
    images: t,
    imageLayerScopes: e,
    imageLayerCoordination: o,
    imageChannelScopesByLayer: i,
    imageChannelCoordination: n,
    // onInitComplete,
    spatialRenderingMode: s,
    spatialRenderingModeChanging: l,
    onVolumeLoadingUpdate: u
  } = d, {
    gl: a
    // scene,
    // camera
  } = he(), g = he((E) => E.invalidate), p = R.useRef(null), c = R.useRef(null), f = R.useRef(null), v = R.useRef(null), h = R.useRef(null), [m, C] = R.useState({
    uniforms: null,
    shader: null,
    meshScale: [1, 1, 1],
    geometrySize: [1, 1, 1]
  }), y = s === "3D", S = R.useRef(null), M = R.useRef(null), O = R.useRef(null), [j, T] = R.useState(!1), U = R.useRef(null), L = R.useRef(!1), Y = R.useRef(0), ne = R.useRef(0), D = R.useRef(0), x = R.useMemo(() => new Ye(a), [a]), z = R.useMemo(() => new We(), []);
  R.useEffect(() => {
    W("useEffect MRT target matching canvas");
    const { width: E, height: N } = a.domElement, F = new Ee(E, N, 3);
    F.texture.forEach(($) => {
      $.format = Se, $.type = xe, $.minFilter = re, $.magFilter = re, $.generateMipmaps = !1;
    });
    const X = new Te(), J = new we(-1, 1, 1, -1, 0.1, 10);
    J.position.z = 1;
    const ee = new ze({
      uniforms: {
        // Bind the first render target texture as the input of the gaussian blur shader.
        tDiffuse: { value: F.texture[0] },
        resolution: { value: new b(E, N) },
        gaussian: { value: 7 }
      },
      vertexShader: Qe,
      fragmentShader: Je,
      transparent: !0
    }), K = new ke(new Me(2, 2), ee);
    return X.add(K), S.current = X, M.current = J, O.current = K, f.current = new Uint8Array(E * N * 4), v.current = new Uint8Array(E * N * 4), h.current = F, () => {
      F.dispose(), ee.dispose(), K.geometry.dispose();
    };
  }, [a]);
  const oe = e?.[0], pe = t?.[oe];
  i?.[oe];
  const Q = n?.[0]?.[oe];
  R.useEffect(() => {
    W("useEffect INIT");
    let E = !1;
    if (!x || !z) {
      r.debug("dataManager or renderManager not initialized yet");
      return;
    }
    if (!pe) {
      r.debug("no first image layer yet");
      return;
    }
    if (!Q) {
      r.debug("no firstImageLayerChannelCoordination yet");
      return;
    }
    return (async () => {
      if (x.initStatus === V.COMPLETE) {
        r.debug("dataManager already initialized, skipping");
        return;
      }
      if (x.initImages(t, e), await x.init(Q), E) {
        r.debug("Initialization useEffect has rerun, aborting remaining initialization");
        return;
      }
      r.debug("dataManager initialized"), z.setZarrUniforms(x.zarrStore, x.PT), z.setChannelMapping(x.channels.colorMappings), r.debug("rm.uniforms", z.uniforms), g();
    })(), () => {
      E = !0;
    };
  }, [x, z, t, e]), R.useEffect(() => {
    if (s === "3D" && x && z) {
      W("useEffect spatialRenderingMode");
      const E = {
        images: t,
        imageLayerScopes: e,
        imageLayerCoordination: o,
        imageChannelScopesByLayer: i,
        imageChannelCoordination: n,
        spatialRenderingMode: s
      };
      if (z.updateFromProps(E)) {
        const { zarrInit: N } = z;
        N || (x.ptTHREE.needsUpdate = !1, x.bcTHREE.needsUpdate = !1, x.renderer.initTexture(x.bcTHREE), x.renderer.initTexture(x.ptTHREE), x.initTexture());
        const F = z.updateRendering({
          zarrStoreShapes: x.zarrStore.shapes,
          originalScaleXYZ: x.getOriginalScaleXYZ(),
          physicalDimensionsXYZ: x.getPhysicalDimensionsXYZ(),
          maxResolutionXYZ: x.getMaxResolutionXYZ(),
          boxDimensionsXYZ: x.getBoxDimensionsXYZ(),
          normalizedScaleXYZ: x.getNormalizedScaleXYZ(),
          bcTHREE: x.bcTHREE,
          ptTHREE: x.ptTHREE
        });
        F && C(F);
      }
    }
  }, [x, z, t, e, o, i, n, s]), Oe((E, N, F) => {
    if (!h.current || !x || !z || !m.shader)
      return;
    const { gl: X, camera: J, scene: ee, clock: K } = E;
    L.current || et(X, J, ee, { mrtRef: h }), tt(X, { screenSceneRef: S, screenCameraRef: M }), rt(X, { frameRef: Y, dataManager: x, mrtRef: h, bufRequest: f, bufUsage: v }), nt(K, {
      invalidate: g,
      isInteracting: j,
      dataManager: x,
      spatialRenderingModeChanging: l,
      meshRef: c,
      stillRef: L,
      screenQuadRef: O,
      lastSampleRef: ne,
      frameRef: Y,
      lastFrameCountRef: D
    }), Y.current += 1;
  }, 1);
  const H = Z((E) => {
    if (W("invalidateOnInteraction callback"), T(E), E) {
      const N = c.current?.material?.uniforms;
      N && (N.renderRes.value = x.PT.lowestDataRes), L.current = !1, g();
    }
  }), be = Z((E) => {
    H(!0);
  }), _e = Z((E) => {
    clearTimeout(U.current), U.current = setTimeout(() => {
      H(!1);
    }, 300);
  });
  R.useEffect(() => {
    W("useEffect firstImageLayerChannelCoordination"), H(!0), r.debug("something about channels changed"), x.updateChannels(Q), z.setChannelMapping(x.channels.colorMappings), clearTimeout(U.current), U.current = setTimeout(() => {
      H(!1);
    }, 300);
  }, [x, Q, z, H]);
  const Re = Z(() => {
    x && x.stopLoading();
  }), Ce = Z(() => {
    x && x.restartLoading();
  }), ye = Z(() => x ? x.getLoadingProgress() : null);
  return R.useEffect(() => {
    if (!u)
      return;
    const E = setInterval(() => {
      const N = ye();
      u({
        loadingProgress: N,
        stillRef: L,
        onStopLoading: Re,
        onRestartLoading: Ce
      });
    }, 1e3);
    return () => clearInterval(E);
  }, [u, L]), !y || !x || !z ? null : m.shader ? B.jsxs("group", { children: [B.jsx(
    de,
    {
      // ref={mainOrbitControlsRef}
      enableDamping: !1,
      onStart: be,
      onEnd: _e
    }
  ), B.jsxs("mesh", { ref: c, scale: m.meshScale, children: [B.jsx("boxGeometry", { args: m.geometrySize }), B.jsx("shaderMaterial", { uniforms: m.uniforms, vertexShader: m.shader.vertexShader, fragmentShader: m.shader.fragmentShader, side: Ie, transparent: !1, glslVersion: De })] })] }) : B.jsxs("group", { children: [B.jsxs("mesh", { children: [B.jsx("boxGeometry", { args: [1, 1, 1] }), B.jsx("meshBasicMaterial", { color: "#444", wireframe: !0 })] }), B.jsx(de, { ref: p })] });
}
function st(d) {
  return B.jsx(Ue, { frameloop: "always", style: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    padding: 0,
    margin: 0
    // backgroundColor: 'white',
  }, camera: {
    fov: 50,
    up: [0, 1, 0],
    position: [0, 0, 4],
    near: 0.01,
    far: 15
  }, gl: {
    antialias: !0,
    logarithmicDepthBuffer: !1,
    preserveDrawingBuffer: !1,
    autoClear: !1
  }, children: B.jsx(R.Suspense, { fallback: "Initializing Volume View...", children: B.jsx(ot, { ...d }) }) });
}
export {
  st as SpatialWrapper
};
