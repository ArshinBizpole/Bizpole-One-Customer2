import { useEffect, useState } from "react";
import { getProducts } from "../api/Products";

// Admin-managed products (/getproducts): the navbar "Product" menu, the home
// page's Bizpole Suite and the footer all read the same list, loaded once per
// page session.

const toBase64 = (bytes) => {
  let s = "";
  const arr = new Uint8Array(bytes);
  for (let i = 0; i < arr.byteLength; i++) s += String.fromCharCode(arr[i]);
  return window.btoa(s);
};

const normalise = (p) => {
  const name = p.name || p.ProductName || "";
  return {
    id: p.id || p.ProductID || name,
    name,
    desc: p.description || p.Description || "",
    // Same Journl override the products page used.
    link: /journl/i.test(name) ? "https://www.getjournl.com/" : p.url || p.link || p.product_url || p.ProductUrl || "",
    icon: Array.isArray(p.icon_url?.data) ? `data:image/png;base64,${toBase64(p.icon_url.data)}` : p.image || "",
  };
};

let cache = null;
let pending = null;

const load = () => {
  if (cache) return Promise.resolve(cache);
  if (!pending) {
    pending = getProducts()
      .then((data) => {
        cache = (data?.products || data || []).map(normalise).filter((p) => p.name);
        return cache;
      })
      .finally(() => { pending = null; });
  }
  return pending;
};

export const useProducts = (enabled = true) => {
  const [state, setState] = useState(cache ? { items: cache, loading: false } : { items: [], loading: true });
  useEffect(() => {
    if (!enabled || cache) return;
    let alive = true;
    load()
      .then((items) => alive && setState({ items, loading: false }))
      .catch(() => alive && setState({ items: [], loading: false }));
    return () => { alive = false; };
  }, [enabled]);
  return state;
};

// Link of the first product whose name matches `pattern`, or "".
export const productLink = (items, pattern) => items.find((p) => pattern.test(p.name))?.link || "";
