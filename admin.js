/**
 * LAA ADMINISTRATIVE CONTROL v2.0
 */

function validateAdminLogin() {
    const input = document.getElementById('admin-key-input').value;
    if (input === "LAA2026") {
        switchPage('admin-panel');
        renderAdminTools();
    } else {
        alert("ACCESS DENIED: INVALID CREDENTIALS");
    }
}

function addResourceLink() {
    const name = document.getElementById('res-name').value.trim();
    const link = document.getElementById('res-url').value.trim();

    if (!name || !link) return;

    APP_STATE.resources.push({ name, link });
    localStorage.setItem('laa_resources_links', JSON.stringify(APP_STATE.resources));
    
    document.getElementById('res-name').value = '';
    document.getElementById('res-url').value = '';
    renderResourceList();
    alert("Resource Published to Main Directory");
}

function renderResourceList() {
    const container = document.getElementById('public-resources');
    if (!container) return;

    container.innerHTML = APP_STATE.resources.map(r => `
        <a href="${r.link}" target="_blank" class="card" style="display:block; text-decoration:none; color:inherit; margin-bottom:15px; border-left: 10px solid var(--red);">
            <h3 style="font-weight:900;">${r.name.toUpperCase()}</h3>
            <p style="font-size:0.8rem; color:var(--red);">OPEN OFFICIAL GOOGLE DOCUMENT ➔</p>
        </a>
    `).join('');
}

function clearAllData() {
    if (confirm("DANGER: This will permanently purge the Mission History and Resource Database.")) {
        localStorage.clear();
        location.reload();
    }
}

// Initialization on Window Load
window.onload = () => {
    initDrugList();
    updateGlobalStats();
    renderMissionHistory();
    renderResourceList();
};