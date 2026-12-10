document.addEventListener('DOMContentLoaded', async() => {
    const toggleButton = document.getElementById('toggleButton');
    const hiddenCheckbox = document.getElementById('hiddenCheckbox');
    const gestureList = document.getElementById('gestureList');
    const hiddenPermission = document.getElementById('hiddenPermission');
    const allowButton = document.getElementById('allowButton');
    const denyButton = document.getElementById('denyButton');

    hiddenPermission.style.display = 'none';
    
    const tab = await getActiveTab();
    const { enabledTabs } = await chrome.storage.session.get({ enabledTabs: [] });
    const { gavePermission } = await chrome.storage.local.get('gavePermission');

    toggleButton.checked = enabledTabs.includes(tab.id) && gavePermission === true;
    hiddenCheckbox.style.display = toggleButton.checked ? 'block' : 'none';
    gestureList.checked = false; // overlay state isn't remembered across popup opens
    ////////
    // EVENT LISTENERS
    ////////

    toggleButton.addEventListener('change', async () => {  
        if(toggleButton.checked) {
            const { gavePermission } = await chrome.storage.local.get('gavePermission');
            if(gavePermission) {
                await turnOn()
            } else{
                hiddenPermission.style.display = 'block';
            }
        } else{
            hiddenPermission.style.display = 'none';
            await turnOff();
        }
    })

    gestureList.addEventListener('change', async () => {
        const tab = await getActiveTab();
        chrome.tabs.sendMessage(tab.id, { type: 'gc-overlay', show: gestureList.checked });
    });

    allowButton.addEventListener('click', async () => {
        hiddenPermission.style.display = 'none';
        await chrome.storage.local.set({ gavePermission: true });
        await turnOn();
    });

    denyButton.addEventListener('click', async () => {
        hiddenPermission.style.display = 'none';
        toggleButton.checked = false;
        await chrome.storage.local.set({ gavePermission: false, extensionEnabled: false });
    });

    ////////
    // HELPER FUNCTIONS
    ///////

    async function turnOn() {
        try {
            const tab = await getActiveTab();
            await setTabEnabled(tab.id, true);
            await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["scripts/content.js"] });
            await chrome.tabs.sendMessage(tab.id, { type: 'gc-enable' });
            hiddenCheckbox.style.display = 'block';
        } catch (error) {
            console.error("Error enabling gesture control:", error);
            hiddenCheckbox.style.display = 'none';
            toggleButton.checked = false;
            const tab = await getActiveTab();
            await setTabEnabled(tab.id, false);
        }
    }

    async function turnOff() {
        hiddenCheckbox.style.display = 'none';
        gestureList.checked = false;
        const tab = await getActiveTab();
        await setTabEnabled(tab.id, false);
        try {
            await chrome.tabs.sendMessage(tab.id, { type: 'gc-disable' });
        } catch (error) {
            console.error("Error disabling gesture control:", error);
        }
    }


    async function getActiveTab() {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        return tab;
    }

    async function setTabEnabled(tabId, on) {
        const { enabledTabs } = await chrome.storage.session.get({ enabledTabs: [] });
        const set = new Set(enabledTabs);
        on ? set.add(tabId) : set.delete(tabId);
        await chrome.storage.session.set({ enabledTabs: [...set] });
    }
})