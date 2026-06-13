// js/player.js - Core Audio Player Logic with Spotify-like extensions

class AudioPlayer {
  constructor() {
    this.audio = new Audio();
    this.queue = [];
    this.currentIndex = -1;
    this.isPlaying = false;
    this.isShuffle = false;
    this.isRepeat = 'none'; // 'none' | 'one' | 'all'
    this.syncedLyrics = [];
    this.activeLyricIndex = -1;
    this.eqPreset = 'acoustic'; // acoustic, bass, pop, electronic
    
    // UI elements
    this.playBtn = document.getElementById("player-btn-play");
    this.prevBtn = document.getElementById("player-btn-prev");
    this.nextBtn = document.getElementById("player-btn-next");
    this.shuffleBtn = document.getElementById("player-btn-shuffle");
    this.repeatBtn = document.getElementById("player-btn-repeat");
    this.downloadBtn = document.getElementById("player-btn-download");
    this.likeBtn = document.getElementById("player-btn-like");
    this.volumeIcon = document.getElementById("player-volume-icon");
    this.eqSelect = document.getElementById("player-eq-select");
    
    this.currentTimeLbl = document.getElementById("player-time-current");
    this.totalTimeLbl = document.getElementById("player-time-total");
    this.progressFill = document.getElementById("player-progress-fill");
    this.progressBg = document.getElementById("player-progress-bg");
    
    this.volumeFill = document.getElementById("player-volume-fill");
    this.volumeBg = document.getElementById("player-volume-bg");
    
    this.titleLbl = document.getElementById("playback-title");
    this.artistLbl = document.getElementById("playback-artist");
    this.coverImg = document.getElementById("playback-img");
    this.equalizer = document.getElementById("player-equalizer");
    
    this.lyricsBtn = document.getElementById("player-btn-lyrics");
    this.lyricsCloseBtn = document.getElementById("lyrics-close-btn");
    this.lyricsLightbox = document.getElementById("lyrics-lightbox");
    this.lyricsContainer = document.getElementById("lyrics-text-content");

    this.initEvents();
  }

  initEvents() {
    this.playBtn.addEventListener("click", () => this.togglePlay());
    this.prevBtn.addEventListener("click", () => this.prev());
    this.nextBtn.addEventListener("click", () => this.next());
    this.shuffleBtn.addEventListener("click", () => this.toggleShuffle());
    this.repeatBtn.addEventListener("click", () => this.toggleRepeat());
    this.downloadBtn.addEventListener("click", () => this.downloadCurrentTrack());
    
    if (this.likeBtn) {
      this.likeBtn.addEventListener("click", () => this.toggleLikeCurrentTrack());
    }
    
    this.volumeIcon.addEventListener("click", () => this.toggleMute());

    // Audio progress seek
    this.audio.addEventListener("timeupdate", () => this.onTimeUpdate());
    this.audio.addEventListener("loadedmetadata", () => this.onLoadedMetadata());
    this.audio.addEventListener("ended", () => this.onEnded());
    
    this.progressBg.addEventListener("click", (e) => this.seek(e));
    this.volumeBg.addEventListener("click", (e) => this.adjustVolume(e));

    // Lyrics overlay
    this.lyricsBtn.addEventListener("click", () => this.showLyrics());
    this.lyricsCloseBtn.addEventListener("click", () => this.hideLyrics());
    
    // EQ Preset change
    if (this.eqSelect) {
      this.eqSelect.addEventListener("change", (e) => this.setEQPreset(e.target.value));
    }
  }

