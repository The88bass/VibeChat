// server.js

const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const session = require('express-session');
const passport = require('passport');
const SpotifyWebApi = require('spotify-web-api-node');
const { Server } = require('socket.io');
const http = require('http');

// Initialize express app
const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Database configuration
mongoose.connect('mongodb://localhost:27017/vibeChat', { useNewUrlParser: true, useUnifiedTopology: true });

const userSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    friends: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
});

const User = mongoose.model('User', userSchema);

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(session({ secret: 'secret', resave: false, saveUninitialized: true }));
app.use(passport.initialize());
app.use(passport.session());

// Passport configuration for user authentication
passport.serializeUser((user, done) => {
    done(null, user.id);
});

passport.deserializeUser((id, done) => {
    User.findById(id).then(user => {
        done(null, user);
    });
});

// API endpoints
app.post('/register', async (req, res) => {
    const { email, password } = req.body;
    const newUser = new User({ email, password });
    await newUser.save();
    res.status(201).json({ message: 'User registered' });
});

app.post('/login', passport.authenticate('local', { failureRedirect: '/login' }), (req, res) => {
    res.status(200).json({ message: 'Logged in' });
});

app.post('/add-friend/:id', async (req, res) => {
    const { id } = req.params;
    const user = await User.findById(req.user.id);
    user.friends.push(id);
    await user.save();
    res.status(200).json({ message: 'Friend added' });
});

// WebSocket API for real-time chat
io.on('connection', (socket) => {
    console.log('A user connected');
    socket.on('send-message', (message) => {
        io.emit('receive-message', message);
    });
});

// Spotify API integration
const spotifyApi = new SpotifyWebApi({
    clientId: 'YOUR_SPOTIFY_CLIENT_ID',
    clientSecret: 'YOUR_SPOTIFY_CLIENT_SECRET',
    redirectUri: 'YOUR_REDIRECT_URI'
});

// Start server
server.listen(3000, () => {
    console.log('Server is running on port 3000');
});
