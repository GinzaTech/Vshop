// Offer IDs may identify a listing rather than its skin level. Prefer the
// existing direct lookup, then try reward IDs without assuming Rewards[0].
export function resolveSkinOffer(offer: OfferSchema, skins: ReadonlyMap<string, ValorantSkin>) {
  const lookup = (id?: string) => typeof id === "string"
    ? skins.get(id) ?? skins.get(id.trim().toLowerCase())
    : undefined;
  const direct = lookup(offer.OfferID);
  if (direct) return direct;
  for (const reward of offer.Rewards ?? []) {
    const skin = lookup(reward?.ItemID);
    if (skin) return skin;
  }
  return undefined;
}
