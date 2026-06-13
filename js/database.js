// js/database.js - Simulated LocalStorage Database for Tmusic (Relaxing Chilling Blue Theme)

const DB_PREFIX = "tmusic_platform_";

// Synced lyrics data
const LYRICS_STARLIGHT = [
  { time: 0, text: "🎵 (Instrumental Intro - Soft Synthesizer) 🎵" },
  { time: 8, text: "Stars are shining in the midnight sky..." },
  { time: 14, text: "Echoes of a promise passing by..." },
  { time: 21, text: "I can feel the flow of time begin to slow..." },
  { time: 27, text: "Where the winds of memory start to blow..." },
  { time: 34, text: "🎵 (Melodic Bridge - Chill Vibes) 🎵" },
  { time: 42, text: "Do you remember the words we used to say?" },
  { time: 48, text: "Lost in the starlight, fading far away..." },
  { time: 55, text: "We were just dreamers, chasing after light..." },
  { time: 61, text: "Holding onto hope throughout the night." },
  { time: 68, text: "🎵 (Instrumental Outro) 🎵" }
];

const LYRICS_NEON = [
  { time: 0, text: "⚡ (Heavy Retro Beats - Synthwave) ⚡" },
  { time: 10, text: "Step on the gas, let the engine roar!" },
  { time: 16, text: "We're driving fast to the neon shore..." },
  { time: 22, text: "Grid lines flashing underneath our wheels..." },
  { time: 28, text: "No one can understand the way it feels!" },
  { time: 35, text: "🎵 (Keyboard Solo - Retro Arpeggio) 🎵" },
  { time: 45, text: "Chase the sunset, don't you look back now!" },
  { time: 51, text: "We will make it through the dark somehow..." },
  { time: 58, text: "Under the purple sky, we ride so free..." },
  { time: 64, text: "Just you and me, for eternity!" },
  { time: 70, text: "⚡ (Outro Beats Fade Out) ⚡" }
];

const LYRICS_OCEAN_BREEZE = [
  { time: 0, text: "🌊 (Ocean Wave Sounds & Acoustic Guitar) 🌊" },
  { time: 5, text: "Close your eyes, let the ocean breeze wash in..." },
  { time: 12, text: "Leave behind all the noise, let the peace begin..." },
  { time: 20, text: "Deep blue water holding secrets of the sky..." },
  { time: 28, text: "Watch the seagulls floating slowly sailing by..." },
  { time: 36, text: "🎵 (Soft Piano & Ambient Synth Pads) 🎵" },
  { time: 44, text: "We are drifting to the place where worries fade..." },
  { time: 52, text: "In the shadow of the palm trees and the shade..." },
  { time: 60, text: "Chilling out, feeling blue in a happy way..." },
  { time: 68, text: "This is where I'll choose to stay..." }
];

const DEFAULT_ARTISTS = [
  {
    id: 1,
    name: 'Aether Flow',
    bio: 'Ambient and chillout music producer from Iceland. Creating relaxing blue acoustic sounds.',
    avatar_url: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150',
    verified_status: 1,
    followers: 124302,
    following: false
  },
  {
    id: 2,
    name: 'Neon Horizon',
    bio: 'Synthwave duo bringing the 80s back with modern analog synths and chilling cyber beats.',
    avatar_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
    verified_status: 1,
    followers: 89402,
    following: false
  }
];

const DEFAULT_ALBUMS = [
  {
    id: 1,
    artist_id: 1,
    title: 'Starlight Echoes',
    cover_url: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=300',
    release_date: '2026-01-15',
    upc_code: 'UPC-AETHER-001',
    status: 'Published'
  },
  {
    id: 2,
    artist_id: 2,
    title: 'Retro Ride',
    cover_url: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300',
    release_date: '2026-03-22',
    upc_code: 'UPC-NEON-002',
    status: 'Published'
  }
];

