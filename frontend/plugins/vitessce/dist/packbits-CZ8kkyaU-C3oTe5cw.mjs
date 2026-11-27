import { v as l } from "./index-CwMUwSCD.mjs";
class c extends l {
  decodeBlock(s) {
    const o = new DataView(s), r = [];
    for (let e = 0; e < s.byteLength; ++e) {
      let t = o.getInt8(e);
      if (t < 0) {
        const n = o.getUint8(e + 1);
        t = -t;
        for (let f = 0; f <= t; ++f)
          r.push(n);
        e += 1;
      } else {
        for (let n = 0; n <= t; ++n)
          r.push(o.getUint8(e + n + 1));
        e += t + 1;
      }
    }
    return new Uint8Array(r).buffer;
  }
}
export {
  c as default
};