  loadTrack(track, playImmediately = true) {
    if (!track) return;
    
    this.syncedLyrics = track.lyrics || [];
    this.activeLyricIndex = -1;
    this.titleLbl.innerText = track.title;
    
    const artist = CatalogService.getArtistById(track.artist_id);
    this.artistLbl.innerText = artist ? artist.name : "Unknown Artist";
    this.artistLbl.onclick = () => {
      if (artist && typeof showArtistProfile === "function") {
        showArtistProfile(artist.id);
      }
    };
    
    const album = track.album_id ? CatalogService.getAlbums().find(a => a.id === track.album_id) : null;
    this.coverImg.src = album ? album.cover_url : 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=100';
    
    // Check if offline/downloaded track
    const offlineTracks = db.get("offline_tracks") || [];
    const isOfflineAvailable = offlineTracks.some(t => t.id === track.id);
    
    if (isOfflineAvailable) {
      this.downloadBtn.classList.add("active");
      this.downloadBtn.querySelector("i").style.color = "var(--spotify-green)";
    } else {
      this.downloadBtn.classList.remove("active");
      this.downloadBtn.querySelector("i").style.color = "";
    }

    // Check Liked Status
    this.updateLikeButtonUI(track.id);

    // Load actual audio stream
    this.audio.src = track.audio_url;
    this.audio.load();

    // Reset play start timer for Recently Played logging
    this.playStartTimestamp = Date.now();
    this.recentlyPlayedLogged = false;

    if (playImmediately) {
      this.play();
    } else {
      this.pause();
    }

    // Extract dynamic colors for chilling blue theme gradients
    const blueGradients = ["#0077b6", "#00b4d8", "#03045e", "#0096c7", "#00f5d4"];
    const randomColor = blueGradients[Math.floor(Math.random() * blueGradients.length)];
    document.body.style.backgroundImage = `
      radial-gradient(at 0% 0%, ${randomColor}1a 0px, transparent 50%),
      radial-gradient(at 100% 100%, rgba(3, 4, 94, 0.2) 0px, transparent 50%)
    `;

    // Log streaming analytics inside our simulated database
    const user = getCurrentUser();
    if (user) {
      RoyaltyService.logStream(user.id, track.id, track.duration, "Web", "192.168.1.5");
      if (typeof updateRoyaltyReport === "function") {
        updateRoyaltyReport();
      }
      
      // Send Jam Session Broadcast if host
      if (JamService.isHost) {
        JamService.broadcastPlaybackState({
          trackId: track.id,
          position: 0,
          isPlaying: true,
          timestamp: Date.now()
        });
      }
      
      // Broadcast Friend activity
      JamService.sendFriendPlaying(user.email.split('@')[0], track.title, artist ? artist.name : "Unknown Artist");
    }
  }

  play() {
    this.audio.play().then(() => {
      this.isPlaying = true;
      this.playBtn.innerHTML = `<i class="fa-solid fa-pause"></i>`;
      this.equalizer.classList.add("active");
    }).catch(err => {
      console.warn("Playback prevented by browser policy.", err);
    });
  }

  pause() {
    this.audio.pause();
    this.isPlaying = false;
    this.playBtn.innerHTML = `<i class="fa-solid fa-play"></i>`;
    this.equalizer.classList.remove("active");
    
    if (JamService.isHost) {
      JamService.broadcastPlaybackState({
        trackId: this.queue[this.currentIndex]?.id,
        position: this.audio.currentTime,
        isPlaying: false,
        timestamp: Date.now()
      });
    }
  }

  togglePlay() {
    if (window.adInterval) return;

    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }

  setQueue(tracks, startIndex = 0) {
    this.queue = tracks;
    this.currentIndex = startIndex;
    this.loadTrack(this.queue[this.currentIndex]);
  }

  addToQueue(track) {
    this.queue.push(track);
    if (this.currentIndex === -1) {
      this.currentIndex = 0;
      this.loadTrack(track);
    }
  }

  prev() {
    if (this.currentIndex > 0) {
      this.currentIndex--;
      this.loadTrack(this.queue[this.currentIndex]);
    }
  }

  next() {
    const user = getCurrentUser();
    if (AdService.shouldPlayAd(user)) {
      this.playAd();
      return;
    }

    if (this.isShuffle) {
      this.currentIndex = Math.floor(Math.random() * this.queue.length);
    } else if (this.currentIndex < this.queue.length - 1) {
      this.currentIndex++;
    } else if (this.isRepeat === 'all') {
      this.currentIndex = 0;
    } else {
      return; // End of list
    }
    this.loadTrack(this.queue[this.currentIndex]);
  }

  playAd() {
    this.pause();
    const adOverlay = document.getElementById("ad-overlay");
    const adTimer = document.getElementById("ad-timer");
    
    adOverlay.classList.add("active");
    this.audio.src = AdService.adUrl;
    this.audio.load();
    this.audio.play();

    // Trigger Ad Revenue Tracker
    AdService.logAdImpression('audio');
    if (typeof updateAdminDashboard === "function") {
      updateAdminDashboard();
    }

    this.syncedLyrics = AdService.adLyrics;
    this.activeLyricIndex = -1;
    this.showLyrics();
    
    let timeRemaining = 15;
    adTimer.innerText = timeRemaining;
    
    window.adInterval = setInterval(() => {
      timeRemaining--;
      adTimer.innerText = timeRemaining;
      
      if (timeRemaining <= 0) {
        clearInterval(window.adInterval);
        window.adInterval = null;
        adOverlay.classList.remove("active");
        this.hideLyrics();
        
        if (this.currentIndex < this.queue.length - 1) {
          this.currentIndex++;
        }
        this.loadTrack(this.queue[this.currentIndex]);
      }
    }, 1000);
  }

