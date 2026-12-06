const KEYS = {
  WEDDING_PIN: 'wedding_photos_pin',
  GUEST_NAME: 'wedding_photos_guest_name',
  ADMIN_PIN: 'wedding_photos_admin_pin',
};

export function getSavedWeddingPin() {
  try {
    return localStorage.getItem(KEYS.WEDDING_PIN) || '';
  } catch {
    return '';
  }
}

export function setSavedWeddingPin(pin) {
  try {
    if (pin) {
      localStorage.setItem(KEYS.WEDDING_PIN, pin);
    } else {
      localStorage.removeItem(KEYS.WEDDING_PIN);
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function getSavedGuestName() {
  try {
    return localStorage.getItem(KEYS.GUEST_NAME) || '';
  } catch {
    return '';
  }
}

export function setSavedGuestName(name) {
  try {
    if (name) {
      localStorage.setItem(KEYS.GUEST_NAME, name);
    } else {
      localStorage.removeItem(KEYS.GUEST_NAME);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getSavedAdminPin() {
  try {
    return sessionStorage.getItem(KEYS.ADMIN_PIN) || '';
  } catch {
    return '';
  }
}

export function setSavedAdminPin(pin) {
  try {
    if (pin) {
      sessionStorage.setItem(KEYS.ADMIN_PIN, pin);
    } else {
      sessionStorage.removeItem(KEYS.ADMIN_PIN);
    }
  } catch {
    // Ignore storage errors
  }
}
