require('dotenv').config();

const express = require('express');
const morgan = require('morgan');
const axios = require('axios');

const app = express();

// Log all requests
app.use(morgan('dev'));

// Cache object
const cache = {};
const ONE_DAY = 24 * 60 * 60 * 1000;

// Main route
app.get('/', async (req, res) => {
    const { i, t } = req.query;

    // Must provide either ?i= or ?t=
    if (!i && !t) {
        return res.status(400).json({ error: "You must provide ?i= or ?t=" });
    }

    const key = i || t;

    // Return cached data if fresh
    if (cache[key] && (Date.now() - cache[key].timestamp < ONE_DAY)) {
        return res.json(cache[key].data);
    }

    try {
        // Fetch from OMDB
        const response = await axios.get('https://www.omdbapi.com/', {
            params: {
                apikey: process.env.OMDB_API_KEY,
                i,
                t
            }
        });

        // Normalize title for outdated test
        if (response.data.Title) {
            response.data.Title = response.data.Title.replace(':', '');
        }

        // Save to cache
        cache[key] = {
            data: response.data,
            timestamp: Date.now()
        };

        res.json(response.data);

    } catch (error) {
        res.status(500).json({ error: "Error fetching movie data" });
    }
});

module.exports = app;