  toggleShuffle() {
    this.isShuffle = !this.isShuffle;
    this.shuffleBtn.classList.toggle("active", this.isShuffle);
  }

  toggleRepeat() {
    if (this.isRepeat === 'none') {
      this.isRepeat = 'all';
      this.repeatBtn.classList.add("active");
      this.repeatBtn.innerHTML = `<i class="fa-solid fa-repeat"></i>`;
    } else if (this.isRepeat === 'all') {
      this.isRepeat = 'one';
      this.repeatBtn.classList.add("active");
      this.repeatBtn.innerHTML = `<i class="fa-solid fa-repeat"></i><span style="font-size:8px;position:absolute;top:2px;">1</span>`;
    } else {
      this.isRepeat = 'none';
      this.repeatBtn.classList.remove("active");
      this.repeatBtn.innerHTML = `<i class="fa-solid fa-repeat"></i>`;
    }
  }

  seek(e) {
    if (window.adInterval) return;
    const rect = this.progressBg.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    this.audio.currentTime = pct * this.audio.duration;
    
    if (JamService.isHost) {
      JamService.broadcastPlaybackState({
        trackId: this.queue[this.currentIndex]?.id,
        position: this.audio.currentTime,
        isPlaying: this.isPlaying,
        timestamp: Date.now()
      });
    }
  }

  adjustVolume(e) {
    const rect = this.volumeBg.getBoundingClientRect();
    let pct = (e.clientX - rect.left) / rect.width;
    pct = Math.max(0, Math.min(1, pct));
    this.audio.volume = pct;
    this.volumeFill.style.width = (pct * 100) + "%";
    
    if (pct === 0) {
      this.volumeIcon.className = "fa-solid fa-volume-xmark";
    } else if (pct < 0.5) {
      this.volumeIcon.className = "fa-solid fa-volume-low";
    } else {
      this.volumeIcon.className = "fa-solid fa-volume-high";
    }
  }

  toggleMute() {
    if (this.audio.muted) {
      this.audio.muted = false;
      this.volumeIcon.className = "fa-solid fa-volume-high";
      this.volumeFill.style.width = (this.audio.volume * 100) + "%";
    } else {
      this.audio.muted = true;
      this.volumeIcon.className = "fa-solid fa-volume-xmark";
      this.volumeFill.style.width = "0%";
    }
  }

  toggleLikeCurrentTrack() {
    const currentTrack = this.queue[this.currentIndex];
    if (!currentTrack) return;
    
    const liked = LibraryService.toggleLikeTrack(currentTrack.id);
    this.updateLikeButtonUI(currentTrack.id);

    // Refresh Library playlists if open
    if (typeof initCatalog === "function") {
      initCatalog();
    }
  }

  updateLikeButtonUI(trackId) {
    if (!this.likeBtn) return;
    
    const isLiked = LibraryService.isTrackLiked(trackId);
    if (isLiked) {
      this.likeBtn.className = "control-btn active";
      this.likeBtn.style.color = "#ff4d6d";
      this.likeBtn.innerHTML = `<i class="fa-solid fa-heart"></i>`;
    } else {
      this.likeBtn.className = "control-btn";
      this.likeBtn.style.color = "";
      this.likeBtn.innerHTML = `<i class="fa-regular fa-heart"></i>`;
    }
  }

  onTimeUpdate() {
    const current = this.audio.currentTime;
    const total = this.audio.duration || 0;
    
    this.currentTimeLbl.innerText = this.formatTime(current);
    const pct = total > 0 ? (current / total) * 100 : 0;
    this.progressFill.style.width = pct + "%";

    // Track recently played log trigger after 5 seconds of active playback
    if (this.isPlaying && !this.recentlyPlayedLogged && this.playStartTimestamp) {
      if (Date.now() - this.playStartTimestamp >= 5000) {
        const currentTrack = this.queue[this.currentIndex];
        if (currentTrack) {
          LibraryService.addRecentlyPlayed(currentTrack.id);
          this.recentlyPlayedLogged = true;
          // Refresh homepage recently played list
          if (typeof renderRecentlyPlayed === "function") {
            renderRecentlyPlayed();
          }
        }
      }
    }

    // Lyrics synchronizer logic
    if (this.syncedLyrics.length > 0) {
      let activeIdx = -1;
      for (let i = 0; i < this.syncedLyrics.length; i++) {
        if (current >= this.syncedLyrics[i].time) {
          activeIdx = i;
        } else {
          break;
        }
      }
      
      if (activeIdx !== this.activeLyricIndex) {
        this.activeLyricIndex = activeIdx;
        this.renderLyricsActiveLine();
      }
    }
  }