const DEFAULT_TRACKS = [
  {
    id: 1,
    album_id: 1,
    artist_id: 1,
    title: 'Starlight Symphony',
    duration: 372,
    isrc_code: 'US-RC1-26-00001',
    lyrics: LYRICS_STARLIGHT,
    audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    play_count: 342,
    status: 'Approved',
    youtube_url: 'https://www.youtube.com/watch?v=starlight_sym'
  },
  {
    id: 2,
    album_id: 1,
    artist_id: 1,
    title: 'Cosmic Ocean',
    duration: 425,
    isrc_code: 'US-RC1-26-00002',
    lyrics: LYRICS_STARLIGHT,
    audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
    play_count: 215,
    status: 'Approved',
    youtube_url: 'https://www.youtube.com/watch?v=cosmic_oce'
  },
  {
    id: 3,
    album_id: 2,
    artist_id: 2,
    title: 'Neon Speedway',
    duration: 302,
    isrc_code: 'US-RC1-26-00003',
    lyrics: LYRICS_NEON,
    audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
    play_count: 521,
    status: 'Approved',
    youtube_url: 'https://www.youtube.com/watch?v=neon_spd'
  },
  {
    id: 4,
    album_id: 2,
    artist_id: 2,
    title: 'Retro Wave Rider',
    duration: 302,
    isrc_code: 'US-RC1-26-00004',
    lyrics: LYRICS_NEON,
    audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
    play_count: 189,
    status: 'Approved',
    youtube_url: 'https://www.youtube.com/watch?v=retro_wvr'
  },
  // Pending tracks for Admin moderation verification
  {
    id: 5,
    album_id: null,
    artist_id: 1,
    title: 'Blue Lagoon (Chilling Blue Demo)',
    duration: 180,
    isrc_code: 'US-RC1-26-00005',
    lyrics: LYRICS_OCEAN_BREEZE,
    audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',
    play_count: 0,
    status: 'Pending',
    youtube_url: 'https://www.youtube.com/watch?v=blue_lagoon_demo'
  },
  {
    id: 6,
    album_id: null,
    artist_id: 2,
    title: 'Ocean Breeze Acoustic',
    duration: 220,
    isrc_code: 'US-RC1-26-00006',
    lyrics: LYRICS_OCEAN_BREEZE,
    audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3',
    play_count: 0,
    status: 'Pending',
    youtube_url: 'https://www.youtube.com/watch?v=ocean_breeze_proof'
  }
];

const DEFAULT_CONTRIBUTORS = [
  { track_id: 1, name: 'Aether Flow', role: 'Singer/Composer', split_percentage: 70 },
  { track_id: 1, name: 'John Producer', role: 'Producer', split_percentage: 30 },
  { track_id: 3, name: 'Neon Horizon', role: 'Composer/Performer', split_percentage: 80 },
  { track_id: 3, name: 'Synth Labs', role: 'Production House', split_percentage: 20 },
  { track_id: 5, name: 'Aether Flow', role: 'Solo Composer', split_percentage: 100 }
];

const DEFAULT_FRIENDS = [
  { id: 1, name: 'Alice Dev', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=80', track_title: 'Neon Speedway', artist_name: 'Neon Horizon', timestamp: new Date().toISOString() },
  { id: 2, name: 'Bob Code', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=80', track_title: 'Starlight Symphony', artist_name: 'Aether Flow', timestamp: new Date().toISOString() }
];

const DB = {
  get(key) {
    const data = localStorage.getItem(DB_PREFIX + key);
    return data ? JSON.parse(data) : null;
  },
  set(key, val) {
    localStorage.setItem(DB_PREFIX + key, JSON.stringify(val));
  },
  init() {
    // Check if db initialized, if not setup
    if (!this.get('users')) {
      this.set('users', [
        { id: 1, email: 'user@spotify.com', password: 'password123', subscription_type: 'free', role: 'user' },
        { id: 2, email: 'premium@spotify.com', password: 'password123', subscription_type: 'premium', role: 'user' },
        { id: 3, email: 'admin@tmusic.com', password: 'admin123', subscription_type: 'premium', role: 'admin' }
      ]);
      this.set('artists', DEFAULT_ARTISTS);
      this.set('albums', DEFAULT_ALBUMS);
      this.set('tracks', DEFAULT_TRACKS);
      this.set('contributors', DEFAULT_CONTRIBUTORS);
      this.set('playlists', [
        { id: 1, user_id: 1, title: 'My Chill Mix', is_private: false, cover_url: 'https://images.unsplash.com/photo-1487180142328-0c4e37023af5?w=150', track_ids: [1, 3] }
      ]);
      this.set('stream_logs', [
        // Seed logs for royalty analytics dashboard
        { user_id: 1, track_id: 1, duration_listened: 372, device_type: 'Desktop', ip_address: '192.168.1.5', timestamp: new Date(Date.now() - 3600000 * 24).toISOString(), is_fraud: false },
        { user_id: 1, track_id: 3, duration_listened: 302, device_type: 'Mobile', ip_address: '192.168.1.5', timestamp: new Date(Date.now() - 3600000 * 12).toISOString(), is_fraud: false },
        { user_id: 2, track_id: 1, duration_listened: 45, device_type: 'Web', ip_address: '203.113.12.5', timestamp: new Date(Date.now() - 3600000 * 2).toISOString(), is_fraud: false }
      ]);
      this.set('friend_activities', DEFAULT_FRIENDS);
      
      // Spotify extended features collections
      this.set('liked_tracks', [1]); // Pre-like track 1
      this.set('recently_played', [
        { track_id: 3, timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString() },
        { track_id: 1, timestamp: new Date(Date.now() - 60 * 60 * 1000).toISOString() }
      ]);
      
      // Ads analytics revenue
      this.set('ads_revenue', {
        audio_plays: 4,
        banner_impressions: 12,
        video_plays: 2,
        total_payout: 0.70
      });

      console.log("Mock database initialized successfully in localStorage.");
    }
  }
};

DB.init();
window.db = DB;
