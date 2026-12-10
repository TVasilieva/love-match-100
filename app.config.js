/** @type {import('expo/config').ExpoConfig} */
const appJson = require('./app.json');

function parseAdminEmails() {
  const raw = process.env.EXPO_PUBLIC_ADMIN_EMAILS;
  if (!raw?.trim()) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((item) => String(item).trim().toLowerCase()).filter(Boolean);
    }
  } catch {
  }
  return raw
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

module.exports = () => ({
  ...appJson,
  expo: {
    ...appJson.expo,
    extra: {
      ...(appJson.expo.extra ?? {}),
      adminEmails: parseAdminEmails(),
      privacyUrl: process.env.EXPO_PUBLIC_PRIVACY_URL ?? '',
    },
  },
});