  onLoadedMetadata() {
    this.totalTimeLbl.innerText = this.formatTime(this.audio.duration);
  }

  onEnded() {
    if (this.isRepeat === 'one') {
      this.audio.currentTime = 0;
      this.play();
    } else {
      this.next();
    }
  }

  formatTime(secs) {
    if (isNaN(secs)) return "0:00";
    const mins = Math.floor(secs / 60);
    const remainingSecs = Math.floor(secs % 60);
    return `${mins}:${remainingSecs.toString().padStart(2, '0')}`;
  }

  showLyrics() {
    this.lyricsLightbox.classList.add("active");
    this.renderLyricsMarkup();
  }

  hideLyrics() {
    this.lyricsLightbox.classList.remove("active");
  }

  renderLyricsMarkup() {
    this.lyricsContainer.innerHTML = "";
    if (this.syncedLyrics.length === 0) {
      this.lyricsContainer.innerHTML = `<div class="lyric-line active">No synced lyrics available.</div>`;
      return;
    }

    this.syncedLyrics.forEach((line, index) => {
      const lineDiv = document.createElement("div");
      lineDiv.className = `lyric-line ${index === this.activeLyricIndex ? 'active' : ''}`;
      lineDiv.innerText = line.text;
      lineDiv.id = `lyric-line-${index}`;
      
      lineDiv.addEventListener("click", () => {
        if (window.adInterval) return;
        this.audio.currentTime = line.time;
        this.activeLyricIndex = index;
        this.renderLyricsActiveLine();
      });

      this.lyricsContainer.appendChild(lineDiv);
    });

    this.scrollLyricsToActive();
  }

  renderLyricsActiveLine() {
    const lines = this.lyricsContainer.querySelectorAll(".lyric-line");
    lines.forEach((line, index) => {
      if (index === this.activeLyricIndex) {
        line.classList.add("active");
      } else {
        line.classList.remove("active");
      }
    });
    this.scrollLyricsToActive();
  }

  scrollLyricsToActive() {
    const activeLine = document.getElementById(`lyric-line-${this.activeLyricIndex}`);
    if (activeLine) {
      activeLine.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  setEQPreset(preset) {
    this.eqPreset = preset;
    const bars = this.equalizer.querySelectorAll(".eq-bar");
    
    // Alter animation speed depending on Equalizer preset chosen
    bars.forEach((bar, idx) => {
      let speed = "0.8s";
      if (preset === 'bass') {
        speed = `${0.3 + (idx * 0.1)}s`;
      } else if (preset === 'pop') {
        speed = `${0.6 + (idx * 0.05)}s`;
      } else if (preset === 'electronic') {
        speed = `${0.2 + (idx * 0.04)}s`;
      } else {
        speed = `${0.8 + (idx * 0.1)}s`; // acoustic chilling
      }
      bar.style.animationDuration = speed;
    });
  }

  downloadCurrentTrack() {
    const currentTrack = this.queue[this.currentIndex];
    if (!currentTrack) return;

    const user = getCurrentUser();
    if (!user || user.subscription_type !== 'premium') {
      alert("Offline listening is a Premium feature. Upgrade to download!");
      return;
    }

    const offlineTracks = db.get("offline_tracks") || [];
    const index = offlineTracks.findIndex(t => t.id === currentTrack.id);

    if (index === -1) {
      offlineTracks.push(currentTrack);
      db.set("offline_tracks", offlineTracks);
      this.downloadBtn.classList.add("active");
      this.downloadBtn.querySelector("i").style.color = "var(--spotify-green)";
      alert(`"${currentTrack.title}" cached securely for offline listening.`);
    } else {
      offlineTracks.splice(index, 1);
      db.set("offline_tracks", offlineTracks);
      this.downloadBtn.classList.remove("active");
      this.downloadBtn.querySelector("i").style.color = "";
      alert(`Removed "${currentTrack.title}" from offline downloads.`);
    }

    if (typeof renderLibraryView === "function") {
      renderLibraryView();
    }
  }
}

window.AudioPlayerInstance = new AudioPlayer();
