/**
 * LAA PORTAL - FULL OPERATIONAL SCRIPT
 * Handles Auth, Asset Dispatch, Drug Calculations, and Admin Verification
 */

// --- 1. CONFIGURATION & STATE ---
const ADMIN_KEY = "LAA2026"; 
let currentUser = null;
let activeDispatches = 0;
let activePersonnel = 0;
let missionsAttended = 0;
let users = [];
let pncRecords = []; // Initialize before any function uses it

function saveUsers() {
    localStorage.setItem('laa_users', JSON.stringify(users));
}

function loadUsers() {
    const saved = localStorage.getItem('laa_users');
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed)) {
                // Filter out invalid entries
                users = parsed.filter(u => u && typeof u === 'object' && u.username && u.password && u.role);
                if (users.length === 0) {
                    users = [{ username: 'admin', password: 'admin', role: 'Admin' }];
                }
            } else {
                users = [{ username: 'admin', password: 'admin', role: 'Admin' }];
            }
        } catch (err) {
            console.warn('Failed to parse users list', err);
            users = [{ username: 'admin', password: 'admin', role: 'Admin' }];
        }
    } else {
        users = [{ username: 'admin', password: 'admin', role: 'Admin' }];
    }
    saveUsers();
}

let incidentReports = [
    { title: 'Test Incident', details: 'Details here', date: '2023-01-01' }
];
let tickets = [];
let announcements = [];
let shiftLog = [];

loadUsers();
loadTickets();
loadAnnouncements();
loadPncRecords();

function loadAnnouncements() {
    const raw = localStorage.getItem('laa_announcements');
    if (!raw) {
        announcements = [];
        return;
    }
    try {
        const parsed = JSON.parse(raw);
        announcements = Array.isArray(parsed) ? parsed : [];
    } catch {
        announcements = [];
    }
}

function saveAnnouncements() {
    localStorage.setItem('laa_announcements', JSON.stringify(announcements));
}

function loadTickets() {
    const raw = localStorage.getItem('laa_tickets');
    if (!raw) {
        tickets = [];
        return;
    }
    try {
        const parsed = JSON.parse(raw);
        tickets = Array.isArray(parsed) ? parsed : [];
    } catch {
        tickets = [];
    }
}

function saveTickets() {
    localStorage.setItem('laa_tickets', JSON.stringify(tickets));
}

function loadPncRecords() {
    const raw = localStorage.getItem('laa_pnc_records');
    if (!raw) {
        pncRecords = [];
        return;
    }
    try {
        const parsed = JSON.parse(raw);
        pncRecords = Array.isArray(parsed) ? parsed : [];
    } catch {
        pncRecords = [];
    }
}

function savePncRecords() {
    localStorage.setItem('laa_pnc_records', JSON.stringify(pncRecords));
}

function loadRememberedUser() {
    const saved = localStorage.getItem('laa_user') || localStorage.getItem('laa_logged_in_user');
    if (saved) {
        try {
            const user = JSON.parse(saved);
            const registered = users.find(u => u && u.username === user.username && u.role === user.role);
            if (registered) {
                currentUser = registered.username;
                document.getElementById('topbar-user').innerText = currentUser;
                document.getElementById('topbar-role').innerText = registered.role.toUpperCase();
                document.getElementById('auth-layer').style.display = 'none';
                document.getElementById('portal-main').style.display = 'block';
                loadTickets();
                loadAnnouncements();
                updateHomeStats();
                updateTicketsList();
                updateAdminLists();
                navTo('home');
            }
        } catch (err) {
            console.warn('Remembered user parse failed', err);
            localStorage.removeItem('laa_user');
            localStorage.removeItem('laa_logged_in_user');
        }
    }
}

function showPortal() {
    const authLayer = document.getElementById('auth-layer');
    const portalMain = document.getElementById('portal-main');

    if (authLayer) authLayer.style.display = 'none';
    if (portalMain) portalMain.style.display = 'block';

    if (currentUser) {
        const user = users.find(u => u && u.username.toLowerCase() === currentUser.toLowerCase());
        const nameDisplay = document.getElementById('topbar-user');
        const roleDisplay = document.getElementById('topbar-role');

        if (nameDisplay) nameDisplay.innerText = currentUser.toUpperCase();
        if (roleDisplay) roleDisplay.innerText = user && user.role ? user.role.toUpperCase() : 'USER';
    }

    // Ensure these are button semantics (avoids browser form submit behavior)
    document.querySelectorAll('.nav-menu button').forEach(btn => btn.type = 'button');

    navTo('home');
}

// Home page initialization
window.addEventListener('load', () => {
    loadRememberedUser();
    updateShiftTime();
});

function navTo(pageId) {
    const allPages = [
        'page-home', 'page-pru', 'page-dispatch', 'page-duty', 
        'page-tickets', 'page-chat', 'page-gallery', 'page-baglogs', 
        'page-pncdatabase', 'page-about', 'page-people', 'page-ourpnc', 
        'page-impact', 'page-incidents', 'page-admin'
    ];
    
    // 1. Hide all pages
    allPages.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.classList.remove('active');
            el.style.display = 'none';
        }
    });

    // 2. Clear ALL button highlights
    document.querySelectorAll('.nav-links button').forEach(btn => {
        btn.classList.remove('active');
        btn.style.backgroundColor = ""; // Reset inline styles if any
        btn.style.color = "";
    });

    // 3. Highlight the correct button
    // This looks for any button where the onclick contains the pageId string
    const navButtons = document.querySelectorAll('.nav-links button');
    navButtons.forEach(btn => {
        const clickHandler = btn.getAttribute('onclick') || "";
        if (clickHandler.includes(`'${pageId}'`) || clickHandler.includes(`"${pageId}"`)) {
            btn.classList.add('active');
        }
    });

    // 4. Admin Logic
    if (pageId === 'admin') {
        const user = users.find(u => u.username === currentUser);
        if (user && (user.role.toLowerCase() === 'admin' || user.role.toLowerCase() === 'paramedic')) {
            const adminPage = document.getElementById('page-admin');
            if (adminPage) {
                adminPage.classList.add('active');
                adminPage.style.display = 'flex';
            }
            if (typeof updateAdminLists === 'function') updateAdminLists();
            return;
        }
        document.getElementById('admin-modal').style.display = 'flex';
        pageId = 'home'; // Redirect to home if not admin
    }

    // 5. Show Target Page
    const targetPage = document.getElementById(`page-${pageId}`);
    if (targetPage) {
        targetPage.classList.add('active');
        targetPage.style.display = 'flex';
    }

    // 6. Run updates
    if (pageId === 'people' && typeof updatePeopleList === 'function') updatePeopleList();
    if (pageId === 'home' && typeof updateHomeStats === 'function') updateHomeStats();
    if (pageId === 'tickets' && typeof updateTicketsList === 'function') updateTicketsList();
}

