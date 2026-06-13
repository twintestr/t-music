// js/app.js - Central Application Coordinator for Tmusic (Relaxing Chilling Blue Theme)

let currentView = 'home';
let chartInstance = null;
let currentOtp = null;
let otpEmail = null;

// Initialize app when DOM is fully loaded
document.addEventListener("DOMContentLoaded", () => {
  initRouter();
  initAuth();
  initCatalog();
  initSearch();
  initLibrary();
  initJam();
  initArtistPortal();
  initBilling();
  initFriendActivity();
  initExtraModals();
  initAdminPanel();
  
  // Show home view by default
  switchView('home');
});

// 1. ROUTING SYSTEM
function initRouter() {
  const menuItems = document.querySelectorAll(".sidebar .menu-item");
  menuItems.forEach(item => {
    item.addEventListener("click", () => {
      const view = item.getAttribute("data-view");
      if (view) {
        switchView(view);
      }
    });
  });

  document.getElementById("banner-jam-btn").addEventListener("click", () => {
    switchView('jam');
  });
  
  document.getElementById("banner-premium-btn").addEventListener("click", () => {
    switchView('billing');
  });

  document.getElementById("home-ad-upgrade-btn").addEventListener("click", () => {
    switchView('billing');
  });
}

function switchView(viewName) {
  currentView = viewName;
  
  const menuItems = document.querySelectorAll(".sidebar .menu-item");
  menuItems.forEach(item => {
    if (item.getAttribute("data-view") === viewName) {
      item.classList.add("active");
    } else {
      item.classList.remove("active");
    }
  });

  const sections = document.querySelectorAll(".view-section");
  sections.forEach(sec => {
    if (sec.id === `${viewName}-view`) {
      sec.classList.add("active");
    } else {
      sec.classList.remove("active");
    }
  });

  // Track Ads count on view navigation (Simulated Banner Impression)
  const user = getCurrentUser();
  if (user && user.subscription_type !== 'premium') {
    AdService.logAdImpression('banner');
    updateAdminDashboard();
  }

  // Load view specific data
  if (viewName === 'artist') {
    updateRoyaltyReport();
    renderAnalyticsChart();
  } else if (viewName === 'library') {
    renderLibraryView();
    renderLikedSongs();
  } else if (viewName === 'home') {
    renderRecentlyPlayed();
    initCatalog();
  } else if (viewName === 'admin') {
    updateAdminDashboard();
    renderAdminModerationList();
  }
}

// 2. AUTHENTICATION
function initAuth() {
  const authOverlay = document.getElementById("auth-overlay");
  const authTitle = document.getElementById("auth-title");
  const authToggleLink = document.getElementById("auth-toggle-link");
  const authBtnSubmit = document.getElementById("auth-btn-submit");
  const authBtnGoogle = document.getElementById("auth-btn-google");
  const otpGroup = document.getElementById("otp-group");
  const logoutBtn = document.getElementById("logout-btn");
  
  let isSignupMode = false;

  const currentSession = getCurrentUser();
  if (currentSession) {
    authOverlay.style.display = "none";
    updateNavUserProfile(currentSession);
  }

  authToggleLink.addEventListener("click", () => {
    isSignupMode = !isSignupMode;
    if (isSignupMode) {
      authTitle.innerText = "Create Account";
      authToggleLink.innerText = "Sign In";
      authBtnSubmit.innerText = "Register";
      otpGroup.style.display = "none";
    } else {
      authTitle.innerText = "Sign In";
      authToggleLink.innerText = "Sign Up";
      authBtnSubmit.innerText = "Sign Up";
      otpGroup.style.display = "none";
    }
  });

  // Regular login/signup
  authBtnSubmit.addEventListener("click", () => {
    const email = document.getElementById("auth-email").value.trim();
    const password = document.getElementById("auth-password").value.trim();
    const otpCode = document.getElementById("auth-otp").value.trim();

    if (!email || !password) {
      alert("Please fill in all credentials.");
      return;
    }

    try {
      if (isSignupMode) {
        if (currentOtp) {
          if (AuthService.verifyOTP(otpEmail, otpCode)) {
            alert("2FA Verification complete! Please login.");
            currentOtp = null;
            isSignupMode = false;
            authTitle.innerText = "Sign In";
            authToggleLink.innerText = "Sign Up";
            authBtnSubmit.innerText = "Sign In";
            otpGroup.style.display = "none";
          }
        } else {
          const user = AuthService.register(email, password);
          currentOtp = user.otp;
          otpEmail = email;
          otpGroup.style.display = "flex";
          alert(`Simulated 2FA SMS Code: ${user.otp}`);
          console.log(`[Simulated Auth SMS/Email Server] OTP is: ${user.otp}`);
        }
      } else {
        const session = AuthService.login(email, password);
        authOverlay.style.display = "none";
        updateNavUserProfile(session);
        switchView('home');
      }
    } catch (err) {
      alert(err.message);
    }
  });

  // Google OAuth Login Simulation
  authBtnGoogle.addEventListener("click", () => {
    try {
      const session = AuthService.loginWithGoogle();
      authOverlay.style.display = "none";
      updateNavUserProfile(session);
      alert(`Welcome, logged in with Google Account: ${session.email}!`);
      switchView('home');
    } catch (err) {
      alert(err.message);
    }
  });

  logoutBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    AuthService.logout();
    authOverlay.style.display = "flex";
    updateNavUserProfile(null);
    document.getElementById("sidebar-admin-item").style.display = "none";
  });
}

