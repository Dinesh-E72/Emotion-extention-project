document.addEventListener('DOMContentLoaded', function() {
  // Get DOM elements
  const startBtn = document.getElementById('start-btn');
  const stopBtn = document.getElementById('stop-btn');
  const dashboardBtn = document.getElementById('dashboard-btn');
  const statusElement = document.getElementById('status');
  const sessionList = document.getElementById('session-list');
  
  // Check tracking status
  chrome.storage.local.get(['isTracking', 'currentSession'], function(data) {
    updateStatus(data.isTracking);
    loadSessions();
  });
  
  // Start tracking button
  startBtn.addEventListener('click', function() {
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      // Check if we're on Google Meet
      if (tabs[0].url.includes('meet.google.com')) {
        chrome.tabs.sendMessage(tabs[0].id, {action: "startTracking"}, function(response) {
          if (response && response.status === "success") {
            updateStatus(true);
          }
        });
      } else {
        alert('Please open Google Meet to use this extension');
      }
    });
  });
  
  // Stop tracking button
  stopBtn.addEventListener('click', function() {
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      chrome.tabs.sendMessage(tabs[0].id, {action: "stopTracking"}, function(response) {
        if (response && response.status === "success") {
          updateStatus(false);
          // Reload sessions after stopping
          setTimeout(loadSessions, 500);
        }
      });
    });
  });
  
  // Open dashboard button
  dashboardBtn.addEventListener('click', function() {
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      chrome.tabs.sendMessage(tabs[0].id, {action: "openDashboard"}, function(response) {
        // Close popup after opening dashboard
        window.close();
      });
    });
  });
  
  // Update UI based on tracking status
  function updateStatus(isTracking) {
    if (isTracking) {
      statusElement.textContent = "Emotion tracking is ACTIVE";
      statusElement.className = "status status-active";
      startBtn.disabled = true;
      stopBtn.disabled = false;
    } else {
      statusElement.textContent = "Emotion tracking is INACTIVE";
      statusElement.className = "status status-inactive";
      startBtn.disabled = false;
      stopBtn.disabled = true;
    }
  }
  
  // Load and display previous sessions
  function loadSessions() {
    chrome.runtime.sendMessage({action: "getAllSessions"}, function(response) {
      if (response && response.status === "success") {
        const sessions = response.sessions;
        
        if (Object.keys(sessions).length === 0) {
          sessionList.innerHTML = '<div class="session-item">No sessions yet</div>';
          return;
        }
        
        // Sort sessions by start time (newest first)
        const sortedSessionIds = Object.keys(sessions).sort((a, b) => {
          return sessions[b].startTime - sessions[a].startTime;
        });
        
        // Generate session list HTML
        let sessionListHTML = '';
        sortedSessionIds.slice(0, 5).forEach(sessionId => {
          const session = sessions[sessionId];
          const date = new Date(session.startTime);
          const dateString = date.toLocaleDateString();
          const timeString = date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
          
          const participantCount = Object.keys(session.participants).length;
          const duration = session.en