// Global variables
let currentSessionData = null;
let emotionChart = null;
let timelineChart = null;

// Initialize dashboard when loaded
document.addEventListener('DOMContentLoaded', function() {
  // Add event listeners
  document.getElementById('export-btn').addEventListener('click', exportReport);
  document.getElementById('close-btn').addEventListener('click', closeDashboard);
  
  // Get current session data
  loadSessionData();
  
  // Set auto-refresh interval (every 5 seconds)
  setInterval(loadSessionData, 5000);
});

// Load the current session data
function loadSessionData() {
  chrome.storage.local.get(['currentSession', 'isTracking'], function(data) {
    const sessionId = data.currentSession;
    const isTracking = data.isTracking;
    
    if (sessionId) {
      chrome.storage.local.get([`session_${sessionId}`], function(sessionData) {
        currentSessionData = sessionData[`session_${sessionId}`];
        updateDashboard(currentSessionData, isTracking);
      });
    } else {
      // If no current session, load the most recent one
      loadMostRecentSession();
    }
  });
}

// Load most recent session
function loadMostRecentSession() {
  chrome.runtime.sendMessage({action: "getAllSessions"}, function(response) {
    if (response && response.status === "success") {
      const sessions = response.sessions;
      if (Object.keys(sessions).length === 0) {
        // No sessions available
        updateDashboardEmpty();
        return;
      }
      
      // Sort sessions by start time (newest first)
      const sortedSessionIds = Object.keys(sessions).sort((a, b) => {
        return sessions[b].startTime - sessions[a].startTime;
      });
      
      // Load the most recent session
      currentSessionData = sessions[sortedSessionIds[0]];
      updateDashboard(currentSessionData, false);
    }
  });
}

// Update dashboard with empty data
function updateDashboardEmpty() {
  document.getElementById('total-participants').textContent = "0";
  document.getElementById('session-duration').textContent = "00:00";
  document.getElementById('total-emotions').textContent = "0";
  document.getElementById('engagement-rate').textContent = "0%";
  
  // Create empty charts
  initializeCharts({
    happy: 0,
    sad: 0,
    angry: 0,
    surprised: 0,
    neutral: 0,
    fearful: 0,
    disgusted: 0,
    energetic: 0,
    sleepy: 0
  });
  
  // Clear emotion table
  const tableBody = document.querySelector('#emotion-table tbody');
  tableBody.innerHTML = '<tr><td colspan="3">No data available</td></tr>';
}

// Update dashboard with session data
function updateDashboard(sessionData, isTracking) {
  if (!sessionData) {
    updateDashboardEmpty();
    return;
  }
  
  // Update participant count
  const participantCount = Object.keys(sessionData.participants).length;
  document.getElementById('total-participants').textContent = participantCount;
  
  // Update session duration
  const startTime = sessionData.startTime;
  const endTime = isTracking ? Date.now() : (sessionData.endTime || Date.now());
  const durationMs = endTime - startTime;
  const durationMinutes = Math.floor(durationMs / 60000);
  const durationSeconds = Math.floor((durationMs % 60000) / 1000);
  document.getElementById('session-duration').textContent = 
    `${durationMinutes.toString().padStart(2, '0')}:${durationSeconds.toString().padStart(2, '0')}`;
  
  // Calculate total emotions and aggregated data
  const emotions = ['happy', 'sad', 'angry', 'surprised', 'neutral', 
                    'fearful', 'disgusted', 'energetic', 'sleepy'];
  
  // Initialize counters
  const emotionTotals = {};
  emotions.forEach(emotion => {
    emotionTotals[emotion] = 0;
  });
  
  // Calculate totals
  let totalEmotionsDetected = 0;
  Object.values(sessionData.participants).forEach(participant => {
    emotions.forEach(emotion => {
      const count = participant.emotions[emotion] || 0;
      emotionTotals[emotion] += count;
      totalEmotionsDetected += count;
    });
  });
  
  // Update total emotions detected
  document.getElementById('total-emotions').textContent = totalEmotionsDetected;
  
  // Calculate engagement rate (non-neutral emotions as percentage of total)
  const nonNeutralEmotions = totalEmotionsDetected - emotionTotals.neutral;
  const engagementRate = totalEmotionsDetected === 0 ? 0 : 
    Math.round((nonNeutralEmotions / totalEmotionsDetected) * 100);
  document.getElementById('engagement-rate').textContent = `${engagementRate}%`;
  
  // Initialize or update charts
  initializeCharts(emotionTotals);
  
  // Update emotion table
  updateEmotionTable(emotionTotals, totalEmotionsDetected);
}