function deleteTicket(ticketId, btnElement) {
    // 1. Visual Kill: Delete the closest container immediately
    if (btnElement) {
        const ticketElement = btnElement.closest('.admin-ticket-item') || 
                              btnElement.closest('.ticket-card') || 
                              btnElement.closest('tr');
        if (ticketElement) {
            ticketElement.style.transition = '0.3s';
            ticketElement.style.opacity = '0';
            setTimeout(() => ticketElement.remove(), 300);
        }
    }

    // 2. Data Kill: Remove from the tickets array
    if (typeof tickets !== 'undefined') {
        tickets = tickets.filter(t => String(t.id) !== String(ticketId));
    }

    // 3. UI Refresh: Force the admin list to re-draw without the deleted data
    if (typeof updateAdminLists === 'function') {
        updateAdminLists();
    }
    
    console.log(`Force-cleared ticket: ${ticketId}`);
}


// --- 3. AUTHENTICATION ---
function handleLogin() {
    const userInp = document.getElementById('log-u').value.trim();
    const passInp = document.getElementById('log-p').value.trim();

    if (!userInp || !passInp) {
        showToast("Please enter both username and password", "error");
        return;
    }

    // Ensure users is an array
    if (!Array.isArray(users)) {
        users = [{ username: 'admin', password: 'admin', role: 'Admin' }];
        saveUsers();
    }

    const user = users.find(u => u && u.username && u.username.toLowerCase() === userInp.toLowerCase() && u.password === passInp);
    if (!user) {
        showToast("Credentials not found", "error");
        return;
    }

    const remember = document.getElementById('remember-me').checked;
    const userState = { username: user.username, role: user.role };

    if (remember) {
        localStorage.setItem('laa_user', JSON.stringify(userState));
        localStorage.setItem('laa_logged_in_user', JSON.stringify(userState));
    } else {
        localStorage.removeItem('laa_user');
        localStorage.setItem('laa_logged_in_user', JSON.stringify(userState));
    }

    // Success State
    currentUser = user.username;
    document.getElementById('topbar-user').innerText = currentUser;
    document.getElementById('topbar-role').innerText = user.role.toUpperCase();
    
    // UI Transition
    document.getElementById('auth-layer').style.display = 'none';
    document.getElementById('portal-main').style.display = 'block';
    
    showToast(`Logged in as ${currentUser}`, "success");
    if (user.role.toLowerCase() === 'admin' || user.role.toLowerCase() === 'paramedic') {
        updateAdminLists();
    }
    navTo('home');
}

function handleRegister() {
    const username = document.getElementById('reg-u').value.trim();
    const password = document.getElementById('reg-p').value.trim();
    const role = document.getElementById('reg-role').value;

    if (!username || !password) {
        showToast("Please enter username and password", "error");
        return;
    }

    if (!['Paramedic','Doctor'].includes(role)) {
        showToast("Role must be Paramedic or Doctor", "error");
        return;
    }

    if (users.find(u => u && u.username && u.username.toLowerCase() === username.toLowerCase())) {
        showToast("Username already exists", "error");
        return;
    }

    users.push({ username, password, role });
    saveUsers();
    showToast("Registration successful. Please sign in.", "success");

    logToDiscord('SIGNUP', 'New Registration', [
        { name: 'Username', value: username },
        { name: 'Role', value: role }
    ]);

    swapAuth(false);
    document.getElementById('reg-u').value = '';
    document.getElementById('reg-p').value = '';
}


function handleLogout() {
    currentUser = null;
    document.getElementById('topbar-user').innerText = 'GUEST';
    document.getElementById('topbar-role').innerText = 'VISITOR';
    document.getElementById('portal-main').style.display = 'none';
    document.getElementById('auth-layer').style.display = 'flex';
    swapAuth(false);
    showToast('Logged out', 'success');
}

function swapAuth(isRegistering) {
    const loginForm = document.getElementById('login-form');
    const regForm = document.getElementById('reg-form');

    if (isRegistering) {
        loginForm.style.display = 'none';
        regForm.style.display = 'block';
    } else {
        loginForm.style.display = 'block';
        regForm.style.display = 'none';
    }
}

// --- 4. ADMIN SYSTEM ---
function verifyAdmin() {
    const enteredPass = document.getElementById('admin-pass').value;
    const user = users.find(u => u.username === currentUser);

    if (!currentUser || !user || user.role.toLowerCase() !== 'admin') {
        showToast("Admin role required", "error");
        document.getElementById('admin-modal').style.display = 'none';
        return;
    }

    if (enteredPass === ADMIN_KEY) {
        document.getElementById('admin-modal').style.display = 'none';
        
        // Force navigate to admin page
        const pages = document.querySelectorAll('.portal-page');
        pages.forEach(p => p.classList.remove('active'));
        document.getElementById('page-admin').classList.add('active');
        
        showToast("Admin access authorized", "success");
    } else {
        showToast("Invalid authorization key", "error");
        document.getElementById('admin-pass').value = '';
    }
}

function closeAdminModal() {
    document.getElementById('admin-modal').style.display = 'none';
    // Return to home if they cancel admin login
    navTo('home');
}

