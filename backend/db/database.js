const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, 'music.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  // 1. Users Table
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      subscription_type TEXT DEFAULT 'free',
      otp TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 2. Artists Table
  db.run(`
    CREATE TABLE IF NOT EXISTS artists (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      bio TEXT,
      avatar_url TEXT,
      verified_status INTEGER DEFAULT 0
    )
  `);

  // 3. Albums Table
  db.run(`
    CREATE TABLE IF NOT EXISTS albums (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      artist_id INTEGER,
      title TEXT NOT NULL,
      cover_url TEXT,
      release_date TEXT,
      upc_code TEXT,
      status TEXT DEFAULT 'Published',
      FOREIGN KEY(artist_id) REFERENCES artists(id)
    )
  `);

  // 4. Tracks Table
  db.run(`
    CREATE TABLE IF NOT EXISTS tracks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      album_id INTEGER,
      artist_id INTEGER,
      title TEXT NOT NULL,
      duration INTEGER, -- in seconds
      isrc_code TEXT,
      lyrics TEXT,      -- JSON string of synced lyrics [{time: sec, text: "str"}]
      audio_manifest_url TEXT, -- URL to HLS manifest or source audio
      play_count INTEGER DEFAULT 0,
      FOREIGN KEY(album_id) REFERENCES albums(id),
      FOREIGN KEY(artist_id) REFERENCES artists(id)
    )
  `);

  // 5. Track Contributors (for Royalty Splits)
  db.run(`
    CREATE TABLE IF NOT EXISTS track_contributors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      track_id INTEGER,
      contributor_name TEXT NOT NULL,
      role TEXT NOT NULL,
      split_percentage REAL NOT NULL,
      FOREIGN KEY(track_id) REFERENCES tracks(id)
    )
  `);

  // 6. Playlists Table
  db.run(`
    CREATE TABLE IF NOT EXISTS playlists (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      title TEXT NOT NULL,
      is_private INTEGER DEFAULT 0,
      cover_url TEXT,
      FOREIGN KEY(user_id) REFERENCES users(id)
    )
  `);

  // 7. Playlist Tracks Mapping Table
  db.run(`
    CREATE TABLE IF NOT EXISTS playlist_tracks (
      playlist_id INTEGER,
      track_id INTEGER,
      PRIMARY KEY(playlist_id, track_id),
      FOREIGN KEY(playlist_id) REFERENCES playlists(id) ON DELETE CASCADE,
      FOREIGN KEY(track_id) REFERENCES tracks(id) ON DELETE CASCADE
    )
  `);

  // 8. Stream Logs (for Royalty and Fraud detection)
  db.run(`
    CREATE TABLE IF NOT EXISTS stream_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      track_id INTEGER,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      duration_listened INTEGER,
      device_type TEXT,
      ip_address TEXT,
      is_fraud INTEGER DEFAULT 0,
      FOREIGN KEY(user_id) REFERENCES users(id),
      FOREIGN KEY(track_id) REFERENCES tracks(id)
    )
  `);

  // 9. Friend Activity Logs (mock)
  db.run(`
    CREATE TABLE IF NOT EXISTS friend_activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      friend_name TEXT,
      friend_avatar TEXT,
      track_title TEXT,
      artist_name TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Seed Data
  db.get("SELECT COUNT(*) as count FROM artists", (err, row) => {
    if (row && row.count === 0) {
      console.log("Seeding database...");

      // Seed Users
      db.run("INSERT INTO users (email, password, subscription_type) VALUES (?, ?, ?)", ['user@spotify.com', 'password123', 'free']);
      db.run("INSERT INTO users (email, password, subscription_type) VALUES (?, ?, ?)", ['premium@spotify.com', 'password123', 'premium']);

      // Seed Artists
      db.run("INSERT INTO artists (name, bio, avatar_url, verified_status) VALUES (?, ?, ?, ?)", [
        'Aether Flow',
        'Ambient and chillout music producer from Iceland.',
        'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150',
        1
      ]);
      db.run("INSERT INTO artists (name, bio, avatar_url, verified_status) VALUES (?, ?, ?, ?)", [
        'Neon Horizon',
        'Synthwave duo bringing the 80s back with modern analog synths.',
        'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
        1
      ]);

      // Seed Albums
      db.run("INSERT INTO albums (artist_id, title, cover_url, release_date, upc_code) VALUES (?, ?, ?, ?, ?)", [
        1, 'Starlight Echoes', 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=300', '2026-01-15', 'UPC-AETHER-001'
      ]);
      db.run("INSERT INTO albums (artist_id, title, cover_url, release_date, upc_code) VALUES (?, ?, ?, ?, ?)", [
        2, 'Retro Ride', 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300', '2026-03-22', 'UPC-NEON-002'
      ]);

      // Synced Lyrics examples
      const lyrics1 = JSON.stringify([
        {time: 0, text: "🎵 (Instrumental Intro - Soft Synthesizer) 🎵"},
        {time: 8, text: "Stars are shining in the midnight sky..."},
        {time: 14, text: "Echoes of a promise passing by..."},
        {time: 21, text: "I can feel the flow of time begin to slow..."},
        {time: 27, text: "Where the winds of memory start to blow..."},
        {time: 34, text: "🎵 (Melodic Bridge - Chill Vibes) 🎵"},
        {time: 42, text: "Do you remember the words we used to say?"},
        {time: 48, text: "Lost in the starlight, fading far away..."},
        {time: 55, text: "We were just dreamers, chasing after light..."},
        {time: 61, text: "Holding onto hope throughout the night."}
      ]);

      const lyrics2 = JSON.stringify([
        {time: 0, text: "⚡ (Heavy Retro Beats - Synthwave) ⚡"},
        {time: 10, text: "Step on the gas, let the engine roar!"},
        {time: 16, text: "We're driving fast to the neon shore..."},
        {time: 22, text: "Grid lines flashing underneath our wheels..."},
        {time: 28, text: "No one can understand the way it feels!"},
        {time: 35, text: "🎵 (Keyboard Solo - Retro Arpeggio) 🎵"},
        {time: 45, text: "Chase the sunset, don't you look back now!"},
        {time: 51, text: "We will make it through the dark somehow..."},
        {time: 58, text: "Under the purple sky, we ride so free..."},
        {time: 64, text: "Just you and me, for eternity!"}
      ]);

      // Seed Tracks (Using public domain SoundHelix audio URLs)
      db.run(`
        INSERT INTO tracks (album_id, artist_id, title, duration, isrc_code, lyrics, audio_manifest_url) 
        VALUES (?, ?, ?, ?, ?, ?, ?)`, [
          1, 1, 'Starlight Symphony', 372, 'US-RC1-26-00001', lyrics1, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
      ]);
      db.run(`
        INSERT INTO tracks (album_id, artist_id, title, duration, isrc_code, lyrics, audio_manifest_url) 
        VALUES (?, ?, ?, ?, ?, ?, ?)`, [
          1, 1, 'Cosmic Ocean', 425, 'US-RC1-26-00002', lyrics1, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3'
      ]);
      db.run(`
        INSERT INTO tracks (album_id, artist_id, title, duration, isrc_code, lyrics, audio_manifest_url) 
        VALUES (?, ?, ?, ?, ?, ?, ?)`, [
          2, 2, 'Neon Speedway', 302, 'US-RC1-26-00003', lyrics2, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3'
      ]);
      db.run(`
        INSERT INTO tracks (album_id, artist_id, title, duration, isrc_code, lyrics, audio_manifest_url) 
        VALUES (?, ?, ?, ?, ?, ?, ?)`, [
          2, 2, 'Retro Wave Rider', 302, 'US-RC1-26-00004', lyrics2, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'
      ]);

      // Seed Track Contributors (Splits for Royalty Portal)
      // Track 1: Starlight Symphony splits: Aether Flow (70%), Producer John (30%)
      db.run("INSERT INTO track_contributors (track_id, contributor_name, role, split_percentage) VALUES (?, ?, ?, ?)", [1, 'Aether Flow', 'Singer/Composer', 70]);
      db.run("INSERT INTO track_contributors (track_id, contributor_name, role, split_percentage) VALUES (?, ?, ?, ?)", [1, 'John Producer', 'Producer', 30]);

      // Track 3: Neon Speedway splits: Neon Horizon (80%), Synth Labs (20%)
      db.run("INSERT INTO track_contributors (track_id, contributor_name, role, split_percentage) VALUES (?, ?, ?, ?)", [3, 'Neon Horizon', 'Composer/Performer', 80]);
      db.run("INSERT INTO track_contributors (track_id, contributor_name, role, split_percentage) VALUES (?, ?, ?, ?)", [3, 'Synth Labs', 'Production House', 20]);

      // Seed Playlists
      db.run("INSERT INTO playlists (user_id, title, is_private, cover_url) VALUES (?, ?, ?, ?)", [
        1, 'My Chill Mix', 0, 'https://images.unsplash.com/photo-1487180142328-0c4e37023af5?w=150'
      ]);
      db.run("INSERT INTO playlist_tracks (playlist_id, track_id) VALUES (?, ?)", [1, 1]);
      db.run("INSERT INTO playlist_tracks (playlist_id, track_id) VALUES (?, ?)", [1, 3]);

      // Seed Friend Activities (Mock data)
      db.run("INSERT INTO friend_activities (user_id, friend_name, friend_avatar, track_title, artist_name) VALUES (?, ?, ?, ?, ?)", [
        1, 'Alice Dev', 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=80', 'Neon Speedway', 'Neon Horizon'
      ]);
      db.run("INSERT INTO friend_activities (user_id, friend_name, friend_avatar, track_title, artist_name) VALUES (?, ?, ?, ?, ?)", [
        1, 'Bob Code', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=80', 'Starlight Symphony', 'Aether Flow'
      ]);

      console.log("Database seeded successfully.");
    }
  });
});

module.exports = db;
