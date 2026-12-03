// Reuse the same local-only server and launcher; never deploy.
process.env.GRAYBOX_PREVIEW_ENTRY='genesis-entry/index.html';
await import('./preview-genesis.mjs');