// --- 5. DISPATCH SYSTEM (ASSET FOCUSED) ---
function handleDispatch() {
    const assetSelect = document.getElementById('dispatch-asset');
    const locationInp = document.getElementById('dispatch-loc');
    const notesInp = document.getElementById('dispatch-notes');

    const asset = assetSelect.value;
    const location = locationInp.value.trim();
    const notes = notesInp.value.trim();

    if (!asset || !location) {
        showToast("Asset and Location are required for dispatch", "error");
        return;
    }

    const list = document.getElementById('active-dispatch-list');
    
    // Create Asset Entry
    const item = document.createElement('div');
    item.className = 'ticket-item';
    item.innerHTML = `
        <div>
            <strong>${asset}</strong>
            <small>STATUS: <span style="color:var(--laa-red)">EN ROUTE</span> | LOC: ${location}</small>
            <p style="font-size: 12px; margin-top: 5px; color: #777;">${notes || 'No mission notes provided.'}</p>
        </div>
        <button class="btn-action-red" onclick="removeDispatch(this)">RECALL</button>
    `;

    list.prepend(item);
    activeDispatches += 1;
    activePersonnel += 1;
    missionsAttended += 1;
    updateStats(1);
    
    showToast(`Asset ${asset} dispatched to ${location}`, "success");

    // Clear Form
    locationInp.value = '';
    notesInp.value = '';
    assetSelect.selectedIndex = 0;
}

function toggleShift() {
    const activeShift = shiftLog.find(s => s.username === currentUser && !s.clockOut);
    if (activeShift) {
        clockOutShift();
        document.getElementById('shift-toggle-btn').innerText = 'START SHIFT';
        return;
    }
    clockInShift();
    document.getElementById('shift-toggle-btn').innerText = 'END SHIFT';
}

function clockInShift() {
    const callsign = document.getElementById('shift-callsign').value.trim();
    const role = document.getElementById('shift-role').value;

    if (!callsign) {
        showToast("Please enter callsign", "error");
        return;
    }

    const existingShift = shiftLog.find(s => s.username === currentUser && !s.clockOut);
    if (existingShift) {
        showToast("Already clocked in", "error");
        return;
    }

    const shift = {
        username: currentUser,
        callsign,
        role,
        clockIn: new Date().toISOString(),
        clockOut: null
    };

    shiftLog.push(shift);
    activePersonnel += 1;
    updateStats(1);
    updateShiftTime();
    showToast(`Clocked in as ${callsign} (${role})`, "success");

    document.getElementById('shift-callsign').value = '';
    updateDutyList();
}

function clockOutShift() {
    const shift = shiftLog.find(s => s.username === currentUser && !s.clockOut);
    if (!shift) {
        showToast("You are not clocked in", "error");
        return;
    }

    shift.clockOut = new Date().toISOString();
    activePersonnel = Math.max(0, activePersonnel - 1);
    updateStats(-1);
    updateShiftTime();
    showToast("Clocked out", "success");
    updateDutyList();
}

function updateDutyList() {
    const list = document.getElementById('duty-list');
    list.innerHTML = '';
    const onDuty = shiftLog.filter(s => !s.clockOut);
    if (onDuty.length === 0) {
        list.innerHTML = '<p>No personnel on duty</p>';
    } else {
        onDuty.forEach(shift => {
            const div = document.createElement('div');
            div.className = 'duty-item';
            div.innerHTML = `<strong>${shift.callsign}</strong> - ${shift.role} (${shift.username})`;
            list.appendChild(div);
        });
    }
}

function updateStats(amt) {
    activeDispatches += amt;
    if (activeDispatches < 0) activeDispatches = 0;
    if (activePersonnel < 0) activePersonnel = 0;
    if (missionsAttended < 0) missionsAttended = 0;

    document.getElementById('stat-dispatches').innerText = activeDispatches;
    // Show actual user count from people list
    document.getElementById('stat-personnel').innerText = users.length;
    document.getElementById('stat-missions').innerText = missionsAttended;
}

function updateHomeStats() {
    // These IDs must match your HTML exactly
    const userCountEl = document.getElementById('home-user-count');
    if (userCountEl) userCountEl.innerText = users.length;

    const ticketCountEl = document.getElementById('home-ticket-count');
    if (ticketCountEl) {
        const openCount = tickets.filter(t => t.status === 'Open').length;
        ticketCountEl.innerText = openCount;
    }

    renderAnnouncements();
}

function renderAnnouncements() {
    const list = document.getElementById('announcement-list');
    if (!list) return;

    if (announcements.length === 0) {
        list.innerHTML = '<p style="color:#666; padding:10px;">No announcements yet.</p>';
        return;
    }

    list.innerHTML = announcements
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .map(a => `
            <div style="border: 1px solid #ddd; border-radius: 5px; padding: 10px; margin-bottom: 8px; background: #fff; position: relative;">
                <strong>${a.title}</strong>
                <small style="display:block; color:#888; font-size:12px; margin-bottom:4px;">Posted by ${a.createdBy} at ${new Date(a.createdAt).toLocaleString()}</small>
                <p style="font-size:13px; margin:0;">${a.message}</p>
                <button class="btn-action" style="position:absolute; top:8px; right:8px;" onclick="deleteAnnouncement('${a.id}')">DELETE</button>
            </div>
        `).join('');
}

function deleteAnnouncement(id) {
    const idx = announcements.findIndex(a => a.id === id);
    if (idx === -1) return;

    if (!confirm('Delete this announcement?')) return;

    announcements.splice(idx, 1);
    saveAnnouncements();
    renderAnnouncements();
    showToast('Announcement deleted', 'info');
}

function submitAnnouncement() {
    const title = document.getElementById('announcement-title').value.trim();
    const message = document.getElementById('announcement-message').value.trim();

    if (!title || !message) {
        showToast('Title and message required', 'error');
        return;
    }

    if (!currentUser) {
        showToast('You must be signed in as admin to post announcements', 'error');
        return;
    }

    const user = users.find(u => u.username === currentUser);
    if (!user || user.role.toLowerCase() !== 'admin') {
        showToast('Only admins can post announcements', 'error');
        return;
    }

    announcements.push({
        id: 'ANN-' + Date.now(),
        title,
        message,
        createdBy: currentUser,
        createdAt: new Date().toISOString()
    });
    saveAnnouncements();

    document.getElementById('announcement-title').value = '';
    document.getElementById('announcement-message').value = '';

    showToast('Announcement posted', 'success');
    renderAnnouncements();
    logToDiscord('ADMIN', 'Announcement Posted', [
        { name: 'Title', value: title },
        { name: 'Posted By', value: currentUser }
    ]);
}

