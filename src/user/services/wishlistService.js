const WISHLIST_KEY = 'shoppix-wishlist';
const GUEST_WISHLIST_KEY = 'shoppix-guest-wishlist';
const API_URL = 'http://localhost:5000/api/wishlist';

const getToken = () => localStorage.getItem('token');

const getAuthHeaders = () => {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const readStoredItems = (key) => {
  try {
    const storedItems = localStorage.getItem(key);
    const items = storedItems ? JSON.parse(storedItems) : [];
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
};

export const getWishlistItems = () => {
  if (!getToken()) {
    const merged = new Map();
    [...readStoredItems(GUEST_WISHLIST_KEY), ...readStoredItems(WISHLIST_KEY)]
      .forEach((item) => {
        const id = String(item._id || item.id || '');
        if (id) merged.set(id, item);
      });
    return [...merged.values()];
  }
  return readStoredItems(WISHLIST_KEY);
};

export const saveWishlistItems = (items) => {
  localStorage.setItem(WISHLIST_KEY, JSON.stringify(items));
  if (!getToken()) {
    localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(items));
  }
  window.dispatchEvent(new Event('shoppix-wishlist-change'));
  return items;
};

export const toggleWishlistItem = (product) => {
  const productId = String(product._id || product.id);
  const items = getWishlistItems();
  const existingIndex = items.findIndex(
    (item) => String(item._id || item.id) === productId
  );

  if (existingIndex >= 0) {
    const nextItems = items.filter((_, index) => index !== existingIndex);
    saveWishlistItems(nextItems);
    if (getToken()) {
      fetch(`${API_URL}/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ productId }),
      })
        .then((response) => response.json())
        .then((data) => {
          if (Array.isArray(data?.wishlist?.products)) {
            saveWishlistItems(data.wishlist.products);
          }
        })
        .catch(() => {});
    }
    return { added: false, items: nextItems };
  }

  const nextItems = [...items, product];
  saveWishlistItems(nextItems);
  if (getToken()) {
    fetch(`${API_URL}/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify({ productId }),
    })
      .then((response) => response.json())
      .then((data) => {
        if (Array.isArray(data?.wishlist?.products)) {
          saveWishlistItems(data.wishlist.products);
        }
      })
      .catch(() => {});
  }
  return { added: true, items: nextItems };
};

export const removeWishlistItem = (productId) => {
  const nextItems = getWishlistItems().filter(
    (item) => String(item._id || item.id) !== String(productId)
  );
  if (getToken()) {
    fetch(`${API_URL}/${productId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    })
      .then((response) => response.json())
      .then((data) => {
        if (Array.isArray(data?.wishlist?.products)) {
          saveWishlistItems(data.wishlist.products);
        }
      })
      .catch(() => {});
  }
  return saveWishlistItems(nextItems);
};

export const isProductWishlisted = (product) => {
  const productId = String(product?._id || product?.id || '');
  if (!productId) return false;
  return getWishlistItems().some(
    (item) => String(item._id || item.id) === productId
  );
};

export const syncWishlistFromBackend = async () => {
  if (!getToken()) return getWishlistItems();

  const guestItems = readStoredItems(GUEST_WISHLIST_KEY);
  let backendItems;

  try {
    const response = await fetch(API_URL, { headers: getAuthHeaders() });
    const data = await response.json();
    backendItems = Array.isArray(data?.wishlist?.products)
      ? data.wishlist.products
      : [];
  } catch {
    return getWishlistItems();
  }

  const backendIds = new Set(
    backendItems.map((item) => String(item._id || item.id))
  );

  for (const guestItem of guestItems) {
    const productId = String(guestItem._id || guestItem.id || '');
    if (!productId || backendIds.has(productId)) continue;

    try {
      const response = await fetch(`${API_URL}/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ productId }),
      });
      const data = await response.json();
      if (Array.isArray(data?.wishlist?.products)) {
        backendItems = data.wishlist.products;
        backendIds.add(productId);
      }
    } catch {
      // Keep backend wishlist items that could already be synced.
    }
  }

  saveWishlistItems(backendItems);
  localStorage.removeItem(GUEST_WISHLIST_KEY);
  window.dispatchEvent(new Event('shoppix-wishlist-change'));
  return backendItems;
};
