export const PART_COUNT=17,MAX_DETAIL_DEPTH=2;
export const validPath=path=>Array.isArray(path)&&path.length<=MAX_DETAIL_DEPTH&&path.every(i=>Number.isInteger(i)&&i>=0&&i<PART_COUNT);
