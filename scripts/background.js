// turn off if reloaded
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo) => {
    if (changeInfo.status !== 'loading') return;
    const { enabledTabs } = await chrome.storage.session.get({ enabledTabs: [] });
    await chrome.storage.session.set({ enabledTabs: enabledTabs.filter(id => id !== tabId) });
});

// forget tabs when they close
chrome.tabs.onRemoved.addListener(async (tabId) => {
    const { enabledTabs } = await chrome.storage.session.get({ enabledTabs: [] });
    await chrome.storage.session.set({ enabledTabs: enabledTabs.filter(id => id !== tabId) });
});