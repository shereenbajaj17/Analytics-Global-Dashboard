// Global Dashboard Application Logic

// SPA View State Tracker
let chatActive = false;
let dbConnected = false;

// Chat Conversation State Tracker
let activeChats = [];
let currentChatId = null;

// HTML Element Reference Links
const appContainer = document.getElementById("app-container");
const viewHome = document.getElementById("view-home");
const viewAnalytics = document.getElementById("view-analytics");
const viewPlaceholder = document.getElementById("view-placeholder");

const landingBox = document.getElementById("analytics-landing-state");
const chatBox = document.getElementById("analytics-chat-state");
const messagesList = document.getElementById("fullscreen-messages-list");
const inputField = document.getElementById("fullscreen-input-field");
const sendBtn = document.getElementById("fullscreen-send-btn");

// Suggestions Data Definitions
const disconnectedSuggestions = [
  { title: "Platform Overview", desc: "Quick summary of your platform." },
  { title: "Nectar Consumption", desc: "View Nectar allocation and usage." },
  { title: "User Analytics", desc: "Monitor onboarding and active users." },
  { title: "Organization Insights", desc: "Explore organization-level metrics." },
  { title: "AI Usage", desc: "Analyze model and agent usage." },
  { title: "Usage Trends", desc: "Track adoption and platform growth." }
];

const connectedSuggestions = [
  { title: "Organisational Adoption & Reach", desc: "What is our organization's adoption and engagement with NSOffice.AI?" },
  { title: "Credit Spend & Subscription Health", desc: "What is our current AI credit consumption and subscription health?" },
  { title: "Product Usage & Feature Adoption", desc: "Which products and capabilities are being used the most?" },
  { title: "Productivity & Performance", desc: "How effectively and reliably is our AI platform being used?" },
  { title: "Risk, Safety & Governance", desc: "What are the key AI governance and risk indicators?" },
  { title: "Team & Department Intelligence", desc: "How is AI adoption and consumption distributed across departments?" },
  { title: "Access & Security", desc: "What is the current status of platform access and onboarding?" }
];

// SPA Hash Router Handler
function handleRouting() {
  const hash = window.location.hash || "#home";
  
  // Reset navigation items styling
  document.querySelectorAll(".nav-item").forEach(item => {
    item.classList.remove("active");
  });
  
  // Hide all sections
  viewHome.classList.add("hidden");
  viewAnalytics.classList.add("hidden");
  viewPlaceholder.classList.add("hidden");
  
  if (hash === "#home") {
    viewHome.classList.remove("hidden");
    document.getElementById("nav-home").classList.add("active");
  } else if (hash === "#analytics") {
    viewAnalytics.classList.remove("hidden");
    document.getElementById("nav-analytics").classList.add("active");
    
    // Default to landing page state when loading Analytics view
    resetToLanding();
  } else {
    viewPlaceholder.classList.remove("hidden");
    
    let navId = "";
    let pageName = "";
    let iconName = "construction";
    
    if (hash === "#bees") { navId = "nav-bees"; pageName = "Bees"; iconName = "hexagon"; }
    else if (hash === "#organization") { navId = "nav-org"; pageName = "Organization"; iconName = "building-2"; }
    else if (hash === "#access") { navId = "nav-access"; pageName = "Access Control"; iconName = "shield-check"; }
    else if (hash === "#api") { navId = "nav-api"; pageName = "API Management"; iconName = "code-2"; }
    else if (hash === "#logs") { navId = "nav-logs"; pageName = "Logs"; iconName = "file-text"; }
    
    if (navId) {
      const activeNav = document.getElementById(navId);
      if (activeNav) activeNav.classList.add("active");
    }
    
    const container = viewPlaceholder.querySelector(".placeholder-container");
    container.querySelector(".placeholder-title").textContent = `${pageName || 'Feature'} - Under Construction`;
    container.querySelector(".placeholder-subtitle").textContent = `The ${pageName || 'requested'} page is part of the sidebar navigation but is not configured for this specific view.`;
    
    const iconElement = container.querySelector(".placeholder-icon");
    iconElement.setAttribute("data-lucide", iconName);
    lucide.createIcons();
  }
}

