// Debug endpoint to check user authentication and data
const express = require('express');
const jwt = require('jsonwebtoken');

const debugAuth = (req, res) => {
    try {
        console.log('🔍 Debug Auth - Headers:', req.headers.authorization);
        
        const token = req.headers.authorization?.replace('Bearer ', '');
        if (!token) {
            return res.json({ error: 'No token provided' });
        }
        
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
        console.log('🔍 Debug Auth - Decoded token:', decoded);
        
        res.json({
            success: true,
            tokenData: decoded,
            userId: decoded.userId,
            userIdFromId: decoded.id,
            allTokenKeys: Object.keys(decoded)
        });
        
    } catch (error) {
        console.error('🔍 Debug Auth - Error:', error);
        res.json({ 
            error: error.message,
            tokenExists: !!req.headers.authorization
        });
    }
};

module.exports = { debugAuth };