function updateNavUserProfile(user) {
  const userEmail = document.getElementById("nav-user-email");
  const userBadge = document.getElementById("nav-user-badge");
  const adminItem = document.getElementById("sidebar-admin-item");
  const sidebarAd = document.getElementById("sidebar-ad-space");
  const homeAd = document.getElementById("home-ad-space");

  if (user) {
    userEmail.innerText = user.email;
    
    // Toggle Admin Panel Sidebar tab
    if (user.role === 'admin') {
      adminItem.style.display = "flex";
    } else {
      adminItem.style.display = "none";
    }

    if (user.subscription_type === 'premium') {
      userBadge.style.display = "inline-block";
      document.getElementById("plan-premium-card").classList.add("active-plan");
      document.getElementById("plan-free-card").classList.remove("active-plan");
      document.getElementById("billing-btn-premium").innerText = "Current Active Plan";
      document.getElementById("billing-btn-free").innerText = "Downgrade Plan";
      
      // Hide ads for premium users
      if (sidebarAd) sidebarAd.style.display = "none";
      if (homeAd) homeAd.style.display = "none";
    } else {
      userBadge.style.display = "none";
      document.getElementById("plan-free-card").classList.add("active-plan");
      document.getElementById("plan-premium-card").classList.remove("active-plan");
      document.getElementById("billing-btn-premium").innerText = "Upgrade with Stripe";
      document.getElementById("billing-btn-free").innerText = "Current Plan";
      
      // Show ads for free users
      if (sidebarAd) sidebarAd.style.display = "flex";
      if (homeAd) homeAd.style.display = "flex";
    }
  } else {
    userEmail.innerText = "guest@music.com";
    userBadge.style.display = "none";
    adminItem.style.display = "none";
  }
}

// 3. CATALOG CONTENT
function initCatalog() {
  const tracks = CatalogService.getTracks();
  const albums = CatalogService.getAlbums();
  const playlists = CatalogService.getPlaylists(getCurrentUser()?.id);

  // Render Albums Release Cards
  const albumGrid = document.getElementById("album-releases-grid");
  albumGrid.innerHTML = "";
  albums.forEach(album => {
    const artist = CatalogService.getArtistById(album.artist_id);
    const card = document.createElement("div");
    card.className = "card-item";
    card.innerHTML = `
      <div class="card-img-container">
        <img src="${album.cover_url}" alt="${album.title}">
        <div class="play-hover-btn"><i class="fa-solid fa-play"></i></div>
      </div>
      <div class="card-title">${album.title}</div>
      <div class="card-subtitle" style="cursor:pointer;" onclick="event.stopPropagation(); showArtistProfile(${artist.id});">${artist ? artist.name : 'Unknown'}</div>
    `;
    
    card.addEventListener("click", () => {
      const albumTracks = tracks.filter(t => t.album_id === album.id && t.status === 'Approved');
      if (albumTracks.length > 0) {
        AudioPlayerInstance.setQueue(albumTracks, 0);
      } else {
        alert("This album has no approved tracks.");
      }
    });

    albumGrid.appendChild(card);
  });

  // Render Playlists
  const playlistsGrid = document.getElementById("playlists-grid");
  playlistsGrid.innerHTML = "";
  playlists.forEach(pl => {
    const card = document.createElement("div");
    card.className = "card-item";
    card.innerHTML = `
      <div class="card-img-container">
        <img src="${pl.cover_url}" alt="${pl.title}">
        <div class="play-hover-btn"><i class="fa-solid fa-play"></i></div>
      </div>
      <div class="card-title">${pl.title}</div>
      <div class="card-subtitle">Playlist • ${pl.track_ids.length} songs</div>
    `;

    card.addEventListener("click", () => {
      const plTracks = pl.track_ids.map(tid => CatalogService.getTrackById(tid)).filter(Boolean);
      if (plTracks.length > 0) {
        AudioPlayerInstance.setQueue(plTracks, 0);
      } else {
        alert("Playlist is empty.");
      }
    });

    playlistsGrid.appendChild(card);
  });
}

// 4. EXTENDED SPOTIFY FEATURES: LIKED SONGS & RECENTLY PLAYED
function renderLikedSongs() {
  const tbody = document.getElementById("liked-songs-table-body");
  const likedTracks = LibraryService.getLikedTracks();
  
  tbody.innerHTML = "";
  if (likedTracks.length === 0) {
    tbody.innerHTML = `<tr><td style="color:var(--text-muted); text-align:center; padding: 20px;">No liked songs yet. Tap the heart icon on any playing song!</td></tr>`;
    return;
  }

  likedTracks.forEach((track, index) => {
    const artist = CatalogService.getArtistById(track.artist_id);
    const row = document.createElement("tr");
    row.className = "track-row";
    row.innerHTML = `
      <td class="track-index-col" style="width:30px;">${index + 1}</td>
      <td>
        <div style="font-weight:600;">${track.title}</div>
        <div style="font-size:11px; color:var(--text-muted);">${artist ? artist.name : 'Unknown'}</div>
      </td>
      <td style="text-align:right;">
        <button class="control-btn dislike-row-btn" style="color:#ff4d6d; font-size:12px;"><i class="fa-solid fa-heart"></i></button>
      </td>
    `;
    
    row.addEventListener("click", (e) => {
      if (e.target.closest('.dislike-row-btn')) {
        LibraryService.toggleLikeTrack(track.id);
        renderLikedSongs();
        AudioPlayerInstance.updateLikeButtonUI(AudioPlayerInstance.queue[AudioPlayerInstance.currentIndex]?.id);
        return;
      }
      AudioPlayerInstance.setQueue([track], 0);
    });
    
    tbody.appendChild(row);
  });
}

function renderRecentlyPlayed() {
  const container = document.getElementById("recently-played-section");
  const grid = document.getElementById("recently-played-grid");
  const recentTracks = LibraryService.getRecentlyPlayed();

  if (recentTracks.length === 0) {
    container.style.display = "none";
    return;
  }

  container.style.display = "block";
  grid.innerHTML = "";
  
  recentTracks.forEach(track => {
    const artist = CatalogService.getArtistById(track.artist_id);
    const album = track.album_id ? CatalogService.getAlbums().find(a => a.id === track.album_id) : null;
    
    const card = document.createElement("div");
    card.className = "card-item";
    card.style.padding = "10px";
    
    card.innerHTML = `
      <div class="card-img-container" style="border-radius:6px;">
        <img src="${album ? album.cover_url : 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=150'}" alt="">
        <div class="play-hover-btn" style="width:30px; height:30px; font-size:12px;"><i class="fa-solid fa-play"></i></div>
      </div>
      <div class="card-title" style="font-size:12px;">${track.title}</div>
      <div class="card-subtitle" style="font-size:10px;">${artist ? artist.name : 'Unknown'}</div>
    `;

    card.addEventListener("click", () => {
      AudioPlayerInstance.setQueue([track], 0);
    });

    grid.appendChild(card);
  });
}

// 5. SEARCH FUNCTIONALITY
function initSearch() {
  const searchInput = document.getElementById("search-input");
  const resultsSection = document.getElementById("search-results-section");
  const tableBody = document.getElementById("search-results-table-body");
  const lyricsSection = document.getElementById("lyrics-search-results-section");
  const lyricsContainer = document.getElementById("lyrics-matches-container");

  searchInput.addEventListener("input", () => {
    const query = searchInput.value.trim().toLowerCase();
    if (!query) {
      resultsSection.style.display = "none";
      lyricsSection.style.display = "none";
      return;
    }

    const tracks = CatalogService.getTracks(false);
    
    const matchedTracks = tracks.filter(t => {
      const artist = CatalogService.getArtistById(t.artist_id);
      const album = t.album_id ? CatalogService.getAlbums().find(a => a.id === t.album_id) : null;
      
      return t.title.toLowerCase().includes(query) ||
             (artist && artist.name.toLowerCase().includes(query)) ||
             (album && album.title.toLowerCase().includes(query));
    });

    const matchedLyrics = [];
    tracks.forEach(t => {
      if (t.lyrics) {
        t.lyrics.forEach(line => {
          if (line.text.toLowerCase().includes(query)) {
            const artist = CatalogService.getArtistById(t.artist_id);
            matchedLyrics.push({
              track: t,
              artistName: artist ? artist.name : "Unknown",
              matchedText: line.text,
              time: line.time
            });
          }
        });
      }
    });

    tableBody.innerHTML = "";
    if (matchedTracks.length > 0) {
      resultsSection.style.display = "block";
      matchedTracks.forEach((t, index) => {
        const artist = CatalogService.getArtistById(t.artist_id);
        const album = t.album_id ? CatalogService.getAlbums().find(a => a.id === t.album_id) : null;
        const isLiked = LibraryService.isTrackLiked(t.id);
        
        const row = document.createElement("tr");
        row.className = "track-row";
        row.innerHTML = `
          <td class="track-index-col">${index + 1}</td>
          <td>
            <div class="track-title-container">
              <img src="${album ? album.cover_url : 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=80'}" alt="">
              <div>
                <div class="track-title-text">${t.title}</div>
                <div class="track-artist-text" style="cursor:pointer;" onclick="event.stopPropagation(); showArtistProfile(${t.artist_id});">${artist ? artist.name : 'Unknown'}</div>
              </div>
            </div>
          </td>
          <td>${album ? album.title : 'Single'}</td>
          <td>
            <button class="control-btn like-row-btn" style="font-size:12px; color:${isLiked ? '#ff4d6d' : 'var(--text-muted)'};">
              <i class="${isLiked ? 'fa-solid fa-heart' : 'fa-regular fa-heart'}"></i>
            </button>
          </td>
          <td>${AudioPlayerInstance.formatTime(t.duration)}</td>
        `;
        
        row.addEventListener("click", (e) => {
          if (e.target.closest('.like-row-btn')) {
            LibraryService.toggleLikeTrack(t.id);
            initSearch(); // Reload Search table UI
            AudioPlayerInstance.updateLikeButtonUI(AudioPlayerInstance.queue[AudioPlayerInstance.currentIndex]?.id);
            return;
          }
          AudioPlayerInstance.setQueue([t], 0);
        });

        tableBody.appendChild(row);
      });
    } else {
      resultsSection.style.display = "none";
    }

    // Render lyrics fuzzy matches
    lyricsContainer.innerHTML = "";
    if (matchedLyrics.length > 0) {
      lyricsSection.style.display = "block";
      matchedLyrics.slice(0, 4).forEach(m => {
        const card = document.createElement("div");
        card.className = "glass-panel";
        card.style.flexDirection = "row";
        card.style.justifyContent = "space-between";
        card.style.alignItems = "center";
        card.style.padding = "14px";
        card.style.cursor = "pointer";
        
        card.innerHTML = `
          <div>
            <div style="font-weight:600;font-size:13px;color:var(--spotify-green)">
              "${m.matchedText}"
            </div>
            <div style="font-size:11px;color:var(--text-muted);margin-top:4px;">
              From song: <b>${m.track.title}</b> by ${m.artistName} (Jump to ${AudioPlayerInstance.formatTime(m.time)})
            </div>
          </div>
          <i class="fa-solid fa-chevron-right" style="color:var(--text-muted)"></i>
        `;

        card.addEventListener("click", () => {
          AudioPlayerInstance.setQueue([m.track], 0);
          AudioPlayerInstance.audio.currentTime = m.time;
        });

        lyricsContainer.appendChild(card);
      });
    } else {
      lyricsSection.style.display = "none";
    }
  });
}

// 6. LIBRARY & OFFLINE
function renderLibraryView() {
  const offlineTracks = db.get("offline_tracks") || [];
  const emptyLib = document.getElementById("library-empty");
  const contentLib = document.getElementById("library-content");
  const tableBody = document.getElementById("library-tracks-body");

  if (offlineTracks.length === 0) {
    emptyLib.style.display = "block";
    contentLib.style.display = "none";
  } else {
    emptyLib.style.display = "none";
    contentLib.style.display = "block";
    
    tableBody.innerHTML = "";
    offlineTracks.forEach((t, index) => {
      const row = document.createElement("tr");
      row.className = "track-row";
      row.innerHTML = `
        <td class="track-index-col">${index + 1}</td>
        <td>
          <div class="track-title-text">${t.title}</div>
        </td>
        <td>${AudioPlayerInstance.formatTime(t.duration)}</td>
        <td style="text-align:right;">
          <button class="btn-secondary remove-offline-btn" style="padding:4px 10px; font-size:11px; border-color:#ef4444; color:#ef4444;">
            Delete Cache
          </button>
        </td>
      `;

      row.addEventListener("click", (e) => {
        if (e.target.classList.contains('remove-offline-btn')) {
          const remaining = offlineTracks.filter(ot => ot.id !== t.id);
          db.set("offline_tracks", remaining);
          renderLibraryView();
          AudioPlayerInstance.loadTrack(AudioPlayerInstance.queue[AudioPlayerInstance.currentIndex], false);
          return;
        }
        AudioPlayerInstance.setQueue([t], 0);
      });

      tableBody.appendChild(row);
    });
  }
}

function initLibrary() {
  const offlineBtn = document.getElementById("offline-indicator");
  offlineBtn.addEventListener("click", () => {
    alert("Simulated Network Restored! Reconnecting Tmusic.");
    offlineBtn.classList.remove("active");
  });
}

// 7. JAM ROOM SYNCHRONIZER
function initJam() {
  const btnCreate = document.getElementById("jam-btn-create");
  const hostPanel = document.getElementById("jam-active-host-panel");
  const lblRoomName = document.getElementById("jam-lbl-room-name");
  const inviteUrl = document.getElementById("jam-invite-url");
  const btnCopy = document.getElementById("jam-btn-copy");
  
  const btnJoin = document.getElementById("jam-btn-join");
  const memberPanel = document.getElementById("jam-active-member-panel");
  const lblMemberRoom = document.getElementById("jam-lbl-member-room");
  const btnLeave = document.getElementById("jam-btn-leave");

  // Chat inputs
  const chatInput = document.getElementById("jam-chat-text-input");
  const btnSendChat = document.getElementById("jam-chat-btn-send");
  const chatList = document.getElementById("jam-chat-message-list");

  // Init BroadcastChannel Jam Session listeners
  JamService.init(
    // Playback sync handler
    (data) => {
      const track = CatalogService.getTrackById(data.trackId);
      if (track) {
        const player = AudioPlayerInstance;
        if (!player.queue[player.currentIndex] || player.queue[player.currentIndex].id !== track.id) {
          player.setQueue([track], 0);
        }
        
        const latency = (Date.now() - data.timestamp) / 1000;
        const targetPos = data.position + latency;
        if (Math.abs(player.audio.currentTime - targetPos) > 2.0) {
          player.audio.currentTime = targetPos;
        }

        if (data.isPlaying && player.audio.paused) {
          player.play();
        } else if (!data.isPlaying && !player.audio.paused) {
          player.pause();
        }
      }
    },
    // Friend activities list handler
    (friendLog) => {
      addFriendActivityFeed(friendLog.userName, friendLog.trackTitle, friendLog.artistName);
    },
    // Jam Chat sync handler
    (chatMsg) => {
      appendChatMessageUI(chatMsg.sender, chatMsg.text, chatMsg.timestamp, false);
    },
    // Emoji burst reaction trigger handler
    (emoji) => {
      triggerEmojiFloatUI(emoji);
    }
  );

  btnCreate.addEventListener("click", () => {
    const user = getCurrentUser();
    if (user && user.subscription_type !== 'premium') {
      // Free users play skippable video ad before starting Jam Room
      playVideoAd(() => {
        startHostingRoom();
      });
    } else {
      startHostingRoom();
    }
  });

  function startHostingRoom() {
    const roomName = document.getElementById("jam-create-name").value.trim();
    if (!roomName) return alert("Please specify a room name!");

    JamService.createRoom(roomName);
    lblRoomName.innerText = roomName;
    inviteUrl.value = window.location.href + `?room=${encodeURIComponent(roomName)}`;
    
    hostPanel.style.display = "flex";
    btnCreate.style.display = "none";
    
    // Unlock Chat components
    chatInput.removeAttribute("disabled");
    btnSendChat.removeAttribute("disabled");

    const container = document.getElementById("jam-members-list-container");
    container.innerHTML = `<div class="jam-member-tag"><i class="fa-solid fa-crown"></i> ${getCurrentUser()?.email.split('@')[0]} (Host)</div>`;
    
    alert(`Jam Session Room "${roomName}" is active!\nOpen another browser tab to join chat and sync.`);
  }

  btnCopy.addEventListener("click", () => {
    inviteUrl.select();
    document.execCommand("copy");
    alert("Invite URL copied to clipboard!");
  });

  btnJoin.addEventListener("click", () => {
    const roomName = document.getElementById("jam-join-name").value.trim();
    const nickname = document.getElementById("jam-join-username").value.trim();

    if (!roomName || !nickname) return alert("Specify room name and nickname!");

    const hostState = {
      trackId: AudioPlayerInstance.queue[AudioPlayerInstance.currentIndex]?.id || null,
      position: AudioPlayerInstance.audio.currentTime,
      isPlaying: AudioPlayerInstance.isPlaying,
      timestamp: Date.now()
    };

    JamService.joinRoom(roomName, nickname, hostState);
    lblMemberRoom.innerText = roomName;
    memberPanel.style.display = "flex";
    btnJoin.style.display = "none";
    
    // Unlock Chat components
    chatInput.removeAttribute("disabled");
    btnSendChat.removeAttribute("disabled");

    alert(`Connected to Jam Session "${roomName}"! Chat and Synced playback are active.`);
  });

  btnLeave.addEventListener("click", () => {
    memberPanel.style.display = "none";
    btnJoin.style.display = "block";
    
    chatInput.setAttribute("disabled", "true");
    btnSendChat.setAttribute("disabled", "true");

    JamService.roomName = null;
    JamService.isHost = false;
    alert("Disconnected from Jam Room.");
  });

  // Chat message send handler
  btnSendChat.addEventListener("click", () => {
    const text = chatInput.value.trim();
    if (!text) return;
    
    const sender = getCurrentUser()?.email.split('@')[0] || "Guest";
    const msg = JamService.sendChatMessage(sender, text);
    
    // Append message to own UI
    appendChatMessageUI(msg.sender, msg.text, msg.timestamp, true);
    chatInput.value = "";
  });

  chatInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      btnSendChat.click();
    }
  });

  // Emoji triggers
  const emojis = document.querySelectorAll(".emoji-btn");
  emojis.forEach(btn => {
    btn.addEventListener("click", () => {
      const emoji = btn.getAttribute("data-emoji");
      JamService.sendEmojiReaction(emoji);
      triggerEmojiFloatUI(emoji);
    });
  });

  const params = new URLSearchParams(window.location.search);
  const roomInvite = params.get("room");
  if (roomInvite) {
    switchView('jam');
    document.getElementById("jam-join-name").value = roomInvite;
    document.getElementById("jam-join-username").value = "Invite Listener";
  }
}

function appendChatMessageUI(sender, text, timestamp, isMe) {
  const list = document.getElementById("jam-chat-message-list");
  const bubble = document.createElement("div");
  bubble.className = `chat-message-bubble ${isMe ? 'me' : ''}`;
  bubble.innerHTML = `
    <div class="chat-sender-name ${isMe ? 'me' : ''}">${sender} <span style="font-size: 8px; font-weight:400; color:var(--text-muted); margin-left: 6px;">${timestamp}</span></div>
    <div>${text}</div>
  `;
  list.appendChild(bubble);
  list.scrollTop = list.scrollHeight;
}

// Skippable Video ad before hosting a Jam Room
function playVideoAd(onDoneCallback) {
  const overlay = document.getElementById("video-ad-overlay");
  const skipBtn = document.getElementById("video-ad-skip-btn");
  
  overlay.classList.add("active");
  skipBtn.disabled = true;
  skipBtn.innerText = "Skip Ad in 5s";
  skipBtn.classList.remove("ready");

  // Track Ad Impession
  AdService.logAdImpression('video');
  updateAdminDashboard();

  let remaining = 5;
  const interval = setInterval(() => {
    remaining--;
    skipBtn.innerText = `Skip Ad in ${remaining}s`;
    
    if (remaining <= 0) {
      clearInterval(interval);
      skipBtn.disabled = false;
      skipBtn.innerText = "Skip Ad";
      skipBtn.classList.add("ready");
    }
  }, 1000);

  skipBtn.onclick = () => {
    overlay.classList.remove("active");
    if (onDoneCallback) onDoneCallback();
  };
}

function triggerEmojiFloatUI(emoji) {
  const activeSection = document.getElementById(`${currentView}-view`);
  if (!activeSection) return;

  const floating = document.createElement("div");
  floating.className = "emoji-bubble";
  floating.innerText = emoji;
  
  // Random horizontal position inside viewport width
  const randomX = Math.floor(Math.random() * (window.innerWidth - 80)) + 40;
  floating.style.left = `${randomX}px`;
  floating.style.bottom = `120px`;

  document.body.appendChild(floating);
  
  // Delete emoji elements after float animation finishes
  setTimeout(() => {
    floating.remove();
  }, 1800);
}

// 8. ARTIST PORTAL
function initArtistPortal() {
  const btnUpload = document.getElementById("artist-btn-upload");
  const logPanel = document.getElementById("transcoding-worker-logs-panel");
  const logConsole = document.getElementById("transcoder-logs-console");
  const addContributorBtn = document.getElementById("artist-add-contributor-btn");
  const contributorsContainer = document.getElementById("split-sheets-container");

  addContributorBtn.addEventListener("click", () => {
    const row = document.createElement("div");
    row.className = "split-contributor-row";
    row.style.marginTop = "8px";
    row.innerHTML = `
      <input type="text" class="split-name" placeholder="Contributor name" style="flex:2;">
      <input type="text" class="split-role" placeholder="Role" style="flex:2;">
      <input type="number" class="split-pct" placeholder="%" style="width:80px;">
      <span style="color:var(--text-muted);">%</span>
      <button class="btn-secondary remove-split-btn" style="padding: 6px; border-color:#ef4444; color:#ef4444;"><i class="fa-solid fa-trash"></i></button>
    `;
    
    row.querySelector(".remove-split-btn").onclick = () => row.remove();
    contributorsContainer.appendChild(row);
  });

  btnUpload.addEventListener("click", () => {
    const title = document.getElementById("upload-title").value.trim();
    const audioUrl = document.getElementById("upload-audio").value;
    const youtubeUrl = document.getElementById("upload-youtube").value.trim();
    const lyrics = document.getElementById("upload-lyrics").value.trim();
    
    if (!title) return alert("Please specify a track title!");
    if (!youtubeUrl) return alert("Please specify the Youtube Proof link for verification!");

    let totalPct = 0;
    const splits = [];
    const pctInputs = contributorsContainer.querySelectorAll(".split-pct");
    const nameInputs = contributorsContainer.querySelectorAll(".split-name");
    const roleInputs = contributorsContainer.querySelectorAll(".split-role");

    for (let i = 0; i < pctInputs.length; i++) {
      const name = nameInputs[i].value.trim();
      const role = roleInputs[i].value.trim();
      const pct = parseFloat(pctInputs[i].value) || 0;
      
      if (name && pct > 0) {
        totalPct += pct;
        splits.push({ name, role, split_percentage: pct });
      }
    }

    if (totalPct !== 100 && splits.length > 0) {
      return alert(`Split percentages must equal exactly 100% (Current total: ${totalPct}%).`);
    }

    logPanel.style.display = "block";
    logConsole.innerHTML = "";

    btnUpload.disabled = true;
    TranscoderService.startTranscoding(
      title,
      (logLine) => {
        const line = document.createElement("div");
        line.innerText = logLine;
        logConsole.appendChild(line);
        logConsole.scrollTop = logConsole.scrollHeight;
      },
      () => {
        btnUpload.disabled = false;
        
        CatalogService.uploadTrack(
          1, // default artist id
          title,
          'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300',
          audioUrl,
          lyrics,
          180,
          splits,
          youtubeUrl
        );

        alert(`Track submitted for review successfully! Track is pending admin verification based on your Youtube URL.`);
        document.getElementById("upload-title").value = "";
        document.getElementById("upload-lyrics").value = "";
        initCatalog();
      }
    );
  });

  document.getElementById("royalty-btn-settle").addEventListener("click", () => {
    const amount = document.getElementById("royalty-earnings").innerText;
    if (amount === "$0.00") {
      alert("No royalty earnings available for payout withdrawal.");
    } else {
      alert(`Payout of ${amount} has been successfully sent via Payoneer/Stripe Connect!`);
      db.set("stream_logs", []);
      updateRoyaltyReport();
    }
  });
}

function updateRoyaltyReport() {
  const report = RoyaltyService.calculateRoyaltyReport();
  
  document.getElementById("royalty-total-streams").innerText = report.totalValidStreams;
  document.getElementById("royalty-fraud-blocked").innerText = report.fraudBlockedCount;
  document.getElementById("royalty-rate").innerText = `$${report.royaltyPerStream.toFixed(4)}`;
  
  const artistReport = report.artistReports.find(r => r.artistId === 1);
  const earnings = artistReport ? artistReport.totalPayout : 0.0;
  
  document.getElementById("royalty-earnings").innerText = `$${earnings.toFixed(2)}`;
}

// 9. ADMIN PANEL & MODERATION CONTROL VIEW
function initAdminPanel() {
  // Render pending moderation list
  renderAdminModerationList();
}

function renderAdminModerationList() {
  const tbody = document.getElementById("admin-moderation-tbody");
  if (!tbody) return;

  const pendingTracks = AdminService.getPendingTracks();
  tbody.innerHTML = "";
  
  if (pendingTracks.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:var(--text-muted); padding: 20px;">No tracks pending review.</td></tr>`;
    return;
  }

  pendingTracks.forEach(t => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>
        <div style="font-weight:600;">${t.title}</div>
        <div style="font-size:11px; color:var(--text-muted);">ISRC: ${t.isrc_code}</div>
      </td>
      <td>
        <a href="${t.youtube_url}" target="_blank" style="color:var(--spotify-green); text-decoration:underline; font-size:12px;">
          <i class="fa-brands fa-youtube" style="color:#ff0000; margin-right:4px;"></i> View Video
        </a>
      </td>
      <td>
        <span class="badge-pending">PENDING</span>
      </td>
      <td>
        <div style="display:flex; gap:8px;">
          <button class="btn-primary approve-btn" style="padding:4px 10px; font-size:11px; border-radius:4px;"><i class="fa-solid fa-check"></i> Approve</button>
          <button class="btn-secondary reject-btn" style="padding:4px 10px; font-size:11px; border-radius:4px; border-color:#ef4444; color:#ef4444;"><i class="fa-solid fa-times"></i> Reject</button>
        </div>
      </td>
    `;

    // Action listener
    row.querySelector(".approve-btn").onclick = () => {
      AdminService.approveTrack(t.id);
      alert(`Approved track: "${t.title}" successfully! Song is now live in search & albums.`);
      renderAdminModerationList();
      initCatalog();
    };

    row.querySelector(".reject-btn").onclick = () => {
      if (confirm(`Reject track: "${t.title}"?`)) {
        AdminService.rejectTrack(t.id);
        renderAdminModerationList();
      }
    };

    tbody.appendChild(row);
  });
}

function updateAdminDashboard() {
  const adsData = AdminService.getAdsReport();
  
  document.getElementById("admin-metric-audio-ads").innerText = adsData.audio_plays;
  document.getElementById("admin-metric-banner-ads").innerText = adsData.banner_impressions;
  document.getElementById("admin-metric-video-ads").innerText = adsData.video_plays;
  document.getElementById("admin-metric-total-revenue").innerText = `$${adsData.total_payout.toFixed(2)}`;
}

// 10. BILLING WITH STRIPE SIMULATOR
function initBilling() {
  const premiumCardBtn = document.getElementById("billing-btn-premium");
  const freeCardBtn = document.getElementById("billing-btn-free");

  premiumCardBtn.addEventListener("click", () => {
    const user = getCurrentUser();
    if (!user) return alert("Please login first.");
    if (user.subscription_type === 'premium') return alert("Already subscribed to Premium plan!");
    
    // Open credit card modal overlay
    const stripeModal = document.getElementById("stripe-checkout-modal");
    stripeModal.classList.add("active");
  });

  freeCardBtn.addEventListener("click", () => {
    const user = getCurrentUser();
    if (!user || user.subscription_type === 'free') return;
    
    if (confirm("Downgrade to Free tier? Video ads and banner ads will be restored.")) {
      AuthService.togglePremium(user.id);
      updateNavUserProfile(getCurrentUser());
      alert("Downgraded to free.");
    }
  });
}

function initExtraModals() {
  // Stripe Cancel and Pay actions
  const stripeModal = document.getElementById("stripe-checkout-modal");
  const cancelPayBtn = document.getElementById("stripe-checkout-close");
  const payBtn = document.getElementById("stripe-checkout-pay");
  
  cancelPayBtn.onclick = () => stripeModal.classList.remove("active");
  payBtn.onclick = () => {
    payBtn.disabled = true;
    payBtn.innerText = "Processing Payment...";
    
    setTimeout(() => {
      payBtn.disabled = false;
      payBtn.innerText = "Pay $9.99";
      stripeModal.classList.remove("active");
      
      const user = getCurrentUser();
      if (user) {
        AuthService.togglePremium(user.id);
        updateNavUserProfile(getCurrentUser());
        alert("Payment Approved! Welcome to Premium VIP 🌟.");
      }
    }, 1800);
  };

  // Artist Profile close action
  document.getElementById("artist-modal-close").onclick = () => {
    document.getElementById("artist-profile-modal").classList.remove("active");
  };
}

// Show Detailed Artist Profile Popups (Spotify extension)
function showArtistProfile(artistId) {
  const modal = document.getElementById("artist-profile-modal");
  const artist = CatalogService.getArtistById(artistId);
  if (!artist) return;

  document.getElementById("artist-modal-name").innerText = artist.name;
  document.getElementById("artist-modal-bio").innerText = artist.bio;
  document.getElementById("artist-modal-followers").innerText = `${artist.followers.toLocaleString()} followers`;
  document.getElementById("artist-modal-banner").style.backgroundImage = `url('${artist.avatar_url}')`;

  const followBtn = document.getElementById("artist-modal-follow-btn");
  updateFollowBtnUI(artist.following);

  followBtn.onclick = () => {
    const following = LibraryService.toggleFollowArtist(artist.id);
    updateFollowBtnUI(following);
    document.getElementById("artist-modal-followers").innerText = `${CatalogService.getArtistById(artist.id).followers.toLocaleString()} followers`;
  };

  // Populate artist top releases
  const container = document.getElementById("artist-modal-releases-container");
  container.innerHTML = "";
  
  const tracks = CatalogService.getTracks().filter(t => t.artist_id === artist.id && t.status === 'Approved');
  if (tracks.length === 0) {
    container.innerHTML = `<div style="font-size:12px; color:var(--text-muted);">No tracks published yet.</div>`;
  } else {
    tracks.slice(0, 3).forEach(track => {
      const row = document.createElement("div");
      row.className = "track-row";
      row.style.display = "flex";
      row.style.justifyContent = "space-between";
      row.style.padding = "8px 12px";
      row.style.borderRadius = "6px";
      row.style.background = "rgba(255,255,255,0.01)";
      
      row.innerHTML = `
        <div style="font-size:13px; font-weight:600;">${track.title}</div>
        <div style="font-size:12px; color:var(--text-muted);"><i class="fa-solid fa-play" style="font-size:10px; margin-right:4px;"></i> ${track.play_count || 0}</div>
      `;
      row.onclick = () => {
        modal.classList.remove("active");
        AudioPlayerInstance.setQueue([track], 0);
      };
      container.appendChild(row);
    });
  }

  function updateFollowBtnUI(following) {
    if (following) {
      followBtn.innerText = "Following";
      followBtn.style.background = "transparent";
      followBtn.style.color = "white";
      followBtn.style.border = "1px solid var(--border-color)";
    } else {
      followBtn.innerText = "Follow";
      followBtn.style.background = "var(--spotify-green)";
      followBtn.style.color = "black";
      followBtn.style.border = "none";
    }
  }

  modal.classList.add("active");
}
window.showArtistProfile = showArtistProfile;

// 10. DYNAMIC CHART (CHART.JS)
function renderAnalyticsChart() {
  const ctx = document.getElementById('analytics-chart-canvas').getContext('2d');
  const stats = AnalyticsService.getAnalyticsData();

  const labels = stats.deviceStats.map(d => d.name);
  const dataValues = stats.deviceStats.map(d => d.value);

  if (chartInstance) {
    chartInstance.destroy();
  }

  chartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        label: 'Device Distribution',
        data: dataValues,
        backgroundColor: [
          'rgba(0, 180, 216, 0.7)',
          'rgba(114, 9, 183, 0.7)',
          'rgba(59, 130, 246, 0.7)'
        ],
        borderColor: 'rgba(255, 255, 255, 0.1)',
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: '#9ca3af',
            font: { family: 'Outfit', size: 10 }
          }
        }
      }
    }
  });
}

// 11. FRIEND ACTIVITY LOGS LISTINGS
function initFriendActivity() {
  const activities = db.get("friend_activities") || [];
  const container = document.getElementById("friend-activity-container");
  container.innerHTML = "";
  
  activities.forEach(act => {
    addFriendActivityHTML(act.friend_name, act.friend_avatar, act.track_title, act.artist_name);
  });
}

function addFriendActivityHTML(name, avatar, track, artist) {
  const container = document.getElementById("friend-activity-container");
  const div = document.createElement("div");
  div.className = "friend-item";
  div.innerHTML = `
    <div class="friend-avatar-container">
      <img src="${avatar}" alt="${name}">
      <div class="friend-online-dot"></div>
    </div>
    <div class="friend-info">
      <div class="friend-name">${name}</div>
      <div class="friend-music-track">⚡ Listening to <b>${track}</b></div>
      <div class="friend-music-artist">by ${artist}</div>
    </div>
  `;
  container.prepend(div);
}

function addFriendActivityFeed(userNick, trackTitle, artistName) {
  const randAvatar = `https://images.unsplash.com/photo-${1500000000000 + Math.floor(Math.random()*1000000)}?w=80`;
  addFriendActivityHTML(userNick, randAvatar, trackTitle, artistName);
}