function renderMemberManagement() {
    const container = document.getElementById('admin-users-list');
    if (!container) return;

    const users = JSON.parse(localStorage.getItem('laa_users')) || [];
    
    if (users.length === 0) {
        container.innerHTML = "<p style='color:#666; padding:20px;'>No users found.</p>";
        return;
    }

    container.innerHTML = `
        <table style="width:100%; border-collapse: collapse; margin-top: 15px; background: white; border-radius: 8px; overflow: hidden;">
            <thead style="background: #f8f8f8; border-bottom: 2px solid var(--laa-red);">
                <tr>
                    <th style="padding: 12px; text-align: left; font-size: 11px;">USERNAME</th>
                    <th style="padding: 12px; text-align: left; font-size: 11px;">ROLE</th>
                    <th style="padding: 12px; text-align: right; font-size: 11px;">ACTIONS</th>
                </tr>
            </thead>
            <tbody>
                ${users.map(u => `
                    <tr style="border-bottom: 1px solid #eee;">
                        <td style="padding: 12px; font-weight: 700; font-size: 13px;">${u.username}</td>
                        <td style="padding: 12px;"><span class="topbar-chip" style="background: #eee; color: #333;">${u.role}</span></td>
                        <td style="padding: 12px; text-align: right;">
                            <button onclick="deleteUser('${u.username}')" class="btn-action-red" style="padding: 4px 8px;">REMOVE</button>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

function deleteUser(username) {
    if (confirm(`Remove ${username} from the portal?`)) {
        let users = JSON.parse(localStorage.getItem('laa_users')) || [];
        users = users.filter(u => u.username !== username);
        localStorage.setItem('laa_users', JSON.stringify(users));
        renderMemberManagement(); // Refresh the table
    }
}

function deleteUser(username) {
    if (!confirm(`Are you sure you want to delete ${username}?`)) return;
    
    let users = JSON.parse(localStorage.getItem('laa_users')) || [];
    users = users.filter(u => u.username !== username);
    localStorage.setItem('laa_users', JSON.stringify(users));
    
    showToast(`User ${username} deleted.`, "info");
    renderMemberManagement(); // Refresh the list
}

function removeDispatch(button) {
    const target = button.closest('.ticket-item');
    if (target) target.remove();
    activePersonnel = Math.max(0, activePersonnel - 1);
    updateStats(-1);
    showToast('Dispatch recalled', 'info');
}

// --- 6. CLINICAL TOOLS ---
function calculateDrug() {
    const weight = parseFloat(document.getElementById('calc-weight').value);
    const drug = document.getElementById('calc-drug').value;
    const resultDisplay = document.getElementById('calc-result');

    if (!weight || !drug) {
        showToast("Input weight and medication", "error");
        return;
    }

    let dose = 0;
    let unit = "mg";

    switch (drug) {
        case 'fentanyl':
            dose = weight * 1; // 1 mcg/kg
            unit = "mcg";
            break;
        case 'ketamine_analgesia':
            dose = weight * 0.5; // 0.5 mg/kg
            unit = "mg";
            break;
        case 'txa':
            dose = weight >= 12 ? 1000 : 15 * weight; // simplified TXA rule
            unit = "mg";
            break;
        default:
            dose = 0;
    }

    resultDisplay.innerText = `Calculated Dose: ${dose.toFixed(2)} ${unit}`;
    resultDisplay.style.color = 'var(--laa-red)';
}

// --- 7. TICKETING SYSTEM ---
function submitTicket() {
    const subject = document.getElementById('t-subject').value.trim();
    const message = document.getElementById('t-msg').value.trim();

    if (!subject || !message) {
        showToast("Please complete the ticket form", "error");
        return;
    }

    const ticketId = 'TKT-' + Date.now();
    const ticket = {
        id: ticketId,
        subject,
        author: currentUser || 'Guest',
        date: new Date().toISOString(),
        status: 'Open',
        messages: [{
            sender: currentUser || 'Guest',
            text: message,
            timestamp: new Date().toISOString()
        }]
    };

    tickets.push(ticket);
    saveTickets();
    showToast("Support ticket submitted", "success");

    logToDiscord('TICKET', 'New Support Ticket', [
        { name: 'Ticket ID', value: ticketId },
        { name: 'User', value: ticket.author },
        { name: 'Subject', value: subject }
    ]);

    document.getElementById('t-subject').value = '';
    document.getElementById('t-msg').value = '';
    updateTicketsList();
}

function updateTicketsList() {
    const list = document.getElementById('ticket-list');
    list.innerHTML = '';

    if (!currentUser) {
        list.innerHTML = '<p style="color:#666; padding:12px;">Please sign in to see your active tickets.</p>';
        return;
    }

    const currentUsername = typeof currentUser === 'string' ? currentUser : (currentUser && currentUser.username ? currentUser.username : '');
    if (!currentUsername) {
        list.innerHTML = '<p style="color:#666; padding:12px;">Please sign in to see your active tickets.</p>';
        return;
    }

    if (!Array.isArray(tickets)) {
        tickets = [];
    }

    const userTickets = tickets.filter(t => t && t.author && t.author.toLowerCase() === currentUsername.toLowerCase());
    if (userTickets.length === 0) {
        list.innerHTML = '<p style="color:#666; padding:12px;">No active tickets found.</p>';
        return;
    }

    userTickets.forEach(ticket => {
        const div = document.createElement('div');
        div.className = 'ticket-item';
        const hasMsgs = Array.isArray(ticket.messages) && ticket.messages.length > 0;
        const lastMsg = hasMsgs ? ticket.messages[ticket.messages.length - 1] : { text: 'No messages yet' };
        const isClosed = ticket.status === 'Closed';
        const buttonHTML = isClosed ? 
            `<button class="btn-action" disabled style="opacity: 0.5;">CLOSED</button>` :
            `<button class="btn-submit-red" onclick="openTicketChat('${ticket.id}')" style="margin-top:8px;">OPEN CHAT</button>`;
        
        div.innerHTML = `
            <div style="${isClosed ? 'opacity: 0.7;' : ''}">
                <strong>${ticket.subject}</strong>
                <small>ID: ${ticket.id} | Status: <span style="color: ${isClosed ? '#999' : 'var(--laa-red)'};">${ticket.status}</span></small>
                <p style="font-size:12px; margin:5px 0 0 0; color:#666;">${lastMsg.text.substring(0, 60)}...</p>
                ${buttonHTML}
            </div>
        `;
        list.appendChild(div);
    });
}

function openTicketChat(ticketId) {
    const ticket = tickets.find(t => t.id === ticketId);
    if (!ticket) return;
    
    document.getElementById('chat-ticket-id').innerText = ticketId;
    displayTicketMessages(ticket);
    navTo('chat');
}

function displayTicketMessages(ticket) {
    const msgDiv = document.getElementById('ticket-chat-messages');
    msgDiv.innerHTML = '';
    ticket.messages.forEach(msg => {
        const msgEl = document.createElement('div');
        msgEl.style.cssText = 'margin-bottom:10px; padding:10px; background:#fff; border-radius:4px; border-left:3px solid var(--laa-red);';
        msgEl.innerHTML = `<strong>${msg.sender}</strong><small style="display:block; color:#999; font-size:11px;">${new Date(msg.timestamp).toLocaleString()}</small><p style="margin:5px 0 0 0;">${msg.text}</p>`;
        msgDiv.appendChild(msgEl);
    });
    msgDiv.scrollTop = msgDiv.scrollHeight;
    document.getElementById('ticket-reply-msg').value = '';
}

function sendTicketReply() {
    const ticketId = document.getElementById('chat-ticket-id').innerText;
    const replyText = document.getElementById('ticket-reply-msg').value.trim();
    
    if (!replyText) {
        showToast("Reply cannot be empty", "error");
        return;
    }
    
    const ticket = tickets.find(t => t.id === ticketId);
    if (!ticket) return;
    
    ticket.messages.push({
        sender: currentUser || 'Guest',
        text: replyText,
        timestamp: new Date().toISOString()
    });
    saveTickets();
    displayTicketMessages(ticket);
    showToast("Reply sent", "success");

    logToDiscord('TICKET', 'Ticket Reply Added', [
        { name: 'Ticket ID', value: ticketId },
        { name: 'Sender', value: currentUser || 'Guest' },
        { name: 'Snippet', value: replyText.substring(0, 80) }
    ]);
}

function closeTicket(ticketId) {
    const ticket = tickets.find(t => t.id === ticketId);
    if (!ticket) return;
    
    ticket.status = 'Closed';
    ticket.messages.push({
        sender: 'System',
        text: `Ticket closed by ${currentUser}`,
        timestamp: new Date().toISOString()
    });
    
    showToast("Ticket closed", "success");
    updateTicketsList();
    updateAdminLists();
    
    logToDiscord('TICKET', 'Ticket Closed', [
        { name: 'Ticket ID', value: ticketId },
        { name: 'Closed By', value: currentUser },
        { name: 'Subject', value: ticket.subject }
    ]);
}

function updateTicketStatus(ticketId) {
    const select = document.getElementById(`ticket-status-${ticketId}`);
    if (!select) return;

    const newStatus = select.value;
    const ticket = tickets.find(t => t.id === ticketId);
    if (!ticket) return;

    const oldStatus = ticket.status;
    ticket.status = newStatus;
    saveTickets();

    showToast(`Ticket status updated to ${newStatus}`, "success");
    updateTicketsList();
    updateAdminLists();

    logToDiscord('TICKET', 'Ticket Status Updated', [
        { name: 'Ticket ID', value: ticketId },
        { name: 'Old Status', value: oldStatus },
        { name: 'New Status', value: newStatus },
        { name: 'Updated By', value: currentUser }
    ]);
}

// --- 8. GALLERY SYSTEM ---
function addGalleryItem() {
    const url = document.getElementById('gal-url').value.trim();
    const caption = document.getElementById('gal-cap').value.trim();

    if (!url) {
        showToast("Please provide an image URL", "error");
        return;
    }

    const grid = document.getElementById('gallery-grid');
    const card = document.createElement('div');
    card.className = 'gallery-card';
    card.innerHTML = `
        <img src="${url}" alt="Gallery Image" onerror="this.src='https://via.placeholder.com/400x250?text=Invalid+Image+URL'">
        <div class="gallery-info">${caption || 'LAA MISSION PHOTO'}</div>
    `;

    grid.prepend(card);
    showToast("Media added to gallery", "success");

    document.getElementById('gal-url').value = '';
    document.getElementById('gal-cap').value = '';
}

// --- 9. UTILITIES ---
function showToast(message, type) {
    const container = document.getElementById('toast');
    container.innerText = message;
    container.className = `toast toast-${type}`;
    container.style.display = 'block';
    
    // Clear existing timeout if user clicks fast
    if (window.toastTimeout) clearTimeout(window.toastTimeout);
    
    window.toastTimeout = setTimeout(() => {
        container.style.display = 'none';
    }, 4000);
}

// --- 10. PNC DATABASE ---
function submitPNCRecord() {
    const name = document.getElementById('pnc-name').value.trim();
    const medical = document.getElementById('pnc-medical').value.trim();
    const code = document.getElementById('pnc-code').value.trim();

    if (!name || !medical || !code) {
        showToast("All fields required", "error");
        return;
    }

    pncRecords.push({ name, medical, code, status: 'Pending', submittedBy: currentUser || 'Guest' });
    savePncRecords();
    showToast("PNC record submitted for admin approval", "success");

    document.getElementById('pnc-name').value = '';
    document.getElementById('pnc-medical').value = '';
    document.getElementById('pnc-code').value = '';
    updateOurPNCList();
    updateAdminLists();

    logToDiscord('PNC', 'PNC update submitted', [
        { name: 'Submitted By', value: currentUser || 'Guest' },
        { name: 'Patient', value: name },
        { name: 'Code', value: code }
    ]);
}

function addAdminPncRecord() {
    const name = document.getElementById('admin-pnc-name').value.trim();
    const medical = document.getElementById('admin-pnc-medical').value.trim();
    const code = document.getElementById('admin-pnc-code').value.trim();

    if (!name || !medical || !code) {
        showToast('All fields required', 'error');
        return;
    }

    const existing = pncRecords.find(r => r.code === code);
    if (existing) {
        showToast('Code already exists', 'error');
        return;
    }

    pncRecords.push({ name, medical, code, status: 'Approved', submittedBy: currentUser || 'Admin' });
    savePncRecords();

    document.getElementById('admin-pnc-name').value = '';
    document.getElementById('admin-pnc-medical').value = '';
    document.getElementById('admin-pnc-code').value = '';

    showToast('PNC record added to database', 'success');
    updateOurPNCList();
    updateAdminLists();

    logToDiscord('ADMIN', 'Admin PNC record added', [
        { name: 'Added By', value: currentUser || 'Admin' },
        { name: 'Name', value: name },
        { name: 'Code', value: code }
    ]);
}


function searchPNC() {
    const searchName = document.getElementById('pnc-search-name').value.trim().toLowerCase();
    const searchCode = document.getElementById('pnc-search-code').value.trim();
    const resultsDiv = document.getElementById('pnc-results');
    const listDiv = document.getElementById('pnc-list');

    if (!searchName && !searchCode) {
        resultsDiv.style.display = 'none';
        return;
    }

    const matches = pncRecords.filter(record => {
        const nameMatch = record.name.toLowerCase().includes(searchName);
        const codeMatch = searchCode ? record.code === searchCode : true;
        return nameMatch && codeMatch;
    });

    listDiv.innerHTML = '';
    if (matches.length === 0) {
        listDiv.innerHTML = '<p>No records found.</p>';
    } else {
        matches.forEach(record => {
            const item = document.createElement('div');
            item.className = 'pru-item';
            item.innerHTML = `
                <div>
                    <strong>${record.name}</strong><br>
                    <small>Medical History: ${record.medical}</small>
                </div>
            `;
            listDiv.appendChild(item);
        });
    }

    resultsDiv.style.display = 'block';
}

function updateOurPNCList() {
    const list = document.getElementById('ourpnc-list');
    list.innerHTML = '';
    pncRecords.filter(r => r.status === 'Approved').forEach(record => {
        const div = document.createElement('div');
        div.className = 'pru-item';
        div.innerHTML = `<strong>${record.name}</strong> - Code: ${record.code}<br><small>${record.medical}</small>`;
        list.appendChild(div);
    });
}

function deletePNCRecord(idx) {
    const user = users.find(u => u.username === currentUser);
    if (!user || user.role.toLowerCase() !== 'admin') {
        showToast('Only admins can delete PNC records', 'error');
        return;
    }
    pncRecords.splice(idx, 1);
    savePncRecords();
    updateAdminLists();
    updateOurPNCList();
    showToast('PNC record deleted', 'success');
}

function approvePNCRecord(idx) {
    const user = users.find(u => u.username === currentUser);
    if (!user || user.role.toLowerCase() !== 'admin') {
        showToast('Only admins can approve PNC records', 'error');
        return;
    }
    pncRecords[idx].status = 'Approved';
    savePncRecords();
    updateAdminLists();
    updateOurPNCList();
    showToast('PNC record approved', 'success');
}

function rejectPNCRecord(idx) {
    const user = users.find(u => u.username === currentUser);
    if (!user || user.role.toLowerCase() !== 'admin') {
        showToast('Only admins can reject PNC records', 'error');
        return;
    }
    pncRecords[idx].status = 'Rejected';
    savePncRecords();
    updateAdminLists();
    updateOurPNCList();
    showToast('PNC record rejected', 'info');
}

function updateTicketStatus(ticketId) {
    const select = document.getElementById(`ticket-status-${ticketId}`);
    if (!select) return;
    const newStatus = select.value;
    const ticket = tickets.find(t => t.id === ticketId);
    if (!ticket) return;

    ticket.status = newStatus;
    showToast(`Ticket ${ticketId} status updated to ${newStatus}`, 'success');
    updateAdminLists();
}

function updatePeopleList() {
    const list = document.getElementById('people-list');
    list.innerHTML = '';
    users.forEach(user => {
        const div = document.createElement('div');
        div.className = 'user-item';
        div.innerHTML = `<strong>${user.username}</strong> - ${user.role}`;
        list.appendChild(div);
    });

    // Keep home personnel count synced with people list
    updateStats(0);
    updateHomeStats();
}

function submitIncidentReport() {
    const title = document.getElementById('incident-title').value.trim();
    const details = document.getElementById('incident-details').value.trim();

    if (!title || !details) {
        showToast("Fill all fields", "error");
        return;
    }

    incidentReports.push({ title, details, date: new Date().toISOString() });
    showToast("Incident report submitted", "success");

    document.getElementById('incident-title').value = '';
    document.getElementById('incident-details').value = '';

    updateIncidentsList();
    updateAdminLists();

    logToDiscord('ADMIN', 'Incident Report Submitted', [
        { name: 'Title', value: title },
        { name: 'Submitted By', value: currentUser || 'Guest' }
    ]);
}

function updateAdminLists() {
    // Users
    const usersList = document.getElementById('admin-users-list');
    usersList.innerHTML = '';
    users.forEach(user => {
        const div = document.createElement('div');
        div.className = 'admin-item';
        const roleSelect = `<select id="role-${user.username}" ${user.username === 'admin' ? 'disabled' : ''}>
            <option value="Paramedic" ${user.role === 'Paramedic' ? 'selected' : ''}>Paramedic</option>
            <option value="Doctor" ${user.role === 'Doctor' ? 'selected' : ''}>Doctor</option>
            <option value="Admin" ${user.role === 'Admin' ? 'selected' : ''}>Admin</option>
        </select>`;
        const roleBtn = user.username === 'admin' ? '' : `<button class="btn-action" onclick="changeUserRole('${user.username}')">Update Role</button>`;
        const passBtn = user.username === 'admin' ? '' : `<input type="password" id="pw-${user.username}" placeholder="New password" style="margin-left:10px; padding:4px 8px; width:120px;" /><button class="btn-action" onclick="changeUserPassword('${user.username}')" style="margin-left:8px;">Change PW</button>`;
        div.innerHTML = `<strong>${user.username}</strong> - ${user.role}<br>${roleSelect} ${roleBtn}${passBtn}`;
        usersList.appendChild(div);
    });

    // PNC Records for Admin (approval required)
    const pruList = document.getElementById('admin-pru-list');
    pruList.innerHTML = '';
    pncRecords.forEach((record, idx) => {
        const div = document.createElement('div');
        div.className = 'admin-item';
        const controls = [];
        if (record.status === 'Pending') {
            controls.push(`<button class="btn-submit-red" onclick="approvePNCRecord(${idx})">Approve</button>`);
            controls.push(`<button class="btn-action" onclick="rejectPNCRecord(${idx})">Reject</button>`);
        }
        controls.push(`<button class="btn-action" onclick="deletePNCRecord(${idx})">Delete</button>`);

        div.innerHTML = `<strong>${record.name}</strong> - Code: ${record.code}<br><small>${record.medical}</small><br><small>Status: ${record.status}</small><br>${controls.join(' ')}`;
        pruList.appendChild(div);
    });

    // Incidents
    const incidentsList = document.getElementById('admin-incidents-list');
    incidentsList.innerHTML = '';
    incidentReports.forEach(report => {
        const div = document.createElement('div');
        div.className = 'admin-item';
        div.innerHTML = `<strong>${report.title}</strong><br>${report.details}<br><small>${report.date}</small>`;
        incidentsList.appendChild(div);
    });

    // Tickets - Show all tickets for admin management
    const ticketsList = document.getElementById('admin-tickets-list');
    if (ticketsList) {
        ticketsList.innerHTML = '';
        tickets.forEach(ticket => {
            const div = document.createElement('div');
            div.className = 'admin-item';
            const statusSelect = `<select id="ticket-status-${ticket.id}">
                <option value="Open" ${ticket.status === 'Open' ? 'selected' : ''}>Open</option>
                <option value="In Progress" ${ticket.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
                <option value="Resolved" ${ticket.status === 'Resolved' ? 'selected' : ''}>Resolved</option>
                <option value="Closed" ${ticket.status === 'Closed' ? 'selected' : ''}>Closed</option>
            </select>`;
            const closeBtn = ticket.status !== 'Closed' ? `<button class="btn-action-red" onclick="closeTicket('${ticket.id}')">CLOSE TICKET</button>` : '';
            const deleteBtn = `<button class="btn-action-red" onclick="deleteTicket('${ticket.id}', this)" style="margin-left:8px;">DELETE TICKET</button>`;
            div.innerHTML = `<strong>${ticket.subject}</strong> (${ticket.id}) by ${ticket.author}<br>${statusSelect} <button class="btn-action" onclick="updateTicketStatus('${ticket.id}')">Update Status</button> <button class="btn-submit-red" onclick="openAdminTicketChat('${ticket.id}')">OPEN CHAT</button> ${closeBtn}${deleteBtn}`;
            ticketsList.appendChild(div);
        });
    }
}

function changeUserRole(username) {
    const select = document.getElementById(`role-${username}`);
    if (!select) return;
    const newRole = select.value;
    const user = users.find(u => u.username === username);
    if (!user) return;

    if (!['Paramedic','Doctor','Admin'].includes(newRole)) {
        showToast('Invalid role', 'error');
        return;
    }

    user.role = newRole;
    showToast(`${username} role updated to ${newRole}`, 'success');
    updatePeopleList();
    updateAdminLists();
}

function changeUserPassword(username) {
    const currentUserObj = users.find(u => u.username === currentUser);
    if (!currentUserObj || currentUserObj.role.toLowerCase() !== 'admin') {
        showToast('Only admins can change passwords', 'error');
        return;
    }

    const input = document.getElementById(`pw-${username}`);
    if (!input) return;

    const newPassword = input.value.trim();
    if (!newPassword) {
        showToast('Enter new password', 'error');
        return;
    }

    const user = users.find(u => u.username === username);
    if (!user) {
        showToast('User not found', 'error');
        return;
    }

    user.password = newPassword;
    input.value = '';
    showToast(`${username}'s password updated`, 'success');
}


function submitBagLog() {
    const title = document.getElementById('bag-title').value.trim();
    const details = document.getElementById('bag-details').value.trim();

    if (!title || !details) {
        showToast("Fill all fields", "error");
        return;
    }

    // Send to webhook
    logToDiscord('BAG_LOG', title, [{ name: 'Details', value: details }]);

    showToast("Bag log submitted", "success");

    document.getElementById('bag-title').value = '';
    document.getElementById('bag-details').value = '';
}

function updateIncidentsList() {
    const list = document.getElementById('incidents-list');
    list.innerHTML = '';
    incidentReports.forEach((report, idx) => {
        const div = document.createElement('div');
        div.className = 'incident-item';
        let deleteButton = '';
        const user = users.find(u => u.username === currentUser);
        if (user && user.role.toLowerCase() === 'admin') {
            deleteButton = `<br><button class="btn-action" onclick="deleteIncident(${idx})">Delete</button>`;
        }
        div.innerHTML = `<strong>${report.title}</strong><br>${report.details}<br><small>${report.date}</small>${deleteButton}`;
        list.appendChild(div);
    });
}

function deleteIncident(idx) {
    const user = users.find(u => u.username === currentUser);
    if (!user || user.role.toLowerCase() !== 'admin') {
        showToast('Only admins can delete incident reports', 'error');
        return;
    }
    incidentReports.splice(idx, 1);
    updateIncidentsList();
    updateAdminLists();
    showToast('Incident report deleted', 'success');
}

// --- 10. TICKET CHAT SYSTEM (ADMIN) ---
function openAdminTicketChat(ticketId) {
    const ticket = tickets.find(t => t.id === ticketId);
    if (!ticket) return;
    
    document.getElementById('admin-chat-ticket-id').innerText = ticketId;
    displayAdminTicketMessages(ticket);
    document.getElementById('admin-ticket-chat-section').style.display = 'block';
}

function displayAdminTicketMessages(ticket) {
    const msgDiv = document.getElementById('admin-ticket-chat-messages');
    msgDiv.innerHTML = '';
    ticket.messages.forEach(msg => {
        const msgEl = document.createElement('div');
        msgEl.style.cssText = 'margin-bottom:10px; padding:10px; background:#fff; border-radius:4px; border-left:3px solid var(--laa-red);';
        msgEl.innerHTML = `<strong>${msg.sender}</strong><small style="display:block; color:#999; font-size:11px;">${new Date(msg.timestamp).toLocaleString()}</small><p style="margin:5px 0 0 0;">${msg.text}</p>`;
        msgDiv.appendChild(msgEl);
    });
    msgDiv.scrollTop = msgDiv.scrollHeight;
}

function sendAdminTicketReply() {
    const ticketId = document.getElementById('admin-chat-ticket-id').innerText;
    const replyText = document.getElementById('admin-ticket-reply-msg').value.trim();
    
    if (!replyText) {
        showToast("Reply cannot be empty", "error");
        return;
    }
    
    const ticket = tickets.find(t => t.id === ticketId);
    if (!ticket) return;
    
    ticket.messages.push({
        sender: 'Admin (' + currentUser + ')',
        text: replyText,
        timestamp: new Date().toISOString()
    });
    
    displayAdminTicketMessages(ticket);
    document.getElementById('admin-ticket-reply-msg').value = '';
    showToast("Admin reply sent", "success");
    updateAdminLists();

    logToDiscord('ADMIN', 'Admin Ticket Reply', [
        { name: 'Ticket ID', value: ticketId },
        { name: 'Admin', value: currentUser },
        { name: 'Snippet', value: replyText.substring(0, 80) }
    ]);
}

function closeAdminTicketChat() {
    document.getElementById('admin-ticket-chat-section').style.display = 'none';
    updateAdminLists();
}

function closeTicket() {
    const ticketIdEl = document.getElementById('chat-ticket-id');
    if (!ticketIdEl) {
        showToast('Unable to find ticket context', 'error');
        return;
    }

    const ticketId = ticketIdEl.innerText && ticketIdEl.innerText.trim();
    if (!ticketId || ticketId === '--' || ticketId.toLowerCase() === 'undefined') {
        showToast('No ticket selected to close', 'error');
        return;
    }

    const ticket = tickets.find(t => t.id === ticketId);
    if (!ticket) {
        showToast('Ticket not found', 'error');
        return;
    }

    if (ticket.status === 'Closed') {
        showToast('Ticket is already closed', 'info');
        return;
    }

    ticket.status = 'Closed';
    saveTickets();
    showToast('Ticket closed successfully', 'success');
    navTo('tickets');
    updateTicketsList();
}

function deleteTicket(ticketId, btnElement) {
    // 1. Force UI Removal immediately
    if (btnElement) {
        // Targets both card-style tickets and table rows
        const container = btnElement.closest('.ticket-card') || 
                          btnElement.closest('.admin-ticket-item') || 
                          btnElement.closest('tr');
        if (container) container.remove();
    }

    // 2. Clear by ID as a backup
    const el = document.getElementById(`ticket-${ticketId}`);
    if (el) el.remove();

    // 3. Data Cleanup (Prevents 'undefined' from coming back)
    if (typeof tickets !== 'undefined' && Array.isArray(tickets)) {
        tickets = tickets.filter(t => t.id !== ticketId && t.id !== String(ticketId));
    }

    // 4. Update Stats silently
    if (typeof updateHomeStats === 'function') updateHomeStats();
    if (typeof updateAdminLists === 'function') updateAdminLists();
    
    console.log(`Ticket ${ticketId} cleared from UI.`);
}

    showToast('Ticket deleted', 'info');
    updateTicketsList();
    updateAdminLists();
    updateHomeStats();


// --- 11. SHIFT CLOCK DISPLAY ---
function updateShiftTime() {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const timeDisplay = document.getElementById('shift-time');
    if (timeDisplay) {
        timeDisplay.innerText = timeStr;
    }
}

setInterval(updateShiftTime, 1000);
updateShiftTime();

// --- 12. DISPATCH SYSTEM ---
function dispatchAsset() {
    // Check if user has dispatcher access (Admin role)
    const user = users.find(u => u.username === currentUser);
    if (!user || user.role.toLowerCase() !== 'admin') {
        showToast("Only dispatchers can utilize the dispatch tool", "error");
        return;
    }
    
    const asset = document.getElementById('dispatch-asset').value;
    const location = document.getElementById('dispatch-location').value.trim();
    
    if (!asset || !location) {
        showToast("Please select asset and location", "error");
        return;
    }
    
    activeDispatches += 1;
    updateStats(0);
    
    const dispatch = {
        asset,
        location,
        dispatchedBy: currentUser,
        timestamp: new Date().toISOString(),
        status: 'En Route'
    };
    
    logToDiscord('DISPATCH', 'Asset Dispatched', [
        { name: 'Asset', value: asset },
        { name: 'Location', value: location },
        { name: 'By', value: currentUser }
    ]);
    
    showToast(`${asset} dispatched to ${location}`, "success");
    document.getElementById('dispatch-location').value = '';
}

// Home page initialization
window.addEventListener('load', () => {
    loadRememberedUser();
    updateShiftTime();
    updateHomeStats();
});