// Dynamically Render Landing Page Elements based on Database Connection state
function renderLandingPage() {
  const suggestionsGrid = document.querySelector(".suggestions-grid");
  const landingTitle = document.querySelector(".center-title");
  const inputLogoBadge = document.getElementById("input-logo-badge");
  
  // Clear existing cards
  suggestionsGrid.innerHTML = "";
  
  if (dbConnected) {
    landingTitle.textContent = "What's the Move";
    inputField.placeholder = "Ask anything...";
    inputLogoBadge.classList.remove("hidden");
    
    connectedSuggestions.forEach(item => {
      const card = document.createElement("div");
      card.className = "suggestion-card";
      card.setAttribute("data-suggestion", item.title);
      card.innerHTML = `
        <span class="card-title">${item.title}</span>
        <span class="card-desc">${item.desc}</span>
      `;
      card.addEventListener("click", () => {
        handleUserQuery(item.title);
      });
      suggestionsGrid.appendChild(card);
    });
  } else {
    landingTitle.textContent = "Analytics";
    inputField.placeholder = "Ask anything about your platform analytics...";
    inputLogoBadge.classList.add("hidden");
    
    disconnectedSuggestions.forEach(item => {
      const card = document.createElement("div");
      card.className = "suggestion-card";
      card.setAttribute("data-suggestion", item.title);
      card.innerHTML = `
        <span class="card-title">${item.title}</span>
        <span class="card-desc">${item.desc}</span>
      `;
      card.addEventListener("click", () => {
        handleUserQuery(item.title);
      });
      suggestionsGrid.appendChild(card);
    });
  }
  
  lucide.createIcons();
}

// Reset Analytics View to Landing Grid State
function resetToLanding() {
  chatActive = false;
  chatBox.classList.add("hidden");
  landingBox.classList.remove("hidden");
  messagesList.innerHTML = "";
  inputField.value = "";
  currentChatId = null;
  
  updateSidebarChats();
  renderLandingPage();
}

// Transition Analytics View to Active Chat State
function transitionToChat() {
  chatActive = true;
  landingBox.classList.add("hidden");
  chatBox.classList.remove("hidden");
}

// Append a message to the chat view DOM
function appendMessage(sender, text) {
  const senderClass = sender === "user" ? "user" : "assistant";
  const messageRow = document.createElement("div");
  messageRow.className = `chat-msg ${senderClass}`;
  
  if (sender === "user") {
    messageRow.innerHTML = `
      <div class="msg-bubble">${text}</div>
      <div class="msg-actions">
        <button class="msg-action-btn" title="Edit message"><i data-lucide="pencil"></i></button>
        <button class="msg-action-btn" title="Copy text"><i data-lucide="copy"></i></button>
      </div>
    `;
  } else {
    messageRow.innerHTML = `
      <div class="msg-bubble">${text}</div>
    `;
  }
  
  messagesList.appendChild(messageRow);
  lucide.createIcons();
  
  // Scroll to bottom of message list
  messagesList.scrollTop = messagesList.scrollHeight;
}

// Sidebar Chat thread handlers
function createNewChatThread(title, firstMessage) {
  const newChat = {
    id: `chat-${Date.now()}`,
    title: title,
    messages: [{ sender: "user", text: firstMessage }]
  };
  activeChats.push(newChat);
  currentChatId = newChat.id;
  updateSidebarChats();
  return newChat;
}

