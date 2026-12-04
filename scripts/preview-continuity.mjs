// Isolated continuity/play rehearsal; keep the normal mainline as comparison.
process.env.GRAYBOX_PREVIEW_ENTRY='genesis-world/index.html?study=continuous';
await import('./preview-genesis.mjs');
