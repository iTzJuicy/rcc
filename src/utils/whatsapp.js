export function buildWhatsAppHref(rawValue, prefillText = "") {
  const value = String(rawValue || "").trim();
  if (!value) return "";

  let baseUrl = "";
  if (/^https?:\/\//i.test(value)) {
    baseUrl = value;
  } else {
    const digits = value.replace(/[^0-9]/g, "");
    if (!digits) return "";
    baseUrl = `https://wa.me/${digits}`;
  }

  if (!prefillText) return baseUrl;

  try {
    const parsed = new URL(baseUrl);
    parsed.searchParams.set("text", prefillText);
    return parsed.toString();
  } catch {
    const separator = baseUrl.includes("?") ? "&" : "?";
    return `${baseUrl}${separator}text=${encodeURIComponent(prefillText)}`;
  }
}