function updateSidebarChats() {
  const chatListContainer = document.getElementById("nested-chat-list");
  if (!chatListContainer) return;
  
  chatListContainer.innerHTML = "";
  
  activeChats.forEach(chat => {
    const wrapper = document.createElement("div");
    wrapper.className = "nested-chat-item-wrapper";
    if (chat.id === currentChatId) {
      wrapper.classList.add("active");
    }
    
    wrapper.innerHTML = `
      <!-- View Mode -->
      <div class="chat-item-view-state" id="view-state-${chat.id}">
        <a href="javascript:void(0);" class="chat-item-link" id="link-${chat.id}">
          <i data-lucide="message-square"></i>
          <span id="title-text-${chat.id}">${escapeHTML(chat.title)}</span>
        </a>
        <div class="chat-item-actions">
          <button class="chat-action-btn rename-btn" id="rename-btn-${chat.id}" title="Rename"><i data-lucide="pencil"></i></button>
          <button class="chat-action-btn delete-btn" id="delete-btn-${chat.id}" title="Delete"><i data-lucide="trash-2"></i></button>
        </div>
      </div>
      <!-- Edit Mode -->
      <div class="chat-item-edit-state hidden" id="edit-state-${chat.id}">
        <input type="text" class="chat-rename-input" id="input-${chat.id}" value="${escapeHTML(chat.title)}" />
        <button class="chat-confirm-btn save-btn" id="save-btn-${chat.id}" title="Save"><i data-lucide="check"></i></button>
        <button class="chat-confirm-btn cancel-btn" id="cancel-btn-${chat.id}" title="Cancel"><i data-lucide="x"></i></button>
      </div>
    `;
    
    // Link Click loads thread
    wrapper.querySelector(`.chat-item-link`).addEventListener("click", (e) => {
      e.preventDefault();
      loadChatThread(chat.id);
    });
    
    // Rename Click toggles inputs
    wrapper.querySelector(`.rename-btn`).addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      const viewDiv = document.getElementById(`view-state-${chat.id}`);
      const editDiv = document.getElementById(`edit-state-${chat.id}`);
      const renameInput = document.getElementById(`input-${chat.id}`);
      
      viewDiv.classList.add("hidden");
      editDiv.classList.remove("hidden");
      renameInput.focus();
      renameInput.select();
    });
    
    // Delete Click triggers confirm alert
    wrapper.querySelector(`.delete-btn`).addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      if (confirm(`Are you sure you want to delete "${chat.title}"?`)) {
        activeChats = activeChats.filter(c => c.id !== chat.id);
        if (currentChatId === chat.id) {
          resetToLanding();
        } else {
          updateSidebarChats();
        }
      }
    });
    
    // Save Click rename functions
    const saveRename = () => {
      const renameInput = document.getElementById(`input-${chat.id}`);
      const newTitle = renameInput.value.trim();
      if (newTitle) {
        chat.title = newTitle;
      }
      updateSidebarChats();
    };
    
    wrapper.querySelector(`.save-btn`).addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      saveRename();
    });
    
    // Cancel Click returns to view mode
    wrapper.querySelector(`.cancel-btn`).addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      updateSidebarChats();
    });
    
    // Keyboard handlers inside input
    wrapper.querySelector(`.chat-rename-input`).addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") {
        e.preventDefault();
        saveRename();
      } else if (e.key === "Escape") {
        e.preventDefault();
        updateSidebarChats();
      }
    });
    
    chatListContainer.appendChild(wrapper);
  });
  
  // Append New Chat button option under list if chats > 0
  if (activeChats.length > 0) {
    const newChatBtn = document.createElement("a");
    newChatBtn.className = "new-chat-sidebar-btn";
    newChatBtn.href = "javascript:void(0);";
    newChatBtn.innerHTML = `
      <i data-lucide="plus"></i>
      <span>New Chat</span>
    `;
    
    newChatBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      resetToLanding();
    });
    
    chatListContainer.appendChild(newChatBtn);
  }
  
  lucide.createIcons();
}

function loadChatThread(chatId) {
  const chat = activeChats.find(c => c.id === chatId);
  if (!chat) return;
  
  currentChatId = chat.id;
  chatActive = true;
  
  landingBox.classList.add("hidden");
  chatBox.classList.remove("hidden");
  
  messagesList.innerHTML = "";
  chat.messages.forEach(msg => {
    appendMessage(msg.sender, msg.text);
  });
  
  updateSidebarChats();
}