// Initialize or update charts
function initializeCharts(emotionTotals) {
  const emotions = Object.keys(emotionTotals);
  const counts = emotions.map(emotion => emotionTotals[emotion]);
  
  // Colors for each emotion
  const emotionColors = {
    happy: '#FBBC05',
    sad: '#4285F4',
    energetic: '#34A853',
    sleepy: '#9AA0A6',
    neutral: '#80868B',
    surprised: '#EA4335',
    fearful: '#8430CE',
    angry: '#C5221F',
    disgusted: '#188038'
  };
  
  const backgroundColors = emotions.map(emotion => emotionColors[emotion]);
  
  // Emotion distribution chart (pie chart)
  const emotionsCtx = document.getElementById('emotions-chart').getContext('2d');
  
  if (emotionChart) {
    // Update existing chart
    emotionChart.data.datasets[0].data = counts;
    emotionChart.update();
  } else {
    // Create new chart
    emotionChart = new Chart(emotionsCtx, {
      type: 'doughnut',
      data: {
        labels: emotions.map(e => e.charAt(0).toUpperCase() + e.slice(1)),
        datasets: [{
          data: counts,
          backgroundColor: backgroundColors,
          borderColor: 'white',
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'right',
            labels: {
              font: {
                family: "'Segoe UI', sans-serif",
                size: 12
              }
            }
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                const label = context.label || '';
                const value = context.raw || 0;
                const total = context.chart.data.datasets[0].data.reduce((a, b) => a + b, 0);
                const percentage = total === 0 ? 0 : Math.round((value / total) * 100);
                return `${label}: ${value} (${percentage}%)`;
              }
            }
          }
        },
        cutout: '60%',
        animation: {
          animateRotate: true,
          animateScale: true
        }
      }
    });
  }
  
  // Timeline chart (simplified for this example - would require time-series data)
  const timelineCtx = document.getElementById('timeline-chart').getContext('2d');
  
  // In a real implementation, we would collect time-series data
  // For this example, we'll use mock data
  const timeLabels = ['0min', '5min', '10min', '15min', '20min', '25min', '30min'];
  const mockTimeData = {
    happy: [0, 2, 5, 7, 10, 8, 6],
    sad: [0, 1, 2, 3, 2, 1, 0],
    energetic: [0, 2, 4, 6, 8, 7, 5],
    neutral: [10, 8, 6, 4, 2, 4, 6]
  };
  
  if (timelineChart) {
    // In a real implementation, we would update the timeline data
    timelineChart.update();
  } else {
    // Create new chart
    timelineChart = new Chart(timelineCtx, {
      type: 'line',
      data: {
        labels: timeLabels,
        datasets: [
          {
            label: 'Happy',
            data: mockTimeData.happy,
            borderColor: emotionColors.happy,
            backgroundColor: 'rgba(251, 188, 5, 0.1)',
            tension: 0.3,
            fill: true
          },
          {
            label: 'Sad',
            data: mockTimeData.sad,
            borderColor: emotionColors.sad,
            backgroundColor: 'rgba(66, 133, 244, 0.1)',
            tension: 0.3,
            fill: true
          },
          {
            label: 'Energetic',
            data: mockTimeData.energetic,
            borderColor: emotionColors.energetic,
            backgroundColor: 'rgba(52, 168, 83, 0.1)',
            tension: 0.3,
            fill: true
          },
          {
            label: 'Neutral',
            data: mockTimeData.neutral,
            borderColor: emotionColors.neutral,
            backgroundColor: 'rgba(128, 134, 139, 0.1)',
            tension: 0.3,
            fill: true
          },
        ]
      },
      options: