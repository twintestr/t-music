// js/services.js - Simulated Services for Tmusic (Blue Chilling Theme)

// Helper to get current user session
function getCurrentUser() {
  const user = sessionStorage.getItem("current_user");
  return user ? JSON.parse(user) : null;
}

// Helper to save current user session
function setCurrentUser(user) {
  if (user) {
    sessionStorage.setItem("current_user", JSON.stringify(user));
  } else {
    sessionStorage.removeItem("current_user");
  }
}

// 1. Auth Service
const AuthService = {
  login(email, password) {
    const users = db.get("users") || [];
    const user = users.find(u => u.email === email && u.password === password);
    if (!user) {
      throw new Error("Invalid email or password");
    }
    const token = "mock-jwt-token-" + Math.random().toString(36).substr(2);
    const sessionData = { ...user, token };
    setCurrentUser(sessionData);
    return sessionData;
  },

  loginWithGoogle() {
    // Simulate Google OAuth2 authentication handshake
    const googleEmails = ["chilling_vibes@gmail.com", "ocean_sound@gmail.com", "tmusic_dev@gmail.com"];
    const randomEmail = googleEmails[Math.floor(Math.random() * googleEmails.length)];
    const users = db.get("users") || [];
    
    let user = users.find(u => u.email === randomEmail);
    if (!user) {
      user = {
        id: users.length + 1,
        email: randomEmail,
        password: "google-oauth-password-hash",
        subscription_type: 'free',
        role: 'user'
      };
      users.push(user);
      db.set("users", users);
    }

    const token = "mock-google-oauth-" + Math.random().toString(36).substr(2);
    const sessionData = { ...user, token };
    setCurrentUser(sessionData);
    return sessionData;
  },

  register(email, password) {
    const users = db.get("users") || [];
    if (users.some(u => u.email === email)) {
      throw new Error("Email already exists");
    }
    const newUser = {
      id: users.length + 1,
      email,
      password,
      subscription_type: 'free',
      otp: Math.floor(100000 + Math.random() * 900000).toString(),
      role: 'user'
    };
    users.push(newUser);
    db.set("users", users);
    return newUser;
  },

  verifyOTP(email, otp) {
    const users = db.get("users") || [];
    const user = users.find(u => u.email === email && u.otp === otp);
    if (!user) {
      throw new Error("Incorrect OTP verification code");
    }
    return true;
  },

  togglePremium(userId) {
    const users = db.get("users") || [];
    const userIndex = users.findIndex(u => u.id === userId);
    if (userIndex === -1) throw new Error("User not found");

    const currentType = users[userIndex].subscription_type;
    const newType = currentType === 'premium' ? 'free' : 'premium';
    users[userIndex].subscription_type = newType;
    db.set("users", users);

    // Update session
    const currentSession = getCurrentUser();
    if (currentSession && currentSession.id === userId) {
      currentSession.subscription_type = newType;
      setCurrentUser(currentSession);
    }
    return newType;
  },

  logout() {
    setCurrentUser(null);
  }
};

// 2. Catalog Service
const CatalogService = {
  getTracks(includePending = false) {
    const tracks = db.get("tracks") || [];
    const user = getCurrentUser();
    
    // Admin or specific uploader can see pending tracks, other users only see Approved
    if (includePending || (user && user.role === 'admin')) {
      return tracks;
    }
    
    return tracks.filter(t => t.status === 'Approved' || (user && t.artist_id === 1)); // artist_id=1 represents own uploaded songs
  },

  getTrackById(id) {
    const tracks = db.get("tracks") || [];
    return tracks.find(t => t.id === parseInt(id));
  },

  getArtists() {
    return db.get("artists") || [];
  },

  getArtistById(id) {
    const artists = this.getArtists();
    return artists.find(a => a.id === parseInt(id));
  },

  getAlbums() {
    return db.get("albums") || [];
  },

  getPlaylists(userId) {
    const playlists = db.get("playlists") || [];
    return playlists.filter(p => !p.is_private || p.user_id === userId);
  },

  getPlaylistById(id) {
    const playlists = db.get("playlists") || [];
    return playlists.find(p => p.id === parseInt(id));
  },

  createPlaylist(userId, title, isPrivate, coverUrl = null) {
    const playlists = db.get("playlists") || [];
    const newPlaylist = {
      id: playlists.length + 1,
      user_id: userId,
      title,
      is_private: isPrivate,
      cover_url: coverUrl || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=150',
      track_ids: []
    };
    playlists.push(newPlaylist);
    db.set("playlists", playlists);
    return newPlaylist;
  },

  updatePlaylistDetails(playlistId, title, coverUrl) {
    const playlists = db.get("playlists") || [];
    const index = playlists.findIndex(p => p.id === parseInt(playlistId));
    if (index === -1) throw new Error("Playlist not found");

    if (title) playlists[index].title = title;
    if (coverUrl) playlists[index].cover_url = coverUrl;
    
    db.set("playlists", playlists);
    return playlists[index];
  },

  deletePlaylist(playlistId) {
    let playlists = db.get("playlists") || [];
    playlists = playlists.filter(p => p.id !== parseInt(playlistId));
    db.set("playlists", playlists);
  },

  addTrackToPlaylist(playlistId, trackId) {
    const playlists = db.get("playlists") || [];
    const index = playlists.findIndex(p => p.id === parseInt(playlistId));
    if (index === -1) throw new Error("Playlist not found");

    if (!playlists[index].track_ids.includes(parseInt(trackId))) {
      playlists[index].track_ids.push(parseInt(trackId));
      db.set("playlists", playlists);
    }
    return playlists[index];
  },

  removeTrackFromPlaylist(playlistId, trackId) {
    const playlists = db.get("playlists") || [];
    const index = playlists.findIndex(p => p.id === parseInt(playlistId));
    if (index === -1) throw new Error("Playlist not found");

    playlists[index].track_ids = playlists[index].track_ids.filter(id => id !== parseInt(trackId));
    db.set("playlists", playlists);
    return playlists[index];
  },

  uploadTrack(artistId, title, coverUrl, audioUrl, lyricsText, duration, contributors, youtubeUrl) {
    const tracks = db.get("tracks") || [];
    const trackId = tracks.length + 1;

    // Parse synced lyrics formatting [mm:ss] Text
    let parsedLyrics = [{ time: 0, text: "🎵 Start of music 🎵" }];
    if (lyricsText) {
      parsedLyrics = lyricsText.split("\n").map((line, idx) => {
        const match = line.match(/\[(\d+):(\d+)\](.*)/);
        if (match) {
          const time = parseInt(match[1]) * 60 + parseInt(match[2]);
          return { time, text: match[3].trim() };
        }
        return { time: idx * 5, text: line.trim() };
      });
    }

    const newTrack = {
      id: trackId,
      album_id: null,
      artist_id: parseInt(artistId),
      title,
      duration: parseInt(duration) || 180,
      isrc_code: 'US-RC1-26-' + String(trackId).padStart(5, '0'),
      lyrics: parsedLyrics,
      audio_url: audioUrl || 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
      play_count: 0,
      status: 'Pending', // Pending admin review
      youtube_url: youtubeUrl || 'https://www.youtube.com/watch?v=mock_proof'
    };

    tracks.push(newTrack);
    db.set("tracks", tracks);

    // Save splits
    if (contributors && contributors.length > 0) {
      const allContributors = db.get("contributors") || [];
      contributors.forEach(c => {
        allContributors.push({
          track_id: trackId,
          name: c.name,
          role: c.role,
          split_percentage: parseFloat(c.split_percentage)
        });
      });
      db.set("contributors", allContributors);
    }

    return newTrack;
  }
};

// 3. Transcoding Simulation Worker Service
const TranscoderService = {
  transcodeLogs: [],
  
  startTranscoding(trackTitle, callbackLog, callbackDone) {
    this.transcodeLogs = [];
    const log = (msg) => {
      this.transcodeLogs.push(msg);
      if (callbackLog) callbackLog(msg);
    };

    log(`[Transcoder] Started processing track: "${trackTitle}"`);
    
    setTimeout(() => {
      log(`[Transcoder] Analyzing audio spectrum & normalizing volume to chilling Blue standard (-14 LUFS)...`);
      
      setTimeout(() => {
        log(`[Transcoder] Volume normalization OK. Dynamic range compression complete.`);
        
        setTimeout(() => {
          log(`[Transcoder] Encoding bitrates:`);
          log(`  -> AAC 96kbps (Chilling Mobile Save Mode) - OK`);
          log(`  -> AAC 160kbps (Standard Quality Audio) - OK`);
          log(`  -> AAC 320kbps (High-Fi Chilling Stereo) - OK`);
          
          setTimeout(() => {
            log(`[Transcoder] Slicing audio track segments into 4s media units (.ts)...`);
            
            setTimeout(() => {
              log(`[Transcoder] Compiling playlist index manifest (m3u8)...`);
              log(`[Transcoder] DRM signature token applied with AES-128 rotating keys.`);
              log(`[Transcoder] Ingestion success! Dispatched file to Vercel/Supabase caching Edge.`);
              if (callbackDone) callbackDone();
            }, 1000);
          }, 1000);
        }, 1000);
      }, 1000);
    }, 500);
  }
};

// 4. Jam Service & Group Sync
const jamChannel = new BroadcastChannel("tmusic_jam_session");

const JamService = {
  roomName: null,
  isHost: false,
  members: [],
  onSyncReceived: null,
  onFriendActivityReceived: null,
  onChatMessageReceived: null,
  onEmojiReceived: null,

  init(onSyncReceived, onFriendActivityReceived, onChatMessageReceived, onEmojiReceived) {
    this.onSyncReceived = onSyncReceived;
    this.onFriendActivityReceived = onFriendActivityReceived;
    this.onChatMessageReceived = onChatMessageReceived;
    this.onEmojiReceived = onEmojiReceived;

    jamChannel.onmessage = (event) => {
      const { type, data } = event.data;
      if (type === "SYNC_PLAYBACK" && !this.isHost) {
        if (this.onSyncReceived) this.onSyncReceived(data);
      } else if (type === "JOIN_ROOM" && this.isHost) {
        this.members.push(data.memberName);
        this.broadcastPlaybackState(data.currentHostState);
      } else if (type === "FRIEND_PLAYING") {
        if (this.onFriendActivityReceived) this.onFriendActivityReceived(data);
      } else if (type === "CHAT_MSG") {
        if (this.onChatMessageReceived) this.onChatMessageReceived(data);
      } else if (type === "EMOJI_BURST") {
        if (this.onEmojiReceived) this.onEmojiReceived(data.emoji);
      }
    };
  },

  createRoom(name) {
    this.roomName = name;
    this.isHost = true;
    this.members = ["You"];
    return { roomName: name, isHost: true };
  },

  joinRoom(name, memberName, currentHostState) {
    this.roomName = name;
    this.isHost = false;
    jamChannel.postMessage({
      type: "JOIN_ROOM",
      data: { roomName: name, memberName, currentHostState }
    });
  },

  broadcastPlaybackState(state) {
    if (this.isHost) {
      jamChannel.postMessage({
        type: "SYNC_PLAYBACK",
        data: state
      });
    }
  },

  sendFriendPlaying(userName, trackTitle, artistName) {
    jamChannel.postMessage({
      type: "FRIEND_PLAYING",
      data: { userName, trackTitle, artistName, timestamp: new Date().toISOString() }
    });
  },

  sendChatMessage(sender, text) {
    const chatMsg = { sender, text, timestamp: new Date().toLocaleTimeString() };
    jamChannel.postMessage({
      type: "CHAT_MSG",
      data: chatMsg
    });
    return chatMsg;
  },

  sendEmojiReaction(emoji) {
    jamChannel.postMessage({
      type: "EMOJI_BURST",
      data: { emoji }
    });
  }
};

// 5. Ad Service (Audio, Video & Banner Ads Simulator)
const AdService = {
  playCountBeforeAd: 3,
  currentPlayCount: 0,
  adUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3",
  adLyrics: [
    { time: 0, text: "📢 SPONSORED ADVERTISEMENT 📢" },
    { time: 2, text: "Chilling is better without interruptions!" },
    { time: 6, text: "Upgrade to Tmusic Premium to get high fidelity sound & offline play." },
    { time: 11, text: "Just $9.99/mo. Remove this screen forever. Tap Premium to upgrade!" }
  ],

  shouldPlayAd(user) {
    if (!user || user.subscription_type === 'premium') return false;
    this.currentPlayCount++;
    if (this.currentPlayCount >= this.playCountBeforeAd) {
      this.currentPlayCount = 0;
      return true;
    }
    return false;
  },

  logAdImpression(type) {
    // type is 'banner', 'video' or 'audio'
    const adsRev = db.get("ads_revenue") || { audio_plays: 0, banner_impressions: 0, video_plays: 0, total_payout: 0 };
    
    if (type === 'banner') {
      adsRev.banner_impressions++;
      adsRev.total_payout += 0.01;
    } else if (type === 'video') {
      adsRev.video_plays++;
      adsRev.total_payout += 0.05;
    } else if (type === 'audio') {
      adsRev.audio_plays++;
      adsRev.total_payout += 0.10;
    }
    
    db.set("ads_revenue", adsRev);
  }
};

// 6. Library Service (Liked Songs, Recently Played, Following Artists)
const LibraryService = {
  getLikedTracks() {
    const likedIds = db.get("liked_tracks") || [];
    return likedIds.map(id => CatalogService.getTrackById(id)).filter(Boolean);
  },

  isTrackLiked(trackId) {
    const likedIds = db.get("liked_tracks") || [];
    return likedIds.includes(parseInt(trackId));
  },

  toggleLikeTrack(trackId) {
    const likedIds = db.get("liked_tracks") || [];
    const id = parseInt(trackId);
    const index = likedIds.indexOf(id);
    
    if (index === -1) {
      likedIds.push(id);
      db.set("liked_tracks", likedIds);
      return true; // Added
    } else {
      likedIds.splice(index, 1);
      db.set("liked_tracks", likedIds);
      return false; // Removed
    }
  },

  getRecentlyPlayed() {
    const recent = db.get("recently_played") || [];
    return recent.map(r => {
      const track = CatalogService.getTrackById(r.track_id);
      return track ? { ...track, listened_at: r.timestamp } : null;
    }).filter(Boolean);
  },

  addRecentlyPlayed(trackId) {
    let recent = db.get("recently_played") || [];
    const id = parseInt(trackId);
    
    // Filter out existing and add to front
    recent = recent.filter(r => r.track_id !== id);
    recent.unshift({ track_id: id, timestamp: new Date().toISOString() });
    
    // Max 6 elements for layout display
    if (recent.length > 6) {
      recent = recent.slice(0, 6);
    }
    db.set("recently_played", recent);
  },

  toggleFollowArtist(artistId) {
    const artists = db.get("artists") || [];
    const index = artists.findIndex(a => a.id === parseInt(artistId));
    if (index === -1) return false;
    
    artists[index].following = !artists[index].following;
    artists[index].followers += artists[index].following ? 1 : -1;
    
    db.set("artists", artists);
    return artists[index].following;
  }
};

// 7. Royalty & Anti-Fraud Engine
const RoyaltyService = {
  logStream(userId, trackId, durationListened, deviceType, ipAddress) {
    const logs = db.get("stream_logs") || [];
    
    // Click-farm verification
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const identicalStreamsCount = logs.filter(log => 
      log.user_id === userId && 
      log.track_id === trackId && 
      log.timestamp > fiveMinutesAgo
    ).length;

    let isFraud = false;
    if (identicalStreamsCount >= 8) {
      isFraud = true;
      console.warn(`[Anti-Fraud System] Click-farm bot stream rejected for Track ${trackId}.`);
    }

    logs.push({
      user_id: userId,
      track_id: parseInt(trackId),
      duration_listened: parseInt(durationListened),
      device_type: deviceType,
      ip_address: ipAddress,
      timestamp: new Date().toISOString(),
      is_fraud: isFraud ? 1 : 0
    });

    db.set("stream_logs", logs);

    if (!isFraud) {
      const tracks = db.get("tracks") || [];
      const trackIndex = tracks.findIndex(t => t.id === parseInt(trackId));
      if (trackIndex !== -1) {
        tracks[trackIndex].play_count = (tracks[trackIndex].play_count || 0) + 1;
        db.set("tracks", tracks);
      }
    }
  },

  calculateRoyaltyReport() {
    const logs = db.get("stream_logs") || [];
    const validLogs = logs.filter(log => !log.is_fraud && log.duration_listened >= 30);
    
    const totalValidStreams = validLogs.length;
    const mockTotalRevenue = 1850.00;
    const royaltyPerStream = totalValidStreams > 0 ? (mockTotalRevenue / totalValidStreams) : 0.004;

    const tracks = db.get("tracks") || [];
    const artists = db.get("artists") || [];
    const contributors = db.get("contributors") || [];

    const trackPayouts = {};
    validLogs.forEach(log => {
      if (!trackPayouts[log.track_id]) {
        trackPayouts[log.track_id] = 0;
      }
      trackPayouts[log.track_id] += royaltyPerStream;
    });

    const artistReports = artists.map(artist => {
      let artistTotalPayout = 0;
      const artistTracks = tracks.filter(t => t.artist_id === artist.id);
      
      const trackDetails = artistTracks.map(track => {
        const trackPayout = trackPayouts[track.id] || 0;
        const trackSplits = contributors.filter(c => c.track_id === track.id);
        const splitsReport = trackSplits.map(s => {
          const splitAmount = (trackPayout * s.split_percentage) / 100;
          if (s.name === artist.name) {
            artistTotalPayout += splitAmount;
          }
          return {
            name: s.name,
            role: s.role,
            percentage: s.split_percentage,
            payout: splitAmount
          };
        });

        if (splitsReport.length === 0) {
          artistTotalPayout += trackPayout;
          splitsReport.push({
            name: artist.name,
            role: 'Main Artist',
            percentage: 100,
            payout: trackPayout
          });
        }

        return {
          trackId: track.id,
          title: track.title,
          totalEarnings: trackPayout,
          splits: splitsReport
        };
      });

      return {
        artistId: artist.id,
        name: artist.name,
        totalPayout: artistTotalPayout,
        tracks: trackDetails
      };
    });

    return {
      totalRevenue: mockTotalRevenue,
      totalValidStreams,
      royaltyPerStream,
      artistReports,
      fraudBlockedCount: logs.filter(l => l.is_fraud).length
    };
  }
};

// 8. Admin Moderation & Control Panel Service
const AdminService = {
  getPendingTracks() {
    const tracks = db.get("tracks") || [];
    return tracks.filter(t => t.status === 'Pending');
  },

  approveTrack(trackId) {
    const tracks = db.get("tracks") || [];
    const idx = tracks.findIndex(t => t.id === parseInt(trackId));
    if (idx === -1) throw new Error("Track not found");
    
    tracks[idx].status = 'Approved';
    db.set("tracks", tracks);
    return true;
  },

  rejectTrack(trackId) {
    const tracks = db.get("tracks") || [];
    const idx = tracks.findIndex(t => t.id === parseInt(trackId));
    if (idx === -1) throw new Error("Track not found");
    
    tracks[idx].status = 'Rejected';
    db.set("tracks", tracks);
    return true;
  },

  getAdsReport() {
    return db.get("ads_revenue") || { audio_plays: 0, banner_impressions: 0, video_plays: 0, total_payout: 0 };
  }
};

// 9. Analytics Service
const AnalyticsService = {
  getAnalyticsData() {
    const logs = db.get("stream_logs") || [];
    const tracks = db.get("tracks") || [];

    const devices = { Mobile: 0, Desktop: 0, Web: 0 };
    logs.forEach(l => {
      if (devices[l.device_type] !== undefined) {
        devices[l.device_type]++;
      } else {
        devices.Web++;
      }
    });

    const hours = Array(24).fill(0);
    logs.forEach(l => {
      const hour = new Date(l.timestamp).getHours();
      hours[hour]++;
    });

    const topTracks = tracks.map(t => {
      const streamCount = logs.filter(l => l.track_id === t.id && !l.is_fraud).length;
      return { title: t.title, count: streamCount };
    }).sort((a, b) => b.count - a.count).slice(0, 5);

    const countries = { "Việt Nam": 0, "USA": 0, "Singapore": 0, "Other": 0 };
    logs.forEach(l => {
      if (l.ip_address.startsWith("192.168")) {
        countries["Việt Nam"]++;
      } else if (l.ip_address.startsWith("203.")) {
        countries["Singapore"]++;
      } else if (l.ip_address.startsWith("12.23")) {
        countries["USA"]++;
      } else {
        countries["Other"]++;
      }
    });

    return {
      deviceStats: Object.keys(devices).map(name => ({ name, value: devices[name] })),
      hourStats: hours,
      topTracks,
      countryStats: Object.keys(countries).map(name => ({ name, value: countries[name] }))
    };
  }
};

// Expose services globally
window.AuthService = AuthService;
window.CatalogService = CatalogService;
window.TranscoderService = TranscoderService;
window.JamService = JamService;
window.AdService = AdService;
window.LibraryService = LibraryService;
window.RoyaltyService = RoyaltyService;
window.AdminService = AdminService;
window.AnalyticsService = AnalyticsService;