// Generate realistic responses for suggestions and custom queries in tabular snapshots
function getMockResponse(query) {
  const queryLower = query.toLowerCase();
  
  // Connected suggestions queries
  if (queryLower.includes("organisational adoption") || queryLower.includes("adoption & reach")) {
    return `I checked adoption data across the system — here is a snapshot of engagement by organization:
    <h3 style="margin-top: 16px; margin-bottom: 8px; font-size: 15px; font-weight: 700; color: #101828;">Quick snapshot</h3>
    <div class="assistant-table-wrapper">
      <table class="assistant-table">
        <thead>
          <tr>
            <th>Area <div class="table-copy-icon"><i data-lucide="copy"></i></div></th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Total Organizations</strong></td>
            <td>24 active company tenants</td>
          </tr>
          <tr>
            <td><strong>Average Adoption Rate</strong></td>
            <td>78% engagement with NSOffice.AI this quarter</td>
          </tr>
          <tr>
            <td><strong>Active Leaders</strong></td>
            <td>Acme Corp and Delta Systems lead in interaction volume</td>
          </tr>
        </tbody>
      </table>
    </div>`;
  }
  
  if (queryLower.includes("credit spend") || queryLower.includes("subscription health")) {
    return `I checked subscription and Nectar spend balances — here is the credit health summary:
    <h3 style="margin-top: 16px; margin-bottom: 8px; font-size: 15px; font-weight: 700; color: #101828;">Quick snapshot</h3>
    <div class="assistant-table-wrapper">
      <table class="assistant-table">
        <thead>
          <tr>
            <th>Area <div class="table-copy-icon"><i data-lucide="copy"></i></div></th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Total Allocation</strong></td>
            <td>921,750 Nectar units</td>
          </tr>
          <tr>
            <td><strong>Total Consumed</strong></td>
            <td>94,070.61 Nectar units (approx 10.2% depletion)</td>
          </tr>
          <tr>
            <td><strong>Remaining Balance</strong></td>
            <td>827,679.39 Nectar units</td>
          </tr>
          <tr>
            <td><strong>Subscription Health</strong></td>
            <td>Normal (consumption is well within standard run rates)</td>
          </tr>
        </tbody>
      </table>
    </div>`;
  }
  
  if (queryLower.includes("product usage") || queryLower.includes("feature adoption")) {
    return `I checked product usage analytics — here is the model and agent telemetry overview:
    <h3 style="margin-top: 16px; margin-bottom: 8px; font-size: 15px; font-weight: 700; color: #101828;">Quick snapshot</h3>
    <div class="assistant-table-wrapper">
      <table class="assistant-table">
        <thead>
          <tr>
            <th>Area <div class="table-copy-icon"><i data-lucide="copy"></i></div></th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>GPT-4.1 Share</strong></td>
            <td>42% of all prompt calls</td>
          </tr>
          <tr>
            <td><strong>Claude Sonnet Share</strong></td>
            <td>35% of all prompt calls</td>
          </tr>
          <tr>
            <td><strong>Gemini Share</strong></td>
            <td>23% of all prompt calls</td>
          </tr>
          <tr>
            <td><strong>Top Feature Agent</strong></td>
            <td>Knowledge Search Agent (highest load across tenants)</td>
          </tr>
        </tbody>
      </table>
    </div>`;
  }
  
  if (queryLower.includes("productivity & performance") || queryLower.includes("productivity")) {
    return `I checked productivity and speed telemetry — here is the current performance summary:
    <h3 style="margin-top: 16px; margin-bottom: 8px; font-size: 15px; font-weight: 700; color: #101828;">Quick snapshot</h3>
    <div class="assistant-table-wrapper">
      <table class="assistant-table">
        <thead>
          <tr>
            <th>Area <div class="table-copy-icon"><i data-lucide="copy"></i></div></th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Avg Response Latency</strong></td>
            <td>380ms cross-model runtime latency</td>
          </tr>
          <tr>
            <td><strong>Agent Success Accuracy</strong></td>
            <td>94.2% accuracy rating</td>
          </tr>
          <tr>
            <td><strong>API Connection Uptime</strong></td>
            <td>99.98% overall system availability</td>
          </tr>
        </tbody>
      </table>
    </div>`;
  }
  
  if (queryLower.includes("risk, safety") || queryLower.includes("governance")) {
    return `I checked safety logs and compliance statuses — here is the risk profile overview:
    <h3 style="margin-top: 16px; margin-bottom: 8px; font-size: 15px; font-weight: 700; color: #101828;">Quick snapshot</h3>
    <div class="assistant-table-wrapper">
      <table class="assistant-table">
        <thead>
          <tr>
            <th>Area <div class="table-copy-icon"><i data-lucide="copy"></i></div></th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Governance Compliance</strong></td>
            <td>100% conforming profiles</td>
          </tr>
          <tr>
            <td><strong>Content Filtering</strong></td>
            <td>Active and monitoring all company tenants</td>
          </tr>
          <tr>
            <td><strong>High-Risk Violations</strong></td>
            <td>0 violations logged today</td>
          </tr>
        </tbody>
      </table>
    </div>`;
  }
  
  if (queryLower.includes("team & department") || queryLower.includes("department intelligence")) {
    return `I checked department utilization metrics — here is the breakdown of active use:
    <h3 style="margin-top: 16px; margin-bottom: 8px; font-size: 15px; font-weight: 700; color: #101828;">Quick snapshot</h3>
    <div class="assistant-table-wrapper">
      <table class="assistant-table">
        <thead>
          <tr>
            <th>Area <div class="table-copy-icon"><i data-lucide="copy"></i></div></th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Engineering</strong></td>
            <td>45% of total consumed credits</td>
          </tr>
          <tr>
            <td><strong>Operations</strong></td>
            <td>30% of total consumed credits</td>
          </tr>
          <tr>
            <td><strong>Customer Support</strong></td>
            <td>15% of total consumed credits</td>
          </tr>
          <tr>
            <td><strong>Marketing</strong></td>
            <td>10% of total consumed credits</td>
          </tr>
        </tbody>
      </table>
    </div>`;
  }
  
  if (queryLower.includes("access & security") || queryLower.includes("onboarding")) {
    return `I checked system authorization levels — here is the security profile snapshot:
    <h3 style="margin-top: 16px; margin-bottom: 8px; font-size: 15px; font-weight: 700; color: #101828;">Quick snapshot</h3>
    <div class="assistant-table-wrapper">
      <table class="assistant-table">
        <thead>
          <tr>
            <th>Area <div class="table-copy-icon"><i data-lucide="copy"></i></div></th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Onboarded Users</strong></td>
            <td>490 active accounts</td>
          </tr>
          <tr>
            <td><strong>Active Session Users</strong></td>
            <td>482 users in past 30 days</td>
          </tr>
          <tr>
            <td><strong>Security Breaches</strong></td>
            <td>0 unauthorized attempts logged today</td>
          </tr>
        </tbody>
      </table>
    </div>`;
  }

  // Disconnected suggestions queries
  if (queryLower.includes("platform overview") || queryLower.includes("quick summary")) {
    return `I checked the platform telemetry logs — here is a quick snapshot of the system as of today:
    <h3 style="margin-top: 16px; margin-bottom: 8px; font-size: 15px; font-weight: 700; color: #101828;">Quick snapshot</h3>
    <div class="assistant-table-wrapper">
      <table class="assistant-table">
        <thead>
          <tr>
            <th>Area <div class="table-copy-icon"><i data-lucide="copy"></i></div></th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Organizations</strong></td>
            <td>24 active organizations</td>
          </tr>
          <tr>
            <td><strong>Allocated Seats</strong></td>
            <td>943 allowed user seats (490 onboarded, 482 active)</td>
          </tr>
          <tr>
            <td><strong>Nectar Consumed</strong></td>
            <td>94,070.61 Nectar units consumed out of 921,750 allocated</td>
          </tr>
          <tr>
            <td><strong>Growth Trends</strong></td>
            <td>Platform activity has increased by 12% compared to last month</td>
          </tr>
        </tbody>
      </table>
    </div>`;
  }
  
  if (queryLower.includes("nectar consumption") || queryLower.includes("allocated") || queryLower.includes("usage")) {
    return `I checked Nectar consumption logs — here is a quick snapshot of the allocated and consumed units:
    <h3 style="margin-top: 16px; margin-bottom: 8px; font-size: 15px; font-weight: 700; color: #101828;">Quick snapshot</h3>
    <div class="assistant-table-wrapper">
      <table class="assistant-table">
        <thead>
          <tr>
            <th>Area <div class="table-copy-icon"><i data-lucide="copy"></i></div></th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Total Allocation</strong></td>
            <td>921,750 Nectar units</td>
          </tr>
          <tr>
            <td><strong>Total Consumed</strong></td>
            <td>94,070.61 units (approximately 10.2% depletion)</td>
          </tr>
          <tr>
            <td><strong>Available Balance</strong></td>
            <td>827,679.39 Nectar units</td>
          </tr>
          <tr>
            <td><strong>Top Consumer</strong></td>
            <td>Acme Corp accounts for 18% of the platform usage this month</td>
          </tr>
        </tbody>
      </table>
    </div>`;
  }
  
  if (queryLower.includes("user analytics")) {
    return `I checked user adoption metrics — here is a quick snapshot of onboarding and active seats:
    <h3 style="margin-top: 16px; margin-bottom: 8px; font-size: 15px; font-weight: 700; color: #101828;">Quick snapshot</h3>
    <div class="assistant-table-wrapper">
      <table class="assistant-table">
        <thead>
          <tr>
            <th>Area <div class="table-copy-icon"><i data-lucide="copy"></i></div></th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Seats Allowed</strong></td>
            <td>943 allocated seats</td>
          </tr>
          <tr>
            <td><strong>Onboarded Users</strong></td>
            <td>490 onboarded users (onboarding percentage of 52%)</td>
          </tr>
          <tr>
            <td><strong>Active Users</strong></td>
            <td>482 active users over the past 30 days</td>
          </tr>
          <tr>
            <td><strong>Daily Engagement</strong></td>
            <td>451 users online today (93% daily active rate)</td>
          </tr>
        </tbody>
      </table>
    </div>`;
  }
  
  if (queryLower.includes("organization insights")) {
    return `I checked organization-level metrics — here is a quick snapshot of tenant status:
    <h3 style="margin-top: 16px; margin-bottom: 8px; font-size: 15px; font-weight: 700; color: #101828;">Quick snapshot</h3>
    <div class="assistant-table-wrapper">
      <table class="assistant-table">
        <thead>
          <tr>
            <th>Area <div class="table-copy-icon"><i data-lucide="copy"></i></div></th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Total Scope</strong></td>
            <td>24 registered organizations</td>
          </tr>
          <tr>
            <td><strong>Adoption Leaders</strong></td>
            <td>Acme Corp, Network Science, and Delta Systems</td>
          </tr>
          <tr>
            <td><strong>Adoption Risks</strong></td>
            <td>3 tenants with zero user sessions for 30 consecutive days</td>
          </tr>
        </tbody>
      </table>
    </div>`;
  }
  
  if (queryLower.includes("ai usage")) {
    return `I checked model consumption telemetry — here is a quick snapshot of allocation load:
    <h3 style="margin-top: 16px; margin-bottom: 8px; font-size: 15px; font-weight: 700; color: #101828;">Quick snapshot</h3>
    <div class="assistant-table-wrapper">
      <table class="assistant-table">
        <thead>
          <tr>
            <th>Area <div class="table-copy-icon"><i data-lucide="copy"></i></div></th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>GPT-4.1 Share</strong></td>
            <td>42% of Nectar allocation load</td>
          </tr>
          <tr>
            <td><strong>Claude Sonnet Share</strong></td>
            <td>35% of total consumed units</td>
          </tr>
          <tr>
            <td><strong>Gemini Share</strong></td>
            <td>23% of usage metrics</td>
          </tr>
          <tr>
            <td><strong>Top Feature Agent</strong></td>
            <td>Knowledge Search Agent</td>
          </tr>
        </tbody>
      </table>
    </div>`;
  }
  
  if (queryLower.includes("usage trends") || queryLower.includes("platform growth")) {
    return `I checked operational growth logs — here is a quick snapshot of growth scaling:
    <h3 style="margin-top: 16px; margin-bottom: 8px; font-size: 15px; font-weight: 700; color: #101828;">Quick snapshot</h3>
    <div class="assistant-table-wrapper">
      <table class="assistant-table">
        <thead>
          <tr>
            <th>Area <div class="table-copy-icon"><i data-lucide="copy"></i></div></th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Operational scaling</strong></td>
            <td>12% MoM platform operational growth</td>
          </tr>
          <tr>
            <td><strong>Key Driver</strong></td>
            <td>Increased LLM interactions and 2 new enterprise client accounts</td>
          </tr>
          <tr>
            <td><strong>Usage Peak</strong></td>
            <td>Peak operational load logged on July 8th</td>
          </tr>
        </tbody>
      </table>
    </div>`;
  }
  
  // Fallback default response
  return `I have analyzed the database logs for Network Science. Here is a snapshot of the current environment details:
  <h3 style="margin-top: 16px; margin-bottom: 8px; font-size: 15px; font-weight: 700; color: #101828;">Quick snapshot</h3>
  <div class="assistant-table-wrapper">
    <table class="assistant-table">
      <thead>
        <tr>
          <th>Area <div class="table-copy-icon"><i data-lucide="copy"></i></div></th>
          <th>Details</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Total Scope</strong></td>
          <td>24 active organizations</td>
        </tr>
        <tr>
          <td><strong>Active Users</strong></td>
          <td>482 active accounts</td>
        </tr>
        <tr>
          <td><strong>Operational Uptime</strong></td>
          <td>99.98% stable availability</td>
        </tr>
      </tbody>
    </table>
  </div>`;
}

