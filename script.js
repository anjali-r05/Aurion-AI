/* -------------------------------------------------
   Aurion AI – Frontend Dashboard (Vanilla JS)
------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
    // ---------- Elements ----------
    const loadingOverlay = document.getElementById('loadingOverlay');
    const appRoot = document.getElementById('appRoot');

    const sidebar = document.getElementById('sidebar');
    const menuBtn = document.getElementById('menuBtn');
    const navItems = document.querySelectorAll('.nav-item');

    const activityFeed = document.getElementById('activityFeed');

    const kpiEls = {
        totalComplaints: document.querySelector('[data-key="totalComplaints"] .kpi-value'),
        pendingCases: document.querySelector('[data-key="pendingCases"] .kpi-value'),
        criticalIssues: document.querySelector('[data-key="criticalIssues"] .kpi-value'),
        resolvedCases: document.querySelector('[data-key="resolvedCases"] .kpi-value')
    };

    const barChart = document.getElementById('barChart');
    const pieChart = document.getElementById('pieChart');

    const heatmapGrid = document.getElementById('heatmapGrid');

    const complaintTableBody = document.querySelector('#complaintTable tbody');
    const filterButtons = document.querySelectorAll('.filter-btn');

    const chatMessages = document.getElementById('chatMessages');
    const chatInput = document.getElementById('chatInput');
    const sendBtn = document.getElementById('sendBtn');

    const bellIcon = document.getElementById('bellIcon');

    // ---------- Data Model ----------
    const STORAGE_KEY = 'aurionComplaints';
    const DEFAULT_COUNT = 150;

    const categories = ['Infrastructure', 'Health', 'Safety', 'Education', 'Environment'];
    const priorities = ['Critical', 'High', 'Medium', 'Low'];
    const statuses = ['pending', 'critical', 'resolved'];

    function randomItem(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

    function generateMockData(count = DEFAULT_COUNT) {
        const data = [];
        for (let i = 1; i <= count; i++) {
            const title = `Issue #${i} – ${randomItem(['Leak', 'Fire', 'Power Outage', 'Road Block', 'Noise'])}`;
            data.push({
                id: i,
                title,
                description: `${title} reported in sector ${Math.ceil(Math.random() * 12)}.`,
                category: randomItem(categories),
                priority: randomItem(priorities),
                status: randomItem(statuses),
                location: `Sector ${Math.ceil(Math.random() * 12)}`,
                timestamp: Date.now() - Math.floor(Math.random() * 1e9)
            });
        }
        return data;
    }

    let complaints = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!complaints) {
        complaints = generateMockData();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(complaints));
    }

    // ---------- Utilities ----------
    function animateCount(el, target) {
        const duration = 1200;
        const start = 0;
        const startTime = performance.now();
        function step(now) {
            const progress = Math.min((now - startTime) / duration, 1);
            const val = Math.floor(start + progress * (target - start));
            el.textContent = val.toLocaleString();
            if (progress < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
    }

    // ---------- Render Functions ----------
    function updateKPIs() {
        const total = complaints.length;
        const pending = complaints.filter(c => c.status === 'pending').length;
        const critical = complaints.filter(c => c.priority === 'Critical').length;
        const resolved = complaints.filter(c => c.status === 'resolved').length;
        animateCount(kpiEls.totalComplaints, total);
        animateCount(kpiEls.pendingCases, pending);
        animateCount(kpiEls.criticalIssues, critical);
        animateCount(kpiEls.resolvedCases, resolved);
    }

    function addActivity(entry) {
        const li = document.createElement('li');
        li.textContent = entry;
        activityFeed.prepend(li);
        if (activityFeed.children.length > 20) activityFeed.lastElementChild.remove();
    }

    function simulateActivity() {
        const c = randomItem(complaints);
        addActivity(`New complaint: "${c.title}" (${c.priority})`);
    }
    setInterval(simulateActivity, 8000 + Math.random() * 4000);

    function renderBarChart() {
        const counts = {};
        categories.forEach(cat => counts[cat] = 0);
        complaints.forEach(c => counts[c.category]++);
        const max = Math.max(...Object.values(counts));
        barChart.innerHTML = '';
        for (const cat of categories) {
            const bar = document.createElement('div');
            bar.className = 'bar';
            const heightPct = (counts[cat] / max) * 100;
            bar.style.setProperty('--target-height', `${heightPct}%`);
            bar.title = `${cat}: ${counts[cat]}`;
            barChart.appendChild(bar);
        }
    }

    function renderPieChart() {
        const statusCounts = { pending: 0, critical: 0, resolved: 0 };
        complaints.forEach(c => statusCounts[c.status]++);
        const total = Object.values(statusCounts).reduce((a, b) => a + b, 0);
        const perc = Object.values(statusCounts).map(v => (v / total) * 100);
        const colors = ['var(--accent-cyan)', 'var(--accent-purple)', 'var(--accent-blue)'];
        const gradient = perc.map((p, i) => `${colors[i]} ${p}%`).join(', ');
        pieChart.style.background = `conic-gradient(${gradient})`;
    }

    function renderHeatmap() {
        const cells = Array.from({ length: 100 }, () => 0);
        complaints.forEach(() => {
            const idx = Math.floor(Math.random() * cells.length);
            cells[idx]++;
        });
        heatmapGrid.innerHTML = '';
        cells.forEach(val => {
            const cell = document.createElement('div');
            cell.className = 'heatmap-cell';
            const opacity = Math.min(0.1 + val / 10, 0.9);
            cell.style.opacity = opacity;
            heatmapGrid.appendChild(cell);
        });
    }

    function renderTable(filter = 'all') {
        complaintTableBody.innerHTML = '';
        const filtered = complaints.filter(c => {
            if (filter === 'all') return true;
            if (filter === 'critical') return c.priority === 'Critical';
            if (filter === 'pending') return c.status === 'pending';
            if (filter === 'resolved') return c.status === 'resolved';
            return true;
        });
        filtered.forEach(c => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${c.id}</td>
                <td>${c.title}</td>
                <td>${c.category}</td>
                <td>${c.priority}</td>
                <td><span class="status-tag ${c.status}">${c.status}</span></td>
                <td>${c.location}</td>
                <td>${new Date(c.timestamp).toLocaleTimeString()}</td>
            `;
            complaintTableBody.appendChild(tr);
        });
    }

    // ---------- AI Assistant ----------
    const cannedResponses = [
        { keywords: ['duplicate', 'same'], reply: 'Potential duplicate detected. Please verify against existing records.' },
        { keywords: ['critical', 'high priority'], reply: 'Issue flagged as critical. Route to Emergency Response team immediately.' },
        {
            keywords: ['status', 'how many'],
            reply: () => {
                const total = complaints.length;
                const resolved = complaints.filter(c => c.status === 'resolved').length;
                const pending = complaints.filter(c => c.status === 'pending').length;
                const critical = complaints.filter(c => c.priority === 'Critical').length;
                return `Out of ${total} complaints: ${resolved} resolved, ${pending} pending, ${critical} critical priority.`;
            }
        },
        { keywords: ['help', 'assist'], reply: 'I insights on complaints, suggest routing, or give summary statistics. Ask away!' }
    ];

    function addMessage(text, from = 'bot') {
        const div = document.createElement('div');
        div.className = `message ${from}`;
        div.textContent = text;
        chatMessages.appendChild(div);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function typingDots(callback) {
        const dot = document.createElement('span');
        dot.textContent = '';
        chatMessages.appendChild(dot);
        let count = 0;
        const interval = setInterval(() => {
            count = (count + 1) % 4;
            dot.textContent = '.'.repeat(count);
        }, 400);
        setTimeout(() => {
            clearInterval(interval);
            dot.remove();
            callback();
        }, 1500);
    }

    function handleChat() {
        const query = chatInput.value.trim();
        if (!query) return;
        addMessage(query, 'user');
        chatInput.value = '';
        typingDots(() => {
            const lower = query.toLowerCase();
            let response = null;
            for (const obj of cannedResponses) {
                if (obj.keywords.some(k => lower.includes(k))) {
                    response = typeof obj.reply === 'function' ? obj.reply() : obj.reply;
                    break;
                }
            }
            if (!response) response = cannedResponses[cannedResponses.length - 1].reply;
            addMessage(response);
        });
    }

    // ---------- Navigation ----------
    function showSection(sectionId) {
        document.querySelectorAll('.section').forEach(sec => {
            sec.classList.toggle('hidden', sec.id !== sectionId);
        });
        navItems.forEach(item => {
            const target = item.dataset.section + 'Section';
            item.classList.toggle('active', target === sectionId);
        });
    }

    navItems.forEach(item => {
        item.addEventListener('click', e => {
            e.preventDefault();
            const target = item.dataset.section;
            showSection(`${target}Section`);
        });
    });

    // ---------- Filter Buttons ----------
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderTable(btn.dataset.filter);
        });
    });

    // ---------- Chat ----------
    sendBtn.addEventListener('click', handleChat);
    chatInput.addEventListener('keypress', e => {
        if (e.key === 'Enter') handleChat();
    });

    // ---------- Sidebar toggle ----------
    menuBtn.addEventListener('click', () => {
        sidebar.classList.toggle('open');
    });

    // ---------- Notification simulation ----------
    let newActivities = 0;
    function updateBell() {
        bellIcon.classList.toggle('new', newActivities > 0);
    }
    const originalAddActivity = addActivity;
    addActivity = (entry) => {
        newActivities++;
        updateBell();
        originalAddActivity(entry);
    };
    bellIcon.addEventListener('click', () => {
        newActivities = 0;
        updateBell();
    });

    // ---------- Initial Render ----------
    function init() {
        updateKPIs();
        renderBarChart();
        renderPieChart();
        renderHeatmap();
        renderTable(); // default all
        showSection('dashboardSection');
        loadingOverlay.remove();
        appRoot.classList.remove('hidden');
    }

    init();
});

