export function defaultPicks(item) {
  const picks = {};
  for (const g of item.variants || []) {
    if (g.required && g.options[0]) picks[g.id] = g.options[0].id;
  }
  return picks;
}

export function priceOf(item, picks) {
  let extra = 0;
  for (const g of item.variants || []) {
    const opt = g.options.find((o) => o.id === picks?.[g.id]);
    if (opt) extra += opt.price;
  }
  return item.price + extra;
}

export function variantLabel(item, picks) {
  const parts = [];
  for (const g of item.variants || []) {
    const opt = g.options.find((o) => o.id === picks?.[g.id]);
    if (opt) parts.push(opt.label);
  }
  return parts.join(" • ");
}

export function lineKey(menuId, picks, note) {
  return `${menuId}|${JSON.stringify(picks || {})}|${(note || "").trim().toLowerCase()}`;
}