// Handle User Input Submission
function handleUserQuery(queryText) {
  if (!queryText) return;
  
  let targetThread = null;
  
  if (currentChatId === null) {
    // Starting a brand new thread
    const title = queryText.length > 25 ? queryText.substring(0, 22) + "..." : queryText;
    targetThread = createNewChatThread(title, queryText);
    
    // Transition views
    transitionToChat();
    messagesList.innerHTML = "";
    appendMessage("user", escapeHTML(queryText));
  } else {
    // Follow-up query in existing active thread
    targetThread = activeChats.find(c => c.id === currentChatId);
    if (targetThread) {
      targetThread.messages.push({ sender: "user", text: queryText });
    }
    appendMessage("user", escapeHTML(queryText));
  }
  
  // Append Typing indicator
  const typingId = `typing-${Date.now()}`;
  const typingRow = document.createElement("div");
  typingRow.className = "chat-msg assistant";
  typingRow.id = typingId;
  typingRow.innerHTML = `
    <div class="msg-bubble" style="color: var(--text-muted); font-style: italic;">Analyzing platform telemetry...</div>
  `;
  messagesList.appendChild(typingRow);
  messagesList.scrollTop = messagesList.scrollHeight;
  
  // Simulate AI Response delay
  setTimeout(() => {
    const typingIndicator = document.getElementById(typingId);
    if (typingIndicator) typingIndicator.remove();
    
    const response = getMockResponse(queryText);
    if (targetThread) {
      targetThread.messages.push({ sender: "assistant", text: response });
    }
    
    appendMessage("assistant", response);
  }, 1000);
}

