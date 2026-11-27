import { x as e } from "./pako.esm-D68R8YXe-Cj9KJibS.mjs";
import { v as o } from "./index-CwMUwSCD.mjs";
class f extends o {
  decodeBlock(r) {
    return e(new Uint8Array(r)).buffer;
  }
}
export {
  f as default
};
