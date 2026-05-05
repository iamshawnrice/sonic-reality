export const STORAGE_KEY = 'sonicReality_v1';

export const DEFAULT_STATE = () => ({
    ringBank: 10000,
    lifetimeRings: 10000,
    unlocked: ['yourSon', 'tails', 'knuckles', 'superSonic'],
    bestTime: null,
    portraitMode: false,
    richBonusV2: true,
    campaignLevel: 0,
    galaxyClear: false,
});

export function saveState(s) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch (e) {}
}

export function loadState() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        let state = raw ? Object.assign(DEFAULT_STATE(), JSON.parse(raw)) : DEFAULT_STATE();
        if (state.campaignLevel === undefined) state.campaignLevel = 0;
        if (state.galaxyClear === undefined) state.galaxyClear = false;
        if (!state.richBonusV2) {
            state.ringBank = Math.max(state.ringBank, 10000);
            state.lifetimeRings = Math.max(state.lifetimeRings, 10000);
            state.unlocked = Array.from(new Set([...state.unlocked, 'yourSon', 'tails', 'knuckles', 'superSonic']));
            state.richBonusV2 = true;
            saveState(state);
        }
        return state;
    } catch (e) {
        return DEFAULT_STATE();
    }
}
