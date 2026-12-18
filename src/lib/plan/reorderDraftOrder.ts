export function mergeDraftOrder(draftItemIds: readonly number[], serverItemIds: readonly number[]): number[] {
  const onServer = new Set(serverItemIds);
  const inDraft = new Set(draftItemIds);
  const merged = draftItemIds.filter((itemId) => onServer.has(itemId));
  serverItemIds.forEach((itemId, index) => {
    if (inDraft.has(itemId)) return;
    const at = index === 0 ? 0 : merged.indexOf(serverItemIds[index - 1]) + 1;
    merged.splice(at, 0, itemId);
  });
  return merged;
}