// Standard HTML Escape Helper
function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

// Event Listeners Initialization
window.addEventListener("hashchange", handleRouting);
window.addEventListener("load", () => {
  handleRouting();
  lucide.createIcons();
});

// Send button and keyboard handlers
sendBtn.addEventListener("click", () => {
  const text = inputField.value.trim();
  inputField.value = "";
  handleUserQuery(text);
});

inputField.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    const text = inputField.value.trim();
    inputField.value = "";
    handleUserQuery(text);
  }
});

// ==========================================================================
// Database Connection Modal & Status Interactions
// ==========================================================================
const connectorBtn = document.getElementById("connector-btn");
const modalConnectApps = document.getElementById("modal-connect-apps");
const modalClickhouseCreds = document.getElementById("modal-clickhouse-creds");
const closeModalApps = document.getElementById("close-modal-apps");
const closeModalCreds = document.getElementById("close-modal-creds");
const connectClickhouseBtn = document.getElementById("connect-clickhouse-btn");
const cancelCredsBtn = document.getElementById("cancel-creds-btn");
const submitCredsBtn = document.getElementById("submit-creds-btn");

// Connector button triggers modal or disconnects
connectorBtn.addEventListener("click", () => {
  if (dbConnected) {
    dbConnected = false;
    connectorBtn.classList.remove("connected");
    connectorBtn.classList.add("disconnected");
    
    // Clear sidebar threads on disconnect
    activeChats = [];
    currentChatId = null;
    updateSidebarChats();
    
    resetToLanding();
    document.getElementById("input-logo-badge").classList.add("hidden");
  } else {
    modalConnectApps.classList.remove("hidden");
  }
});

// Close modals clicks
closeModalApps.addEventListener("click", () => {
  modalConnectApps.classList.add("hidden");
});

connectClickhouseBtn.addEventListener("click", () => {
  modalConnectApps.classList.add("hidden");
  modalClickhouseCreds.classList.remove("hidden");
});

closeModalCreds.addEventListener("click", () => {
  modalClickhouseCreds.classList.add("hidden");
});

cancelCredsBtn.addEventListener("click", () => {
  modalClickhouseCreds.classList.add("hidden");
});

// Submit Credentials form and toggle connection to active
submitCredsBtn.addEventListener("click", () => {
  modalClickhouseCreds.classList.add("hidden");
  dbConnected = true;
  connectorBtn.classList.remove("disconnected");
  connectorBtn.classList.add("connected");
  
  resetToLanding();
});

// Reset chat back to landing state is handled by clicking the Analytics navigation tab in the sidebar

// Logo link navigation triggers home routing when clicked in fullscreen header
document.querySelector(".brand-logo").addEventListener("click", () => {
  window.location.hash = "#home";
});
